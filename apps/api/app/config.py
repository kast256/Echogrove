from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")

    database_url: str = "postgresql+asyncpg://echogrove:dev@localhost:5432/echogrove"
    upload_dir: str = "media"
    platform_fee_bps: int = 500
    api_key: str = "CHANGE_ME"
    moderator_key: str = "CHANGE_ME_MODERATOR"
    jwt_secret: str = "CHANGE_ME_JWT"
    jwt_expire_minutes: int = 15
    platform_user_email: str = "platform@echogrove.local"
    max_upload_bytes: int = 104_857_600

settings = Settings()

UPLOAD_ROOT: Path = (Path(__file__).resolve().parent.parent / settings.upload_dir).resolve()
UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)
(UPLOAD_ROOT / "masters").mkdir(parents=True, exist_ok=True)