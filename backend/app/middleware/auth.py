import jwt
from functools import wraps
from datetime import datetime, timedelta, timezone
from flask import request, jsonify, current_app
from ..models import db, User

def generate_token(user):
    """Generates a secure JWT token for authenticated users."""
    payload = {
        'user_id': user.id,
        'email': user.email,
        'role': user.role,
        'department_id': user.department_id,
        'name': user.name,
        'exp': datetime.now(timezone.utc) + timedelta(hours=current_app.config.get('JWT_EXPIRATION_HOURS', 24)),
        'iat': datetime.now(timezone.utc)
    }
    secret_key = current_app.config.get('JWT_SECRET_KEY') or current_app.config.get('SECRET_KEY')
    return jwt.encode(payload, secret_key, algorithm='HS256')


def token_required(f):
    """Middleware decorator to validate JWT token in HTTP request headers."""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get('Authorization')

        if auth_header:
            parts = auth_header.split()
            if len(parts) == 2 and parts[0].lower() == 'bearer':
                token = parts[1]
            elif len(parts) == 1:
                token = parts[0]

        if not token:
            return jsonify({
                'success': False,
                'message': 'Authentication token is missing. Please log in.'
            }), 401

        try:
            secret_key = current_app.config.get('JWT_SECRET_KEY') or current_app.config.get('SECRET_KEY')
            data = jwt.decode(token, secret_key, algorithms=['HS256'])
            current_user = db.session.get(User, data['user_id'])
            
            if not current_user:
                return jsonify({'success': False, 'message': 'User associated with this token not found.'}), 401
            
            if current_user.account_status != 'active':
                return jsonify({'success': False, 'message': 'Your account is deactivated. Contact the administrator.'}), 403

        except jwt.ExpiredSignatureError:
            return jsonify({'success': False, 'message': 'Session token has expired. Please log in again.'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'success': False, 'message': 'Invalid authentication token.'}), 401
        except Exception as e:
            return jsonify({'success': False, 'message': f'Authentication error: {str(e)}'}), 401

        return f(current_user, *args, **kwargs)

    return decorated


def role_required(allowed_roles):
    """Middleware decorator to enforce Role-Based Access Control (RBAC)."""
    if isinstance(allowed_roles, str):
        allowed_roles = [allowed_roles]

    def decorator(f):
        @wraps(f)
        def wrapper(current_user, *args, **kwargs):
            if current_user.role not in allowed_roles:
                return jsonify({
                    'success': False,
                    'message': f'Access denied: You do not have permissions for this action. Required role: {", ".join(allowed_roles)}'
                }), 403
            return f(current_user, *args, **kwargs)
        return wrapper
    return decorator
