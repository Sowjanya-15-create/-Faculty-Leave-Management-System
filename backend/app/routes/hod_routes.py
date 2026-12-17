from flask import Blueprint, request, jsonify
from ..middleware.auth import token_required, role_required
from ..services.leave_service import LeaveService
from ..models import db, LeaveApplication, User, Department, LeaveBalance

hod_bp = Blueprint('hod', __name__, url_prefix='/api/hod')


def _resolve_dept_id(current_user):
    """Resolves the target department ID for HOD or Admin query."""
    dept_id = current_user.department_id
    if current_user.role == 'admin':
        req_dept = request.args.get('department_id')
        if req_dept:
            try:
                dept_id = int(req_dept)
            except ValueError:
                return None, (jsonify({'success': False, 'message': 'Invalid department_id parameter.'}), 400)
    if not dept_id:
        return None, (jsonify({
            'success': False,
            'message': 'No department assigned to this account. Contact the administrator.'
        }), 400)
    return dept_id, None


@hod_bp.route('/leaves', methods=['GET'])
@token_required
@role_required(['hod', 'admin'])
def get_department_leaves(current_user):
    dept_id, err = _resolve_dept_id(current_user)
    if err:
        return err

    status = request.args.get('status')
    leave_type = request.args.get('leave_type')
    faculty_name = request.args.get('faculty_name', '').strip()
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')

    query = LeaveApplication.query.filter(LeaveApplication.department_id == dept_id)

    if status and status != 'all':
        query = query.filter(LeaveApplication.application_status == status)

    if leave_type and leave_type != 'all':
        query = query.filter(LeaveApplication.leave_type == leave_type)

    if faculty_name:
        query = query.join(User, LeaveApplication.faculty_id == User.id).filter(
            User.name.ilike(f'%{faculty_name}%')
        )

    if start_date:
        query = query.filter(LeaveApplication.start_date >= start_date)

    if end_date:
        query = query.filter(LeaveApplication.end_date <= end_date)

    dept_obj = db.session.get(Department, dept_id)
    applications = query.order_by(LeaveApplication.applied_date.desc()).all()
    return jsonify({
        'success': True,
        'department_id': dept_id,
        'department_name': dept_obj.name if dept_obj else 'Assigned Department',
        'leaves': [app.to_dict() for app in applications]
    }), 200


@hod_bp.route('/leaves/<int:leave_id>/review', methods=['POST'])
@token_required
@role_required(['hod', 'admin'])
def review_leave(current_user, leave_id):
    data = request.get_json(silent=True) or {}
    decision = data.get('decision')  # 'Approved' or 'Rejected'
    remarks = data.get('remarks', '').strip()

    res, status_code = LeaveService.review_leave_by_hod(current_user, leave_id, decision, remarks)
    return jsonify(res), status_code


@hod_bp.route('/faculty', methods=['GET'])
@token_required
@role_required(['hod', 'admin'])
def get_department_faculty(current_user):
    dept_id, err = _resolve_dept_id(current_user)
    if err:
        return err

    faculty_list = User.query.filter_by(department_id=dept_id, role='faculty').order_by(User.name.asc()).all()
    result = []
    for f in faculty_list:
        f_data = f.to_dict()
        balances = LeaveBalance.query.filter_by(faculty_id=f.id).all()
        f_data['balances'] = [b.to_dict() for b in balances]
        result.append(f_data)

    return jsonify({
        'success': True,
        'department_id': dept_id,
        'faculty': result
    }), 200


@hod_bp.route('/stats', methods=['GET'])
@token_required
@role_required(['hod', 'admin'])
def get_department_stats(current_user):
    dept_id, err = _resolve_dept_id(current_user)
    if err:
        return err

    total_faculty = User.query.filter_by(department_id=dept_id, role='faculty').count()
    pending_leaves = LeaveApplication.query.filter_by(department_id=dept_id, application_status='Pending').count()
    approved_leaves = LeaveApplication.query.filter_by(department_id=dept_id, application_status='Approved').count()
    rejected_leaves = LeaveApplication.query.filter_by(department_id=dept_id, application_status='Rejected').count()
    total_leaves = LeaveApplication.query.filter_by(department_id=dept_id).count()

    type_counts = {}
    for ltype in ['Casual Leave', 'Sick Leave', 'Earned Leave', 'Emergency Leave']:
        type_counts[ltype] = LeaveApplication.query.filter_by(department_id=dept_id, leave_type=ltype).count()

    return jsonify({
        'success': True,
        'stats': {
            'total_faculty': total_faculty,
            'pending_leaves': pending_leaves,
            'approved_leaves': approved_leaves,
            'rejected_leaves': rejected_leaves,
            'total_leaves': total_leaves,
            'type_breakdown': type_counts
        }
    }), 200
