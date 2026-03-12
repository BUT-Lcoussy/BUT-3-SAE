from typing import Optional, List, Dict, Any
from datetime import datetime
from sqlmodel import Field, SQLModel, Relationship
from sqlalchemy import Text, Column, JSON

class Experimentation(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    titre: str = "Nouvelle expérimentation"
    texte_source: str = Field(default="", sa_type=Text) 
    nom_modele: str
    variantes: List["Variante"] = Relationship(back_populates="experimentation")

class Variante(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    nom_modele: str
    experimentation_id: Optional[int] = Field(default=None, foreign_key="experimentation.id")
    experimentation: Optional[Experimentation] = Relationship(back_populates="variantes")
    iterations: List["Iteration"] = Relationship(back_populates="variante")

class Iteration(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    nom: str
    temperature: float
    role: str = Field(sa_type=Text)
    cible: str = Field(sa_type=Text)
    tache: str = Field(sa_type=Text)
    contrainte: str = Field(sa_type=Text)
    format_sortie: str = Field(sa_type=Text)
    texte_source: str = Field(sa_type=Text)
    reponse: str = Field(default="", sa_type=Text)
    commentaire: Optional[str] = Field(default=None, sa_type=Text)
    retour_positif: Optional[bool] = Field(default=None)
    
    annotations: List[Dict[str, Any]] = Field(default=[], sa_column=Column(JSON))
    scores: Dict[str, Any] = Field(default={}, sa_column=Column(JSON))
    
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    response_time_ms: Optional[int] = None
    
    variante_id: Optional[int] = Field(default=None, foreign_key="variante.id")
    variante: Optional[Variante] = Relationship(back_populates="iterations")
    lock: bool = Field(default=False)

class SharedLink(SQLModel, table=True):
    __tablename__ = "shared_links"

    token: str = Field(primary_key=True, index=True, max_length=15)
    payload: Dict[str, Any] = Field(default={}, sa_column=Column(JSON))