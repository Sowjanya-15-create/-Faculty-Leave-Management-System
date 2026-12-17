from flask import Blueprint, request, jsonify
from ..middleware.auth import token_required
from ..services.auth_service import AuthService
from ..models import db

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    email = data.get('email')
    password = data.get('password')
    res, status_code = AuthService.authenticate(email, password)
    return jsonify(res), status_code


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json(silent=True) or {}
    res, status_code = AuthService.register_faculty(data)
    return jsonify(res), status_code


@auth_bp.route('/me', methods=['GET'])
@token_required
def get_current_user(current_user):
    return jsonify({
        'success': True,
        'user': current_user.to_dict()
    }), 200


@auth_bp.route('/profile', methods=['PUT'])
@token_required
def update_profile(current_user):
    data = request.get_json(silent=True) or {}
    name = data.get('name', '').strip()
    phone = data.get('phone', '').strip()
    designation = data.get('designation', '').strip()

    if name:
        current_user.name = name
    if phone is not None and data.get('phone') is not None:
        current_user.phone = phone
    if designation:
        current_user.designation = designation

    db.session.commit()
    return jsonify({
        'success': True,
        'message': 'Profile updated successfully.',
        'user': current_user.to_dict()
    }), 200


@auth_bp.route('/change-password', methods=['POST'])
@token_required
def change_password(current_user):
    data = request.get_json(silent=True) or {}
    old_password = data.get('old_password')
    new_password = data.get('new_password')
    res, status_code = AuthService.change_password(current_user, old_password, new_password)
    return jsonify(res), status_code
