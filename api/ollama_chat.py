import os
import json
import requests

# Configuration pour accéder à Ollama en local
# Par défaut utilise localhost:11434 (Ollama écoute souvent là en local)
OLLAMA_HOST = os.getenv("OLLAMA_HOST", "http://localhost:11434")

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
        url = f"{OLLAMA_HOST.rstrip('/')}/api/generate"
        payload = {"model": model, "prompt": prompt}
        headers = {"Content-Type": "application/json"}

        # Demande en mode streaming — Ollama renvoie souvent du NDJSON (une ligne JSON par fragment)
        r = requests.post(url, json=payload, headers=headers, stream=True, timeout=(10, None))
        r.raise_for_status()

        full_response = []

        # itérer sur les lignes retournées (chaque ligne est typiquement un JSON partiel)
        for raw in r.iter_lines(decode_unicode=True):
            if not raw:
                continue
            line = raw.strip()
            # Certaines lignes peuvent contenir plusieurs JSON concaténés — on tente de parser
            parts = [p for p in line.splitlines() if p.strip()]
            for part in parts:
                try:
                    obj = json.loads(part)
                except ValueError:
                    # si ce n'est pas du JSON, l'ignorer
                    continue

                # Si l'événement contient un fragment de réponse, l'ajouter
                if isinstance(obj, dict) and "response" in obj and obj.get("response") is not None:
                    # Le champ peut contenir des espaces de début
                    full_response.append(str(obj["response"]))

                # Optionnel: si l'événement indique la fin
                if isinstance(obj, dict) and obj.get("done"):
                    break

        result = "".join(full_response).strip()
        if result:
            return result

        # Si aucun fragment trouvé, retourner le corps entier en fallback
        try:
            # Re-prendre le contenu complet (non-stream) si possible
            r2 = requests.post(url, json=payload, headers=headers, timeout=30)
            r2.raise_for_status()
            try:
                data = r2.json()
                if isinstance(data, dict):
                    if "response" in data:
                        return data["response"]
                    if "output" in data:
                        return data["output"]
                    return json.dumps(data, ensure_ascii=False)
                return str(data)
            except ValueError:
                return r2.text or "Pas de réponse du modèle"
        except Exception:
            return "Pas de réponse du modèle"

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


