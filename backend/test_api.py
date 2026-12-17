import io
import unittest
from datetime import date, timedelta
from app import create_app
from app.models import db, User, Faculty, LeaveApplication, LeaveBalance, Department


class FacultyLeaveAPITestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = create_app('testing')
        cls.client = cls.app.test_client()

    def login(self, email, password='password123'):
        res = self.client.post('/api/auth/login', json={'email': email, 'password': password})
        data = res.get_json()
        return data.get('token'), data.get('user')

    def test_01_health_and_public_settings(self):
        res = self.client.get('/api/health')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data['status'], 'healthy')
        self.assertEqual(data['database_engine'], 'sqlite')

        res_pub = self.client.get('/api/settings/public')
        self.assertEqual(res_pub.status_code, 200)
        self.assertEqual(res_pub.get_json()['settings']['document_mandatory_sick_days'], 3)

    def test_02_logins_and_faculty_model_scoping(self):
        admin_token, admin_user = self.login('admin@college.edu')
        self.assertIsNotNone(admin_token)
        self.assertEqual(admin_user['role'], 'admin')

        hod_token, hod_user = self.login('hod.cse@college.edu')
        self.assertIsNotNone(hod_token)
        self.assertEqual(hod_user['role'], 'hod')

        fac_token, fac_user = self.login('alan.cse@college.edu')
        self.assertIsNotNone(fac_token)
        self.assertEqual(fac_user['role'], 'faculty')

        with self.app.app_context():
            self.assertGreater(User.query.count(), Faculty.query.count())

    def test_03_faculty_balances(self):
        token, _ = self.login('alan.cse@college.edu')
        res = self.client.get('/api/faculty/balances', headers={'Authorization': f'Bearer {token}'})
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data['success'])
        self.assertTrue(len(data['balances']) >= 4)

    def test_04_faculty_apply_leave_and_cancel(self):
        token, _ = self.login('alan.cse@college.edu')
        s = (date.today() + timedelta(days=40)).strftime('%Y-%m-%d')
        e = (date.today() + timedelta(days=41)).strftime('%Y-%m-%d')
        leave_payload = {
            'leave_type': 'Emergency Leave',
            'start_date': s,
            'end_date': e,
            'reason': 'Urgent family domestic matter'
        }
        res = self.client.post('/api/faculty/leaves', json=leave_payload, headers={'Authorization': f'Bearer {token}'})
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        self.assertTrue(data['success'])
        app_id = data['application']['id']

        res_cancel = self.client.post(f'/api/faculty/leaves/{app_id}/cancel', headers={'Authorization': f'Bearer {token}'})
        self.assertEqual(res_cancel.status_code, 200)
        self.assertTrue(res_cancel.get_json()['success'])

    def test_05_hod_review_leave(self):
        fac_token, _ = self.login('alan.cse@college.edu')
        s = (date.today() + timedelta(days=60)).strftime('%Y-%m-%d')
        e = (date.today() + timedelta(days=61)).strftime('%Y-%m-%d')
        leave_payload = {
            'leave_type': 'Casual Leave',
            'start_date': s,
            'end_date': e,
            'reason': 'Attending technical symposium'
        }
        res = self.client.post('/api/faculty/leaves', json=leave_payload, headers={'Authorization': f'Bearer {fac_token}'})
        self.assertEqual(res.status_code, 201)
        app_id = res.get_json()['application']['id']

        hod_token, _ = self.login('hod.cse@college.edu')
        review_payload = {
            'decision': 'Approved',
            'remarks': 'Approved with pleasure. Good luck.'
        }
        res_review = self.client.post(f'/api/hod/leaves/{app_id}/review', json=review_payload, headers={'Authorization': f'Bearer {hod_token}'})
        self.assertEqual(res_review.status_code, 200)
        self.assertEqual(res_review.get_json()['application']['application_status'], 'Approved')

    def test_06_rbac_protection(self):
        fac_token, _ = self.login('alan.cse@college.edu')
        res = self.client.get('/api/admin/users', headers={'Authorization': f'Bearer {fac_token}'})
        self.assertEqual(res.status_code, 403)

        res2 = self.client.post('/api/hod/leaves/1/review', json={'decision': 'Approved', 'remarks': 'Self'}, headers={'Authorization': f'Bearer {fac_token}'})
        self.assertEqual(res2.status_code, 403)

    def test_07_department_scoping(self):
        fac_token, _ = self.login('grace.cse@college.edu')
        s = (date.today() + timedelta(days=70)).strftime('%Y-%m-%d')
        e = (date.today() + timedelta(days=71)).strftime('%Y-%m-%d')
        res = self.client.post('/api/faculty/leaves', json={
            'leave_type': 'Casual Leave',
            'start_date': s,
            'end_date': e,
            'reason': 'Academic publishing tasks'
        }, headers={'Authorization': f'Bearer {fac_token}'})
        self.assertEqual(res.status_code, 201)
        app_id = res.get_json()['application']['id']

        hod_ece_token, _ = self.login('hod.ece@college.edu')
        res_unauth = self.client.post(f'/api/hod/leaves/{app_id}/review', json={
            'decision': 'Approved',
            'remarks': 'Unauthorized approval attempt'
        }, headers={'Authorization': f'Bearer {hod_ece_token}'})
        self.assertEqual(res_unauth.status_code, 403)

    def test_08_admin_operations_and_report_export(self):
        admin_token, _ = self.login('admin@college.edu')
        res_stats = self.client.get('/api/admin/stats', headers={'Authorization': f'Bearer {admin_token}'})
        self.assertEqual(res_stats.status_code, 200)
        self.assertIn('total_leaves', res_stats.get_json()['stats'])

        # Bulk quota update
        res_bulk = self.client.post('/api/admin/balances/bulk', json={
            'leave_type': 'Emergency Leave',
            'total_allocated_days': 6
        }, headers={'Authorization': f'Bearer {admin_token}'})
        self.assertEqual(res_bulk.status_code, 200)

        # CSV Export
        res_export = self.client.get('/api/admin/reports/export', headers={'Authorization': f'Bearer {admin_token}'})
        self.assertEqual(res_export.status_code, 200)
        self.assertIn('text/csv', res_export.headers['Content-Type'])
        self.assertIn('Application ID', res_export.get_data(as_text=True))


if __name__ == '__main__':
    unittest.main()
