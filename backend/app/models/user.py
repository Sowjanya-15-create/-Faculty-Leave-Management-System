from datetime import datetime, timezone
from werkzeug.security import generate_password_hash, check_password_hash
from . import db


class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='faculty', index=True)  # 'faculty', 'hod', 'admin'
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id', ondelete='SET NULL'), nullable=True, index=True)
    phone = db.Column(db.String(20), nullable=True)
    designation = db.Column(db.String(100), default='Assistant Professor')
    account_status = db.Column(db.String(20), nullable=False, default='active')  # 'active', 'inactive'
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    department = db.relationship('Department', foreign_keys=[department_id], backref=db.backref('faculty_members', lazy='dynamic'))
    leave_applications = db.relationship('LeaveApplication', backref='faculty', lazy='dynamic', cascade='all, delete-orphan')
    leave_balances = db.relationship('LeaveBalance', backref='faculty', lazy='dynamic', cascade='all, delete-orphan')

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self, include_sensitive=False):
        data = {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'role': self.role,
            'department_id': self.department_id,
            'department_name': self.department.name if self.department else 'Unassigned',
            'department_code': self.department.code if self.department else '',
            'phone': self.phone,
            'designation': self.designation,
            'account_status': self.account_status,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None
        }
        return data


class _FacultyQueryDescriptor:
    def __get__(self, instance, owner):
        return User.query.filter_by(role='faculty')


class Faculty:
    """Role-scoped helper for querying or creating faculty members in the users table."""
    query = _FacultyQueryDescriptor()

    def __new__(cls, **kwargs):
        kwargs.setdefault('role', 'faculty')
        return User(**kwargs)
