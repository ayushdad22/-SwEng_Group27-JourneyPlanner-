from functools import lru_cache
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    # Settings Class

    Stores the settings for the backend loaded from key-value pairs from `./.env` by default

    This allows us to store secrets like our API keys without putting them on gitlab
    """

    TFI_GTFSR_SUBSCRIPTION_KEY: SecretStr
    TFI_GTFSR_URL: str

    model_config = SettingsConfigDict(env_file=".env")


@lru_cache
def get_settings() -> Settings:
    """
    # Settings Getter

    This function loads the `Settings` class once with the default configuration, and holds onto those values for later on.

    If you want to access the settings you should through this function as it is far cheaper
    """

    return Settings()
