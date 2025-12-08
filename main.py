from typing import Union
from pydantic import BaseModel
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.ollama_chat import chat_with_ollama

app = FastAPI()


origins = [
    "http://localhost",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Replace with origins to only allow those listed above
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str
    llm_id: int = 1


@app.get("/")
def read_root():
    return {"Hello": "World"}


@app.post("/api/chat")
def read_chat(request: ChatRequest):
    """
    Endpoint de chat qui envoie le message au LLM spécifié.
    """
    models = {
        1: "mistral:7b",
        2: "mistral", 
        3: "neural-chat",
        4: "dolphin-mixtral"
    }
    
    model = models.get(request.llm_id, "mistral:7b")
    
    try:
        response = chat_with_ollama(request.message, model)
        return {
            "response": response,
            "model": model,
            "llm_id": request.llm_id
        }
    except Exception as e:
        return {
            "response": f"Erreur: {str(e)}",
            "model": model,
            "error": True
        }


@app.get("/api/sessions")
def get_sessions():
    """Endpoint pour récupérer les sessions de chat."""
    return {"sessions": []}


@app.delete("/api/sessions/{session_id}")
def delete_session(session_id: str):
    """Endpoint pour supprimer une session."""
    return {
        "success": True,
        "message": f"Session {session_id} supprimée"
    }
