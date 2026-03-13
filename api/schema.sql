-- DROP TABLE IF EXISTS sae.shared_links CASCADE;
-- DROP TABLE IF EXISTS sae.iteration CASCADE;
-- DROP TABLE IF EXISTS sae.variante CASCADE;
-- DROP TABLE IF EXISTS sae.experimentation CASCADE;

CREATE SCHEMA IF NOT EXISTS sae;
SET search_path TO sae;

CREATE TABLE IF NOT EXISTS experimentation (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titre TEXT NOT NULL DEFAULT 'Nouvelle expérimentation',
    texte_source TEXT DEFAULT '',
    nom_modele TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS variante (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom_modele TEXT NOT NULL,
    experimentation_id INT,
    CONSTRAINT fk_experimentation
        FOREIGN KEY(experimentation_id) 
        REFERENCES experimentation(id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS iteration (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom TEXT NOT NULL,
    temperature FLOAT NOT NULL,
    role TEXT,
    cible TEXT,
    tache TEXT,
    contrainte TEXT,
    format_sortie TEXT,
    texte_source TEXT,
    reponse TEXT DEFAULT '',
    commentaire TEXT,
    retour_positif BOOLEAN DEFAULT NULL,
    annotations JSON DEFAULT '[]',
    scores JSON DEFAULT '{}',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    response_time_ms INT,
    variante_id INT,
    lock BOOLEAN DEFAULT False,
    CONSTRAINT fk_variante
        FOREIGN KEY(variante_id) 
        REFERENCES variante(id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS shared_links (
    token VARCHAR(15) PRIMARY KEY,
    payload JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
