import ollama
import os

# Configuration pour accéder à Ollama en local depuis Docker
# Utilise host.docker.internal sur macOS/Windows, ou localhost sur Linux
OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://host.docker.internal:11434")

def chat_with_ollama(prompt: str, model: str = "llama2") -> str:
    """
    Envoie un prompt à Ollama et retourne la réponse.
    
    Args:
        prompt: Le message à envoyer
        model: Le modèle Ollama à utiliser (défaut: llama2)
    
    Returns:
        La réponse du modèle
    """
    try:
        # Créer un client Ollama pointant vers l'instance locale
        client = ollama.Client(host=OLLAMA_HOST)
        
        response = client.generate(
            model=model,
            prompt=prompt,
            stream=False
        )
        
        return response.get("response", "Pas de réponse du modèle")
    
    except Exception as e:
        print(f"Erreur Ollama: {e}")
        return f"Erreur: {str(e)}"


def chat_with_multiple_llms(prompt: str) -> dict:
    """
    Envoie un prompt à plusieurs LLMs Ollama et retourne les réponses.
    
    Args:
        prompt: Le message à envoyer
    
    Returns:
        Dictionnaire avec les réponses de chaque modèle
    """
    models = ["llama2", "mistral", "neural-chat", "dolphin-mixtral"]
    responses = {}
    
    for model in models:
        try:
            responses[model] = chat_with_ollama(prompt, model)
        except Exception as e:
            responses[model] = f"Erreur: {str(e)}"
    
    return responses


