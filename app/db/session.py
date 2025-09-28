from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from typing import Generator

from app.core.config import settings


# Engine и SessionLocal
engine = create_engine(settings.DATABASE_URL, echo=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db() -> Generator:
    """
    Yields a new SQLAlchemy Session, and ensures it gets closed after use.
    """

    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
