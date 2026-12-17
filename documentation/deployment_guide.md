# Cloud Deployment Guide: Faculty Leave Management System

This guide outlines step-by-step procedures for running the project locally in **VS Code on Windows**, running it via **Docker Compose**, and deploying to major cloud platforms: **AWS**, **Microsoft Azure**, and **Google Cloud Platform (GCP)**.

---

## 1. Local Setup in VS Code (Windows)

### Prerequisites
* **Python 3.10+** installed (add Python to PATH).
* **Node.js v18+ & npm** installed.
* *(Optional)* **MySQL Server 8.0+** (if MySQL is not installed locally, the backend automatically uses SQLite fallback).

### Step 1: Open the Project in VS Code
Open VS Code, press `Ctrl + K, Ctrl + O`, and select the folder:
`c:\Users\Sowjanya V\Desktop\Faculty Leave Management`

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env`:
```powershell
Copy-Item .env.example .env
```
If you have a local MySQL server running:
```env
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_DB=faculty_leave_db
```
*(If MySQL is offline or not installed, the application automatically initializes a local SQLite database with demo data.)*

### Step 3: Run the Backend
Open a PowerShell terminal in VS Code:
```powershell
# Navigate to backend
cd backend

# Install dependencies (if not already installed)
pip install -r requirements.txt

# Start the Flask API Server
python run.py
```
The backend starts at: **`http://127.0.0.1:5000`**
Health check endpoint: **`http://127.0.0.1:5000/api/health`**

### Step 4: Run the Frontend
Open a second PowerShell terminal in VS Code:
```powershell
# Navigate to frontend
cd frontend

# Install node packages (if not already installed)
npm install

# Start the Vite React development server
npm run dev
```
The frontend starts at: **`http://localhost:3000`**

Open your browser and navigate to `http://localhost:3000`. You can click any of the **Instant Demo Account pills** to sign in immediately!

---

## 2. Docker Containerized Deployment

Run the complete multi-tier system (MySQL 8.0 + Flask API + React/Nginx) with a single command:

```powershell
docker-compose up -d --build
```

Services started:
* **Frontend**: `http://localhost:3000`
* **Backend API**: `http://localhost:5000`
* **MySQL 8.0 Database**: `localhost:3306`

To shut down:
```powershell
docker-compose down -v
```

---

## 3. Cloud Provider Deployments

The application is structured to be **cloud-provider agnostic**. Below are production deployment playbooks for AWS, Azure, and GCP.

### A. Amazon Web Services (AWS)

```mermaid
graph LR
    User([End Users]) --> CloudFront[AWS CloudFront / S3]
    CloudFront --> AppRunner[AWS App Runner / ECS Fargate]
    AppRunner --> RDS[(Amazon RDS for MySQL)]
    AppRunner --> S3[(Amazon S3 Bucket)]
```

1. **Database Tier (Amazon RDS)**:
   - Provision an **Amazon RDS for MySQL 8.0** instance (e.g. `db.t3.micro` or `db.t4g.micro` for Free Tier).
   - Create the database `faculty_leave_db`.
   - Run `database/schema.sql` via MySQL Workbench or AWS Cloud9.
2. **Document Storage Tier (Amazon S3)**:
   - Create an S3 Bucket (e.g. `college-faculty-leave-documents`).
   - Enable private bucket policies with IAM role access.
3. **Application Tier (AWS App Runner or ECS)**:
   - Build and push `backend/Dockerfile` to **Amazon Elastic Container Registry (ECR)**.
   - Deploy as an **AWS App Runner** service or ECS Fargate task.
   - Configure environment variables in the App Runner console:
     ```env
     DATABASE_URL=mysql+pymysql://<user>:<password>@<rds-endpoint>:3306/faculty_leave_db
     STORAGE_PROVIDER=aws_s3
     AWS_S3_BUCKET=college-faculty-leave-documents
     SECRET_KEY=<production-secret>
     JWT_SECRET_KEY=<production-jwt-secret>
     ```
4. **Frontend Tier (AWS Amplify / S3 + CloudFront)**:
   - Run `npm run build` in `frontend/`.
   - Deploy the `frontend/dist` folder to AWS Amplify Hosting or S3 static website backed by Amazon CloudFront CDN.

---

### B. Microsoft Azure

```mermaid
graph LR
    User([End Users]) --> StaticApp[Azure Static Web Apps]
    StaticApp --> AppService[Azure App Service (Linux Container)]
    AppService --> AzureMySQL[(Azure Database for MySQL Flexible Server)]
    AppService --> BlobStorage[(Azure Blob Storage)]
```

1. **Database Tier (Azure Database for MySQL)**:
   - Create an **Azure Database for MySQL Flexible Server**.
   - Whitelist App Service IP or allow Azure services in networking rules.
   - Import `database/schema.sql`.
2. **Storage Tier (Azure Blob Storage)**:
   - Create an Azure Storage Account and a container named `faculty-leave-docs`.
   - Obtain connection string: `AZURE_STORAGE_CONNECTION_STRING`.
3. **Backend Tier (Azure App Service)**:
   - Deploy `backend/Dockerfile` via **Azure Container Registry (ACR)** to **Azure App Service (Linux Containers)**.
   - In App Service Configuration -> Application settings:
     ```env
     DATABASE_URL=mysql+pymysql://<user>:<password>@<server-name>.mysql.database.azure.com:3306/faculty_leave_db?ssl_ca=/path/to/DigiCertGlobalRootCA.crt.pem
     STORAGE_PROVIDER=azure_blob
     AZURE_STORAGE_CONTAINER=faculty-leave-docs
     AZURE_STORAGE_CONNECTION_STRING=<connection-string>
     ```
4. **Frontend Tier (Azure Static Web Apps)**:
   - Connect GitHub repository to **Azure Static Web Apps**.
   - Build configuration: App location `/frontend`, Output location `dist`.

---

### C. Google Cloud Platform (GCP)

```mermaid
graph LR
    User([End Users]) --> Firebase[Firebase Hosting / Cloud CDN]
    Firebase --> CloudRun[Google Cloud Run]
    CloudRun --> CloudSQL[(Cloud SQL for MySQL)]
    CloudRun --> GCS[(Google Cloud Storage Bucket)]
```

1. **Database Tier (Google Cloud SQL)**:
   - Create a **Cloud SQL for MySQL 8.0** instance.
   - Create database `faculty_leave_db`.
2. **Storage Tier (Google Cloud Storage)**:
   - Create a bucket: `gs://college-faculty-leave-bucket`.
3. **Backend Tier (Google Cloud Run)**:
   - Build container image using Google Cloud Build:
     ```bash
     gcloud builds submit --tag gcr.io/<PROJECT_ID>/faculty-leave-backend ./backend
     ```
   - Deploy to Cloud Run with Cloud SQL connection:
     ```bash
     gcloud run deploy faculty-leave-backend \
       --image gcr.io/<PROJECT_ID>/faculty-leave-backend \
       --platform managed \
       --add-cloudsql-instances <PROJECT_ID>:<REGION>:<INSTANCE_NAME> \
       --set-env-vars DATABASE_URL="mysql+pymysql://<user>:<pass>@/faculty_leave_db?unix_socket=/cloudsql/<PROJECT_ID>:<REGION>:<INSTANCE_NAME>",STORAGE_PROVIDER=gcp_storage,GCP_STORAGE_BUCKET=college-faculty-leave-bucket
     ```
4. **Frontend Tier (Firebase Hosting)**:
   - Initialize Firebase in `frontend/`:
     ```bash
     firebase init hosting
     firebase deploy
     ```

---

## 4. Environment Variables Reference

| Variable | Description | Default Local Value | Production Example |
|---|---|---|---|
| `FLASK_ENV` | Environment mode (`development`/`production`) | `development` | `production` |
| `PORT` | Backend listening port | `5000` | `5000` (or cloud `$PORT`) |
| `SECRET_KEY` | Flask session encryption key | `dev-secret` | High-entropy 64-char string |
| `JWT_SECRET_KEY` | HMAC SHA256 key for JWT signing | `dev-jwt-secret` | High-entropy 64-char string |
| `JWT_EXPIRATION_HOURS` | Lifetime of authentication tokens | `24` | `24` |
| `DATABASE_URL` | SQLAlchemy database connection URI | Auto-derived from `MYSQL_*` | `mysql+pymysql://user:pass@host:3306/db` |
| `STORAGE_PROVIDER` | Document storage engine (`local`, `aws_s3`, `azure_blob`, `gcp_storage`) | `local` | `aws_s3` / `azure_blob` / `gcp_storage` |
| `CORS_ORIGINS` | Permitted cross-origin hosts | `*` | `https://leave.college.edu` |
