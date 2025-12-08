# Readme du test de Maxime

## Install Ollama + models

```bash
curl -fsSL https://ollama.com/install.sh | sh

# ollama pull hf.co/CompendiumLabs/bge-base-en-v1.5-gguf # Embedings
ollama pull mistral:7b
ollama pull llama2:7b
ollama pull olmo2:7b
```

## Instal UV + libs

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
uv sync
```

## Using

```bash
docker compose up -d
```
