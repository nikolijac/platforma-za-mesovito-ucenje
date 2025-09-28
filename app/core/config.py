from pydantic import BaseModel
from pydantic_settings import BaseSettings, SettingsConfigDict


class OpenAISettings(BaseModel):
    ENDPOINT: str
    API_KEY: str
    API_VERSION: str
    MODEL_NAME: str
    TEMPERATURE: float

    class Config:
        env_prefix = "OPENAI__"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_ignore_empty=True,
        env_nested_delimiter="__",
    )
    API_V1_STR: str = "/api/v1"
    OPENAI: OpenAISettings
    PROJECT_NAME: str = "FastAPI e-learning platform"
    DATABASE_URL: str = "postgresql+psycopg2://postgres:password@localhost/elearning"
    FRONTEND_ORIGIN: str = "http://localhost:5173"
    JWT_SECRET: str = "change_me"
    JWT_EXPIRES_MIN: int = 120
    SECRET_KEY: str = "9f1c2d3e4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

settings = Settings()
