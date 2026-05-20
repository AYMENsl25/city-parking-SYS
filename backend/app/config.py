from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str
    jwt_secret: str = "super-secret-cityparking-key-change-in-production"
    jwt_expire_minutes: int = 1440 # 24 hours

    class Config:
        env_file = ".env"

settings = Settings()
