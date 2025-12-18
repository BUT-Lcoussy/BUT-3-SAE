import os
from sqlmodel import SQLModel, create_engine
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker

# URL de connexion (Clever Cloud fournit souvent une URL complète)
# Format: postgresql+asyncpg://user:password@host:port/dbname
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+asyncpg://ufph2aixm7qt75djtusr:3JtpwvUpYyXIP4yY3BTF@bgjlqswsaa9v2edal4ms-postgresql.services.clever-cloud.com:7944/bgjlqswsaa9v2edal4ms")
DB_SCHEMA = os.getenv("DB_SCHEMA", "sae")

SQLModel.metadata.schema = DB_SCHEMA

engine = create_async_engine(DATABASE_URL, echo=True, future=True)

async def init_db():
    async with engine.begin() as conn:
        await conn.execute(text(f"CREATE SCHEMA IF NOT EXISTS {DB_SCHEMA}"))
        await conn.run_sync(SQLModel.metadata.create_all)

async def get_session() -> AsyncSession:
    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )
    async with async_session() as session:
        yield session