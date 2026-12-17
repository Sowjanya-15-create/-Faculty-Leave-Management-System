import io
import uuid
from datetime import date, timedelta
from app import create_app


def run_e2e_verification():
    print("=================================================================")
    print("  E2E WORKFLOW INTEGRATION TEST: FACULTY LEAVE MANAGEMENT SYSTEM")
    print("=================================================================")

    app = create_app('testing')
    client = app.test_client()

    with app.app_context():
        # Step 1: Faculty Registration
        print("\n[STEP 1] Testing Faculty Registration...")
        unique_email = f"ada_{uuid.uuid4().hex[:6]}@college.edu"
        reg_payload = {
            'name': 'Dr. Ada Lovelace',
            'email': unique_email,
            'password': 'password123',
            'department_id': 1,
            'designation': 'Assistant Professor',
            'phone': '+1-555-0888'
        }
        res_reg = client.post('/api/auth/register', json=reg_payload)
        assert res_reg.status_code == 201, f"Reg failed: {res_reg.get_json()}"
        faculty_user = res_reg.get_json()['user']
        faculty_token = res_reg.get_json()['token']
        print(f" -> Registered faculty: {faculty_user['name']} (ID: {faculty_user['id']})")

        # Step 2: Faculty Profile & Default Quotas
        print("\n[STEP 2] Verifying Auto-Initialized Leave Quotas...")
        res_bal = client.get('/api/faculty/balances', headers={'Authorization': f'Bearer {faculty_token}'})
        assert res_bal.status_code == 200
        balances = res_bal.get_json()['balances']
        assert len(balances) == 4, f"Expected 4 leave types, got {len(balances)}"
        cl_bal = next(b for b in balances if b['leave_type'] == 'Casual Leave')
        print(f" -> Casual Leave: {cl_bal['remaining_days']} days remaining out of {cl_bal['total_allocated_days']}")
        assert cl_bal['remaining_days'] == 12.0

        # Step 3: Faculty Applies for Leave with Supporting Document
        print("\n[STEP 3] Faculty Submits Leave Application with Supporting Document...")
        s_date = (date.today() + timedelta(days=50)).strftime('%Y-%m-%d')
        e_date = (date.today() + timedelta(days=52)).strftime('%Y-%m-%d')
        data = {
            'leave_type': 'Casual Leave',
            'start_date': s_date,
            'end_date': e_date,
            'reason': 'Attending National Computing Symposium in Boston',
            'document': (io.BytesIO(b'%PDF-1.4 Mock Conference Invitation Document'), 'symposium_invitation.pdf')
        }
        res_apply = client.post('/api/faculty/leaves', data=data, content_type='multipart/form-data', headers={'Authorization': f'Bearer {faculty_token}'})
        assert res_apply.status_code == 201, f"Apply failed: {res_apply.get_json()}"
        app_data = res_apply.get_json()['application']
        app_id = app_data['id']
        print(f" -> Application #{app_id} submitted. Status: {app_data['application_status']}, Duration: {app_data['number_of_days']} days, Document: {app_data['document_filename']}")
        assert app_data['application_status'] == 'Pending'
        assert app_data['number_of_days'] == 3.0
        assert app_data['has_document'] is True

        # Step 4: Assigned HOD Logs In and Reviews Department Queue
        print("\n[STEP 4] HOD (CSE) Reviews Pending Department Queue...")
        res_hod_login = client.post('/api/auth/login', json={'email': 'hod.cse@college.edu', 'password': 'password123'})
        assert res_hod_login.status_code == 200
        hod_token = res_hod_login.get_json()['token']

        res_dept_leaves = client.get('/api/hod/leaves?status=Pending', headers={'Authorization': f'Bearer {hod_token}'})
        assert res_dept_leaves.status_code == 200
        pending_list = res_dept_leaves.get_json()['leaves']
        matching = [l for l in pending_list if l['id'] == app_id]
        assert len(matching) == 1, "Submitted leave must appear in HOD queue"
        print(f" -> HOD sees #{app_id} in queue from {matching[0]['faculty_name']}")

        # Step 5: HOD Approves the Request with Official Remarks
        print("\n[STEP 5] HOD Approves Leave Application with Remarks...")
        review_payload = {
            'decision': 'Approved',
            'remarks': 'Approved. Prof. Hopper will cover your CS101 lab sessions.'
        }
        res_review = client.post(f'/api/hod/leaves/{app_id}/review', json=review_payload, headers={'Authorization': f'Bearer {hod_token}'})
        assert res_review.status_code == 200, f"Review failed: {res_review.get_json()}"
        reviewed_app = res_review.get_json()['application']
        print(f" -> Review saved. Application status: {reviewed_app['application_status']}")
        assert reviewed_app['application_status'] == 'Approved'

        # Step 6: Verify Balance Deduction
        print("\n[STEP 6] Verifying Leave Quota Deduction...")
        res_bal_after = client.get('/api/faculty/balances', headers={'Authorization': f'Bearer {faculty_token}'})
        balances_after = res_bal_after.get_json()['balances']
        cl_after = next(b for b in balances_after if b['leave_type'] == 'Casual Leave')
        print(f" -> Before: 12.0 days. After: Used={cl_after['used_days']} days, Remaining={cl_after['remaining_days']} days")
        assert cl_after['used_days'] == 3.0
        assert cl_after['remaining_days'] == 9.0

        # Step 7: College Administrator Monitors All Records, Manages Dept/HOD, & Exports CSV
        print("\n[STEP 7] College Administrator Operations & CSV Export...")
        res_admin_login = client.post('/api/auth/login', json={'email': 'admin@college.edu', 'password': 'password123'})
        assert res_admin_login.status_code == 200
        admin_token = res_admin_login.get_json()['token']

        res_admin_stats = client.get('/api/admin/stats', headers={'Authorization': f'Bearer {admin_token}'})
        assert res_admin_stats.status_code == 200
        stats = res_admin_stats.get_json()['stats']
        print(f" -> Stats: Total Faculty={stats['total_faculty']}, Total Leaves={stats['total_leaves']}, Approved={stats['approved_leaves']}")

        res_new_dept = client.post('/api/admin/departments', json={
            'name': 'Artificial Intelligence',
            'code': 'AI',
            'description': 'Department of AI & Data Science'
        }, headers={'Authorization': f'Bearer {admin_token}'})
        assert res_new_dept.status_code == 201

        res_csv = client.get('/api/admin/reports/export', headers={'Authorization': f'Bearer {admin_token}'})
        assert res_csv.status_code == 200
        csv_text = res_csv.get_data(as_text=True)
        assert 'Dr. Ada Lovelace' in csv_text
        assert 'Approved' in csv_text
        print(" -> CSV Report generated successfully with Ada Lovelace's approved leave.")

        print("\n=================================================================")
        print("  ALL E2E INTEGRATION CHECKS PASSED WITH 100% SUCCESS!")
        print("=================================================================\n")


if __name__ == '__main__':
    run_e2e_verification()
