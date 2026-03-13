# Démarrer un modèle sur morgoth avec le script vLLM

## Quick start

Sur morgoth, lancez le serveur vLLM avec :

```sh
uv run start_vllm.py --model mistralai/Ministral-3-14B-Instruct-2512 --max-model-len 2048
```
Choisir un modèle sur: 
https://huggingface.co/models


## Configuration

- **Port** : Le serveur démarre sur le **port 11434**
- **GPU** : Utilise la GPU physique 1 (visible comme cuda:0)
- **API** : Accessible sur `http://localhost:11434/v1` (compatibilité OpenAI)

## Options disponibles

```sh
./start_vllm.py --model <model> \
  [--max-model-len <int>]              # Longueur max du contexte
  [--dtype {auto|float16|bfloat16}]    # Type de données (défaut: auto)
  [--tensor-parallel-size <int>]       # Nombre de GPUs (défaut: 1)
```

## Vérification

Une fois démarré, vérifiez que le serveur est actif :

```bash
curl http://localhost:11434/v1/models
```

### Sur le réseaux 192
http://morgoth:11434/v1/models

## Pour arrêter le serveur, utilisez `stop_vllm.py`
```bash
uv run stop_vllm.py -m  mistralai_Ministral-3-14B-Instruct-2512
```
