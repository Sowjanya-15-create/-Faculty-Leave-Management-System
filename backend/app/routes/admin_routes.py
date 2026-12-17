import csv
import io
from flask import Blueprint, request, jsonify, make_response
from ..middleware.auth import token_required, role_required
from ..models import db, User, Department, LeaveApplication, LeaveApproval, LeaveBalance, SystemSetting
from ..services.seed_service import init_default_balances

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')

# ------------------------------------------------------------------------------
# 1. User Management (Faculty, HOD, Admin)
# ------------------------------------------------------------------------------
@admin_bp.route('/users', methods=['GET'])
@token_required
@role_required(['admin'])
def get_all_users(current_user):
    role = request.args.get('role')
    dept_id = request.args.get('department_id')
    status = request.args.get('status')
    search = request.args.get('search', '').strip()

    query = User.query
    if role and role != 'all':
        query = query.filter_by(role=role)
    if dept_id and dept_id != 'all':
        query = query.filter_by(department_id=int(dept_id))
    if status and status != 'all':
        query = query.filter_by(account_status=status)
    if search:
        query = query.filter(User.name.ilike(f'%{search}%') | User.email.ilike(f'%{search}%'))

    users = query.order_by(User.created_at.desc()).all()
    return jsonify({
        'success': True,
        'users': [u.to_dict() for u in users]
    }), 200


@admin_bp.route('/users', methods=['POST'])
@token_required
@role_required(['admin'])
def create_user(current_user):
    data = request.get_json(silent=True) or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    role = data.get('role', 'faculty')
    department_id = data.get('department_id')
    phone = data.get('phone', '').strip()
    designation = data.get('designation', 'Assistant Professor').strip()

    if not name or not email or not password:
        return jsonify({'success': False, 'message': 'Name, email, and password are required.'}), 400

    if len(password) < 6:
        return jsonify({'success': False, 'message': 'Password must be at least 6 characters long.'}), 400

    if role not in ['faculty', 'hod', 'admin']:
        return jsonify({'success': False, 'message': 'Invalid role.'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'success': False, 'message': 'Email is already registered.'}), 409

    if department_id in ('', 0):
        department_id = None
    elif department_id is not None:
        try:
            department_id = int(department_id)
        except (TypeError, ValueError):
            return jsonify({'success': False, 'message': 'Invalid department ID.'}), 400
        dept = db.session.get(Department, department_id)
        if not dept:
            return jsonify({'success': False, 'message': 'Selected department does not exist.'}), 400

    new_user = User(
        name=name,
        email=email,
        role=role,
        department_id=department_id,
        phone=phone,
        designation=designation,
        account_status='active'
    )
    new_user.set_password(password)
    db.session.add(new_user)
    db.session.flush()

    # If new user is HOD, associate with department if requested
    if role == 'hod' and department_id:
        dept = db.session.get(Department, department_id)
        if dept:
            dept.hod_id = new_user.id

    # If new user is faculty, initialize leave balances
    if role == 'faculty':
        init_default_balances(new_user.id)

    db.session.commit()
    return jsonify({
        'success': True,
        'message': f'{role.capitalize()} account created successfully.',
        'user': new_user.to_dict()
    }), 201


@admin_bp.route('/users/<int:user_id>', methods=['PUT'])
@token_required
@role_required(['admin'])
def update_user(current_user, user_id):
    user = db.session.get(User, user_id)
    if not user:
        return jsonify({'success': False, 'message': 'User not found.'}), 404

    data = request.get_json(silent=True) or {}
    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    role = data.get('role')
    department_id = data.get('department_id')
    phone = data.get('phone', '').strip()
    designation = data.get('designation', '').strip()
    account_status = data.get('account_status')
    new_password = data.get('new_password')

    if name:
        user.name = name
    if email and email != user.email:
        if User.query.filter_by(email=email).first():
            return jsonify({'success': False, 'message': 'Email already in use.'}), 409
        user.email = email
    if role in ['faculty', 'hod', 'admin']:
        user.role = role
    if department_id is not None:
        if department_id in ('', 0):
            user.department_id = None
        else:
            try:
                dept_id_int = int(department_id)
            except (TypeError, ValueError):
                return jsonify({'success': False, 'message': 'Invalid department ID.'}), 400
            if not db.session.get(Department, dept_id_int):
                return jsonify({'success': False, 'message': 'Selected department does not exist.'}), 400
            user.department_id = dept_id_int
    if phone is not None and data.get('phone') is not None:
        user.phone = phone
    if designation:
        user.designation = designation
    if account_status in ['active', 'inactive']:
        user.account_status = account_status
    if new_password is not None and new_password != '':
        if len(new_password) < 6:
            return jsonify({'success': False, 'message': 'New password must be at least 6 characters long.'}), 400
        user.set_password(new_password)

    db.session.flush()
    if user.role == 'faculty':
        init_default_balances(user.id)

    db.session.commit()
    return jsonify({
        'success': True,
        'message': 'User updated successfully.',
        'user': user.to_dict()
    }), 200


@admin_bp.route('/users/<int:user_id>/toggle-status', methods=['POST', 'PUT'])
@token_required
@role_required(['admin'])
def toggle_user_status(current_user, user_id):
    if current_user.id == user_id:
        return jsonify({'success': False, 'message': 'Cannot deactivate your own administrator account.'}), 400

    user = db.session.get(User, user_id)
    if not user:
        return jsonify({'success': False, 'message': 'User not found.'}), 404

    user.account_status = 'inactive' if user.account_status == 'active' else 'active'
    db.session.commit()
    return jsonify({
        'success': True,
        'message': f'Account {user.account_status}d successfully.',
        'account_status': user.account_status
    }), 200


# ------------------------------------------------------------------------------
# 2. Department Management
# ------------------------------------------------------------------------------
@admin_bp.route('/departments', methods=['GET'])
@token_required
@role_required(['admin'])
def get_departments(current_user):
    depts = Department.query.order_by(Department.name.asc()).all()
    return jsonify({
        'success': True,
        'departments': [d.to_dict() for d in depts]
    }), 200


@admin_bp.route('/departments', methods=['POST'])
@token_required
@role_required(['admin'])
def create_department(current_user):
    data = request.get_json(silent=True) or {}
    name = data.get('name', '').strip()
    code = data.get('code', '').strip().upper()
    description = data.get('description', '').strip()
    hod_id = data.get('hod_id')

    if not name or not code:
        return jsonify({'success': False, 'message': 'Department name and code are required.'}), 400

    if Department.query.filter((Department.name == name) | (Department.code == code)).first():
        return jsonify({'success': False, 'message': 'Department name or code already exists.'}), 409

    parsed_hod_id = None
    hod_user = None
    if hod_id not in (None, '', 0):
        try:
            parsed_hod_id = int(hod_id)
        except (TypeError, ValueError):
            return jsonify({'success': False, 'message': 'Invalid HOD user ID.'}), 400
        hod_user = db.session.get(User, parsed_hod_id)
        if not hod_user:
            return jsonify({'success': False, 'message': 'Assigned HOD user not found.'}), 400

    dept = Department(name=name, code=code, description=description, hod_id=parsed_hod_id)
    db.session.add(dept)
    db.session.flush()

    if hod_user:
        hod_user.department_id = dept.id
        if hod_user.role == 'faculty':
            hod_user.role = 'hod'

    db.session.commit()

    return jsonify({
        'success': True,
        'message': 'Department created successfully.',
        'department': dept.to_dict()
    }), 201


@admin_bp.route('/departments/<int:dept_id>', methods=['PUT'])
@token_required
@role_required(['admin'])
def update_department(current_user, dept_id):
    dept = db.session.get(Department, dept_id)
    if not dept:
        return jsonify({'success': False, 'message': 'Department not found.'}), 404

    data = request.get_json(silent=True) or {}
    name = data.get('name', '').strip()
    code = data.get('code', '').strip().upper()
    description = data.get('description', '').strip()
    hod_id = data.get('hod_id')

    if name and name != dept.name:
        if Department.query.filter(Department.name == name, Department.id != dept_id).first():
            return jsonify({'success': False, 'message': 'Another department with this name already exists.'}), 409
        dept.name = name
    if code and code != dept.code:
        if Department.query.filter(Department.code == code, Department.id != dept_id).first():
            return jsonify({'success': False, 'message': 'Another department with this code already exists.'}), 409
        dept.code = code
    dept.description = description

    if hod_id is not None:
        if hod_id == '' or hod_id == 0:
            dept.hod_id = None
        else:
            try:
                parsed_hod_id = int(hod_id)
            except (TypeError, ValueError):
                return jsonify({'success': False, 'message': 'Invalid HOD user ID.'}), 400
            hod_user = db.session.get(User, parsed_hod_id)
            if not hod_user:
                return jsonify({'success': False, 'message': 'Assigned HOD user not found.'}), 400
            dept.hod_id = parsed_hod_id
            hod_user.department_id = dept.id
            if hod_user.role == 'faculty':
                hod_user.role = 'hod'

    db.session.commit()
    return jsonify({
        'success': True,
        'message': 'Department updated successfully.',
        'department': dept.to_dict()
    }), 200


@admin_bp.route('/departments/<int:dept_id>', methods=['DELETE'])
@token_required
@role_required(['admin'])
def delete_department(current_user, dept_id):
    dept = db.session.get(Department, dept_id)
    if not dept:
        return jsonify({'success': False, 'message': 'Department not found.'}), 404

    # Unassign users first
    User.query.filter_by(department_id=dept.id).update({'department_id': None})
    LeaveApplication.query.filter_by(department_id=dept.id).update({'department_id': None})

    db.session.delete(dept)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Department deleted successfully.'}), 200


# ------------------------------------------------------------------------------
# 3. Leave Applications Monitor & Oversight
# ------------------------------------------------------------------------------
@admin_bp.route('/leaves', methods=['GET'])
@token_required
@role_required(['admin'])
def get_all_leaves(current_user):
    dept_id = request.args.get('department_id')
    status = request.args.get('status')
    leave_type = request.args.get('leave_type')
    faculty_name = request.args.get('faculty_name', '').strip()
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')

    query = LeaveApplication.query

    if dept_id and dept_id != 'all':
        query = query.filter(LeaveApplication.department_id == int(dept_id))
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

    leaves = query.order_by(LeaveApplication.applied_date.desc()).all()
    return jsonify({
        'success': True,
        'leaves': [app.to_dict() for app in leaves]
    }), 200


# ------------------------------------------------------------------------------
# 4. Quotas and Balances Management
# ------------------------------------------------------------------------------
@admin_bp.route('/balances', methods=['GET'])
@token_required
@role_required(['admin'])
def get_all_balances(current_user):
    dept_id = request.args.get('department_id')
    query = LeaveBalance.query.join(User, LeaveBalance.faculty_id == User.id)

    if dept_id and dept_id != 'all':
        query = query.filter(User.department_id == int(dept_id))

    balances = query.order_by(User.name.asc()).all()
    results = []
    for b in balances:
        d = b.to_dict()
        d['faculty_name'] = b.faculty.name if b.faculty else 'Unknown'
        d['faculty_email'] = b.faculty.email if b.faculty else ''
        d['department_name'] = b.faculty.department.name if b.faculty and b.faculty.department else 'N/A'
        results.append(d)

    return jsonify({
        'success': True,
        'balances': results
    }), 200


@admin_bp.route('/balances/<int:balance_id>', methods=['PUT'])
@token_required
@role_required(['admin'])
def update_balance(current_user, balance_id):
    bal = db.session.get(LeaveBalance, balance_id)
    if not bal:
        return jsonify({'success': False, 'message': 'Balance record not found.'}), 404

    data = request.get_json(silent=True) or {}
    total = data.get('total_allocated_days')
    used = data.get('used_days')

    if total is not None:
        val = float(total)
        if val < 0:
            return jsonify({'success': False, 'message': 'Total allocated days cannot be negative.'}), 400
        bal.total_allocated_days = val
    if used is not None:
        val = float(used)
        if val < 0:
            return jsonify({'success': False, 'message': 'Used days cannot be negative.'}), 400
        bal.used_days = val

    bal.remaining_days = max(0.0, bal.total_allocated_days - bal.used_days)
    db.session.commit()

    return jsonify({
        'success': True,
        'message': 'Leave quota updated successfully.',
        'balance': bal.to_dict()
    }), 200


@admin_bp.route('/balances/bulk', methods=['POST'])
@token_required
@role_required(['admin'])
def bulk_update_leave_quota(current_user):
    """Updates default annual allocation for a leave category across all faculty."""
    data = request.get_json(silent=True) or {}
    leave_type = data.get('leave_type')
    total = data.get('total_allocated_days')

    valid_types = ['Casual Leave', 'Sick Leave', 'Earned Leave', 'Emergency Leave']
    if leave_type not in valid_types:
        return jsonify({'success': False, 'message': 'Invalid leave category.'}), 400

    try:
        new_total = float(total)
        if new_total < 0:
            raise ValueError()
    except (TypeError, ValueError):
        return jsonify({'success': False, 'message': 'Allocated days must be a non-negative number.'}), 400

    # Ensure every active faculty member has a balance record first
    faculty_users = User.query.filter_by(role='faculty').all()
    for f in faculty_users:
        init_default_balances(f.id)

    balances = LeaveBalance.query.filter_by(leave_type=leave_type).all()
    for b in balances:
        b.total_allocated_days = new_total
        b.remaining_days = max(0.0, new_total - b.used_days)

    db.session.commit()
    return jsonify({
        'success': True,
        'message': f'Updated {leave_type} allocation to {new_total} days for {len(balances)} faculty records.'
    }), 200


# ------------------------------------------------------------------------------
# 5. Leave Statistics & Metrics
# ------------------------------------------------------------------------------
@admin_bp.route('/stats', methods=['GET'])
@token_required
@role_required(['admin'])
def get_admin_stats(current_user):
    total_users = User.query.count()
    total_faculty = User.query.filter_by(role='faculty').count()
    total_hods = User.query.filter_by(role='hod').count()
    total_departments = Department.query.count()

    total_leaves = LeaveApplication.query.count()
    pending_leaves = LeaveApplication.query.filter_by(application_status='Pending').count()
    approved_leaves = LeaveApplication.query.filter_by(application_status='Approved').count()
    rejected_leaves = LeaveApplication.query.filter_by(application_status='Rejected').count()
    cancelled_leaves = LeaveApplication.query.filter_by(application_status='Cancelled').count()

    # Leave types breakdown
    type_counts = {}
    for ltype in ['Casual Leave', 'Sick Leave', 'Earned Leave', 'Emergency Leave']:
        type_counts[ltype] = LeaveApplication.query.filter_by(leave_type=ltype).count()

    # Department breakdown
    depts = Department.query.all()
    dept_breakdown = []
    for d in depts:
        d_faculty = User.query.filter_by(department_id=d.id, role='faculty').count()
        d_leaves = LeaveApplication.query.filter_by(department_id=d.id).count()
        d_pending = LeaveApplication.query.filter_by(department_id=d.id, application_status='Pending').count()
        d_approved = LeaveApplication.query.filter_by(department_id=d.id, application_status='Approved').count()
        dept_breakdown.append({
            'id': d.id,
            'name': d.name,
            'code': d.code,
            'faculty_count': d_faculty,
            'leave_count': d_leaves,
            'pending_count': d_pending,
            'approved_count': d_approved
        })

    return jsonify({
        'success': True,
        'stats': {
            'total_users': total_users,
            'total_faculty': total_faculty,
            'total_hods': total_hods,
            'total_departments': total_departments,
            'total_leaves': total_leaves,
            'pending_leaves': pending_leaves,
            'approved_leaves': approved_leaves,
            'rejected_leaves': rejected_leaves,
            'cancelled_leaves': cancelled_leaves,
            'type_breakdown': type_counts,
            'department_breakdown': dept_breakdown
        }
    }), 200


# ------------------------------------------------------------------------------
# 6. Report Generation & CSV Export
# ------------------------------------------------------------------------------
@admin_bp.route('/reports/export', methods=['GET'])
@token_required
@role_required(['admin'])
def export_leaves_report(current_user):
    dept_id = request.args.get('department_id')
    status = request.args.get('status')
    leave_type = request.args.get('leave_type')

    query = LeaveApplication.query
    if dept_id and dept_id != 'all':
        query = query.filter(LeaveApplication.department_id == int(dept_id))
    if status and status != 'all':
        query = query.filter(LeaveApplication.application_status == status)
    if leave_type and leave_type != 'all':
        query = query.filter(LeaveApplication.leave_type == leave_type)

    applications = query.order_by(LeaveApplication.applied_date.desc()).all()

    # Generate CSV in-memory
    si = io.StringIO()
    writer = csv.writer(si)
    writer.writerow([
        'Application ID', 'Faculty Name', 'Faculty Email', 'Department',
        'Leave Type', 'Start Date', 'End Date', 'Days',
        'Status', 'Reason', 'Applied Date', 'Reviewer (HOD)', 'HOD Remarks', 'Decision Date'
    ])

    for app in applications:
        approval = app.approval
        writer.writerow([
            app.id,
            app.faculty.name if app.faculty else 'N/A',
            app.faculty.email if app.faculty else 'N/A',
            app.department.name if app.department else 'N/A',
            app.leave_type,
            app.start_date.strftime('%Y-%m-%d') if app.start_date else '',
            app.end_date.strftime('%Y-%m-%d') if app.end_date else '',
            app.number_of_days,
            app.application_status,
            app.reason,
            app.applied_date.strftime('%Y-%m-%d %H:%M:%S') if app.applied_date else '',
            approval.hod.name if approval and approval.hod else 'N/A',
            approval.remarks if approval else 'N/A',
            approval.decision_date.strftime('%Y-%m-%d %H:%M:%S') if approval and approval.decision_date else 'N/A'
        ])

    output = make_response(si.getvalue())
    output.headers["Content-Disposition"] = "attachment; filename=faculty_leaves_report.csv"
    output.headers["Content-type"] = "text/csv"
    return output


# ------------------------------------------------------------------------------
# 7. System Settings Management
# ------------------------------------------------------------------------------
@admin_bp.route('/settings', methods=['GET'])
@token_required
@role_required(['admin'])
def get_settings(current_user):
    settings = SystemSetting.query.all()
    return jsonify({
        'success': True,
        'settings': [s.to_dict() for s in settings]
    }), 200


@admin_bp.route('/settings', methods=['PUT'])
@token_required
@role_required(['admin'])
def update_settings(current_user):
    data = request.get_json(silent=True) or {}
    for key, value in data.items():
        setting = SystemSetting.query.filter_by(setting_key=key).first()
        if setting:
            setting.setting_value = str(value)
        else:
            db.session.add(SystemSetting(setting_key=key, setting_value=str(value)))

    db.session.commit()
    return jsonify({'success': True, 'message': 'System settings updated successfully.'}), 200
