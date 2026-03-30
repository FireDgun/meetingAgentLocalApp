from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://user:password@localhost:5432/meetingmind"
    REDIS_URL: str = "redis://localhost:6379/0"
    ANTHROPIC_API_KEY: str = ""
    OPENAI_API_KEY: str = ""
    GEMINI_API_KEY: str = ""
    GROW_API_KEY: str = ""
    GROW_WEBHOOK_SECRET: str = ""
    JWT_SECRET: str = "change-me"
    JWT_REFRESH_SECRET: str = "change-me-refresh"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    JWT_REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    HF_TOKEN: str = ""
    FRONTEND_URL: str = "http://localhost:5173"
    UPLOAD_DIR: str = "./uploads"
    LOG_LEVEL: str = "INFO"
    LOG_JSON: bool = False  # Set to True in production for structured JSON logs
    MAX_UPLOAD_SIZE_MB: int = 500
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = "noreply@meetingmind.app"
    # Set to "celery" to use Celery task queue, "background" for FastAPI BackgroundTasks
    TASK_BACKEND: str = "background"

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
