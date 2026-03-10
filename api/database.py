import os
from sqlmodel import SQLModel
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_async_engine(DATABASE_URL, connect_args={"server_settings": {"search_path": "sae, public"}}, echo=True, future=True)

async def init_db():
    # async with engine.begin() as conn:
    #     await conn.run_sync(SQLModel.metadata.create_all)
    async with engine.begin() as conn:
        try:
            with open("schema.sql", "r") as f:
                sql_script = f.read()
            statements = sql_script.split(';')
            for statement in statements:
                if statement.strip():
                    await conn.execute(text(statement))
            print("Base de données initialisée avec succès via schema.sql")
        except FileNotFoundError:
            print("Erreur : Le fichier schema.sql est introuvable.")
        except Exception as e:
            print(f"Erreur lors de l'initialisation SQL : {e}")
            
async def get_session() -> AsyncSession:
    async_session = sessionmaker(
        engine, class_=AsyncSession, expire_on_commit=False
    )
    async with async_session() as session:
        yield session