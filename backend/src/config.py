from functools import lru_cache
import os
from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from dotenv import find_dotenv, load_dotenv


class Settings(BaseSettings):
    """
    # Settings Class

    Stores the settings for the backend loaded from key-value pairs from `./.env` by default

    This allows us to store secrets like our API keys without putting them on gitlab
    """

    model_config = SettingsConfigDict(case_sensitive=True)

    tfi_gtfsr_api_key: SecretStr
    tfi_gtfsr_url: str


@lru_cache
def get_settings() -> Settings:
    """
    # Settings Getter

    This function loads the `Settings` class once with the default configuration, and holds onto those values for later on.

    If you want to access the settings you should through this function as it is far cheaper
    """

    res = load_dotenv(find_dotenv(".env"))
    print("Env status: " + res.__str__())
    env = os.getenv("TFI_GTFSR_URL")
    print("ENV: " + env.__str__())

    return Settings()
