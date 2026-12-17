import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Building2,
  Download,
  Plus,
  Edit,
  Trash2,
  Power,
  Search,
  CheckCircle2,
  Clock,
  RefreshCw,
  FileSpreadsheet,
  Shield,
  Eye,
  Award
} from 'lucide-react';
import { api } from '../services/api';
import Modal from '../components/Modal';
import DocumentViewerModal from '../components/DocumentViewerModal';
import ProfileSection from '../components/ProfileSection';

export default function AdminDashboard({
  user,
  activeTab,
  showToast,
  onRefreshUser,
  onSettingsUpdated,
  healthInfo = {},
}) {
  const [stats, setStats] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [allLeaves, setAllLeaves] = useState([]);
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters for All Leaves Monitor
  const [leaveDeptFilter, setLeaveDeptFilter] = useState('all');
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('all');
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('all');
  const [facultySearch, setFacultySearch] = useState('');

  // User Filter
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userDeptFilter, setUserDeptFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');

  // User Modal
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRole, setUserRole] = useState('faculty');
  const [userDeptId, setUserDeptId] = useState('');
  const [userDesignation, setUserDesignation] = useState('Assistant Professor');
  const [userPhone, setUserPhone] = useState('');
  const [savingUser, setSavingUser] = useState(false);

  // Department Modal
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptDescription, setDeptDescription] = useState('');
  const [deptHodId, setDeptHodId] = useState('');
  const [savingDept, setSavingDept] = useState(false);

  // Balance Quota Modal & Bulk Allocation
  const [editingBalance, setEditingBalance] = useState(null);
  const [quotaAllocated, setQuotaAllocated] = useState('');
  const [quotaUsed, setQuotaUsed] = useState('');
  const [savingBalance, setSavingBalance] = useState(false);
  const [bulkCategory, setBulkCategory] = useState('Casual Leave');
  const [bulkDays, setBulkDays] = useState('12');
  const [savingBulk, setSavingBulk] = useState(false);

  // Settings Save State
  const [settingsMap, setSettingsMap] = useState({});
  const [savingSettings, setSavingSettings] = useState(false);

  // Document Viewer Modal State
  const [viewDocPath, setViewDocPath] = useState(null);
  const [viewDocType, setViewDocType] = useState('');
  const [viewDocFaculty, setViewDocFaculty] = useState('');

  const fetchAdminData = useCallback(async () => {
    try {
      setRefreshing(true);
      const [statsRes, deptsRes] = await Promise.all([
        api.getAdminStats(),
        api.getDepartments(),
      ]);

      if (statsRes.success) setStats(statsRes.stats);
      if (deptsRes.success) setDepartments(deptsRes.departments);

      if (activeTab === 'users' || activeTab === 'departments') {
        const usersRes = await api.getUsers(
          activeTab === 'users'
            ? { role: userRoleFilter, department_id: userDeptFilter, search: userSearch }
            : {}
        );
        if (usersRes.success) setUsersList(usersRes.users);
      }

      if (activeTab === 'leaves') {
        const leavesRes = await api.getAllLeaves({
          department_id: leaveDeptFilter,
          status: leaveStatusFilter,
          leave_type: leaveTypeFilter,
          faculty_name: facultySearch,
        });
        if (leavesRes.success) setAllLeaves(leavesRes.leaves);
      } else if (activeTab === 'quotas') {
        const balancesRes = await api.getBalances();
        if (balancesRes.success) setBalances(balancesRes.balances);
      } else if (activeTab === 'settings') {
        const settingsRes = await api.getSettings();
        if (settingsRes.success) {
          const map = {};
          settingsRes.settings.forEach((s) => {
            map[s.setting_key] = s.setting_value;
          });
          setSettingsMap(map);
        }
      }
    } catch (err) {
      showToast(err.message || 'Error loading administrator data.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab, userRoleFilter, userDeptFilter, userSearch, leaveDeptFilter, leaveStatusFilter, leaveTypeFilter, facultySearch, showToast]);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  // Export CSV Report
  const handleExportCSV = async () => {
    try {
      showToast('Generating official leave report CSV...', 'info');
      const blob = await api.exportReport({
        department_id: leaveDeptFilter,
        status: leaveStatusFilter,
        leave_type: leaveTypeFilter,
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `faculty_leaves_report_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('CSV Report downloaded successfully.', 'success');
    } catch {
      showToast('Failed to export CSV report.', 'error');
    }
  };

  // Toggle user status
  const handleToggleUser = async (userId) => {
    try {
      const res = await api.toggleUserStatus(userId);
      if (res.success) {
        showToast(res.message, 'success');
        fetchAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Error updating user status.', 'error');
    }
  };

  // Open Create/Edit User Modal
  const openUserModal = (targetUser = null) => {
    setEditingUser(targetUser);
    if (targetUser) {
      setUserName(targetUser.name);
      setUserEmail(targetUser.email);
      setUserPassword('');
      setUserRole(targetUser.role);
      setUserDeptId(targetUser.department_id || '');
      setUserDesignation(targetUser.designation || 'Assistant Professor');
      setUserPhone(targetUser.phone || '');
    } else {
      setUserName('');
      setUserEmail('');
      setUserPassword('');
      setUserRole('faculty');
      setUserDeptId(departments[0]?.id || '');
      setUserDesignation('Assistant Professor');
      setUserPhone('');
    }
    setIsUserModalOpen(true);
  };

  // Save User
  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!editingUser && userPassword.length < 6) {
      showToast('Password must be at least 6 characters long.', 'error');
      return;
    }
    if (editingUser && userPassword && userPassword.length < 6) {
      showToast('New password must be at least 6 characters long.', 'error');
      return;
    }

    setSavingUser(true);
    try {
      const payload = {
        name: userName.trim(),
        email: userEmail.trim(),
        role: userRole,
        department_id: userDeptId ? parseInt(userDeptId, 10) : null,
        designation: userDesignation.trim(),
        phone: userPhone.trim(),
      };

      if (!editingUser) {
        payload.password = userPassword;
        const res = await api.createUser(payload);
        if (res.success) showToast('New account created successfully.', 'success');
      } else {
        if (userPassword) payload.new_password = userPassword;
        const res = await api.updateUser(editingUser.id, payload);
        if (res.success) showToast('Account updated successfully.', 'success');
      }

      setIsUserModalOpen(false);
      fetchAdminData();
    } catch (err) {
      showToast(err.message || 'Failed to save account.', 'error');
    } finally {
      setSavingUser(false);
    }
  };

  // Open Create/Edit Dept Modal
  const openDeptModal = (targetDept = null) => {
    setEditingDept(targetDept);
    if (targetDept) {
      setDeptName(targetDept.name);
      setDeptCode(targetDept.code);
      setDeptDescription(targetDept.description || '');
      setDeptHodId(targetDept.hod_id || '');
    } else {
      setDeptName('');
      setDeptCode('');
      setDeptDescription('');
      setDeptHodId('');
    }
    setIsDeptModalOpen(true);
  };

  // Save Department
  const handleSaveDept = async (e) => {
    e.preventDefault();
    setSavingDept(true);
    try {
      const payload = {
        name: deptName.trim(),
        code: deptCode.trim(),
        description: deptDescription.trim(),
        hod_id: deptHodId ? parseInt(deptHodId, 10) : null,
      };

      if (!editingDept) {
        const res = await api.createDepartment(payload);
        if (res.success) showToast('Department registered successfully.', 'success');
      } else {
        const res = await api.updateDepartment(editingDept.id, payload);
        if (res.success) showToast('Department updated successfully.', 'success');
      }

      setIsDeptModalOpen(false);
      fetchAdminData();
    } catch (err) {
      showToast(err.message || 'Failed to save department.', 'error');
    } finally {
      setSavingDept(false);
    }
  };

  // Delete Department
  const handleDeleteDept = async (deptId) => {
    if (!window.confirm('Are you sure you want to delete this department? Faculty will be unassigned.')) return;
    try {
      const res = await api.deleteDepartment(deptId);
      if (res.success) {
        showToast('Department removed successfully.', 'success');
        fetchAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Failed to delete department.', 'error');
    }
  };

  // Open Quota Modal
  const openQuotaModal = (bal) => {
    setEditingBalance(bal);
    setQuotaAllocated(bal.total_allocated_days);
    setQuotaUsed(bal.used_days);
  };

  // Save Quota
  const handleSaveQuota = async (e) => {
    e.preventDefault();
    setSavingBalance(true);
    try {
      const res = await api.updateBalance(editingBalance.id, {
        total_allocated_days: parseFloat(quotaAllocated),
        used_days: parseFloat(quotaUsed),
      });
      if (res.success) {
        showToast('Quota updated successfully.', 'success');
        setEditingBalance(null);
        fetchAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Failed to update quota.', 'error');
    } finally {
      setSavingBalance(false);
    }
  };

  // Bulk Update Category Quota
  const handleBulkQuotaSave = async (e) => {
    e.preventDefault();
    setSavingBulk(true);
    try {
      const res = await api.bulkUpdateQuota({
        leave_type: bulkCategory,
        total_allocated_days: parseFloat(bulkDays),
      });
      if (res.success) {
        showToast(res.message, 'success');
        fetchAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Bulk quota update failed.', 'error');
    } finally {
      setSavingBulk(false);
    }
  };

  // Save Settings
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await api.updateSettings(settingsMap);
      if (res.success) {
        showToast('System policies & settings saved successfully.', 'success');
        if (onSettingsUpdated) onSettingsUpdated();
        fetchAdminData();
      }
    } catch (err) {
      showToast(err.message || 'Failed to update settings.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const dbEngineDisplay =
    healthInfo.database_engine === 'postgresql'
      ? 'Supabase PostgreSQL'
      : healthInfo.database_engine === 'mysql'
      ? 'MySQL Server'
      : 'SQLite (Local)';

  return (
    <div className="page-body">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield size={20} style={{ color: 'var(--primary)' }} />
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              Central Administration Console
            </h2>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
            System Administrator: <strong>{user?.name}</strong> &bull; Institutional Governance & Oversight
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={fetchAdminData}
            disabled={refreshing}
            className="btn btn-secondary btn-sm"
          >
            <RefreshCw size={15} className={refreshing ? 'spin' : ''} /> Refresh
          </button>
          <button onClick={handleExportCSV} className="btn btn-primary btn-sm">
            <Download size={15} /> Export Reports (CSV)
          </button>
        </div>
      </div>

      {/* Global Metrics Row */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
              <Users size={24} />
            </div>
            <div>
              <div className="stat-value">{stats.total_faculty}</div>
              <div className="stat-label">Total Faculty Staff</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--info-light)', color: 'var(--info)' }}>
              <Building2 size={24} />
            </div>
            <div>
              <div className="stat-value">{stats.total_departments}</div>
              <div className="stat-label">Academic Departments</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--warning-light)', color: 'var(--warning)' }}>
              <Clock size={24} />
            </div>
            <div>
              <div className="stat-value">{stats.pending_leaves}</div>
              <div className="stat-label">Pending Approvals</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--success-light)', color: 'var(--success)' }}>
              <CheckCircle2 size={24} />
            </div>
            <div>
              <div className="stat-value">{stats.approved_leaves}</div>
              <div className="stat-label">Approved Applications</div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: Institutional Overview & Charts */}
      {(activeTab === 'overview' || !activeTab) && stats && (
        <div className="dashboard-split-grid">
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '1.25rem' }}>Department-Wise Leave Metrics</h3>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Faculty</th>
                    <th>Total</th>
                    <th>Pending</th>
                    <th>Approved</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.department_breakdown?.map((d) => (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 700 }}>{d.name} ({d.code})</td>
                      <td>{d.faculty_count}</td>
                      <td><strong>{d.leave_count}</strong></td>
                      <td><span className="badge badge-pending">{d.pending_count}</span></td>
                      <td><span className="badge badge-approved">{d.approved_count}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '1.25rem' }}>Institution Leave Type Distribution</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {Object.entries(stats.type_breakdown || {}).map(([ltype, count]) => {
                const total = stats.total_leaves || 1;
                const pct = Math.round((count / total) * 100);
                return (
                  <div key={ltype}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', fontWeight: 600 }}>
                      <span>{ltype}</span>
                      <span>{count} applications ({pct}%)</span>
                    </div>
                    <div className="balance-progress-bar" style={{ height: '10px' }}>
                      <div className="balance-progress-fill" style={{ width: `${pct}%`, backgroundColor: 'var(--primary)' }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div
              style={{
                marginTop: '1.75rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.5rem',
                fontSize: '0.84rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Active Database Engine:</span>
                <strong style={{ color: 'var(--primary)' }}>{dbEngineDisplay}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Document Storage Provider:</span>
                <strong style={{ textTransform: 'uppercase', color: 'var(--secondary)' }}>
                  {healthInfo.cloud_storage || 'local'}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: User Management (Faculty & HODs) */}
      {activeTab === 'users' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">User Accounts Directory</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Add, edit, deactivate, or assign faculty and HOD roles
              </p>
            </div>
            <button onClick={() => openUserModal(null)} className="btn btn-primary btn-sm">
              <Plus size={16} /> Add New User
            </button>
          </div>

          <div className="filter-bar">
            <div style={{ position: 'relative', flex: '1', minWidth: '180px' }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Search user name or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '32px', fontSize: '0.85rem' }}
              />
            </div>

            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="form-select filter-input"
              style={{ fontSize: '0.85rem' }}
            >
              <option value="all">All Roles</option>
              <option value="faculty">Faculty</option>
              <option value="hod">HOD</option>
              <option value="admin">Administrator</option>
            </select>

            <select
              value={userDeptFilter}
              onChange={(e) => setUserDeptFilter(e.target.value)}
              className="form-select filter-input"
              style={{ fontSize: '0.85rem' }}
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name & Title</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {usersList.map((u) => (
                  <tr key={u.id} style={{ opacity: u.account_status === 'inactive' ? 0.6 : 1 }}>
                    <td style={{ fontWeight: 700 }}>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className="badge badge-role" style={{ textTransform: 'uppercase' }}>
                        {u.role}
                      </span>
                    </td>
                    <td>{u.department_name}</td>
                    <td>{u.designation}</td>
                    <td>
                      <span className={`badge ${u.account_status === 'active' ? 'badge-approved' : 'badge-rejected'}`}>
                        {u.account_status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          onClick={() => openUserModal(u)}
                          className="btn btn-secondary btn-sm"
                          title="Edit Account Details"
                        >
                          <Edit size={13} /> Edit
                        </button>
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleToggleUser(u.id)}
                            className={`btn ${u.account_status === 'active' ? 'btn-danger' : 'btn-success'} btn-sm`}
                            title={u.account_status === 'active' ? 'Deactivate Account' : 'Activate Account'}
                          >
                            <Power size={13} /> {u.account_status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Department Management & HOD Assignment */}
      {activeTab === 'departments' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Departments & HOD Assignments</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Configure institutional departments and appoint designated department heads
              </p>
            </div>
            <button onClick={() => openDeptModal(null)} className="btn btn-primary btn-sm">
              <Plus size={16} /> Add New Department
            </button>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Department Name</th>
                  <th>Code</th>
                  <th>Head of Department (HOD)</th>
                  <th>Faculty Count</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((d) => (
                  <tr key={d.id}>
                    <td style={{ fontWeight: 700 }}>{d.name}</td>
                    <td><span className="badge badge-role">{d.code}</span></td>
                    <td>
                      {d.hod_name && d.hod_name !== 'Not Assigned' ? (
                        <div style={{ fontWeight: 600, color: 'var(--primary)' }}>
                          {d.hod_name}
                        </div>
                      ) : (
                        <span style={{ color: 'var(--warning-text)', fontStyle: 'italic', fontWeight: 600 }}>
                          Unassigned
                        </span>
                      )}
                    </td>
                    <td>{d.faculty_count} faculty</td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', maxWidth: '240px' }}>
                      {d.description || 'N/A'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          onClick={() => openDeptModal(d)}
                          className="btn btn-secondary btn-sm"
                          title="Edit Department & Assign HOD"
                        >
                          <Edit size={13} /> Edit / Assign HOD
                        </button>
                        <button
                          onClick={() => handleDeleteDept(d.id)}
                          className="btn btn-danger btn-sm"
                          title="Delete Department"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Master Leaves Monitor */}
      {activeTab === 'leaves' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Institution-Wide Master Leave Monitor</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Track and monitor real-time leave approvals across all college departments
              </p>
            </div>
            <button onClick={handleExportCSV} className="btn btn-secondary btn-sm">
              <FileSpreadsheet size={15} /> Export Report (CSV)
            </button>
          </div>

          <div className="filter-bar">
            <div style={{ position: 'relative', flex: '1', minWidth: '180px' }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Search faculty name..."
                value={facultySearch}
                onChange={(e) => setFacultySearch(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '32px', fontSize: '0.85rem' }}
              />
            </div>

            <select
              value={leaveDeptFilter}
              onChange={(e) => setLeaveDeptFilter(e.target.value)}
              className="form-select filter-input"
              style={{ fontSize: '0.85rem' }}
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={leaveStatusFilter}
              onChange={(e) => setLeaveStatusFilter(e.target.value)}
              className="form-select filter-input"
              style={{ fontSize: '0.85rem' }}
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            <select
              value={leaveTypeFilter}
              onChange={(e) => setLeaveTypeFilter(e.target.value)}
              className="form-select filter-input"
              style={{ fontSize: '0.85rem' }}
            >
              <option value="all">All Types</option>
              <option value="Casual Leave">Casual Leave</option>
              <option value="Sick Leave">Sick Leave</option>
              <option value="Earned Leave">Earned Leave</option>
              <option value="Emergency Leave">Emergency Leave</option>
            </select>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ref #</th>
                  <th>Faculty & Dept</th>
                  <th>Type</th>
                  <th>Dates & Days</th>
                  <th>Status</th>
                  <th>Document</th>
                  <th>HOD Reviewer</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading leave records...</td>
                  </tr>
                ) : allLeaves.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No matching leave records found.</td>
                  </tr>
                ) : (
                  allLeaves.map((app) => (
                    <tr key={app.id}>
                      <td>#{app.id}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{app.faculty_name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{app.department_name}</div>
                      </td>
                      <td>{app.leave_type}</td>
                      <td>
                        <div>{app.start_date} &rarr; {app.end_date}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}><strong>{app.number_of_days} days</strong></div>
                      </td>
                      <td>
                        <span className={`badge badge-${app.application_status.toLowerCase()}`}>
                          {app.application_status}
                        </span>
                      </td>
                      <td>
                        {app.has_document ? (
                          <button
                            onClick={() => {
                              setViewDocPath(app.supporting_document_path);
                              setViewDocType(app.leave_type);
                              setViewDocFaculty(app.faculty_name);
                            }}
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                          >
                            <Eye size={12} /> View
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>None</span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.82rem' }}>
                        {app.approval?.hod_name || <span style={{ color: 'var(--text-muted)' }}>Pending</span>}
                      </td>
                      <td style={{ fontSize: '0.82rem', maxWidth: '200px' }}>
                        {app.approval?.remarks || <span style={{ color: 'var(--text-muted)' }}>-</span>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: Leave Categories & Quota Management */}
      {activeTab === 'quotas' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Bulk Category Allocation Card */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.35rem' }}>
              <Award size={19} style={{ color: 'var(--primary)' }} />
              <h3 className="card-title" style={{ margin: 0 }}>Institution Leave Categories & Standard Annual Allocation</h3>
            </div>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '1.15rem' }}>
              Update the annual entitlement across all faculty members for any leave category, or adjust individual balances below.
            </p>

            <form
              onSubmit={handleBulkQuotaSave}
              style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'flex-end' }}
            >
              <div style={{ minWidth: '210px', flex: '1' }}>
                <label className="form-label">Leave Category</label>
                <select
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value)}
                  className="form-select"
                >
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Earned Leave">Earned Leave</option>
                  <option value="Emergency Leave">Emergency Leave</option>
                </select>
              </div>
              <div style={{ width: '180px' }}>
                <label className="form-label">Annual Allocation (Days)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  required
                  value={bulkDays}
                  onChange={(e) => setBulkDays(e.target.value)}
                  className="form-input"
                />
              </div>
              <button type="submit" disabled={savingBulk} className="btn btn-primary">
                {savingBulk ? 'Applying...' : 'Apply to All Faculty'}
              </button>
            </form>
          </div>

          {/* Per-Faculty Quota Table */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Individual Faculty Leave Balances</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Fine-tune allocated annual days and consumed leave per faculty member
                </p>
              </div>
            </div>

            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Faculty Member</th>
                    <th>Department</th>
                    <th>Leave Category</th>
                    <th>Total Allocated</th>
                    <th>Used Days</th>
                    <th>Remaining</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {balances.map((b) => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 700 }}>{b.faculty_name}</td>
                      <td>{b.department_name}</td>
                      <td><span className="badge badge-role">{b.leave_type}</span></td>
                      <td>{b.total_allocated_days} days</td>
                      <td>{b.used_days} days</td>
                      <td>
                        <span className="badge badge-approved">{b.remaining_days} days</span>
                      </td>
                      <td>
                        <button
                          onClick={() => openQuotaModal(b)}
                          className="btn btn-secondary btn-sm"
                        >
                          <Edit size={13} /> Adjust Quota
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: System Settings */}
      {activeTab === 'settings' && (
        <div className="card" style={{ maxWidth: '750px' }}>
          <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>Institutional System Settings</h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.75rem' }}>
            Control college-wide rules, academic terms, and medical certificate requirements
          </p>

          <form onSubmit={handleSaveSettings}>
            <div className="form-group">
              <label className="form-label">College / Institution Name</label>
              <input
                type="text"
                value={settingsMap.college_name || ''}
                onChange={(e) => setSettingsMap({ ...settingsMap, college_name: e.target.value })}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Active Academic Year</label>
              <input
                type="text"
                value={settingsMap.academic_year || ''}
                onChange={(e) => setSettingsMap({ ...settingsMap, academic_year: e.target.value })}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Sick Leave Medical Certificate Mandatory Threshold (Days)</label>
              <input
                type="number"
                min="1"
                max="30"
                value={settingsMap.document_mandatory_sick_days || '3'}
                onChange={(e) => setSettingsMap({ ...settingsMap, document_mandatory_sick_days: e.target.value })}
                className="form-input"
              />
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Faculty applying for continuous sick leave equal to or exceeding this threshold must attach a certificate.
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Maximum Consecutive Leave Days Permitted</label>
              <input
                type="number"
                min="1"
                max="60"
                value={settingsMap.max_consecutive_leave_days || '15'}
                onChange={(e) => setSettingsMap({ ...settingsMap, max_consecutive_leave_days: e.target.value })}
                className="form-input"
              />
            </div>

            <button type="submit" disabled={savingSettings} className="btn btn-primary" style={{ marginTop: '1rem' }}>
              {savingSettings ? 'Saving Policies...' : 'Save System Settings'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 7: Admin Profile */}
      {activeTab === 'profile' && (
        <ProfileSection user={user} showToast={showToast} onRefreshUser={onRefreshUser} />
      )}

      {/* User Create/Edit Modal */}
      <Modal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        title={editingUser ? `Edit Account: ${editingUser.name}` : 'Create Institutional User Account'}
      >
        <form onSubmit={handleSaveUser}>
          <div className="form-group">
            <label className="form-label">Full Name with Academic Title</label>
            <input
              type="text"
              required
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="form-input"
              placeholder="e.g. Dr. Ada Lovelace"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Institutional Email</label>
            <input
              type="email"
              required
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              className="form-input"
              placeholder="ada@college.edu"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">System Role</label>
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value)}
                className="form-select"
              >
                <option value="faculty">Faculty Member</option>
                <option value="hod">Head of Department (HOD)</option>
                <option value="admin">System Administrator</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Department</label>
              <select
                value={userDeptId}
                onChange={(e) => setUserDeptId(e.target.value)}
                className="form-select"
              >
                <option value="">No Department</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Designation</label>
              <input
                type="text"
                value={userDesignation}
                onChange={(e) => setUserDesignation(e.target.value)}
                className="form-input"
                placeholder="Associate Professor"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Phone Contact</label>
              <input
                type="text"
                value={userPhone}
                onChange={(e) => setUserPhone(e.target.value)}
                className="form-input"
                placeholder="+1-555-0199"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              {editingUser ? 'Reset Password (leave empty to keep current)' : 'Account Password (min. 6 characters)'}
            </label>
            <input
              type="password"
              value={userPassword}
              onChange={(e) => setUserPassword(e.target.value)}
              className="form-input"
              placeholder={editingUser ? '••••••••' : 'Min. 6 characters'}
              required={!editingUser}
              minLength={!editingUser ? 6 : undefined}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => setIsUserModalOpen(false)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={savingUser} className="btn btn-primary">
              {savingUser ? 'Saving...' : editingUser ? 'Update Account' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Department Create/Edit Modal */}
      <Modal
        isOpen={isDeptModalOpen}
        onClose={() => setIsDeptModalOpen(false)}
        title={editingDept ? `Edit Department: ${editingDept.name}` : 'Register New Academic Department'}
      >
        <form onSubmit={handleSaveDept}>
          <div className="form-group">
            <label className="form-label">Department Full Name</label>
            <input
              type="text"
              required
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              className="form-input"
              placeholder="e.g. Information Technology"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Department Code</label>
            <input
              type="text"
              required
              value={deptCode}
              onChange={(e) => setDeptCode(e.target.value.toUpperCase())}
              className="form-input"
              placeholder="e.g. IT"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Assign Head of Department (HOD)</label>
            <select
              value={deptHodId}
              onChange={(e) => setDeptHodId(e.target.value)}
              className="form-select"
            >
              <option value="">-- No HOD Assigned --</option>
              {usersList
                .filter((u) => u.role === 'hod' || u.role === 'faculty')
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role.toUpperCase()}) - {u.email}
                  </option>
                ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Description / Mission</label>
            <textarea
              rows={2}
              value={deptDescription}
              onChange={(e) => setDeptDescription(e.target.value)}
              className="form-textarea"
              placeholder="Brief department description"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => setIsDeptModalOpen(false)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={savingDept} className="btn btn-primary">
              {savingDept ? 'Saving...' : editingDept ? 'Update Department' : 'Create Department'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Quota Edit Modal */}
      {editingBalance && (
        <Modal
          isOpen={Boolean(editingBalance)}
          onClose={() => setEditingBalance(null)}
          title={`Adjust Quota - ${editingBalance.faculty_name} (${editingBalance.leave_type})`}
          maxWidth="460px"
        >
          <form onSubmit={handleSaveQuota}>
            <div className="form-group">
              <label className="form-label">Total Allocated Days</label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                value={quotaAllocated}
                onChange={(e) => setQuotaAllocated(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Used Days</label>
              <input
                type="number"
                step="0.5"
                min="0"
                required
                value={quotaUsed}
                onChange={(e) => setQuotaUsed(e.target.value)}
                className="form-input"
              />
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Calculated Remaining Days:{' '}
              <strong>{Math.max(0, (parseFloat(quotaAllocated) || 0) - (parseFloat(quotaUsed) || 0))} days</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setEditingBalance(null)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={savingBalance} className="btn btn-primary">
                {savingBalance ? 'Saving...' : 'Update Balance Quota'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Document Viewer Modal */}
      <DocumentViewerModal
        isOpen={Boolean(viewDocPath)}
        onClose={() => setViewDocPath(null)}
        documentPath={viewDocPath}
        leaveType={viewDocType}
        facultyName={viewDocFaculty}
      />
    </div>
  );
}
