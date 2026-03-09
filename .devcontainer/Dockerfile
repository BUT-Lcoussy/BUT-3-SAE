# See here for image contents: https://github.com/devcontainers/images/blob/main/src/base-debian/.devcontainer/Dockerfile

# [Choice] Debian version: trixie, bookworm, bullseye
ARG VARIANT="trixie"
FROM mcr.microsoft.com/devcontainers/base:${VARIANT}

# RUN apt-get update \
#      && apt-get install -y --no-install-recommends \
#           npm \
#           curl \
#           protobuf-compiler \
#      && rm -rf /var/lib/apt/lists/*

# ARG GO_VERSION=1.25.0
# RUN curl -L https://go.dev/dl/go${GO_VERSION}.linux-amd64.tar.gz | tar -C /usr/local -xz

# ENV PATH="/usr/local/go/bin:/home/vscode/go/bin:${PATH}"

# RUN mkdir -p /workspaces/BudgetBaseApp
# WORKDIR /workspaces/BudgetBaseApp

# USER vscode

# RUN go install -v golang.org/x/tools/gopls@latest
# RUN go install -v honnef.co/go/tools/cmd/staticcheck@latest
# RUN go install -v github.com/go-delve/delve/cmd/dlv@latest
# RUN go install -v google.golang.org/protobuf/cmd/protoc-gen-go@latest
# RUN go install -v google.golang.org/grpc/cmd/protoc-gen-go-grpc@latest

# Installation des dépendances système
# - python3 & pip : Base pour le backend
# - mariadb-client : Pour se connecter à la BDD depuis le terminal
# - libmariadb-dev & gcc : Nécessaires pour compiler certains drivers Python (mariadb, mysqlclient)
RUN apt-get update \
     && apt-get install -y --no-install-recommends \
          python3 \
          python3-pip \
          python3-venv \
          libmariadb-dev \
          gcc \
          pkg-config \
     && rm -rf /var/lib/apt/lists/*

RUN mkdir -p /workspaces/GoAvecPanacheApp
WORKDIR /workspaces/GoAvecPanacheApp

USER vscode

COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv
RUN curl -fsSL https://bun.sh/install | bash

ENV BUN_INSTALL="/home/vscode/.bun"
ENV PATH="${BUN_INSTALL}/bin:${PATH}"

# (Optionnel) Pré-installer les dépendances si les fichiers sont présents lors du build
# Cela permet d'avoir l'environnement prêt plus vite, mais le volume monté prendra le dessus au runtime.
# RUN cd api && uv sync
# RUN cd web && bun install



# # On part d'une image DevContainer Microsoft officielle (bien outillée)
# # On choisit Python comme base car c'est souvent plus complexe à configurer que Node/Bun
# FROM mcr.microsoft.com/devcontainers/python:1-3.11-bookworm

# # Éviter les warnings frontend pendant les installs
# ENV DEBIAN_FRONTEND=noninteractive

# # 1. Installation de Bun
# # Le script d'install officiel de Bun
# ENV BUN_INSTALL=/usr/local/bun
# ENV PATH=$BUN_INSTALL/bin:$PATH
# RUN curl -fsSL https://bun.sh/install | bash -s "bun-v1.2.4" --prefix /usr/local/bun \
#     && chmod -R a+rx /usr/local/bun

# # 2. Installation de dépendances système supplémentaires si besoin
# RUN apt-get update && apt-get install -y --no-install-recommends \
#     postgresql-client \
#     && rm -rf /var/lib/apt/lists/*

# # 3. Pré-configuration (Optionnel mais pratique)
# # On crée les dossiers pour éviter les problèmes de droits
# RUN mkdir -p /workspace/api /workspace/web && \
#     chown -R vscode:vscode /workspace

# # On repasse en utilisateur non-root (vscode) pour la suite
# USER vscode

# # Ici, on n'installe pas les libs du projet (npm install / pip install).
# # C'est "postCreateCommand" dans devcontainer.json qui s'en chargera
# # pour s'assurer que les dossier montés sont à jour.