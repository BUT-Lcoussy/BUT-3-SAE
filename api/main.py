from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from contextlib import asynccontextmanager
from sqlmodel import select
from sqlalchemy.orm import selectinload
from fastapi.responses import StreamingResponse
import httpx
import os
import time
import logging
from typing import Optional, List, Dict, Any
from datetime import datetime

from database import init_db, get_session
from models import Experimentation, Variante, Iteration, SharedLink
from pydantic import BaseModel
import uuid

# Configuration
LLM_CHAT_URL = os.getenv("LLM_CHAT_URL", "http://localhost:6000")
WEBAPP_FRONT_URL = os.getenv("WEBAPP_FRONT_URL", "http://localhost:3000")
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# En-têtes à ne pas transférer
HOP_BY_HOP_HEADERS = {
    "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
    "te", "trailer", "transfer-encoding", "upgrade", "host", "content-length", "content-encoding"
}

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield

app = FastAPI(lifespan=lifespan)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://ns-sae-n1-webapp-front.labs.iut-larochelle.fr",
        "http://localhost:3000",
        "https://ns-sae-n1-webapp-back.labs.iut-larochelle.fr",
        "http://localhost:6000",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class IterationRead(BaseModel):
    id: int
    nom: str
    temperature: float
    role: str
    cible: str
    tache: str
    contrainte: str
    format_sortie: str
    texte_source: str
    reponse: str
    commentaire: Optional[str] = None
    retour_positif: Optional[bool] = None
    annotations: List[Dict[str, Any]] = []
    scores: Dict[str, Any] = {}
    timestamp: datetime
    response_time_ms: Optional[int] = None
    lock: bool = False

class VarianteRead(BaseModel):
    id: int
    nom_modele: str
    iterations: List[IterationRead] = []

class ExperimentationRead(BaseModel):
    id: int
    titre: str
    texte_source: str
    nom_modele: str
    variantes: List[VarianteRead] = []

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
    max_iter: int = 1 
    experimentation_id: int | None = None
    variante_id: int | None = None
    iteration_name: str = "Draft"

class ShareRequest(BaseModel):
    variante_data: Dict[str, Any]

class FeedbackUpdate(BaseModel):
    nom: str | None = None
    retour_positif: bool | None = None
    commentaire: str | None = None
    annotations: List[Dict[str, Any]] | None = None
    scores: Dict[str, Any] | None = None
    lock: bool | None = None
    
# DTOs CRUD
class ExperimentationCreate(BaseModel):
    titre: str = "Nouvelle expérimentation"
    nom_modele: str = ""
    texte_source: str = ""

class ExperimentationUpdate(BaseModel):
    titre: str | None = None
    texte_source: str | None = None
    nom_modele: str | None = None

class VarianteCreate(BaseModel):
    experimentation_id: int
    nom_modele: str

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
@app.post("/api/chat/{model_name:path}")
async def generate_and_save(
    model_name: str, 
    request: GenerateRequest, 
    db: AsyncSession = Depends(get_session)
):
    """
    Intermédiaire : WebApp -> DB -> LLM-Chat
    """
    start_time = time.time()
    
    # 1. Gestion de la hiérarchie DB (Experimentation -> Variante)
    exp = None
    if request.experimentation_id:
        exp = await db.get(Experimentation, request.experimentation_id)
    
    if not exp:
        exp = Experimentation(nom_modele=model_name)
        db.add(exp)
        await db.commit()
        await db.refresh(exp)

    variante = None
    if request.variante_id:
        variante = await db.get(Variante, request.variante_id)
        
    if not variante:
        variante = Variante(
            nom_modele=model_name, 
            experimentation_id=exp.id
        )
        db.add(variante)
        await db.commit()
        await db.refresh(variante)

    # 2. Construction du payload pour le LLM
    full_prompt = build_prompt_string(request)
    
    # Payload aligné sur ChatRequest de llm-chat
    llm_payload = {
        "message": full_prompt,
        "temperature": request.temperature,
        "max_iter": request.max_iter 
    }

    # 3. Appel au microservice LLM
    # On utilise httpx pour taper sur la route /chat/{model} du microservice
    target_url = f"{LLM_CHAT_URL}/chat/{model_name}"
    
    ai_response_content = ""
    error_msg = None
    
    async with httpx.AsyncClient() as client:
        try:
            # Appel POST synchrone (attente de la réponse complète)
            resp = await client.post(
                target_url,
                json=llm_payload,
                timeout=120.0
            )
            
            # Gestion fine des erreurs HTTP
            if resp.status_code != 200:
                error_msg = f"Erreur LLM ({resp.status_code}): {resp.text}"
                logger.error(error_msg)
            else:
                data = resp.json()
                ai_response_content = data.get("response", "")
                
        except Exception as e:
            logger.error(f"Erreur connexion LLM: {e}")
            error_msg = str(e)
            ai_response_content = "Erreur technique lors de la génération."

    duration_ms = int((time.time() - start_time) * 1000)

    # 4. Sauvegarde de l'Iteration (Résultat)
    iteration = Iteration(
        nom=request.iteration_name,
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
    
    db.add(iteration)
    await db.commit()
    await db.refresh(iteration)

    return {
        "response": ai_response_content,
        "experimentation_id": exp.id,
        "variante_id": variante.id,
        "iteration_id": iteration.id,
        "error": error_msg
    }

# --- Route Proxy Générique (pour getmodels, etc.) ---
# Cette route ne touche pas à la BDD, elle sert de passe-plat
from fastapi.responses import StreamingResponse

@app.api_route("/api/llmchat/{path:path}", methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"])
async def generic_proxy(path: str, request: Request):
    """
    Proxy générique pour les autres routes (ex: getmodels)
    Usage front: /api/llmchat/getmodels -> LLM_CHAT_URL/getmodels
    """
    url = f"{LLM_CHAT_URL}/{path}"
    if request.url.query:
        url += f"?{request.url.query}"

    proxy_headers = filter_headers(dict(request.headers))

    async with httpx.AsyncClient() as client:
        body = await request.body()
        
        req = client.build_request(
            request.method,
            url,
            headers=proxy_headers,
            content=body,
        )

        r = await client.send(req, stream=True)

        return StreamingResponse(
            r.aiter_bytes(),
            status_code=r.status_code,
            headers=filter_headers(dict(r.headers)),
        )

# --- Routes CRUD (Optionnelles pour l'affichage) ---
@app.get("/api/experimentations", response_model=List[ExperimentationRead])
async def get_all_experimentations(db: AsyncSession = Depends(get_session)):
    query = (
        select(Experimentation)
        .options(
            selectinload(Experimentation.variantes).selectinload(Variante.iterations)
        )
        .order_by(Experimentation.id)
    )
    result = await db.execute(query)
    return result.scalars().all()

@app.post("/api/experimentations", response_model=ExperimentationRead)
async def create_experimentation(exp_in: ExperimentationCreate, db: AsyncSession = Depends(get_session)):
    exp = Experimentation(
        titre=exp_in.titre,
        nom_modele=exp_in.nom_modele,
        texte_source=exp_in.texte_source
    )
    db.add(exp)
    await db.commit()
    await db.refresh(exp)
    
    return exp

@app.patch("/api/experimentations/{exp_id}")
async def update_experimentation(exp_id: int, update_data: ExperimentationUpdate, db: AsyncSession = Depends(get_session)):
    exp = await db.get(Experimentation, exp_id)
    if not exp:
        raise HTTPException(status_code=404, detail="Expérimentation non trouvée")
    
    data = update_data.dict(exclude_unset=True)
    for key, value in data.items():
        setattr(exp, key, value)
        
    db.add(exp)
    await db.commit()
    await db.refresh(exp)
    return exp

@app.delete("/api/experimentations/{exp_id}")
async def delete_experimentation(exp_id: int, db: AsyncSession = Depends(get_session)):
    exp = await db.get(Experimentation, exp_id)
    if not exp:
        raise HTTPException(status_code=404, detail="Non trouvée")
    await db.delete(exp)
    await db.commit()
    return {"success": True}

# --- Routes CRUD Variante ---

@app.post("/api/variantes")
async def create_variante(var_in: VarianteCreate, db: AsyncSession = Depends(get_session)):
    var = Variante(nom_modele=var_in.nom_modele, experimentation_id=var_in.experimentation_id)
    db.add(var)
    await db.commit()
    await db.refresh(var)
    return var

@app.delete("/api/variantes/{var_id}")
async def delete_variante(var_id: int, db: AsyncSession = Depends(get_session)):
    var = await db.get(Variante, var_id)
    if not var:
        raise HTTPException(status_code=404, detail="Non trouvée")
    await db.delete(var)
    await db.commit()
    return {"success": True}



# --- Route Patch Iteration (Feedback) ---
@app.patch("/api/iterations/{iteration_id}")
async def update_iteration_feedback(iteration_id: int, feedback: FeedbackUpdate, db: AsyncSession = Depends(get_session)):
    iteration = await db.get(Iteration, iteration_id)
    if not iteration:
        raise HTTPException(status_code=404, detail="Iteration introuvable")

    if feedback.nom is not None:
        iteration.nom = feedback.nom
    if feedback.retour_positif is not None:
        iteration.retour_positif = feedback.retour_positif
    if feedback.commentaire is not None:
        iteration.commentaire = feedback.commentaire
    if feedback.annotations is not None:
        iteration.annotations = feedback.annotations
    if feedback.scores is not None:
        iteration.scores = feedback.scores
    if feedback.lock is not None:
        iteration.lock = feedback.lock
        
    db.add(iteration)
    await db.commit()
    return {"success": True}


@app.post("/api/share")
async def create_shared_link(req: ShareRequest, db: AsyncSession = Depends(get_session)):
    # 1. Génère un token
    token = str(uuid.uuid4())[:8] 
    
    # 2. Crée l'objet SQLModel
    new_link = SharedLink(
        token=token,
        payload=req.variante_data
    )
    
    # 3. Sauvegarde en base (exactement comme ton create_variante)
    db.add(new_link)
    await db.commit()
    await db.refresh(new_link)
        
    return {"url": f"{WEBAPP_FRONT_URL}/?t={new_link.token}"}


@app.get("/api/shared/{token}")
async def get_shared_link(token: str, db: AsyncSession = Depends(get_session)):
    # Recherche avec SQLModel
    statement = select(SharedLink).where(SharedLink.token == token)
    result = await db.execute(statement)
    shared_link = result.scalar_one_or_none()
    
    if not shared_link:
        raise HTTPException(status_code=404, detail="Lien invalide ou expiré.")
        
    return shared_link.payload