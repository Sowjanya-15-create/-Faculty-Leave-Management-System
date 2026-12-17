# System Architecture: Cloud-Based Faculty Leave Management System

## 1. Executive Summary

The **Cloud-Based Faculty Leave Management System** is a production-grade, 3-tier web application designed to automate and streamline the lifecycle of leave requests for higher educational institutions. It provides role-specific dashboards for **Faculty Members**, **Heads of Departments (HODs)**, and **College Administrators**, enforcing strict institutional policies, department-scoped workflows, and quota management.

The system is engineered to be **cloud-provider agnostic**, allowing deployment to **AWS**, **Microsoft Azure**, or **Google Cloud Platform** without modifying core application code.

---

## 2. Architectural Diagram

```mermaid
graph TD
    subgraph ClientLayer["Client Layer (Browser / Mobile / Tablet)"]
        UI["React.js Single Page Application (SPA)<br/>• Light & Dark Theme System<br/>• Role Dashboards (Faculty, HOD, Admin)<br/>• Real-Time Balance Gauges<br/>• Document Previewer Modal"]
    end

    subgraph GatewayLayer["Ingress & Cloud Gateway"]
        LB["Cloud Load Balancer / Reverse Proxy (Nginx / ALB / Ingress)"]
    end

    subgraph ApplicationLayer["Application Tier (Flask REST API)"]
        WSGI["Gunicorn / Waitress WSGI Server"]
        App["Flask REST API Engine"]
        AuthMiddleware["JWT RBAC Middleware<br/>• Token Verification<br/>• Role Enforcement<br/>• Department Scoping"]
        LeaveService["Leave Business Logic<br/>• Date Overlap Validation<br/>• Quota Deduction<br/>• Medical Threshold Enforcement"]
        StorageAdapter["Cloud Storage Abstraction<br/>(Local Disk / AWS S3 / Azure Blob / GCS)"]
    end

    subgraph DataLayer["Persistence & Centralized Storage Tier"]
        DB[("Central Relational Database<br/>(MySQL 8.0 / RDS / Cloud SQL)<br/>• Users, Depts, Balances, Leaves")]
        BlobStore[("Cloud Object Storage<br/>(AWS S3 / Azure Blob / GCS)<br/>• Medical Certificates & Letters")]
    end

    UI -->|"HTTPS / REST API Calls (JWT Bearer Token)"| LB
    LB -->|"Reverse Proxy"| WSGI
    WSGI --> App
    App --> AuthMiddleware
    AuthMiddleware --> LeaveService
    LeaveService -->|"SQLAlchemy ORM (Connection Pool)"| DB
    LeaveService --> StorageAdapter
    StorageAdapter --> BlobStore
```

---

## 3. Communication Protocols

### 3.1 Frontend to Backend Communication
1. **Stateless RESTful APIs**: The React frontend interacts with the backend strictly through JSON-formatted RESTful endpoints over HTTPS.
2. **Authentication via JSON Web Tokens (JWT)**: Upon successful login, the backend issues a signed HS256 JWT containing `user_id`, `email`, `role`, and `department_id`.
3. **Authorization Header**: For all protected requests, the frontend sends the token via the standard HTTP header:
   ```http
   Authorization: Bearer <jwt_token>
   ```
4. **Multipart File Uploads**: When documents (e.g. medical certificates or conference invites) are submitted, the frontend transmits a `multipart/form-data` payload directly to the Flask backend, which validates the file type, generates a cryptographically random UUID prefix, and delegates to the configured cloud storage adapter.

### 3.2 Backend to Database Communication
1. **SQLAlchemy Object-Relational Mapper (ORM)**: Translates Python models into standard SQL queries, preventing SQL injection vulnerabilities.
2. **Connection Pooling & Pre-ping**: Utilizes pool recycling (`pool_recycle=280`) and active health verification (`pool_pre_ping=True`) to maintain persistent database connections to cloud-managed databases (AWS RDS, Azure Database for MySQL, or GCP Cloud SQL).
3. **Local Development Fallback**: If a local MySQL server is not detected, the backend gracefully switches to a local SQLite database instance (`faculty_leave.db`), ensuring zero-friction local development without modifying configuration.

---

## 4. Entity-Relationship (ER) Model

```mermaid
erDiagram
    DEPARTMENTS ||--o{ USERS : "belongs to"
    DEPARTMENTS ||--o| USERS : "headed by (HOD)"
    USERS ||--o{ LEAVE_APPLICATIONS : "submits"
    DEPARTMENTS ||--o{ LEAVE_APPLICATIONS : "scoped to"
    USERS ||--o{ LEAVE_BALANCES : "allocated"
    LEAVE_APPLICATIONS ||--o| LEAVE_APPROVALS : "reviewed by"
    USERS ||--o{ LEAVE_APPROVALS : "approves/rejects"

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role "faculty | hod | admin"
        int department_id FK
        string phone
        string designation
        string account_status "active | inactive"
        datetime created_at
    }

    DEPARTMENTS {
        int id PK
        string name UK
        string code UK
        int hod_id FK
        string description
        datetime created_at
    }

    LEAVE_APPLICATIONS {
        int id PK
        int faculty_id FK
        int department_id FK
        string leave_type "Casual | Sick | Earned | Emergency"
        date start_date
        date end_date
        float number_of_days
        text reason
        string supporting_document_path
        string application_status "Pending | Approved | Rejected | Cancelled"
        datetime applied_date
    }

    LEAVE_APPROVALS {
        int id PK
        int application_id FK
        int hod_id FK
        string decision "Approved | Rejected"
        text remarks
        datetime decision_date
    }

    LEAVE_BALANCES {
        int id PK
        int faculty_id FK
        string leave_type
        float total_allocated_days
        float used_days
        float remaining_days
        string academic_year
    }

    SYSTEM_SETTINGS {
        int id PK
        string setting_key UK
        text setting_value
        string description
    }
```

---

## 5. Security & Access Control (RBAC)

The system implements Role-Based Access Control at both the API and UI levels:

| Security Rule | Description |
|---|---|
| **Password Hashing** | Uses PBKDF2/Scrypt with salt via `werkzeug.security` for all stored passwords. Plain text passwords are never stored or logged. |
| **Department Scoping** | HODs can **only** view, approve, or reject leave requests submitted by faculty in their assigned department. Cross-department review attempts return `403 Forbidden`. |
| **Self-Approval Prevention** | Faculty members and HODs cannot review or approve their own leave applications. |
| **Tamper Resistance** | Leave balance deduction occurs **strictly upon HOD approval** inside an atomic database transaction. |
| **Document Validation** | Uploaded documents are restricted to safe MIME types (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.doc`, `.docx`) with maximum file size caps (16 MB) and sanitized filenames via `secure_filename`. |
