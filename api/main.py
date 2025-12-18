# from fastapi import FastAPI, Depends, HTTPException
# from fastapi.middleware.cors import CORSMiddleware
# from sqlmodel import select
# from sqlalchemy.ext.asyncio import AsyncSession
# from contextlib import asynccontextmanager
# import httpx
# import os

# from database import init_db, get_session
# from models import Session, Message
# from pydantic import BaseModel

# # URL du microservice (nom du service dans docker-compose)
# LLM_CHAT_URL = os.getenv("LLM_CHAT_URL", "http://llm-chat:8001")

# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     await init_db()
#     yield

# app = FastAPI(lifespan=lifespan)

# # CORS (identique à votre ancienne config)
# app.add_middleware(
#     CORSMiddleware,
#     allow_origins=["*"],
#     allow_credentials=True,
#     allow_methods=["*"],
#     allow_headers=["*"],
# )

# # DTO pour la réception de requête (reprend votre structure actuelle)
# class ChatRequest(BaseModel):
#     message: str
#     llm_id: int = 1
#     session_id: int | None = None # Optionnel: pour continuer une conversation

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

# # @app.get("/api/sessions")
# # async def get_sessions(db: AsyncSession = Depends(get_session)):
# #     """Récupère l'historique pour le composant HistoryTab"""
# #     result = await db.execute(select(Session).order_by(Session.created_at.desc()))
# #     sessions = result.scalars().all()
    
# #     # Formatage pour correspondre à l'interface de votre Frontend
# #     sessions_data = []
# #     for s in sessions:
# #         # Compter les messages (optimisable avec une requête COUNT)
# #         # Ceci est une simplification
# #         msgs_result = await db.execute(select(Message).where(Message.session_id == s.id))
# #         msgs = msgs_result.scalars().all()
        
# #         preview = msgs[0].content if msgs else "Nouvelle conversation"
        
# #         sessions_data.append({
# #             "id": str(s.id),
# #             "title": s.title,
# #             "createdAt": s.created_at,
# #             "messageCount": len(msgs),
# #             "preview": preview
# #         })
        
# #     return {"sessions": sessions_data}

# # @app.delete("/api/sessions/{session_id}")
# # async def delete_session(session_id: int, db: AsyncSession = Depends(get_session)):
# #     session = await db.get(Session, session_id)
# #     if not session:
# #         raise HTTPException(status_code=404, detail="Session not found")
    
# #     # Avec SQLModel/SQLAlchemy, la suppression en cascade doit être gérée
# #     # Soit par la DB, soit manuellement ici si cascade n'est pas configuré
# #     await db.delete(session)
# #     await db.commit()
# #     return {"success": True}


from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from contextlib import asynccontextmanager
from sqlmodel import select
import httpx
import os
import time
import logging

# Imports DB et Modèles
from database import init_db, get_session
from models import Experimentation, Variante, Version
from pydantic import BaseModel

# Configuration
LLM_CHAT_URL = os.getenv("LLM_CHAT_URL", "http://localhost:8000")
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# En-têtes à ne pas transférer
HOP_BY_HOP_HEADERS = {
    "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
    "te", "trailer", "transfer-encoding", "upgrade", "host"
}

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield

app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- DTOs ---
# Ce modèle correspond aux champs envoyés par le frontend pour une génération
class GenerateRequest(BaseModel):
    # Champs du prompt
    role: str = ""
    cible: str = ""
    tache: str = ""
    contrainte: str = ""
    format_sortie: str = ""
    texte_source: str = ""
    temperature: float = 0.7
    
    # Context (facultatif, pour lier à l'existant)
    experimentation_id: int | None = None
    variante_id: int | None = None
    version_name: str = "Draft"

# --- Helpers ---
def build_prompt_string(req: GenerateRequest) -> str:
    """Reconstruit le prompt complet à partir des morceaux pour l'envoyer au LLM"""
    parts = []
    if req.role: parts.append(f"Rôle : {req.role}")
    if req.cible: parts.append(f"Cible : {req.cible}")
    if req.texte_source: parts.append(f"Contexte : {req.texte_source}")
    if req.tache: parts.append(f"Tâche : {req.tache}")
    if req.contrainte: parts.append(f"Contraintes : {req.contrainte}")
    if req.format_sortie: parts.append(f"Format : {req.format_sortie}")
    return "\n\n".join(parts)

def filter_headers(headers):
    return {k: v for k, v in headers.items() if k.lower() not in HOP_BY_HOP_HEADERS}

# --- Route Principale de Génération (Sauvegarde en BD) ---
@app.post("/api/chat/{model_name}")
async def generate_and_save(
    model_name: str, 
    request: GenerateRequest, 
    db: AsyncSession = Depends(get_session)
):
    """
    1. Crée/Récupère Experimentation & Variante
    2. Construit le prompt
    3. Appelle le LLM (proxy)
    4. Sauvegarde la Version avec la réponse
    """
    start_time = time.time()
    
    # 1. Gestion de la hiérarchie DB (Experimentation -> Variante)
    
    # Gestion Experimentation
    exp = None
    if request.experimentation_id:
        exp = await db.get(Experimentation, request.experimentation_id)
    
    if not exp:
        # Création d'une nouvelle expérimentation si pas d'ID ou ID introuvable
        exp = Experimentation(nom_modele=model_name)
        db.add(exp)
        await db.commit()
        await db.refresh(exp)

    # Gestion Variante
    variante = None
    if request.variante_id:
        variante = await db.get(Variante, request.variante_id)
        
    if not variante:
        # Création d'une nouvelle variante liée à l'expérimentation
        variante = Variante(
            nom_modele=model_name, 
            experimentation_id=exp.id
        )
        db.add(variante)
        await db.commit()
        await db.refresh(variante)

    # 2. Construction du payload pour le LLM
    full_prompt = build_prompt_string(request)
    
    # Payload attendu par le microservice LLM (structure présumée)
    llm_payload = {
        "message": full_prompt,
        "temperature": request.temperature,
        "max_iter": 1 # Valeur par défaut ou à ajouter au DTO si nécessaire
    }

    # 3. Appel au microservice LLM
    target_url = f"{LLM_CHAT_URL}/chat/{model_name}"
    
    ai_response_content = ""
    error_msg = None
    
    async with httpx.AsyncClient() as client:
        try:
            # On appelle le service LLM
            # Note: Si tu veux du streaming vers le front ET sauvegarder en base, 
            # c'est plus complexe. Ici on attend la réponse complète (non-streamée pour la sauvegarde).
            resp = await client.post(
                target_url,
                json=llm_payload,
                timeout=120.0
            )
            resp.raise_for_status()
            data = resp.json()
            ai_response_content = data.get("response", "")
            
        except Exception as e:
            logger.error(f"Erreur LLM: {e}")
            error_msg = str(e)
            ai_response_content = "Erreur lors de la génération."

    # Calcul du temps de réponse
    duration_ms = int((time.time() - start_time) * 1000)

    # 4. Sauvegarde de la Version (Résultat)
    version = Version(
        nom=request.version_name,
        temperature=request.temperature,
        role=request.role,
        cible=request.cible,
        tache=request.tache,
        contrainte=request.contrainte,
        format_sortie=request.format_sortie,
        texte_source=request.texte_source,
        reponse=ai_response_content,
        response_time_ms=duration_ms,
        variante_id=variante.id,
        commentaire=error_msg if error_msg else None
    )
    
    db.add(version)
    await db.commit()
    await db.refresh(version)

    # Retourne la réponse au frontend + les IDs créés
    return {
        "response": ai_response_content,
        "experimentation_id": exp.id,
        "variante_id": variante.id,
        "version_id": version.id,
        "error": error_msg
    }

# --- Route Proxy Générique (pour getmodels, etc.) ---
# Cette route ne touche pas à la BDD, elle sert de passe-plat
from fastapi.responses import StreamingResponse

@app.api_route("/api/llmchat/{path:path}", methods=["GET","POST","PUT","DELETE","OPTIONS"])
async def generic_proxy(path: str, request: Request):

    url = f"{LLM_CHAT_URL}/{path}"
    if request.url.query:
        url += f"?{request.url.query}"

    proxy_headers = filter_headers(dict(request.headers))

    async with httpx.AsyncClient() as client:
        if request.method in ("POST", "PUT", "PATCH"):
            body = await request.body()
            req = client.build_request(
                request.method,
                url,
                headers=proxy_headers,
                content=body,
            )
        else:
            req = client.build_request(
                request.method,
                url,
                headers=proxy_headers,
            )

        r = await client.send(req, stream=True)

        return StreamingResponse(
            r.aiter_bytes(),
            status_code=r.status_code,
            headers=filter_headers(dict(r.headers)),
        )

# --- Routes CRUD (Optionnelles pour l'affichage) ---
@app.get("/api/experimentations")
async def get_experimentations(db: AsyncSession = Depends(get_session)):
    result = await db.execute(select(Experimentation))
    return result.scalars().all()