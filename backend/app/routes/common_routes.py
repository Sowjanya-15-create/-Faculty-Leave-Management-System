import os
from flask import Blueprint, send_from_directory, current_app, jsonify
from werkzeug.utils import secure_filename
from ..models import db, Department, SystemSetting
from ..services.seed_service import seed_initial_database

common_bp = Blueprint('common', __name__, url_prefix='/api')


@common_bp.route('/health', methods=['GET'])
def health_check():
    """Cloud Health Check endpoint for ALB/App Service/Cloud Run probes."""
    db_status = "connected"
    try:
        db.session.execute(db.text("SELECT 1"))
    except Exception as e:
        db_status = f"error: {str(e)}"

    db_uri = current_app.config.get('SQLALCHEMY_DATABASE_URI', '')
    if 'postgres' in db_uri:
        db_engine = 'postgresql'
    elif 'mysql' in db_uri:
        db_engine = 'mysql'
    else:
        db_engine = 'sqlite'

    return jsonify({
        'status': 'healthy' if db_status == 'connected' else 'degraded',
        'database': db_status,
        'database_engine': db_engine,
        'cloud_storage': current_app.config.get('STORAGE_PROVIDER', 'local'),
        'service': 'Cloud-Based Faculty Leave Management System'
    }), 200


@common_bp.route('/departments', methods=['GET'])
def get_public_departments():
    """Returns department list for registration and public dropdowns."""
    depts = Department.query.order_by(Department.name.asc()).all()
    return jsonify({
        'success': True,
        'departments': [{'id': d.id, 'name': d.name, 'code': d.code} for d in depts]
    }), 200


@common_bp.route('/settings/public', methods=['GET'])
def get_public_settings():
    """Returns non-sensitive institutional settings for UI rules and branding."""
    keys = [
        'college_name',
        'academic_year',
        'document_mandatory_sick_days',
        'max_consecutive_leave_days'
    ]
    rows = SystemSetting.query.filter(SystemSetting.setting_key.in_(keys)).all()
    settings_dict = {r.setting_key: r.setting_value for r in rows}
    return jsonify({
        'success': True,
        'settings': {
            'college_name': settings_dict.get('college_name', 'National Institute of Technology & Science'),
            'academic_year': settings_dict.get('academic_year', '2026-2027'),
            'document_mandatory_sick_days': int(float(settings_dict.get('document_mandatory_sick_days', '3'))),
            'max_consecutive_leave_days': int(float(settings_dict.get('max_consecutive_leave_days', '15')))
        }
    }), 200


@common_bp.route('/documents/<path:filename>', methods=['GET'])
def view_document(filename):
    """Secure document download/preview endpoint with path traversal protection."""
    safe_name = secure_filename(os.path.basename(filename))
    if not safe_name:
        return jsonify({'success': False, 'message': 'Invalid document filename.'}), 400

    upload_folder = os.path.abspath(current_app.config.get('UPLOAD_FOLDER', ''))
    file_path = os.path.abspath(os.path.join(upload_folder, safe_name))
    if not file_path.startswith(upload_folder) or not os.path.exists(file_path):
        return jsonify({'success': False, 'message': 'Requested document not found.'}), 404

    return send_from_directory(upload_folder, safe_name, as_attachment=False)


@common_bp.route('/seed', methods=['POST', 'GET'])
def trigger_seed():
    """Utility endpoint to seed demo data only if no admin account exists."""
    try:
        seed_initial_database()
        return jsonify({'success': True, 'message': 'Demo data check completed.'}), 200
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500
