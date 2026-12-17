from datetime import datetime, timezone
from . import db

class Department(db.Model):
    __tablename__ = 'departments'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    code = db.Column(db.String(20), unique=True, nullable=False)
    hod_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    description = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationship to assigned HOD user
    hod = db.relationship('User', foreign_keys=[hod_id], backref=db.backref('headed_department', uselist=False))
    leave_applications = db.relationship('LeaveApplication', backref='department', lazy='dynamic')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'code': self.code,
            'hod_id': self.hod_id,
            'hod_name': self.hod.name if self.hod else 'Not Assigned',
            'hod_email': self.hod.email if self.hod else None,
            'faculty_count': self.faculty_members.count() if hasattr(self, 'faculty_members') else 0,
            'description': self.description,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None
        }
