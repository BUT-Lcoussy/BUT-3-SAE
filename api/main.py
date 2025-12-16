from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import select
from sqlalchemy.ext.asyncio import AsyncSession
from contextlib import asynccontextmanager
import httpx
import os

from database import init_db, get_session
from models import Session, Message
from pydantic import BaseModel

# URL du microservice (nom du service dans docker-compose)
LLM_CHAT_URL = os.getenv("LLM_CHAT_URL", "https://ns-sae-n1-llm-chat.labs.iut-larochelle.fr")

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield

app = FastAPI(lifespan=lifespan)

# CORS (identique à votre ancienne config)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# DTO pour la réception de requête (reprend votre structure actuelle)
class ChatRequest(BaseModel):
    message: str
    llm_id: int = 1
    session_id: int | None = None # Optionnel: pour continuer une conversation

@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest, db: AsyncSession = Depends(get_session)):
    """
    1. Crée/Récupère la session
    2. Sauvegarde le message User
    3. Appelle le microservice LLM
    4. Sauvegarde la réponse
    """
    
    # 1. Gestion de la session
    if request.session_id:
        session = await db.get(Session, request.session_id)
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
    else:
        # Créer une nouvelle session avec le début du message comme titre
        title = request.message[:30] + "..." if len(request.message) > 30 else request.message
        session = Session(title=title)
        db.add(session)
        await db.commit()
        await db.refresh(session)

    # 2. Sauvegarder le message utilisateur
    user_msg = Message(
        role="user", 
        content=request.message, 
        session_id=session.id
    )
    db.add(user_msg)
    await db.commit()

    # 3. Appel au microservice LLM-CHAT
    async with httpx.AsyncClient() as client:
        try:
            # CORRECTION ICI : Changement de /generate vers /api/chat
            response = await client.post(
                f"{LLM_CHAT_URL}/api/chat", 
                json={"message": request.message, "llm_id": request.llm_id},
                timeout=60.0
            )
            response.raise_for_status()
            llm_data = response.json() 
            # llm_data attendu: {"response": "...", "model": "...", ...}
            
        except Exception as e:
            # En cas d'erreur, on logue et on retourne l'erreur sans casser la base
            error_msg = f"Microservice unavailable: {str(e)}"
            print(error_msg)
            return {"error": error_msg}

    # 4. Sauvegarder la réponse de l'assistant
    ai_msg = Message(
        role="assistant",
        content=llm_data.get("response", ""),
        session_id=session.id,
        llm_id=request.llm_id,
        # Vous pouvez calculer le temps de réponse ici si besoin
    )
    db.add(ai_msg)
    await db.commit()

    return {
        "response": ai_msg.content,
        "session_id": session.id,
        "llm_id": request.llm_id
    }

# @app.post("/api/chat")
# async def chat_endpoint(request: ChatRequest, db: AsyncSession = Depends(get_session)):
#     """
#     1. Crée/Récupère la session
#     2. Sauvegarde le message User
#     3. Appelle le microservice LLM
#     4. Sauvegarde la réponse
#     """
    
#     # 1. Gestion de la session
#     if request.session_id:
#         session = await db.get(Session, request.session_id)
#         if not session:
#             raise HTTPException(status_code=404, detail="Session not found")
#     else:
#         # Créer une nouvelle session avec le début du message comme titre
#         title = request.message[:30] + "..." if len(request.message) > 30 else request.message
#         session = Session(title=title)
#         db.add(session)
#         await db.commit()
#         await db.refresh(session)

#     # 2. Sauvegarder le message utilisateur
#     user_msg = Message(
#         role="user", 
#         content=request.message, 
#         session_id=session.id
#     )
#     db.add(user_msg)
#     await db.commit()

#     # 3. Appel au microservice LLM-CHAT
#     # On présume que le microservice attend { "message": "...", "llm_id": ... }
#     async with httpx.AsyncClient() as client:
#         try:
#             # Appel vers le microservice (qui contient votre ancienne logique Ollama)
#             response = await client.post(
#                 f"{LLM_CHAT_URL}/generate", # Adaptez l'endpoint selon votre microservice
#                 json={"message": request.message, "llm_id": request.llm_id},
#                 timeout=60.0
#             )
#             response.raise_for_status()
#             llm_data = response.json() 
#             # llm_data devrait être: {"response": "...", "model": "..."}
            
#         except Exception as e:
#             return {"error": f"Microservice unavailable: {str(e)}"}

#     # 4. Sauvegarder la réponse de l'assistant
#     ai_msg = Message(
#         role="assistant",
#         content=llm_data.get("response", ""),
#         session_id=session.id,
#         llm_id=request.llm_id,
#         # Vous pouvez calculer le temps de réponse ici si besoin
#     )
#     db.add(ai_msg)
#     await db.commit()

#     return {
#         "response": ai_msg.content,
#         "session_id": session.id,
#         "llm_id": request.llm_id
#     }

@app.get("/api/sessions")
async def get_sessions(db: AsyncSession = Depends(get_session)):
    """Récupère l'historique pour le composant HistoryTab"""
    result = await db.execute(select(Session).order_by(Session.created_at.desc()))
    sessions = result.scalars().all()
    
    # Formatage pour correspondre à l'interface de votre Frontend
    sessions_data = []
    for s in sessions:
        # Compter les messages (optimisable avec une requête COUNT)
        # Ceci est une simplification
        msgs_result = await db.execute(select(Message).where(Message.session_id == s.id))
        msgs = msgs_result.scalars().all()
        
        preview = msgs[0].content if msgs else "Nouvelle conversation"
        
        sessions_data.append({
            "id": str(s.id),
            "title": s.title,
            "createdAt": s.created_at,
            "messageCount": len(msgs),
            "preview": preview
        })
        
    return {"sessions": sessions_data}

@app.delete("/api/sessions/{session_id}")
async def delete_session(session_id: int, db: AsyncSession = Depends(get_session)):
    session = await db.get(Session, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Avec SQLModel/SQLAlchemy, la suppression en cascade doit être gérée
    # Soit par la DB, soit manuellement ici si cascade n'est pas configuré
    await db.delete(session)
    await db.commit()
    return {"success": True}