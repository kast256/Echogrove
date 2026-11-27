from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")

    database_url: str = "postgresql+asyncpg://echogrove:dev@localhost:5432/echogrove"
    upload_dir: str = "./media"
    platform_fee_bps: int = 500

settings = Settings()