// ==============================================================================
// Cloud-Based Faculty Leave Management System - API Client
// ==============================================================================

const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

/**
 * Standard HTTP request wrapper with JWT token handling & unified error formatting
 */
async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // If payload is FormData, do not set Content-Type header so the browser sets boundary automatically
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (networkErr) {
    const error = new Error(
      'Unable to reach the backend API server (port 5000). Please verify that the Flask backend is running.'
    );
    error.status = 0;
    error.isNetworkError = true;
    throw error;
  }

  // Handle file blob downloads (e.g. CSV reports or documents)
  if (options.responseType === 'blob') {
    if (!response.ok) {
      const error = new Error(`Download failed with status: ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return await response.blob();
  }

  const contentType = response.headers.get('content-type') || '';
  let data = {};
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => ({}));
  } else {
    const text = await response.text().catch(() => '');
    if (!response.ok) {
      const msg =
        response.status >= 500
          ? 'Backend server error or proxy connection failed. Ensure Flask API is running on port 5000.'
          : text || `Request failed with status ${response.status}`;
      const error = new Error(msg);
      error.status = response.status;
      throw error;
    }
  }

  if (!response.ok) {
    const errorMsg = data.message || `Request failed with status ${response.status}`;
    const error = new Error(errorMsg);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const api = {
  // ----------------------------------------------------------------------------
  // Authentication & Profile
  // ----------------------------------------------------------------------------
  login: (credentials) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  register: (facultyData) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(facultyData),
    }),

  getCurrentUser: () => request('/api/auth/me'),

  updateProfile: (profileData) =>
    request('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    }),

  changePassword: (passwordData) =>
    request('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(passwordData),
    }),

  // ----------------------------------------------------------------------------
  // Faculty Module
  // ----------------------------------------------------------------------------
  getMyLeaves: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.status && filters.status !== 'all') params.append('status', filters.status);
    if (filters.leave_type && filters.leave_type !== 'all') params.append('leave_type', filters.leave_type);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request(`/api/faculty/leaves${qs}`);
  },

  submitLeave: (formData) =>
    request('/api/faculty/leaves', {
      method: 'POST',
      body: formData,
    }),

  cancelLeave: (leaveId) =>
    request(`/api/faculty/leaves/${leaveId}/cancel`, {
      method: 'POST',
    }),

  getMyBalances: () => request('/api/faculty/balances'),

  // ----------------------------------------------------------------------------
  // HOD Module
  // ----------------------------------------------------------------------------
  getDepartmentLeaves: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.status && filters.status !== 'all') params.append('status', filters.status);
    if (filters.leave_type && filters.leave_type !== 'all') params.append('leave_type', filters.leave_type);
    if (filters.faculty_name) params.append('faculty_name', filters.faculty_name);
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request(`/api/hod/leaves${qs}`);
  },

  reviewLeave: (leaveId, reviewData) =>
    request(`/api/hod/leaves/${leaveId}/review`, {
      method: 'POST',
      body: JSON.stringify(reviewData),
    }),

  getDepartmentFaculty: () => request('/api/hod/faculty'),

  getDepartmentStats: () => request('/api/hod/stats'),

  // ----------------------------------------------------------------------------
  // Admin Module
  // ----------------------------------------------------------------------------
  getAdminStats: () => request('/api/admin/stats'),

  getUsers: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.role && filters.role !== 'all') params.append('role', filters.role);
    if (filters.department_id && filters.department_id !== 'all') params.append('department_id', filters.department_id);
    if (filters.status && filters.status !== 'all') params.append('status', filters.status);
    if (filters.search) params.append('search', filters.search);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request(`/api/admin/users${qs}`);
  },

  createUser: (userData) =>
    request('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  updateUser: (userId, userData) =>
    request(`/api/admin/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    }),

  toggleUserStatus: (userId) =>
    request(`/api/admin/users/${userId}/toggle-status`, {
      method: 'POST',
    }),

  getDepartments: () => request('/api/admin/departments'),

  createDepartment: (deptData) =>
    request('/api/admin/departments', {
      method: 'POST',
      body: JSON.stringify(deptData),
    }),

  updateDepartment: (deptId, deptData) =>
    request(`/api/admin/departments/${deptId}`, {
      method: 'PUT',
      body: JSON.stringify(deptData),
    }),

  deleteDepartment: (deptId) =>
    request(`/api/admin/departments/${deptId}`, {
      method: 'DELETE',
    }),

  getAllLeaves: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.department_id && filters.department_id !== 'all') params.append('department_id', filters.department_id);
    if (filters.status && filters.status !== 'all') params.append('status', filters.status);
    if (filters.leave_type && filters.leave_type !== 'all') params.append('leave_type', filters.leave_type);
    if (filters.faculty_name) params.append('faculty_name', filters.faculty_name);
    if (filters.start_date) params.append('start_date', filters.start_date);
    if (filters.end_date) params.append('end_date', filters.end_date);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request(`/api/admin/leaves${qs}`);
  },

  getBalances: (deptId = 'all') => {
    const qs = deptId && deptId !== 'all' ? `?department_id=${deptId}` : '';
    return request(`/api/admin/balances${qs}`);
  },

  updateBalance: (balanceId, balanceData) =>
    request(`/api/admin/balances/${balanceId}`, {
      method: 'PUT',
      body: JSON.stringify(balanceData),
    }),

  bulkUpdateQuota: (quotaData) =>
    request('/api/admin/balances/bulk', {
      method: 'POST',
      body: JSON.stringify(quotaData),
    }),

  getSettings: () => request('/api/admin/settings'),

  updateSettings: (settingsData) =>
    request('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settingsData),
    }),

  exportReport: async (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.department_id && filters.department_id !== 'all') params.append('department_id', filters.department_id);
    if (filters.status && filters.status !== 'all') params.append('status', filters.status);
    if (filters.leave_type && filters.leave_type !== 'all') params.append('leave_type', filters.leave_type);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return request(`/api/admin/reports/export${qs}`, { responseType: 'blob' });
  },

  // ----------------------------------------------------------------------------
  // Common Utilities
  // ----------------------------------------------------------------------------
  getPublicDepartments: () => request('/api/departments'),

  getPublicSettings: () => request('/api/settings/public'),

  getHealth: () => request('/api/health'),

  getDocumentUrl: (filename) => `${API_BASE_URL}/api/documents/${encodeURIComponent(filename)}`,
};
