from datetime import datetime, date, timedelta, timezone
from ..models import db, User, Department, LeaveApplication, LeaveApproval, LeaveBalance, SystemSetting

DEFAULT_QUOTAS = [
    ('Casual Leave', 12.0),
    ('Sick Leave', 10.0),
    ('Earned Leave', 15.0),
    ('Emergency Leave', 5.0)
]

def init_default_balances(faculty_id, academic_year='2026-2027'):
    """Initializes standard leave balances for a faculty member."""
    for leave_type, allocated in DEFAULT_QUOTAS:
        existing = LeaveBalance.query.filter_by(
            faculty_id=faculty_id,
            leave_type=leave_type,
            academic_year=academic_year
        ).first()
        if not existing:
            bal = LeaveBalance(
                faculty_id=faculty_id,
                leave_type=leave_type,
                total_allocated_days=allocated,
                used_days=0.0,
                remaining_days=allocated,
                academic_year=academic_year
            )
            db.session.add(bal)
    db.session.commit()


def seed_initial_database():
    """Seeds the database with standard college departments, admin, HODs, faculty and sample records."""
    # Check if admin already exists
    if User.query.filter_by(role='admin').first():
        return

    print("[SEED] Seeding initial institutional data...")

    # 1. System Settings
    settings_data = [
        ('college_name', 'National Institute of Technology & Science', 'Official Institution Name'),
        ('academic_year', '2026-2027', 'Current Active Academic Year'),
        ('document_mandatory_sick_days', '3', 'Days threshold requiring medical documentation'),
        ('max_consecutive_leave_days', '15', 'Maximum permissible consecutive leave days')
    ]
    for key, val, desc in settings_data:
        if not SystemSetting.query.filter_by(setting_key=key).first():
            db.session.add(SystemSetting(setting_key=key, setting_value=val, description=desc))

    # 2. Departments
    dept_cse = Department(name='Computer Science & Engineering', code='CSE', description='Dept of Computer Science & Engineering')
    dept_ece = Department(name='Electronics & Communication Engineering', code='ECE', description='Dept of Electronics & Communication Engineering')
    dept_mech = Department(name='Mechanical Engineering', code='MECH', description='Dept of Mechanical Engineering')
    dept_civil = Department(name='Civil Engineering', code='CIVIL', description='Dept of Civil Engineering')
    db.session.add_all([dept_cse, dept_ece, dept_mech, dept_civil])
    db.session.flush()

    # 3. Users
    admin = User(
        name='Dr. Sarah Jenkins',
        email='admin@college.edu',
        role='admin',
        designation='Director of Academic Affairs',
        phone='+1-555-0100',
        account_status='active'
    )
    admin.set_password('password123')

    hod_cse = User(
        name='Prof. Robert Miller',
        email='hod.cse@college.edu',
        role='hod',
        department_id=dept_cse.id,
        designation='Head of Department (CSE)',
        phone='+1-555-0101',
        account_status='active'
    )
    hod_cse.set_password('password123')

    hod_ece = User(
        name='Dr. Eleanor Vance',
        email='hod.ece@college.edu',
        role='hod',
        department_id=dept_ece.id,
        designation='Head of Department (ECE)',
        phone='+1-555-0102',
        account_status='active'
    )
    hod_ece.set_password('password123')

    faculty_alan = User(
        name='Dr. Alan Turing',
        email='alan.cse@college.edu',
        role='faculty',
        department_id=dept_cse.id,
        designation='Associate Professor',
        phone='+1-555-0104',
        account_status='active'
    )
    faculty_alan.set_password('password123')

    faculty_grace = User(
        name='Dr. Grace Hopper',
        email='grace.cse@college.edu',
        role='faculty',
        department_id=dept_cse.id,
        designation='Assistant Professor',
        phone='+1-555-0105',
        account_status='active'
    )
    faculty_grace.set_password('password123')

    faculty_claude = User(
        name='Prof. Claude Shannon',
        email='claude.ece@college.edu',
        role='faculty',
        department_id=dept_ece.id,
        designation='Assistant Professor',
        phone='+1-555-0106',
        account_status='active'
    )
    faculty_claude.set_password('password123')

    db.session.add_all([admin, hod_cse, hod_ece, faculty_alan, faculty_grace, faculty_claude])
    db.session.flush()

    # Assign HODs to departments
    dept_cse.hod_id = hod_cse.id
    dept_ece.hod_id = hod_ece.id
    db.session.flush()

    # 4. Initialize Balances
    for fac in [faculty_alan, faculty_grace, faculty_claude]:
        init_default_balances(fac.id)

    # 5. Realistic Sample Leave Applications & Approvals
    # Alan Turing: 2d casual approved, 1d sick approved, 4d earned pending
    today = date.today()

    now_utc = datetime.now(timezone.utc)

    app1 = LeaveApplication(
        faculty_id=faculty_alan.id,
        department_id=dept_cse.id,
        leave_type='Casual Leave',
        start_date=today - timedelta(days=15),
        end_date=today - timedelta(days=14),
        number_of_days=2.0,
        reason='Attending family wedding ceremony',
        application_status='Approved',
        applied_date=now_utc - timedelta(days=20)
    )
    db.session.add(app1)
    db.session.flush()

    app1_approval = LeaveApproval(
        application_id=app1.id,
        hod_id=hod_cse.id,
        decision='Approved',
        remarks='Approved. Classes were rearranged with Prof. Grace.',
        decision_date=now_utc - timedelta(days=19)
    )
    db.session.add(app1_approval)

    # Deduct Alan's Casual Leave used days
    bal_alan_cl = LeaveBalance.query.filter_by(faculty_id=faculty_alan.id, leave_type='Casual Leave').first()
    if bal_alan_cl:
        bal_alan_cl.used_days += 2.0
        bal_alan_cl.remaining_days -= 2.0

    # Alan Turing: Pending Earned Leave
    app2 = LeaveApplication(
        faculty_id=faculty_alan.id,
        department_id=dept_cse.id,
        leave_type='Earned Leave',
        start_date=today + timedelta(days=7),
        end_date=today + timedelta(days=10),
        number_of_days=4.0,
        reason='Presenting research paper on Neural Computations at International Conference',
        application_status='Pending',
        applied_date=now_utc - timedelta(days=1)
    )
    db.session.add(app2)

    # Grace Hopper: Pending Casual Leave
    app3 = LeaveApplication(
        faculty_id=faculty_grace.id,
        department_id=dept_cse.id,
        leave_type='Casual Leave',
        start_date=today + timedelta(days=3),
        end_date=today + timedelta(days=4),
        number_of_days=2.0,
        reason='Personal work at municipal registrar office',
        application_status='Pending',
        applied_date=now_utc - timedelta(hours=8)
    )
    db.session.add(app3)

    # Claude Shannon: Approved Sick Leave
    app4 = LeaveApplication(
        faculty_id=faculty_claude.id,
        department_id=dept_ece.id,
        leave_type='Sick Leave',
        start_date=today - timedelta(days=5),
        end_date=today - timedelta(days=4),
        number_of_days=2.0,
        reason='Severe acute bronchitis prescribed bed rest',
        application_status='Approved',
        applied_date=now_utc - timedelta(days=6)
    )
    db.session.add(app4)
    db.session.flush()

    app4_approval = LeaveApproval(
        application_id=app4.id,
        hod_id=hod_ece.id,
        decision='Approved',
        remarks='Medical leave approved. Take good care.',
        decision_date=now_utc - timedelta(days=5)
    )
    db.session.add(app4_approval)

    bal_claude_sl = LeaveBalance.query.filter_by(faculty_id=faculty_claude.id, leave_type='Sick Leave').first()
    if bal_claude_sl:
        bal_claude_sl.used_days += 2.0
        bal_claude_sl.remaining_days -= 2.0

    db.session.commit()
    print("[SEED] Institutional seed data initialized successfully.")
