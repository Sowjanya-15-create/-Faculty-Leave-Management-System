# Supabase PostgreSQL Integration Guide

This guide details how the **Cloud-Based Faculty Leave Management System** connects to your **Supabase PostgreSQL** cloud database instance.

---

## 1. Supabase Project Information

* **Project URL**: `https://zjuhiqsilczmgvpfgwfi.supabase.co`
* **Project Reference ID**: `zjuhiqsilczmgvpfgwfi`
* **Database Engine**: PostgreSQL 15+ (Cloud Hosted)
* **Connection Type**: Session Pooler (Supavisor)

---

## 2. Where to Find Your Supabase Connection String

1. Log in to the [Supabase Dashboard](https://supabase.com/dashboard).
2. Open your project: **`zjuhiqsilczmgvpfgwfi`**.
3. In the left sidebar, click the gear icon (**Project Settings**).
4. Click on **Database** under the Configuration section.
5. Scroll down to the **Connection string** section.
6. Select the **Session pooler** tab (Port `5432`) or **Direct connection** tab.
7. Select **URI** mode:
   ```text
   postgresql://postgres.zjuhiqsilczmgvpfgwfi:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres
   ```
8. Copy this URI. Replace `[YOUR-PASSWORD]` with the actual database password you set when creating the Supabase project.

---

## 3. Configuring Your Local Environment

Open your local `.env` file in the project root:

```env
# ==============================================================================
# Supabase PostgreSQL Configuration
# ==============================================================================
DATABASE_URL=postgresql+psycopg2://postgres.zjuhiqsilczmgvpfgwfi:YourActualPasswordHere@aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=require
```

> **Note on URL Normalization**: The application automatically handles `postgres://` or `postgresql://` by rewriting it to use the Python PostgreSQL driver (`postgresql+psycopg2://`) and ensures `sslmode=require` is enforced.

---

## 4. How the Application Connects to Supabase

1. **Driver**: Uses `psycopg2-binary` (v2.9.9+) as the PostgreSQL driver.
2. **SSL Mode**: Supabase strictly requires encrypted connections. The connection is configured with `sslmode=require`.
3. **Session Pooler Optimization**:
   - Connection pre-pinging (`pool_pre_ping=True`) verifies connection liveness before executing queries.
   - Pool recycling (`pool_recycle=300`) re-establishes connections before Supabase's idle timeout.
   - Bounded connection pool (`pool_size=10`, `max_overflow=5`) respects Supabase connection limits.
4. **Table Auto-Creation**:
   On application startup, SQLAlchemy executes `db.create_all()`, which automatically creates all 6 required tables in the Supabase `public` schema if they don't already exist:
   - `users`
   - `departments`
   - `leave_applications`
   - `leave_approvals`
   - `leave_balances`
   - `system_settings`
   - `faculty` (View)
5. **No Data Overwrites**: The initial database seeder (`seed_service.py`) checks if an administrative account already exists. If data is present, it does **not** overwrite or duplicate existing records.
6. **Zero-Downtime Fallback**: If `DATABASE_URL` has not yet been filled in, contains placeholder text, or if network connectivity to Supabase is lost, the application automatically preserves and uses the local SQLite database (`faculty_leave.db`) without crashing.

---

## 5. Verifying the Connection

Run the included verification diagnostic script:

```powershell
cd backend
python test_supabase.py
```

### When Connected Successfully:
```
=================================================================
  SUPABASE POSTGRESQL CONNECTIVITY TEST
  Project URL: https://zjuhiqsilczmgvpfgwfi.supabase.co
=================================================================
[TESTING] Attempting connection to aws-0-ap-south-1.pooler.supabase.com:5432/postgres...

[SUCCESS] Connected to Supabase PostgreSQL!
 -> PostgreSQL Version: PostgreSQL 15.6 on x86_64-pc-linux-gnu ...
 -> Tables in public schema: departments, faculty, leave_applications, leave_approvals, leave_balances, system_settings, users
```

---

## 6. Supabase SQL Editor Script (Optional)

If you prefer to initialize the tables directly inside the **Supabase SQL Editor**:
1. Open the [Supabase SQL Editor](https://supabase.com/dashboard/project/zjuhiqsilczmgvpfgwfi/sql).
2. Copy the contents of [`database/schema_supabase.sql`](file:///c:/Users/Sowjanya%20V/Desktop/Faculty%20Leave%20Management/database/schema_supabase.sql).
3. Paste into the SQL editor and click **Run**.
