# REST API Documentation

**Base URL**: `http://localhost:5000` (Local) or `https://<your-cloud-domain>`

All secured endpoints require the `Authorization` header:
```http
Authorization: Bearer <jwt_token>
```

---

## 1. Authentication & Profile Endpoints

### 1.1 User Login
* **Endpoint**: `POST /api/auth/login`
* **Access**: Public
* **Payload**:
  ```json
  {
    "email": "alan.cse@college.edu",
    "password": "password123"
  }
  ```
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Login successful.",
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": 4,
      "name": "Dr. Alan Turing",
      "email": "alan.cse@college.edu",
      "role": "faculty",
      "department_id": 1,
      "department_name": "Computer Science & Engineering",
      "department_code": "CSE",
      "designation": "Associate Professor",
      "phone": "+1-555-0104",
      "account_status": "active"
    }
  }
  ```

### 1.2 Faculty Registration
* **Endpoint**: `POST /api/auth/register`
* **Access**: Public
* **Payload**:
  ```json
  {
    "name": "Dr. John von Neumann",
    "email": "john.cse@college.edu",
    "password": "password123",
    "department_id": 1,
    "phone": "+1-555-0190",
    "designation": "Assistant Professor"
  }
  ```
* **Success Response (201 Created)**: Returns JWT token and newly created faculty object with automatically initialized leave balances (Casual, Sick, Earned, Emergency).

### 1.3 Get Current User Session
* **Endpoint**: `GET /api/auth/me`
* **Access**: Protected (Any Role)
* **Success Response (200 OK)**: Returns the current user profile.

### 1.4 Update Personal Profile
* **Endpoint**: `PUT /api/auth/profile`
* **Access**: Protected (Any Role)
* **Payload**:
  ```json
  {
    "name": "Dr. Alan Turing",
    "phone": "+1-555-0199",
    "designation": "Professor"
  }
  ```

### 1.5 Change Password
* **Endpoint**: `POST /api/auth/change-password`
* **Access**: Protected (Any Role)
* **Payload**:
  ```json
  {
    "old_password": "password123",
    "new_password": "newSecurePassword2026!"
  }
  ```

---

## 2. Faculty Endpoints

### 2.1 Get My Leave Applications
* **Endpoint**: `GET /api/faculty/leaves`
* **Access**: Faculty
* **Query Parameters**:
  - `status`: Optional filter (`Pending`, `Approved`, `Rejected`, `Cancelled`, `all`)
  - `leave_type`: Optional filter (`Casual Leave`, `Sick Leave`, etc.)
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "leaves": [
      {
        "id": 12,
        "leave_type": "Casual Leave",
        "start_date": "2026-12-15",
        "end_date": "2026-12-16",
        "number_of_days": 2.0,
        "reason": "Family wedding ceremony",
        "application_status": "Pending",
        "has_document": false,
        "applied_date": "2026-11-22 10:30:00",
        "approval": null
      }
    ]
  }
  ```

### 2.2 Submit Leave Application
* **Endpoint**: `POST /api/faculty/leaves`
* **Access**: Faculty
* **Content-Type**: `multipart/form-data` or `application/json`
* **Fields**:
  - `leave_type`: `"Casual Leave"` | `"Sick Leave"` | `"Earned Leave"` | `"Emergency Leave"`
  - `start_date`: `"YYYY-MM-DD"`
  - `end_date`: `"YYYY-MM-DD"`
  - `reason`: `"Text reason"`
  - `document`: Optional file (PDF, PNG, JPG, DOC)
* **Validation**:
  - Checks if `start_date` <= `end_date`.
  - Checks if duration <= max permissible days (default 15).
  - Checks for overlapping Pending or Approved leaves.
  - Checks if faculty has sufficient remaining quota for the selected leave type.
  - Checks if medical certificate is attached for Sick Leave >= 3 days.

### 2.3 Cancel Pending Leave Application
* **Endpoint**: `POST /api/faculty/leaves/<leave_id>/cancel`
* **Access**: Faculty (Must own the leave application)
* **Success Response (200 OK)**: Updates status to `Cancelled`.

### 2.4 Get My Leave Balances
* **Endpoint**: `GET /api/faculty/balances`
* **Access**: Faculty
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "balances": [
      {
        "id": 1,
        "leave_type": "Casual Leave",
        "total_allocated_days": 12.0,
        "used_days": 2.0,
        "remaining_days": 10.0,
        "academic_year": "2026-2027"
      }
    ]
  }
  ```

---

## 3. Head of Department (HOD) Endpoints

### 3.1 Get Department Leave Requests
* **Endpoint**: `GET /api/hod/leaves`
* **Access**: HOD, Admin
* **Query Parameters**: `status`, `leave_type`, `faculty_name`, `start_date`, `end_date`
* **Scope**: Returns requests strictly belonging to the HOD's assigned department.

### 3.2 Review Leave Application (Approve / Reject)
* **Endpoint**: `POST /api/hod/leaves/<leave_id>/review`
* **Access**: HOD
* **Payload**:
  ```json
  {
    "decision": "Approved",
    "remarks": "Approved. Classes reassigned to Dr. Hopper."
  }
  ```
* **Side-Effect**:
  - If `decision == "Approved"`: Status becomes `Approved`, and the applicant's `used_days` is incremented and `remaining_days` is deducted automatically in `leave_balances`.
  - If `decision == "Rejected"`: Status becomes `Rejected`. No balance deduction occurs.

### 3.3 Get Department Faculty Directory
* **Endpoint**: `GET /api/hod/faculty`
* **Access**: HOD, Admin
* **Returns**: List of faculty in department with their current leave quotas and contact details.

### 3.4 Get Department Statistics
* **Endpoint**: `GET /api/hod/stats`
* **Access**: HOD, Admin
* **Returns**: Total faculty count, pending requests, approved, rejected, and breakdown by leave category.

---

## 4. Administrator Endpoints

### 4.1 User Account Management
* `GET /api/admin/users`: List all users with filtering by `role`, `department_id`, `status`, and `search`.
* `POST /api/admin/users`: Create a new Faculty, HOD, or Administrator account.
* `PUT /api/admin/users/<id>`: Update user details, role, department, or reset password.
* `POST /api/admin/users/<id>/toggle-status`: Activate or deactivate account access.

### 4.2 Department Management
* `GET /api/admin/departments`: List all departments with HOD details and faculty count.
* `POST /api/admin/departments`: Create a new department with code, name, and optional HOD.
* `PUT /api/admin/departments/<id>`: Update department info and assign/reassign HOD.
* `DELETE /api/admin/departments/<id>`: Delete department.

### 4.3 Master Leaves Oversight
* `GET /api/admin/leaves`: College-wide leave monitor with multi-department filtering.

### 4.4 Quota & Balances Management
* `GET /api/admin/balances`: View all faculty quota balances.
* `PUT /api/admin/balances/<id>`: Adjust total allocated or used days.

### 4.5 College Metrics & Report Export
* `GET /api/admin/stats`: Institution-wide statistical summary.
* `GET /api/admin/reports/export`: Generates downloadable CSV report of leaves.

### 4.6 System Settings
* `GET /api/admin/settings`: View system policy settings.
* `PUT /api/admin/settings`: Update college name, academic year, mandatory document thresholds, etc.

---

## 5. Common & System Endpoints

* `GET /api/health`: Health probe endpoint for cloud load balancers and deployment verification.
* `GET /api/departments`: Public list of active departments for registration dropdown.
* `GET /api/documents/<filename>`: Secure document download and preview endpoint.
* `POST /api/seed`: Re-seeds standard demonstration accounts and records if empty.
