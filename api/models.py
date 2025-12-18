from typing import Optional, List
from datetime import datetime
from sqlmodel import Field, SQLModel, Relationship

class Experimentation(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    nom_modele: str
    variantes: List["Variante"] = Relationship(back_populates="experimentation")

class Variante(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    nom_modele: str
    experimentation_id: Optional[int] = Field(default=None, foreign_key="experimentation.id")
    experimentation: Optional[Experimentation] = Relationship(back_populates="variantes")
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
    commentaire: Optional[str] = Field(default=None)
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    reponse: str = ""
    response_time_ms: Optional[int] = None
    variante_id: Optional[int] = Field(default=None, foreign_key="variante.id")
    variante: Optional[Variante] = Relationship(back_populates="versions")