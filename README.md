# Cloud-Based Faculty Leave Management System

A production-ready, full-stack, college-level cloud web application designed to digitize and automate faculty leave management in higher educational institutions.

Built with **React.js**, **Python Flask REST API**, **SQLAlchemy ORM**, **MySQL 8.0**, and **Cloud-Provider Independent Deployment Support** (AWS, Microsoft Azure, Google Cloud Platform).

---

## 1. Project Overview & Highlights

* **Automated Institutional Workflow**: Digitizes leave submission, HOD review/decision, remarks tracking, and atomic quota balance deductions.
* **Three Dedicated Role Dashboards**:
  1. **Faculty Dashboard**: Apply for leave, upload supporting medical/conference documents, track real-time approval status, view quota gauges, and cancel pending applications.
  2. **HOD Dashboard**: Department-scoped request queue, faculty review modal, approval/rejection with mandatory remarks, and department-wide historical archives.
  3. **Admin Dashboard**: Full faculty/HOD management, academic department creation, HOD assignment, college-wide leave oversight, quota adjustments, downloadable CSV reports, and institutional policies.
* **Modern UI/UX**: Built with React and Plus Jakarta Sans typography, featuring Light and Dark modes, animated status badges, real-time balance progress bars, and document preview modals.
* **Cloud-Provider Agnostic**: Ready for deployment to AWS, Azure, or GCP with abstracted cloud storage (AWS S3, Azure Blob, GCP Cloud Storage, or Local Disk).
* **Zero-Friction Local Testing**: Automatically connects to local MySQL if running, or seamlessly falls back to a self-seeding SQLite database (`faculty_leave.db`) so anyone can run and test the full application immediately in VS Code without setup errors.

---

## 2. Technology Stack

* **Frontend**: React.js (Vite), JavaScript (ES Modules), HTML5, CSS3 Custom Properties (Design System with Light/Dark Themes), Lucide Icons.
* **Backend**: Python 3.10+, Flask Framework, RESTful API Architecture, Flask-CORS, Werkzeug.
* **Authentication**: Stateless JSON Web Tokens (PyJWT) with Role-Based Access Control (RBAC) and password hashing via Scrypt/PBKDF2.
* **Database & ORM**: MySQL 8.0+ / SQLite, SQLAlchemy ORM with connection pooling.
* **Containerization & Cloud**: Docker, Docker Compose, Nginx, Gunicorn.

---

## 3. Pre-Configured Test Accounts

All accounts use the default password: **`password123`**
*(The login page features 1-click Instant Demo Account Pills to auto-fill credentials instantly!)*

| Role | Name | Institutional Email | Department | Password |
|---|---|---|---|---|
| **Administrator** | Dr. Sarah Jenkins | `admin@college.edu` | Academic Affairs | `password123` |
| **HOD (CSE)** | Prof. Robert Miller | `hod.cse@college.edu` | Computer Science & Eng. | `password123` |
| **HOD (ECE)** | Dr. Eleanor Vance | `hod.ece@college.edu` | Electronics & Comm. Eng. | `password123` |
| **Faculty (CSE)** | Dr. Alan Turing | `alan.cse@college.edu` | Computer Science & Eng. | `password123` |
| **Faculty (CSE)** | Dr. Grace Hopper | `grace.cse@college.edu` | Computer Science & Eng. | `password123` |
| **Faculty (ECE)** | Prof. Claude Shannon | `claude.ece@college.edu` | Electronics & Comm. Eng. | `password123` |

---

## 4. Step-by-Step Instructions to Run in VS Code on Windows

### Step 1: Open the Project in VS Code
Open VS Code, press `Ctrl + K, Ctrl + O`, and select the folder:
`c:\Users\Sowjanya V\Desktop\Faculty Leave Management`

### Step 2: Initialize Environment Variables
Open a PowerShell terminal in VS Code:
```powershell
Copy-Item .env.example .env
```

### Step 3: Start the Backend REST API Server
In the PowerShell terminal:
```powershell
# Navigate to the backend directory
cd backend

# (Optional) Install Python packages if running on a new machine
pip install -r requirements.txt

# Start the Flask API
python run.py
```
* The backend API server starts at: **`http://127.0.0.1:5000`**
* Health check: **`http://127.0.0.1:5000/api/health`**
* Initial demo departments, faculty, balances, and leaves are seeded automatically on first run!

### Step 4: Start the React Frontend
Open a **second** PowerShell terminal in VS Code (`Ctrl + Shift + \``):
```powershell
# Navigate to the frontend directory
cd frontend

# Start the Vite development server
npm run dev
```
* Open your browser and navigate to: **`http://localhost:3000`**
* Click any of the **Instant Demo Account pills** (e.g. *Faculty (CSE)* or *College Admin*) to test all modules right away.

---

## 5. Running with Docker Compose

Run the entire multi-tier stack (MySQL 8.0 Database + Python Flask API + React/Nginx Frontend) with one command:

```powershell
docker-compose up -d --build
```
Access the application:
* **Web UI**: `http://localhost:3000`
* **Backend API**: `http://localhost:5000`
* **MySQL Database Port**: `localhost:3306`

---

## 6. Automated Testing & Validation

The backend includes a comprehensive unit test suite covering logins, leave applications, HOD approval workflows, balance deductions, department scoping, and role restrictions.

To run the automated tests:
```powershell
cd backend
python -m unittest test_api.py
```
**Test Results**: `Ran 8 tests ... OK` (100% pass rate).

---

## 7. Project Directory Structure

```
faculty-leave-management/
├── backend/
│   ├── app/
│   │   ├── middleware/      # JWT auth & Role-Based Access Control (RBAC)
│   │   ├── models/          # SQLAlchemy Database Models (User, Leave, Dept, Balance, etc.)
│   │   ├── routes/          # REST API Route Blueprints (Auth, Faculty, HOD, Admin, Common)
│   │   ├── services/        # Business logic (Leave calculation, storage adapter, auto-seeder)
│   │   └── __init__.py      # Flask application factory with DB fallback
│   ├── config/              # Environment-based configuration
│   ├── uploads/             # Supporting document storage directory
│   ├── Dockerfile           # Production Python/Gunicorn Docker image
│   ├── requirements.txt     # Python backend dependencies
│   ├── run.py               # Backend server entrypoint
│   └── test_api.py          # Automated unit test suite
├── database/
│   └── schema.sql           # Complete MySQL 8.0 schema with constraints & seed data
├── documentation/
│   ├── architecture.md      # Architecture diagrams, protocols & ER diagrams
│   ├── api_documentation.md # Detailed REST API endpoint specifications
│   └── deployment_guide.md  # AWS, Azure, GCP & Windows setup playbooks
├── frontend/
│   ├── public/              # Static public assets
│   ├── src/
│   │   ├── components/      # Navbar, Sidebar, Modals, DocumentViewer, Toasts
│   │   ├── dashboards/      # FacultyDashboard, HODDashboard, AdminDashboard
│   │   ├── pages/           # LoginPage & Faculty Registration
│   │   ├── services/        # API client wrapper
│   │   ├── styles/          # Modern responsive CSS design system (Light/Dark themes)
│   │   ├── App.jsx          # Root application component
│   │   └── main.jsx         # React DOM mount point
│   ├── Dockerfile           # Production multi-stage Nginx Docker image
│   ├── nginx.conf           # Reverse proxy configuration
│   ├── package.json         # Node.js dependencies & scripts
│   └── vite.config.js       # Vite build configuration with /api proxy
├── .env.example             # Template for confidential environment variables
├── .gitignore               # Ignored files (node_modules, venv, db files)
├── docker-compose.yml       # Multi-container orchestration (MySQL + Flask + React)
└── README.md                # Project documentation and guide
```

---

## 8. Cloud Architecture & Deployment Summary

The system is engineered for zero-lock-in cloud deployments:

| Cloud Platform | Web Tier (Frontend) | API Tier (Backend) | Database Tier | Object Storage Tier |
|---|---|---|---|---|
| **AWS** | AWS Amplify / S3 + CloudFront | AWS App Runner / ECS Fargate | Amazon RDS for MySQL | Amazon S3 Bucket |
| **Azure** | Azure Static Web Apps | Azure App Service (Linux) | Azure Database for MySQL | Azure Blob Storage |
| **GCP** | Firebase Hosting / Cloud CDN | Google Cloud Run | Cloud SQL for MySQL | Google Cloud Storage |

For complete cloud deployment instructions and architecture diagrams, see [architecture.md](file:///c:/Users/Sowjanya%20V/Desktop/Faculty%20Leave%20Management/documentation/architecture.md) and [deployment_guide.md](file:///c:/Users/Sowjanya%20V/Desktop/Faculty%20Leave%20Management/documentation/deployment_guide.md).
