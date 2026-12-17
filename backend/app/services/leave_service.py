from datetime import datetime, date, timezone
from sqlalchemy import or_, and_
from ..models import db, LeaveApplication, LeaveApproval, LeaveBalance, User, Department, SystemSetting
from .seed_service import init_default_balances

class LeaveService:

    @staticmethod
    def calculate_days(start_date, end_date):
        """Calculates inclusive number of leave days."""
        if isinstance(start_date, str):
            start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
        if isinstance(end_date, str):
            end_date = datetime.strptime(end_date, '%Y-%m-%d').date()

        delta = (end_date - start_date).days + 1
        return max(1.0, float(delta))

    @staticmethod
    def check_overlap(faculty_id, start_date, end_date, exclude_application_id=None):
        """Checks if the faculty member has any existing active (Pending/Approved) leave during the period."""
        query = LeaveApplication.query.filter(
            LeaveApplication.faculty_id == faculty_id,
            LeaveApplication.application_status.in_(['Pending', 'Approved']),
            or_(
                and_(LeaveApplication.start_date <= start_date, LeaveApplication.end_date >= start_date),
                and_(LeaveApplication.start_date <= end_date, LeaveApplication.end_date >= end_date),
                and_(LeaveApplication.start_date >= start_date, LeaveApplication.end_date <= end_date)
            )
        )
        if exclude_application_id:
            query = query.filter(LeaveApplication.id != exclude_application_id)

        return query.first()

    @classmethod
    def apply_leave(cls, faculty, data, document_path=None):
        """Handles leave application submission with full validation."""
        leave_type = data.get('leave_type')
        start_date_str = data.get('start_date')
        end_date_str = data.get('end_date')
        reason = data.get('reason', '').strip()

        valid_types = ['Casual Leave', 'Sick Leave', 'Earned Leave', 'Emergency Leave']
        if leave_type not in valid_types:
            return {'success': False, 'message': f'Invalid leave type. Choose from: {", ".join(valid_types)}'}, 400

        if not start_date_str or not end_date_str:
            return {'success': False, 'message': 'Start date and end date are required.'}, 400

        try:
            start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
            end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
        except ValueError:
            return {'success': False, 'message': 'Invalid date format. Use YYYY-MM-DD.'}, 400

        if end_date < start_date:
            return {'success': False, 'message': 'End date cannot be earlier than start date.'}, 400

        # Number of days
        num_days = cls.calculate_days(start_date, end_date)

        # Max consecutive days setting
        max_days_setting = SystemSetting.query.filter_by(setting_key='max_consecutive_leave_days').first()
        try:
            max_days = float(max_days_setting.setting_value) if max_days_setting else 15.0
        except (TypeError, ValueError):
            max_days = 15.0
        if num_days > max_days:
            return {
                'success': False,
                'message': f'Requested leave duration ({num_days:.0f} days) exceeds the institutional maximum of {max_days:.0f} consecutive days.'
            }, 400

        # Overlap check
        overlapping = cls.check_overlap(faculty.id, start_date, end_date)
        if overlapping:
            return {
                'success': False,
                'message': f'Overlapping leave detected: You already have a {overlapping.application_status} application ({overlapping.leave_type}) from {overlapping.start_date} to {overlapping.end_date}.'
            }, 409

        # Ensure balance entry exists
        balance = LeaveBalance.query.filter_by(faculty_id=faculty.id, leave_type=leave_type).first()
        if not balance:
            init_default_balances(faculty.id)
            balance = LeaveBalance.query.filter_by(faculty_id=faculty.id, leave_type=leave_type).first()

        if balance and balance.remaining_days < num_days:
            return {
                'success': False,
                'message': f'Insufficient leave quota for {leave_type}. Remaining: {balance.remaining_days:.1f} days, Requested: {num_days:.1f} days.'
            }, 400

        # Supporting document policy check for sick leave >= configured threshold
        sick_doc_setting = SystemSetting.query.filter_by(setting_key='document_mandatory_sick_days').first()
        try:
            sick_doc_threshold = float(sick_doc_setting.setting_value) if sick_doc_setting else 3.0
        except (TypeError, ValueError):
            sick_doc_threshold = 3.0

        if leave_type == 'Sick Leave' and num_days >= sick_doc_threshold and not document_path:
            return {
                'success': False,
                'message': f'Supporting medical document/certificate is mandatory for sick leave of {sick_doc_threshold:.0f} or more days.'
            }, 400

        if not reason:
            return {'success': False, 'message': 'Reason for leave is required.'}, 400

        # Create leave application
        application = LeaveApplication(
            faculty_id=faculty.id,
            department_id=faculty.department_id,
            leave_type=leave_type,
            start_date=start_date,
            end_date=end_date,
            number_of_days=num_days,
            reason=reason,
            supporting_document_path=document_path,
            application_status='Pending'
        )

        db.session.add(application)
        db.session.commit()

        return {
            'success': True,
            'message': 'Leave application submitted successfully.',
            'application': application.to_dict()
        }, 201

    @staticmethod
    def cancel_leave(faculty, application_id):
        """Allows faculty to cancel their pending leave applications."""
        application = db.session.get(LeaveApplication, application_id)
        if not application:
            return {'success': False, 'message': 'Leave application not found.'}, 404

        if application.faculty_id != faculty.id:
            return {'success': False, 'message': 'Unauthorized: You can only cancel your own leave requests.'}, 403

        if application.application_status != 'Pending':
            return {
                'success': False,
                'message': f'Cannot cancel leave application with status "{application.application_status}". Only Pending applications can be cancelled.'
            }, 400

        application.application_status = 'Cancelled'
        db.session.commit()

        return {'success': True, 'message': 'Leave application has been cancelled.'}, 200

    @staticmethod
    def review_leave_by_hod(hod_user, application_id, decision, remarks):
        """HOD approves or rejects a department leave application."""
        if decision not in ['Approved', 'Rejected']:
            return {'success': False, 'message': 'Decision must be either "Approved" or "Rejected".'}, 400

        if not remarks or not remarks.strip():
            return {'success': False, 'message': 'Remarks are required for leave approval/rejection.'}, 400

        application = db.session.get(LeaveApplication, application_id)
        if not application:
            return {'success': False, 'message': 'Leave application not found.'}, 404

        # Department scoping: ensure HOD belongs to the same department as the applicant
        if hod_user.role != 'admin':
            if not hod_user.department_id or application.department_id != hod_user.department_id:
                return {
                    'success': False,
                    'message': 'Access forbidden: You can only review leave applications from your assigned department.'
                }, 403

        if application.faculty_id == hod_user.id:
            return {'success': False, 'message': 'Conflict of interest: You cannot review your own leave application.'}, 403

        if application.application_status != 'Pending':
            return {
                'success': False,
                'message': f'This application is already {application.application_status}. It cannot be reviewed again.'
            }, 400

        # Update application status
        application.application_status = decision

        # Create or update approval record
        approval = LeaveApproval.query.filter_by(application_id=application.id).first()
        if not approval:
            approval = LeaveApproval(
                application_id=application.id,
                hod_id=hod_user.id,
                decision=decision,
                remarks=remarks.strip(),
                decision_date=datetime.now(timezone.utc)
            )
            db.session.add(approval)
        else:
            approval.hod_id = hod_user.id
            approval.decision = decision
            approval.remarks = remarks.strip()
            approval.decision_date = datetime.now(timezone.utc)

        # Update leave balance ONLY upon Approval
        if decision == 'Approved':
            balance = LeaveBalance.query.filter_by(
                faculty_id=application.faculty_id,
                leave_type=application.leave_type
            ).first()

            if not balance:
                init_default_balances(application.faculty_id)
                balance = LeaveBalance.query.filter_by(
                    faculty_id=application.faculty_id,
                    leave_type=application.leave_type
                ).first()

            if balance:
                balance.used_days += application.number_of_days
                balance.remaining_days = max(0.0, balance.total_allocated_days - balance.used_days)

        db.session.commit()

        return {
            'success': True,
            'message': f'Leave application {decision.lower()} successfully.',
            'application': application.to_dict()
        }, 200
