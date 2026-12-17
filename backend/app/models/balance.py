from datetime import datetime, timezone
from . import db

class LeaveBalance(db.Model):
    __tablename__ = 'leave_balances'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    faculty_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    leave_type = db.Column(db.String(50), nullable=False)  # Casual Leave, Sick Leave, Earned Leave, Emergency Leave
    total_allocated_days = db.Column(db.Float, nullable=False, default=12.0)
    used_days = db.Column(db.Float, nullable=False, default=0.0)
    remaining_days = db.Column(db.Float, nullable=False, default=12.0)
    academic_year = db.Column(db.String(20), nullable=False, default='2026-2027')
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        db.UniqueConstraint('faculty_id', 'leave_type', 'academic_year', name='uk_faculty_leave_type_year'),
    )

    def to_dict(self):
        return {
            'id': self.id,
            'faculty_id': self.faculty_id,
            'leave_type': self.leave_type,
            'total_allocated_days': self.total_allocated_days,
            'used_days': self.used_days,
            'remaining_days': self.remaining_days,
            'academic_year': self.academic_year
        }
