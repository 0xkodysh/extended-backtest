"""
Application configuration - consolidated from multiple config files.
"""

from pydantic import Field
from pydantic_settings import BaseSettings


class DatabaseSettings(BaseSettings):
    """Database configuration."""

    url: str = Field(default="postgresql://postgres:password@localhost:5432/ex10_simulator", description="Database URL")
    host: str = Field(default="localhost", description="Database host")
    port: int = Field(default=5432, description="Database port")
    name: str = Field(default="ex10_simulator", description="Database name")
    user: str = Field(default="postgres", description="Database user")
    password: str = Field(default="password", description="Database password")

    class Config:
        env_prefix = "DATABASE_"


class X10Settings(BaseSettings):
    """X10 API configuration."""

    api_key: str | None = Field(default=None, description="X10 API key")
    api_secret: str | None = Field(default=None, description="X10 API secret")
    base_url: str = Field(default="https://api.x10.exchange", description="X10 API base URL")


class ComputeSettings(BaseSettings):
    """Compute service configuration."""

    service_url: str = Field(
        default="http://localhost:4002", description="Compute service URL", alias="COMPUTE_URL"
    )
    # Unlimited timeout for long-running operations (e.g., optimization)
    timeout: int = Field(default=0, description="Request timeout in seconds (0 = unlimited)")
    # Connection pool settings for maximum persistence
    max_connections: int = Field(default=100, description="Maximum total connections")
    max_keepalive_connections: int = Field(default=50, description="Maximum keep-alive connections")
    keepalive_expiry: int = Field(default=0, description="Keep-alive expiry in seconds (0 = unlimited)")
    # Retry settings for connection stability
    max_retries: int = Field(default=0, description="Maximum retry attempts (0 = no retries)")
    retry_backoff_factor: float = Field(default=1.0, description="Retry backoff factor")

    class Config:
        env_prefix = ""


class AppSettings(BaseSettings):
    """Main application settings."""

    debug: bool = Field(default=False, description="Debug mode")
    host: str = Field(default="0.0.0.0", description="API Gateway host", alias="API_GATEWAY_HOST")
    port: int = Field(default=4001, description="API Gateway port", alias="API_GATEWAY_PORT")
    workers: int = Field(default=1, description="Number of workers")
    reload: bool = Field(default=False, description="Auto reload")

    # Sub-configurations
    database: DatabaseSettings = Field(default_factory=DatabaseSettings)
    x10: X10Settings = Field(default_factory=X10Settings)
    compute: ComputeSettings = Field(default_factory=ComputeSettings)

    class Config:
        env_file = ".env"
        env_nested_delimiter = "__"


# Global settings instance
settings = AppSettings()
