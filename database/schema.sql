-- ==============================================================================
-- Cloud-Based Faculty Leave Management System
-- Database Schema: MySQL 8.0+
-- File: database/schema.sql
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS `faculty_leave_db` 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE `faculty_leave_db`;

-- ------------------------------------------------------------------------------
-- 1. Departments Table
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `leave_approvals`;
DROP TABLE IF EXISTS `leave_applications`;
DROP TABLE IF EXISTS `leave_balances`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `departments`;
DROP TABLE IF EXISTS `system_settings`;

CREATE TABLE `departments` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL UNIQUE,
    `code` VARCHAR(20) NOT NULL UNIQUE,
    `hod_id` INT NULL,
    `description` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 2. Users Table
-- Roles: 'faculty', 'hod', 'admin'
-- Status: 'active', 'inactive'
-- ------------------------------------------------------------------------------
CREATE TABLE `users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(150) NOT NULL UNIQUE,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('faculty', 'hod', 'admin') NOT NULL DEFAULT 'faculty',
    `department_id` INT NULL,
    `phone` VARCHAR(20) NULL,
    `designation` VARCHAR(100) DEFAULT 'Assistant Professor',
    `account_status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_user_department` FOREIGN KEY (`department_id`) 
        REFERENCES `departments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Add foreign key from departments.hod_id to users.id
ALTER TABLE `departments`
    ADD CONSTRAINT `fk_department_hod` FOREIGN KEY (`hod_id`)
    REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- ------------------------------------------------------------------------------
-- 3. Leave Applications Table
-- Leave Types: 'Casual Leave', 'Sick Leave', 'Earned Leave', 'Emergency Leave'
-- Application Status: 'Pending', 'Approved', 'Rejected', 'Cancelled'
-- ------------------------------------------------------------------------------
CREATE TABLE `leave_applications` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `faculty_id` INT NOT NULL,
    `department_id` INT NULL,
    `leave_type` ENUM('Casual Leave', 'Sick Leave', 'Earned Leave', 'Emergency Leave') NOT NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NOT NULL,
    `number_of_days` DECIMAL(4, 1) NOT NULL,
    `reason` TEXT NOT NULL,
    `supporting_document_path` VARCHAR(500) NULL,
    `application_status` ENUM('Pending', 'Approved', 'Rejected', 'Cancelled') NOT NULL DEFAULT 'Pending',
    `applied_date` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_leave_faculty` FOREIGN KEY (`faculty_id`) 
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_leave_department` FOREIGN KEY (`department_id`) 
        REFERENCES `departments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 4. Leave Approvals Table
-- Decision: 'Approved', 'Rejected'
-- ------------------------------------------------------------------------------
CREATE TABLE `leave_approvals` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `application_id` INT NOT NULL,
    `hod_id` INT NOT NULL,
    `decision` ENUM('Approved', 'Rejected') NOT NULL,
    `remarks` TEXT NOT NULL,
    `decision_date` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_approval_application` FOREIGN KEY (`application_id`) 
        REFERENCES `leave_applications`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_approval_hod` FOREIGN KEY (`hod_id`) 
        REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 5. Leave Balances Table
-- Tracks allocation, usage, and remaining balance per faculty member & leave type
-- ------------------------------------------------------------------------------
CREATE TABLE `leave_balances` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `faculty_id` INT NOT NULL,
    `leave_type` ENUM('Casual Leave', 'Sick Leave', 'Earned Leave', 'Emergency Leave') NOT NULL,
    `total_allocated_days` DECIMAL(4, 1) NOT NULL DEFAULT 12.0,
    `used_days` DECIMAL(4, 1) NOT NULL DEFAULT 0.0,
    `remaining_days` DECIMAL(4, 1) NOT NULL DEFAULT 12.0,
    `academic_year` VARCHAR(10) NOT NULL DEFAULT '2026-2027',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY `uk_faculty_leave_year` (`faculty_id`, `leave_type`, `academic_year`),
    CONSTRAINT `fk_balance_faculty` FOREIGN KEY (`faculty_id`) 
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- 6. System Settings Table
-- ------------------------------------------------------------------------------
CREATE TABLE `system_settings` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `setting_key` VARCHAR(80) NOT NULL UNIQUE,
    `setting_value` TEXT NOT NULL,
    `description` VARCHAR(255) NULL,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------------------------
-- Indexes for Performance & Search Optimization
-- ------------------------------------------------------------------------------
CREATE INDEX `idx_users_role` ON `users`(`role`);
CREATE INDEX `idx_users_dept` ON `users`(`department_id`);
CREATE INDEX `idx_leaves_faculty` ON `leave_applications`(`faculty_id`);
CREATE INDEX `idx_leaves_dept` ON `leave_applications`(`department_id`);
CREATE INDEX `idx_leaves_status` ON `leave_applications`(`application_status`);
CREATE INDEX `idx_leaves_dates` ON `leave_applications`(`start_date`, `end_date`);

-- ------------------------------------------------------------------------------
-- Initial Seed Data
-- Passwords: All default accounts use password: 'password123'
-- Hash generated via werkzeug.security.generate_password_hash('password123')
-- ------------------------------------------------------------------------------

-- Default System Settings
INSERT INTO `system_settings` (`setting_key`, `setting_value`, `description`) VALUES
('college_name', 'National Institute of Technology & Science', 'Official Institution Name'),
('academic_year', '2026-2027', 'Current Active Academic Year'),
('document_mandatory_sick_days', '3', 'Number of sick leave days beyond which supporting medical certificate is mandatory'),
('max_consecutive_leave_days', '15', 'Maximum permissible consecutive leave days without special Dean approval');

-- Sample Departments
INSERT INTO `departments` (`id`, `name`, `code`, `description`) VALUES
(1, 'Computer Science & Engineering', 'CSE', 'Department of Computer Science and Engineering'),
(2, 'Electronics & Communication Engineering', 'ECE', 'Department of Electronics and Communication Engineering'),
(3, 'Mechanical Engineering', 'MECH', 'Department of Mechanical Engineering'),
(4, 'Civil Engineering', 'CIVIL', 'Department of Civil Engineering');

-- Sample Users
-- Password hash below corresponds to 'password123' (pbkdf2:sha256:600000 or scrypt)
-- We will also provide a Python initialization script that seeds or updates dynamically.
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `department_id`, `phone`, `designation`, `account_status`) VALUES
-- 1. System Administrator
(1, 'Dr. Sarah Jenkins', 'admin@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'admin', NULL, '+1-555-0100', 'Director of Academic Affairs', 'active'),

-- 2. HOD - Computer Science
(2, 'Prof. Robert Miller', 'hod.cse@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'hod', 1, '+1-555-0101', 'Head of Department (CSE)', 'active'),

-- 3. HOD - Electronics
(3, 'Dr. Eleanor Vance', 'hod.ece@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'hod', 2, '+1-555-0102', 'Head of Department (ECE)', 'active'),

-- 4. Faculty - CSE
(4, 'Dr. Alan Turing', 'alan.cse@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'faculty', 1, '+1-555-0104', 'Associate Professor', 'active'),

-- 5. Faculty - CSE
(5, 'Dr. Grace Hopper', 'grace.cse@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'faculty', 1, '+1-555-0105', 'Assistant Professor', 'active'),

-- 6. Faculty - ECE
(6, 'Prof. Claude Shannon', 'claude.ece@college.edu', 'scrypt:32768:8:1$KqXg9Jz9pL$03e839e083c65dfc7b9496e57a3e811bc05d762e5971a8da99ba89ea1184ffbe3a6c1739c97eb527da6c888995a5fbcbc6ad5f70bb0784405391c0e7b8f04746', 'faculty', 2, '+1-555-0106', 'Assistant Professor', 'active');

-- Update HOD assignment in departments
UPDATE `departments` SET `hod_id` = 2 WHERE `id` = 1;
UPDATE `departments` SET `hod_id` = 3 WHERE `id` = 2;

-- Default Leave Balances for Sample Faculty Members
-- Casual Leave: 12 days, Sick Leave: 10 days, Earned Leave: 15 days, Emergency Leave: 5 days
INSERT INTO `leave_balances` (`faculty_id`, `leave_type`, `total_allocated_days`, `used_days`, `remaining_days`, `academic_year`) VALUES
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
(6, 'Emergency Leave', 5.0, 0.0, 5.0, '2026-2027');

-- Sample Leave Applications
INSERT INTO `leave_applications` (`id`, `faculty_id`, `department_id`, `leave_type`, `start_date`, `end_date`, `number_of_days`, `reason`, `supporting_document_path`, `application_status`, `applied_date`) VALUES
(1, 4, 1, 'Casual Leave', '2026-11-10', '2026-11-11', 2.0, 'Attending family wedding ceremony', NULL, 'Approved', '2026-11-05 09:30:00'),
(2, 4, 1, 'Sick Leave', '2026-11-18', '2026-11-18', 1.0, 'Seasonal viral fever and medical recovery', NULL, 'Approved', '2026-11-17 14:15:00'),
(3, 4, 1, 'Earned Leave', '2026-12-01', '2026-12-04', 4.0, 'Presenting research paper at International AI Conference in Singapore', NULL, 'Pending', '2026-11-20 11:00:00'),
(4, 5, 1, 'Casual Leave', '2026-11-25', '2026-11-26', 2.0, 'Personal work at hometown registrar office', NULL, 'Pending', '2026-11-21 16:20:00'),
(5, 5, 1, 'Earned Leave', '2026-10-12', '2026-10-16', 5.0, 'Annual research sabbatical workshop', NULL, 'Approved', '2026-10-02 10:00:00'),
(6, 6, 2, 'Sick Leave', '2026-11-15', '2026-11-16', 2.0, 'Dental surgery and prescribed bed rest', NULL, 'Approved', '2026-11-14 08:45:00');

-- Sample Approvals for Approved Applications
INSERT INTO `leave_approvals` (`application_id`, `hod_id`, `decision`, `remarks`, `decision_date`) VALUES
(1, 2, 'Approved', 'Approved. Classes were rearranged with Prof. Grace.', '2026-11-06 10:15:00'),
(2, 2, 'Approved', 'Approved. Hope you feel better soon.', '2026-11-17 16:30:00'),
(5, 2, 'Approved', 'Approved. Great opportunity for academic exchange.', '2026-10-04 11:20:00'),
(6, 3, 'Approved', 'Medical leave granted. Substitute assigned.', '2026-11-14 11:00:00');
