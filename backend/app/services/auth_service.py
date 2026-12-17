from ..models import db, User, Department
from ..middleware.auth import generate_token
from .seed_service import init_default_balances

class AuthService:

    @staticmethod
    def authenticate(email, password):
        if not email or not password:
            return {'success': False, 'message': 'Email and password are required.'}, 400

        user = User.query.filter_by(email=email.strip().lower()).first()
        if not user or not user.check_password(password):
            return {'success': False, 'message': 'Invalid email address or password.'}, 401

        if user.account_status != 'active':
            return {'success': False, 'message': 'This account has been deactivated. Please contact the administrator.'}, 403

        token = generate_token(user)
        return {
            'success': True,
            'message': 'Login successful.',
            'token': token,
            'user': user.to_dict()
        }, 200

    @staticmethod
    def register_faculty(data):
        name = data.get('name', '').strip()
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        department_id = data.get('department_id')
        phone = data.get('phone', '').strip()
        designation = data.get('designation', 'Assistant Professor').strip()

        if not name or not email or not password:
            return {'success': False, 'message': 'Name, email, and password are required fields.'}, 400

        if len(password) < 6:
            return {'success': False, 'message': 'Password must be at least 6 characters long.'}, 400

        if User.query.filter_by(email=email).first():
            return {'success': False, 'message': 'An account with this email already exists.'}, 409

        if department_id:
            dept = db.session.get(Department, department_id)
            if not dept:
                return {'success': False, 'message': 'Selected department does not exist.'}, 400

        new_user = User(
            name=name,
            email=email,
            role='faculty',
            department_id=department_id,
            phone=phone,
            designation=designation,
            account_status='active'
        )
        new_user.set_password(password)
        db.session.add(new_user)
        db.session.flush()

        # Initialize default leave quotas for new faculty
        init_default_balances(new_user.id)
        db.session.commit()

        token = generate_token(new_user)
        return {
            'success': True,
            'message': 'Faculty registration successful.',
            'token': token,
            'user': new_user.to_dict()
        }, 201

    @staticmethod
    def change_password(user, old_password, new_password):
        if not old_password or not new_password:
            return {'success': False, 'message': 'Current password and new password are required.'}, 400

        if not user.check_password(old_password):
            return {'success': False, 'message': 'Current password is incorrect.'}, 400

        if len(new_password) < 6:
            return {'success': False, 'message': 'New password must be at least 6 characters.'}, 400

        user.set_password(new_password)
        db.session.commit()
        return {'success': True, 'message': 'Password updated successfully.'}, 200
