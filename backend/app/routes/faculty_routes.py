import json
from flask import Blueprint, request, jsonify
from ..middleware.auth import token_required, role_required
from ..services.leave_service import LeaveService
from ..services.storage_service import StorageService
from ..services.seed_service import init_default_balances
from ..models import LeaveApplication, LeaveBalance

faculty_bp = Blueprint('faculty', __name__, url_prefix='/api/faculty')

@faculty_bp.route('/leaves', methods=['GET'])
@token_required
@role_required(['faculty', 'admin', 'hod'])
def get_my_leaves(current_user):
    status = request.args.get('status')
    leave_type = request.args.get('leave_type')

    query = LeaveApplication.query.filter_by(faculty_id=current_user.id)
    if status and status != 'all':
        query = query.filter_by(application_status=status)
    if leave_type and leave_type != 'all':
        query = query.filter_by(leave_type=leave_type)

    applications = query.order_by(LeaveApplication.applied_date.desc()).all()
    return jsonify({
        'success': True,
        'leaves': [app.to_dict() for app in applications]
    }), 200


@faculty_bp.route('/leaves', methods=['POST'])
@token_required
@role_required(['faculty'])
def submit_leave(current_user):
    # Support both multipart/form-data (with file upload) and application/json
    document_path = None

    if request.content_type and 'multipart/form-data' in request.content_type:
        data = request.form.to_dict()
        file = request.files.get('document')
        if file and file.filename != '':
            try:
                document_path, _ = StorageService.save_file(file)
            except ValueError as ve:
                return jsonify({'success': False, 'message': str(ve)}), 400
            except Exception as e:
                return jsonify({'success': False, 'message': f'File upload error: {str(e)}'}), 500
    else:
        data = request.get_json(silent=True) or {}

    res, status_code = LeaveService.apply_leave(current_user, data, document_path)
    return jsonify(res), status_code


@faculty_bp.route('/leaves/<int:leave_id>/cancel', methods=['POST', 'PUT'])
@token_required
@role_required(['faculty'])
def cancel_my_leave(current_user, leave_id):
    res, status_code = LeaveService.cancel_leave(current_user, leave_id)
    return jsonify(res), status_code


@faculty_bp.route('/balances', methods=['GET'])
@token_required
@role_required(['faculty', 'admin', 'hod'])
def get_my_balances(current_user):
    balances = LeaveBalance.query.filter_by(faculty_id=current_user.id).all()
    if not balances:
        init_default_balances(current_user.id)
        balances = LeaveBalance.query.filter_by(faculty_id=current_user.id).all()

    return jsonify({
        'success': True,
        'balances': [b.to_dict() for b in balances]
    }), 200
