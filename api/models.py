from typing import Optional, List
from datetime import datetime
from sqlmodel import Field, SQLModel, Relationship

class Experimentation(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    nom_modele: str
    
    # Relation: Une expérimentation a plusieurs variantes
    variantes: List["Variante"] = Relationship(back_populates="experimentation")

class Variante(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    nom_modele: str
    
    # Clé étrangère vers Experimentation
    experimentation_id: Optional[int] = Field(default=None, foreign_key="experimentation.id")
    
    # Relation vers le parent (Experimentation)
    experimentation: Optional[Experimentation] = Relationship(back_populates="variantes")
    
    # Relation: Une variante a plusieurs versions
    versions: List["Version"] = Relationship(back_populates="variante")

class Version(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    nom: str  
    temperature: float
    role: str
    cible: str
    tache: str
    contrainte: str
    format_sortie: str
    texte_source: str
    retour_positif: Optional[bool] = Field(default=None)
    commentaire: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    reponse: str
    response_time_ms: Optional[int] = None
    
    # Clé étrangère vers Variante
    variante_id: Optional[int] = Field(default=None, foreign_key="variante.id")
    
    # Relation vers le parent (Variante)
    variante: Optional[Variante] = Relationship(back_populates="versions")