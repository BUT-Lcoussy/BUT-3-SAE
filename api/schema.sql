CREATE TABLE IF NOT EXISTS experimentation (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titre TEXT NOT NULL DEFAULT 'Nouvelle expérimentation',
    texte_source TEXT DEFAULT '',
    nom_modele TEXT NOT NULL
) WITH SYSTEM VERSIONING;

CREATE TABLE IF NOT EXISTS variante (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom_modele TEXT NOT NULL,
    experimentation_id INT,
    CONSTRAINT fk_experimentation
        FOREIGN KEY(experimentation_id) 
        REFERENCES experimentation(id)
        ON DELETE CASCADE
) WITH SYSTEM VERSIONING;

CREATE TABLE IF NOT EXISTS iteration (
    id INT AUTO_INCREMENT PRIMARY KEY,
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
    retour_positif BOOLEAN,
    annotations JSON DEFAULT '[]',
    scores JSON DEFAULT '{}',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    response_time_ms INT,
    variante_id INT,
    CONSTRAINT fk_variante
        FOREIGN KEY(variante_id) 
        REFERENCES variante(id)
        ON DELETE CASCADE
) WITH SYSTEM VERSIONING;