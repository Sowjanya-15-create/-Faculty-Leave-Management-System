from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

from .user import User, Faculty
from .department import Department
from .leave import LeaveApplication
from .approval import LeaveApproval
from .balance import LeaveBalance
from .settings import SystemSetting

__all__ = ['db', 'User', 'Faculty', 'Department', 'LeaveApplication', 'LeaveApproval', 'LeaveBalance', 'SystemSetting']
