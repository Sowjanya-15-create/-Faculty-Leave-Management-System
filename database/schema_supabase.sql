-- ==============================================================================
-- Cloud-Based Faculty Leave Management System
-- Supabase PostgreSQL Database Schema
-- File: database/schema_supabase.sql
-- Compatible with Supabase PostgreSQL 15+ / Session Pooler
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Departments Table
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(20) NOT NULL UNIQUE,
    hod_id INTEGER NULL,
    description VARCHAR(255) NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- 2. Users Table
-- Roles: 'faculty', 'hod', 'admin'
-- Status: 'active', 'inactive'
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'faculty' CHECK (role IN ('faculty', 'hod', 'admin')),
    department_id INTEGER NULL,
    phone VARCHAR(20) NULL,
    designation VARCHAR(100) DEFAULT 'Assistant Professor',
    account_status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'inactive')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_user_department FOREIGN KEY (department_id) 
        REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE
);

-- Add foreign key from departments.hod_id to users.id if not already present
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'fk_department_hod'
    ) THEN
        ALTER TABLE departments
            ADD CONSTRAINT fk_department_hod FOREIGN KEY (hod_id)
            REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 3. Faculty View
-- Dedicated view of all users with role 'faculty'
-- ------------------------------------------------------------------------------
CREATE OR REPLACE VIEW faculty AS
SELECT 
    u.id,
    u.name,
    u.email,
    u.department_id,
    d.name AS department_name,
    d.code AS department_code,
    u.phone,
    u.designation,
    u.account_status,
    u.created_at,
    u.updated_at
FROM users u
LEFT JOIN departments d ON u.department_id = d.id
WHERE u.role = 'faculty';

-- ------------------------------------------------------------------------------
-- 4. Leave Applications Table
-- Leave Types: 'Casual Leave', 'Sick Leave', 'Earned Leave', 'Emergency Leave'
-- Application Status: 'Pending', 'Approved', 'Rejected', 'Cancelled'
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS leave_applications (
    id SERIAL PRIMARY KEY,
    faculty_id INTEGER NOT NULL,
    department_id INTEGER NULL,
    leave_type VARCHAR(50) NOT NULL CHECK (leave_type IN ('Casual Leave', 'Sick Leave', 'Earned Leave', 'Emergency Leave')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    number_of_days NUMERIC(4, 1) NOT NULL,
    reason TEXT NOT NULL,
    supporting_document_path VARCHAR(500) NULL,
    application_status VARCHAR(30) NOT NULL DEFAULT 'Pending' CHECK (application_status IN ('Pending', 'Approved', 'Rejected', 'Cancelled')),
    applied_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_leave_faculty FOREIGN KEY (faculty_id) 
        REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_leave_department FOREIGN KEY (department_id) 
        REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE
);

-- ------------------------------------------------------------------------------
-- 5. Leave Approvals Table
-- Decision: 'Approved', 'Rejected'
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS leave_approvals (
    id SERIAL PRIMARY KEY,
    application_id INTEGER NOT NULL UNIQUE,
    hod_id INTEGER NOT NULL,
    decision VARCHAR(20) NOT NULL CHECK (decision IN ('Approved', 'Rejected')),
    remarks TEXT NOT NULL,
    decision_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_approval_application FOREIGN KEY (application_id) 
        REFERENCES leave_applications(id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_approval_hod FOREIGN KEY (hod_id) 
        REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE
);

-- ------------------------------------------------------------------------------
-- 6. Leave Balances Table
-- Tracks allocation, usage, and remaining balance per faculty member & leave type
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS leave_balances (
    id SERIAL PRIMARY KEY,
    faculty_id INTEGER NOT NULL,
    leave_type VARCHAR(50) NOT NULL CHECK (leave_type IN ('Casual Leave', 'Sick Leave', 'Earned Leave', 'Emergency Leave')),
    total_allocated_days NUMERIC(4, 1) NOT NULL DEFAULT 12.0,
    used_days NUMERIC(4, 1) NOT NULL DEFAULT 0.0,
    remaining_days NUMERIC(4, 1) NOT NULL DEFAULT 12.0,
    academic_year VARCHAR(20) NOT NULL DEFAULT '2026-2027',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_faculty_leave_year UNIQUE (faculty_id, leave_type, academic_year),
    CONSTRAINT fk_balance_faculty FOREIGN KEY (faculty_id) 
        REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- ------------------------------------------------------------------------------
-- 7. System Settings Table
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_settings (
    id SERIAL PRIMARY KEY,
    setting_key VARCHAR(80) NOT NULL UNIQUE,
    setting_value TEXT NOT NULL,
    description VARCHAR(255) NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ------------------------------------------------------------------------------
-- Indexes for Search & Filter Performance
-- ------------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_dept ON users(department_id);
CREATE INDEX IF NOT EXISTS idx_leaves_faculty ON leave_applications(faculty_id);
CREATE INDEX IF NOT EXISTS idx_leaves_dept ON leave_applications(department_id);
CREATE INDEX IF NOT EXISTS idx_leaves_status ON leave_applications(application_status);
CREATE INDEX IF NOT EXISTS idx_leaves_dates ON leave_applications(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_balances_faculty ON leave_balances(faculty_id);

-- ------------------------------------------------------------------------------
-- Initial Seed Data (Only inserted if not already present)
-- Passwords: All default accounts use 'password123'
-- ------------------------------------------------------------------------------

-- Default System Settings
INSERT INTO system_settings (setting_key, setting_value, description)
VALUES
    ('college_name', 'National Institute of Technology & Science', 'Official Institution Name'),
    ('academic_year', '2026-2027', 'Current Active Academic Year'),
    ('document_mandatory_sick_days', '3', 'Threshold requiring medical document'),
    ('max_consecutive_leave_days', '15', 'Maximum permissible consecutive leave days')
ON CONFLICT (setting_key) DO NOTHING;

-- Sample Departments
INSERT INTO departments (id, name, code, description)
VALUES
    (1, 'Computer Science & Engineering', 'CSE', 'Department of Computer Science and Engineering'),
    (2, 'Electronics & Communication Engineering', 'ECE', 'Department of Electronics and Communication Engineering'),
    (3, 'Mechanical Engineering', 'MECH', 'Department of Mechanical Engineering'),
    (4, 'Civil Engineering', 'CIVIL', 'Department of Civil Engineering')
ON CONFLICT (id) DO NOTHING;

-- Reset sequence for departments
SELECT setval('departments_id_seq', (SELECT MAX(id) FROM departments));

-- Sample Users (Admin, HODs, Faculty)
INSERT INTO users (id, name, email, password_hash, role, department_id, phone, designation, account_status)
VALUES
    (1, 'Dr. Sarah Jenkins', 'admin@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'admin', NULL, '+1-555-0100', 'Director of Academic Affairs', 'active'),
    (2, 'Prof. Robert Miller', 'hod.cse@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'hod', 1, '+1-555-0101', 'Head of Department (CSE)', 'active'),
    (3, 'Dr. Eleanor Vance', 'hod.ece@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'hod', 2, '+1-555-0102', 'Head of Department (ECE)', 'active'),
    (4, 'Dr. Alan Turing', 'alan.cse@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'faculty', 1, '+1-555-0104', 'Associate Professor', 'active'),
    (5, 'Dr. Grace Hopper', 'grace.cse@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'faculty', 1, '+1-555-0105', 'Assistant Professor', 'active'),
    (6, 'Prof. Claude Shannon', 'claude.ece@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'faculty', 2, '+1-555-0106', 'Assistant Professor', 'active')
ON CONFLICT (id) DO NOTHING;

-- Reset sequence for users
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

-- Update HOD assignment in departments
UPDATE departments SET hod_id = 2 WHERE id = 1 AND hod_id IS NULL;
UPDATE departments SET hod_id = 3 WHERE id = 2 AND hod_id IS NULL;

-- Default Balances for Sample Faculty
INSERT INTO leave_balances (faculty_id, leave_type, total_allocated_days, used_days, remaining_days, academic_year)
VALUES
    (4, 'Casual Leave', 12.0, 2.0, 10.0, '2026-2027'),
    (4, 'Sick Leave', 10.0, 1.0, 9.0, '2026-2027'),
    (4, 'Earned Leave', 15.0, 0.0, 15.0, '2026-2027'),
    (4, 'Emergency Leave', 5.0, 0.0, 5.0, '2026-2027'),
    (5, 'Casual Leave', 12.0, 3.0, 9.0, '2026-2027'),
    (5, 'Sick Leave', 10.0, 0.0, 10.0, '2026-2027'),
    (5, 'Earned Leave', 15.0, 5.0, 10.0, '2026-2027'),
    (5, 'Emergency Leave', 5.0, 0.0, 5.0, '2026-2027'),
    (6, 'Casual Leave', 12.0, 1.0, 11.0, '2026-2027'),
    (6, 'Sick Leave', 10.0, 2.0, 8.0, '2026-2027'),
    (6, 'Earned Leave', 15.0, 0.0, 15.0, '2026-2027'),
    (6, 'Emergency Leave', 5.0, 0.0, 5.0, '2026-2027')
ON CONFLICT (faculty_id, leave_type, academic_year) DO NOTHING;
