from typing import Optional, List
from datetime import datetime
from sqlmodel import Field, SQLModel, Relationship

class Session(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relation : Une session a plusieurs messages
    messages: List["Message"] = Relationship(back_populates="session")

class Message(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    role: str  # "user" ou "assistant"
    content: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    llm_id: Optional[int] = None
    response_time_ms: Optional[int] = None
    
    # Clé étrangère vers la session
    session_id: Optional[int] = Field(default=None, foreign_key="session.id")
    session: Optional[Session] = Relationship(back_populates="messages")