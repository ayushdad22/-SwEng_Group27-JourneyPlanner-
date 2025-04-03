from functools import lru_cache
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


@lru_cache
class Settings(BaseSettings):
    """
    # Settings Class

    Stores the settings for the backend loaded from key-value pairs from `./.env` by default.

    This allows us to store secrets like our API keys without putting them on gitlab.

    This is implemented as a Singleton so calling `Settings()` repeatedly is not expensive
    """

    # TFI Configuration
    TFI_GTFSR_SUBSCRIPTION_KEY: SecretStr
    TFI_GTFSR_URL: str

    # Special environment variable we will set through nix instead of .env
    FRONTEND_SITE_DIR: str

    GRAPHHOPPER_URL: str
    GRAPHHOPPER_KEY: str

    PLACES_KEY: str

    model_config = SettingsConfigDict(env_file=".env")
