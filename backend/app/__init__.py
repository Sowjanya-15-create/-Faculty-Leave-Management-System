import os
from flask import Flask, jsonify
from flask_cors import CORS
from sqlalchemy import create_engine, text
from .models import db
try:
    from config.config import config_by_name, build_engine_options
except (ImportError, ValueError):
    from ..config.config import config_by_name, build_engine_options
from .services.seed_service import seed_initial_database


def create_app(config_name='default'):
    app = Flask(__name__)
    config_obj = config_by_name.get(config_name, config_by_name['default'])
    app.config.from_object(config_obj)

    # Configure CORS safely without violating wildcard/credentials spec
    cors_origins = app.config.get('CORS_ORIGINS', ['*'])
    if '*' in cors_origins:
        CORS(app, resources={r"/api/*": {"origins": "*"}})
    else:
        CORS(app, resources={r"/api/*": {"origins": cors_origins}}, supports_credentials=True)

    # Ensure uploads directory exists
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

    # Probe external database connectivity (Supabase PostgreSQL / MySQL) before initializing
    db_uri = app.config.get('SQLALCHEMY_DATABASE_URI', '')
    is_testing = app.config.get('TESTING', False)
    is_postgres = 'postgres' in db_uri
    is_mysql = 'mysql' in db_uri

    if not is_testing and (is_postgres or is_mysql):
        try:
            connect_args = {'connect_timeout': 5}
            if is_postgres:
                connect_args['sslmode'] = 'require'

            test_engine = create_engine(
                db_uri,
                pool_pre_ping=True,
                connect_args=connect_args
            )
            with test_engine.connect():
                pass
            driver_name = "Supabase PostgreSQL" if is_postgres else "MySQL"
            host_display = db_uri.split('@')[-1] if '@' in db_uri else db_uri
            print(f"[DATABASE] Connected successfully to {driver_name}: {host_display}")
        except Exception as e:
            local_sqlite_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'faculty_leave.db')
            driver_name = "Supabase PostgreSQL" if is_postgres else "MySQL"
            print(f"[DATABASE NOTICE] {driver_name} connection not established ({type(e).__name__}: {e}).")
            print(f"[DATABASE NOTICE] Preserving existing local SQLite database at: {local_sqlite_path}")
            fallback_uri = f"sqlite:///{local_sqlite_path}"
            app.config['SQLALCHEMY_DATABASE_URI'] = fallback_uri
            app.config['SQLALCHEMY_ENGINE_OPTIONS'] = build_engine_options(fallback_uri)
    elif not is_testing:
        print(f"[DATABASE] Using local SQLite database: {db_uri.replace('sqlite:///', '')}")

    db.init_app(app)
    with app.app_context():
        db.create_all()

        # Create or update faculty view in PostgreSQL if connected to Supabase
        current_uri = app.config.get('SQLALCHEMY_DATABASE_URI', '')
        if 'postgres' in current_uri:
            try:
                db.session.execute(text(
                    "CREATE OR REPLACE VIEW faculty AS SELECT id, name, email, department_id, phone, designation, account_status, created_at, updated_at FROM users WHERE role = 'faculty';"
                ))
                db.session.commit()
            except Exception:
                db.session.rollback()

        seed_initial_database()

    # Register Blueprints
    from .routes.auth_routes import auth_bp
    from .routes.faculty_routes import faculty_bp
    from .routes.hod_routes import hod_bp
    from .routes.admin_routes import admin_bp
    from .routes.common_routes import common_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(faculty_bp)
    app.register_blueprint(hod_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(common_bp)

    # Global Error Handlers
    @app.errorhandler(404)
    def resource_not_found(e):
        return jsonify({'success': False, 'message': 'API endpoint or resource not found.'}), 404

    @app.errorhandler(413)
    def request_entity_too_large(e):
        return jsonify({'success': False, 'message': 'File size exceeds institutional limit (16MB max).'}), 413

    @app.errorhandler(500)
    def internal_server_error(e):
        return jsonify({'success': False, 'message': 'Internal Server Error. Please contact administrator.'}), 500

    return app
