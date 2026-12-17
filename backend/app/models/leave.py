from datetime import datetime, timezone
from . import db

class LeaveApplication(db.Model):
    __tablename__ = 'leave_applications'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    faculty_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id', ondelete='SET NULL'), nullable=True, index=True)
    leave_type = db.Column(db.String(50), nullable=False)  # Casual Leave, Sick Leave, Earned Leave, Emergency Leave
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    number_of_days = db.Column(db.Float, nullable=False)
    reason = db.Column(db.Text, nullable=False)
    supporting_document_path = db.Column(db.String(500), nullable=True)
    application_status = db.Column(db.String(30), nullable=False, default='Pending', index=True) # Pending, Approved, Rejected, Cancelled
    applied_date = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    # Relationships
    approval = db.relationship('LeaveApproval', backref='application', uselist=False, cascade='all, delete-orphan')

    def to_dict(self):
        doc_filename = None
        if self.supporting_document_path:
            import os
            doc_filename = os.path.basename(self.supporting_document_path)

        return {
            'id': self.id,
            'faculty_id': self.faculty_id,
            'faculty_name': self.faculty.name if self.faculty else 'Unknown',
            'faculty_email': self.faculty.email if self.faculty else '',
            'faculty_designation': self.faculty.designation if self.faculty else '',
            'department_id': self.department_id,
            'department_name': self.department.name if self.department else (self.faculty.department.name if self.faculty and self.faculty.department else 'N/A'),
            'department_code': self.department.code if self.department else (self.faculty.department.code if self.faculty and self.faculty.department else ''),
            'leave_type': self.leave_type,
            'start_date': self.start_date.strftime('%Y-%m-%d') if self.start_date else None,
            'end_date': self.end_date.strftime('%Y-%m-%d') if self.end_date else None,
            'number_of_days': self.number_of_days,
            'reason': self.reason,
            'supporting_document_path': self.supporting_document_path,
            'document_filename': doc_filename,
            'has_document': bool(self.supporting_document_path),
            'application_status': self.application_status,
            'applied_date': self.applied_date.strftime('%Y-%m-%d %H:%M:%S') if self.applied_date else None,
            'approval': self.approval.to_dict() if self.approval else None
        }
