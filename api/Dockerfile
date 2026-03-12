# FROM docker.io/python:3.11-slim

# WORKDIR /app

# RUN apt-get update && apt-get install -y --no-install-recommends \
#     gcc \
#     libpq-dev \
#     && rm -rf /var/lib/apt/lists/*

# COPY requirements.txt .
# RUN pip install --no-cache-dir -r requirements.txt

# COPY . .

# EXPOSE 6000

# CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "6000"]

FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
COPY schema.sql .

RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]