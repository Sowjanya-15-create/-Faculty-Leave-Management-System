from datetime import datetime, timezone
from . import db

class LeaveApproval(db.Model):
    __tablename__ = 'leave_approvals'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    application_id = db.Column(db.Integer, db.ForeignKey('leave_applications.id', ondelete='CASCADE'), nullable=False, unique=True)
    hod_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='RESTRICT'), nullable=False)
    decision = db.Column(db.String(20), nullable=False)  # 'Approved', 'Rejected'
    remarks = db.Column(db.Text, nullable=False)
    decision_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    # Relationships
    hod = db.relationship('User', foreign_keys=[hod_id])

    def to_dict(self):
        return {
            'id': self.id,
            'application_id': self.application_id,
            'hod_id': self.hod_id,
            'hod_name': self.hod.name if self.hod else 'Unknown Reviewer',
            'decision': self.decision,
            'remarks': self.remarks,
            'decision_date': self.decision_date.strftime('%Y-%m-%d %H:%M:%S') if self.decision_date else None
        }
