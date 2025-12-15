# Utilisez une version stable récente (3.14 n'est pas encore standard/stable pour toutes les images)
FROM python:3.12-slim

WORKDIR /app

# Installation des dépendances système (souvent nécessaire pour psycopg2)
RUN apt-get update && apt-get install -y libpq-dev gcc && rm -rf /var/lib/apt/lists/*

# Copie des requirements et installation
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copie du code source
COPY . .

# Commande de démarrage
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]