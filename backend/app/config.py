from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    mongo_url: str = 'mongodb://canary:canarypass@localhost:27017/canary_guardian?authSource=admin'
    mongo_db: str = 'canary_guardian'
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "deepseek-v4-flash:cloud"
    ollama_api_key: str | None = None
    cors_origins: str = '*'
    secret_key: str = 'dev-secret'

    model_config = {'env_file': '.env', 'env_file_encoding': 'utf-8', 'extra': 'ignore'}

settings = Settings()
