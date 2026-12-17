import os
import sys
from pathlib import Path
from dotenv import load_dotenv

# Load .env
root_env = Path(__file__).resolve().parent.parent / '.env'
backend_env = Path(__file__).resolve().parent / '.env'

if root_env.exists():
    load_dotenv(dotenv_path=root_env)
if backend_env.exists():
    load_dotenv(dotenv_path=backend_env)

def test_supabase_connection():
    print("=" * 65)
    print("  SUPABASE POSTGRESQL CONNECTIVITY TEST")
    print("  Project URL: https://zjuhiqsilczmgvpfgwfi.supabase.co")
    print("=" * 65)

    db_url = os.getenv('DATABASE_URL', '').strip()

    if not db_url:
        print("[STATUS] No DATABASE_URL found in .env.")
        print(" -> To connect to Supabase, add your connection string to .env:")
        print("    DATABASE_URL=postgresql+psycopg2://postgres.zjuhiqsilczmgvpfgwfi:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres?sslmode=require\n")
        print("[INFO] Application will continue using local SQLite database fallback.")
        return False

    if "[YOUR-PASSWORD]" in db_url or "YOUR-PASSWORD" in db_url:
        print("[WARNING] DATABASE_URL contains placeholder '[YOUR-PASSWORD]'.")
        print(" -> Replace '[YOUR-PASSWORD]' in your .env file with your actual Supabase database password.")
        print(" -> Application is currently using safe local SQLite fallback.\n")
        return False

    # Normalize url
    if db_url.startswith("postgres://"):
        db_url = db_url.replace("postgres://", "postgresql+psycopg2://", 1)
    elif db_url.startswith("postgresql://") and not db_url.startswith("postgresql+"):
        db_url = db_url.replace("postgresql://", "postgresql+psycopg2://", 1)

    if "sslmode=" not in db_url:
        sep = "&" if "?" in db_url else "?"
        db_url = f"{db_url}{sep}sslmode=require"

    print(f"[TESTING] Attempting connection to: {db_url.split('@')[-1] if '@' in db_url else 'PostgreSQL'}...")

    try:
        from sqlalchemy import create_engine, text
        engine = create_engine(
            db_url,
            pool_pre_ping=True,
            connect_args={'sslmode': 'require', 'connect_timeout': 10}
        )

        with engine.connect() as conn:
            result = conn.execute(text("SELECT version();")).fetchone()
            print("\n[SUCCESS] Connected to Supabase PostgreSQL!")
            print(f" -> PostgreSQL Version: {result[0]}")

            # Check existing tables
            tables_query = text("""
                SELECT table_name 
                FROM information_schema.tables 
                WHERE table_schema = 'public' 
                ORDER BY table_name;
            """)
            tables = [row[0] for row in conn.execute(tables_query).fetchall()]
            print(f" -> Tables in public schema: {', '.join(tables) if tables else 'None (ready for db.create_all())'}")

        return True

    except Exception as e:
        print(f"\n[ERROR] Connection failed: {type(e).__name__}: {e}")
        print("\nTroubleshooting Tips:")
        print("1. Verify your database password in the Supabase Dashboard.")
        print("2. Ensure your IP has network access to Supabase.")
        print("3. In Supabase Dashboard -> Project Settings -> Database, copy the Session Pooler (port 5432) string.")
        return False

if __name__ == '__main__':
    test_supabase_connection()
