import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env file from both project root and backend folder for maximum flexibility
root_env = Path(__file__).resolve().parent.parent.parent / '.env'
backend_env = Path(__file__).resolve().parent.parent / '.env'

if root_env.exists():
    load_dotenv(dotenv_path=root_env)
if backend_env.exists():
    load_dotenv(dotenv_path=backend_env)

BASE_DIR = Path(__file__).resolve().parent.parent


def resolve_database_uri():
    """Determines the active database URI without exposing or hardcoding credentials."""
    supabase_ref = os.getenv('SUPABASE_PROJECT_REF', 'zjuhiqsilczmgvpfgwfi')
    raw_db_url = os.getenv('DATABASE_URL', '').strip()

    # Ignore template placeholder values
    if raw_db_url and '[YOUR-PASSWORD]' not in raw_db_url and 'YOUR-PASSWORD' not in raw_db_url:
        if raw_db_url.startswith("postgres://"):
            raw_db_url = raw_db_url.replace("postgres://", "postgresql+psycopg2://", 1)
        elif raw_db_url.startswith("postgresql://") and not raw_db_url.startswith("postgresql+"):
            raw_db_url = raw_db_url.replace("postgresql://", "postgresql+psycopg2://", 1)

        if "postgres" in raw_db_url and "sslmode=" not in raw_db_url:
            separator = "&" if "?" in raw_db_url else "?"
            raw_db_url = f"{raw_db_url}{separator}sslmode=require"
        return raw_db_url

    # Check individual PostgreSQL / Supabase variables
    pg_user = os.getenv('POSTGRES_USER') or os.getenv('SUPABASE_DB_USER', f'postgres.{supabase_ref}')
    pg_password = os.getenv('POSTGRES_PASSWORD') or os.getenv('SUPABASE_DB_PASSWORD')
    pg_host = os.getenv('POSTGRES_HOST') or os.getenv('SUPABASE_DB_HOST')
    pg_port = os.getenv('POSTGRES_PORT') or os.getenv('SUPABASE_DB_PORT', '5432')
    pg_db = os.getenv('POSTGRES_DB') or os.getenv('SUPABASE_DB_NAME', 'postgres')

    if pg_password and pg_host:
        return f"postgresql+psycopg2://{pg_user}:{pg_password}@{pg_host}:{pg_port}/{pg_db}?sslmode=require"

    # Check explicit provider setting (defaults to sqlite for local dev)
    database_provider = os.getenv('DATABASE_PROVIDER', 'sqlite').strip().lower()
    if database_provider == 'mysql':
        mysql_user = os.getenv('MYSQL_USER', 'root')
        mysql_password = os.getenv('MYSQL_PASSWORD', 'root')
        mysql_host = os.getenv('MYSQL_HOST', 'localhost')
        mysql_port = os.getenv('MYSQL_PORT', '3306')
        mysql_db = os.getenv('MYSQL_DB', 'faculty_leave_db')
        return f"mysql+pymysql://{mysql_user}:{mysql_password}@{mysql_host}:{mysql_port}/{mysql_db}"

    local_sqlite_path = BASE_DIR / 'faculty_leave.db'
    return f"sqlite:///{local_sqlite_path}"


def build_engine_options(db_uri):
    """Builds SQLAlchemy engine options appropriate for the target database dialect."""
    if 'postgres' in db_uri:
        return {
            'pool_recycle': 300,
            'pool_pre_ping': True,
            'pool_size': 10,
            'max_overflow': 5,
            'connect_args': {
                'sslmode': 'require',
                'connect_timeout': 10
            }
        }
    if 'mysql' in db_uri:
        return {
            'pool_recycle': 280,
            'pool_pre_ping': True,
        }
    return {
        'connect_args': {'check_same_thread': False}
    }


class Config:
    """Application configuration with SQLite local development and optional MySQL / Supabase PostgreSQL."""
    SECRET_KEY = os.getenv('SECRET_KEY', 'faculty-leave-secret-jwt-key-2026-dev')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'jwt-super-secure-token-key-faculty-leave')
    JWT_EXPIRATION_HOURS = int(os.getenv('JWT_EXPIRATION_HOURS', '24'))

    SUPABASE_URL = os.getenv('SUPABASE_URL', 'https://zjuhiqsilczmgvpfgwfi.supabase.co')
    SUPABASE_PROJECT_REF = os.getenv('SUPABASE_PROJECT_REF', 'zjuhiqsilczmgvpfgwfi')

    DATABASE_URL = resolve_database_uri()
    SQLALCHEMY_DATABASE_URI = DATABASE_URL
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = build_engine_options(DATABASE_URL)

    # Uploads & Document Storage
    UPLOAD_FOLDER = os.getenv('UPLOAD_FOLDER', str(BASE_DIR / 'uploads'))
    MAX_CONTENT_LENGTH = int(os.getenv('MAX_CONTENT_LENGTH', 16 * 1024 * 1024))  # 16 MB max
    ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'}

    # Cloud Storage provider: 'local', 'aws_s3', 'azure_blob', 'gcp_storage'
    STORAGE_PROVIDER = os.getenv('STORAGE_PROVIDER', 'local')
    AWS_S3_BUCKET = os.getenv('AWS_S3_BUCKET', '')
    AZURE_STORAGE_CONTAINER = os.getenv('AZURE_STORAGE_CONTAINER', '')
    GCP_STORAGE_BUCKET = os.getenv('GCP_STORAGE_BUCKET', '')

    # CORS configuration
    CORS_ORIGINS = [o.strip() for o in os.getenv('CORS_ORIGINS', '*').split(',') if o.strip()]


class DevelopmentConfig(Config):
    DEBUG = True


class ProductionConfig(Config):
    DEBUG = False


class TestingConfig(Config):
    TESTING = True
    DEBUG = False
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'
    SQLALCHEMY_ENGINE_OPTIONS = {'connect_args': {'check_same_thread': False}}


config_by_name = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'testing': TestingConfig,
    'default': DevelopmentConfig
}
