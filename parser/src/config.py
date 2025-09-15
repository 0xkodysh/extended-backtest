"""
Parser Service Configuration
"""

import os
from pydantic import BaseModel
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Server settings
    host: str = "0.0.0.0"
    port: int = 4003
    debug: bool = False
    reload: bool = False
    log_level: str = "INFO"
    
    # Database
    database_url: str
    
    x10_base_url: str = "https://api.x10.exchange"

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()