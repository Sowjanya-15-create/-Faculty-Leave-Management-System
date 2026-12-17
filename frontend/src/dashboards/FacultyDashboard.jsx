import React, { useState, useEffect, useCallback } from 'react';
import {
  CalendarPlus,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  UploadCloud,
  Trash2,
  Search,
  Award,
  Calendar,
  AlertTriangle,
  RefreshCw,
  GraduationCap
} from 'lucide-react';
import { api } from '../services/api';
import Modal from '../components/Modal';
import DocumentViewerModal from '../components/DocumentViewerModal';
import ProfileSection from '../components/ProfileSection';

export default function FacultyDashboard({ user, activeTab, showToast, onRefreshUser, publicSettings = {} }) {
  const [leaves, setLeaves] = useState([]);
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Apply Leave Modal State
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [leaveType, setLeaveType] = useState('Casual Leave');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Document Viewer Modal State
  const [viewDocPath, setViewDocPath] = useState(null);
  const [viewDocType, setViewDocType] = useState('');

  // Cancel Confirmation State
  const [cancelLeaveId, setCancelLeaveId] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const sickDocThreshold = publicSettings.document_mandatory_sick_days || 3;
  const maxConsecutiveDays = publicSettings.max_consecutive_leave_days || 15;

  const fetchData = useCallback(async () => {
    try {
      setRefreshing(true);
      const [leavesRes, balancesRes] = await Promise.all([
        api.getMyLeaves({ status: statusFilter, leave_type: typeFilter }),
        api.getMyBalances(),
      ]);
      if (leavesRes.success) setLeaves(leavesRes.leaves);
      if (balancesRes.success) setBalances(balancesRes.balances);
    } catch (err) {
      showToast(err.message || 'Error fetching records.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter, typeFilter, showToast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Calculate day count between selected dates
  const calculateDays = () => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) return -1;
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const daysCount = calculateDays();
  const currentQuota = balances.find((b) => b.leave_type === leaveType);
  const remainingForType = currentQuota ? currentQuota.remaining_days : 0;

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (daysCount <= 0) {
      showToast('End date must be on or after start date.', 'error');
      return;
    }
    if (daysCount > maxConsecutiveDays) {
      showToast(`Requested duration (${daysCount} days) exceeds institutional maximum of ${maxConsecutiveDays} days.`, 'error');
      return;
    }
    if (daysCount > remainingForType) {
      showToast(`Requested ${daysCount} days exceeds remaining quota of ${remainingForType} days for ${leaveType}.`, 'error');
      return;
    }
    if (leaveType === 'Sick Leave' && daysCount >= sickDocThreshold && !selectedFile) {
      showToast(`A supporting medical certificate is mandatory for sick leave of ${sickDocThreshold} or more days.`, 'error');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('leave_type', leaveType);
      formData.append('start_date', startDate);
      formData.append('end_date', endDate);
      formData.append('reason', reason);
      if (selectedFile) {
        formData.append('document', selectedFile);
      }

      const res = await api.submitLeave(formData);
      if (res.success) {
        showToast('Leave application submitted successfully! Assigned to HOD for review.', 'success');
        setIsApplyModalOpen(false);
        setStartDate('');
        setEndDate('');
        setReason('');
        setSelectedFile(null);
        fetchData();
      }
    } catch (err) {
      showToast(err.message || 'Failed to submit application.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLeave = async () => {
    if (!cancelLeaveId) return;
    setCancelling(true);
    try {
      const res = await api.cancelLeave(cancelLeaveId);
      if (res.success) {
        showToast('Leave application successfully cancelled.', 'success');
        setCancelLeaveId(null);
        fetchData();
      }
    } catch (err) {
      showToast(err.message || 'Could not cancel application.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Approved':
        return <span className="badge badge-approved"><CheckCircle2 size={12} /> Approved</span>;
      case 'Rejected':
        return <span className="badge badge-rejected"><XCircle size={12} /> Rejected</span>;
      case 'Cancelled':
        return <span className="badge badge-cancelled"><Trash2 size={12} /> Cancelled</span>;
      default:
        return <span className="badge badge-pending"><Clock size={12} /> Pending HOD</span>;
    }
  };

  const totalPending = leaves.filter((l) => l.application_status === 'Pending').length;
  const totalApproved = leaves.filter((l) => l.application_status === 'Approved').length;
  const totalRemainingDays = balances.reduce((acc, b) => acc + (b.remaining_days || 0), 0);

  const filteredLeaves = leaves.filter((app) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (app.reason || '').toLowerCase().includes(q) ||
      (app.leave_type || '').toLowerCase().includes(q) ||
      String(app.id).includes(q)
    );
  });

  return (
    <div className="page-body">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <GraduationCap size={21} style={{ color: 'var(--primary)' }} />
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              Welcome back, {user?.name}
            </h2>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
            {user?.department_name || 'Faculty'} &bull; {user?.designation || 'Faculty Member'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            onClick={fetchData}
            disabled={refreshing}
            className="btn btn-secondary btn-sm"
            title="Refresh Data"
          >
            <RefreshCw size={15} className={refreshing ? 'spin' : ''} /> Refresh
          </button>
          <button
            onClick={() => setIsApplyModalOpen(true)}
            className="btn btn-primary"
          >
            <CalendarPlus size={18} /> Apply for Leave
          </button>
        </div>
      </div>

      {/* Summary Stats Row */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
            <FileText size={23} />
          </div>
          <div>
            <div className="stat-value">{leaves.length}</div>
            <div className="stat-label">Total Applications</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--warning-light)', color: 'var(--warning)' }}>
            <Clock size={23} />
          </div>
          <div>
            <div className="stat-value">{totalPending}</div>
            <div className="stat-label">Pending HOD Review</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--success-light)', color: 'var(--success)' }}>
            <CheckCircle2 size={23} />
          </div>
          <div>
            <div className="stat-value">{totalApproved}</div>
            <div className="stat-label">Approved Leaves</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--accent-light)', color: 'var(--accent-text)' }}>
            <Award size={23} />
          </div>
          <div>
            <div className="stat-value">{totalRemainingDays}</div>
            <div className="stat-label">Total Days Available</div>
          </div>
        </div>
      </div>

      {/* Leave Quota Balance Cards */}
      <div className="balance-grid">
        {balances.map((bal) => {
          const percentRemaining = bal.total_allocated_days > 0
            ? Math.max(0, Math.min(100, (bal.remaining_days / bal.total_allocated_days) * 100))
            : 0;
          const fillColor =
            percentRemaining > 50
              ? 'var(--success)'
              : percentRemaining > 20
              ? 'var(--warning)'
              : 'var(--danger)';

          return (
            <div key={bal.id} className="balance-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                    {bal.leave_type}
                  </div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.2rem' }}>
                    {bal.remaining_days}{' '}
                    <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                      / {bal.total_allocated_days} days
                    </span>
                  </div>
                </div>
                <span
                  style={{
                    backgroundColor: 'var(--bg-surface-secondary)',
                    padding: '0.3rem 0.6rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: 'var(--text-secondary)',
                  }}
                >
                  {bal.used_days} used
                </span>
              </div>

              <div className="balance-progress-bar">
                <div
                  className="balance-progress-fill"
                  style={{ width: `${percentRemaining}%`, backgroundColor: fillColor }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <span>Remaining quota</span>
                <span>{percentRemaining.toFixed(0)}% available</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* TAB 1: My Leave Applications History */}
      {(activeTab === 'leaves' || !activeTab) && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">My Leave Applications & History</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                Monitor the approval status and HOD remarks for all your submitted leave requests
              </p>
            </div>

            <div className="filter-bar" style={{ marginBottom: 0 }}>
              <div style={{ position: 'relative', minWidth: '170px' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Search reason or #id..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '30px', fontSize: '0.84rem', paddingTop: '0.45rem', paddingBottom: '0.45rem' }}
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="form-select filter-input"
                style={{ fontSize: '0.84rem', padding: '0.45rem 0.75rem' }}
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending Review</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
                <option value="Cancelled">Cancelled</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="form-select filter-input"
                style={{ fontSize: '0.84rem', padding: '0.45rem 0.75rem' }}
              >
                <option value="all">All Leave Types</option>
                <option value="Casual Leave">Casual Leave</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Earned Leave">Earned Leave</option>
                <option value="Emergency Leave">Emergency Leave</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              Loading applications...
            </div>
          ) : filteredLeaves.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem' }}>
              <Calendar size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem', opacity: 0.6 }} />
              <h4 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)' }}>No applications found</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.35rem auto 1.5rem', maxWidth: '380px' }}>
                You have not submitted any leave applications matching the selected criteria.
              </p>
              <button onClick={() => setIsApplyModalOpen(true)} className="btn btn-primary btn-sm">
                <CalendarPlus size={16} /> Submit Leave Request
              </button>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ref #</th>
                    <th>Leave Type</th>
                    <th>Dates & Duration</th>
                    <th>Reason</th>
                    <th>Document</th>
                    <th>Applied Date</th>
                    <th>Status</th>
                    <th>HOD Remarks</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeaves.map((app) => (
                    <tr key={app.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-muted)' }}>#{app.id}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{app.leave_type}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>
                          {app.start_date} &rarr; {app.end_date}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          <strong>{app.number_of_days}</strong> {app.number_of_days === 1 ? 'day' : 'days'}
                        </div>
                      </td>
                      <td style={{ maxWidth: '220px' }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          {app.reason}
                        </span>
                      </td>
                      <td>
                        {app.has_document ? (
                          <button
                            onClick={() => {
                              setViewDocPath(app.supporting_document_path);
                              setViewDocType(app.leave_type);
                            }}
                            className="btn btn-secondary btn-sm"
                            title="View Attached Document"
                          >
                            <FileText size={14} style={{ color: 'var(--primary)' }} />
                            <span>View</span>
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>None</span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {app.applied_date ? app.applied_date.split(' ')[0] : 'N/A'}
                      </td>
                      <td>{getStatusBadge(app.application_status)}</td>
                      <td style={{ maxWidth: '180px', fontSize: '0.82rem' }}>
                        {app.approval ? (
                          <div>
                            <span style={{ color: 'var(--text-primary)', fontStyle: 'italic' }}>
                              "{app.approval.remarks}"
                            </span>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                              by {app.approval.hod_name}
                            </div>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Awaiting review</span>
                        )}
                      </td>
                      <td>
                        {app.application_status === 'Pending' && (
                          <button
                            onClick={() => setCancelLeaveId(app.id)}
                            className="btn btn-danger btn-sm"
                            title="Cancel Application"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Balances Deep Dive */}
      {activeTab === 'balances' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Leave Entitlement & Quota Policy</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Official institution allocation for academic year {publicSettings.academic_year || '2026-2027'}
              </p>
            </div>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Annual Allocation</th>
                  <th>Days Consumed</th>
                  <th>Remaining Quota</th>
                  <th>Institutional Policy Note</th>
                </tr>
              </thead>
              <tbody>
                {balances.map((b) => (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 700 }}>{b.leave_type}</td>
                    <td>{b.total_allocated_days} days</td>
                    <td>
                      <span className="badge badge-cancelled">{b.used_days} days</span>
                    </td>
                    <td>
                      <span className="badge badge-approved" style={{ fontSize: '0.85rem' }}>
                        {b.remaining_days} days
                      </span>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {b.leave_type === 'Sick Leave' && `Medical certificate required for leaves of ${sickDocThreshold} or more continuous days.`}
                      {b.leave_type === 'Casual Leave' && 'Standard short-term personal or academic absence allowance.'}
                      {b.leave_type === 'Earned Leave' && 'Accumulated based on verified institutional service.'}
                      {b.leave_type === 'Emergency Leave' && 'Granted for urgent domestic or bereavement events.'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Faculty Profile & Account Settings */}
      {activeTab === 'profile' && (
        <ProfileSection user={user} showToast={showToast} onRefreshUser={onRefreshUser} />
      )}

      {/* 1. Apply Leave Modal */}
      <Modal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        title="Submit Leave Application"
      >
        <form onSubmit={handleApplySubmit}>
          <div className="form-group">
            <label className="form-label">Leave Category</label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
              className="form-select"
              required
            >
              <option value="Casual Leave">Casual Leave</option>
              <option value="Sick Leave">Sick Leave</option>
              <option value="Earned Leave">Earned Leave</option>
              <option value="Emergency Leave">Emergency Leave</option>
            </select>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
              Available quota: <strong>{remainingForType} days</strong> remaining (Max {maxConsecutiveDays} days per request)
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Date</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          {daysCount > 0 && (
            <div
              style={{
                backgroundColor: daysCount > remainingForType || daysCount > maxConsecutiveDays ? 'var(--danger-light)' : 'var(--primary-light)',
                color: daysCount > remainingForType || daysCount > maxConsecutiveDays ? 'var(--danger-text)' : 'var(--primary-text)',
                padding: '0.6rem 0.9rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.85rem',
                fontWeight: 600,
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <Calendar size={16} />
              <span>
                Requested Duration: <strong>{daysCount}</strong> {daysCount === 1 ? 'day' : 'days'}
              </span>
              {daysCount > remainingForType && (
                <span style={{ marginLeft: 'auto', fontWeight: 700 }}>(Exceeds Quota)</span>
              )}
              {daysCount <= remainingForType && daysCount > maxConsecutiveDays && (
                <span style={{ marginLeft: 'auto', fontWeight: 700 }}>(Exceeds {maxConsecutiveDays}d Limit)</span>
              )}
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Detailed Reason for Leave</label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="form-textarea"
              placeholder="State the purpose of your leave (e.g. conference paper presentation, medical appointment, domestic requirement)"
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              Supporting Document{' '}
              {leaveType === 'Sick Leave' && daysCount >= sickDocThreshold ? (
                <span style={{ color: 'var(--danger)' }}>(Mandatory for {sickDocThreshold}+ days)</span>
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>(Optional: PDF, PNG, JPG, DOC)</span>
              )}
            </label>
            <div
              style={{
                border: '1px dashed var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '1.25rem',
                textAlign: 'center',
                backgroundColor: 'var(--bg-surface-secondary)',
              }}
            >
              <UploadCloud size={28} style={{ color: 'var(--text-muted)', margin: '0 auto 0.5rem' }} />
              <input
                type="file"
                id="docUpload"
                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                onChange={(e) => setSelectedFile(e.target.files[0] || null)}
                style={{ display: 'none' }}
              />
              <label htmlFor="docUpload" className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                Choose File
              </label>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                {selectedFile ? (
                  <span style={{ fontWeight: 600, color: 'var(--primary)' }}>
                    Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                  </span>
                ) : (
                  'Max upload limit: 16 MB'
                )}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
            <button
              type="button"
              onClick={() => setIsApplyModalOpen(false)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || daysCount <= 0 || daysCount > remainingForType || daysCount > maxConsecutiveDays}
              className="btn btn-primary"
            >
              {submitting ? 'Submitting Application...' : 'Submit to HOD'}
            </button>
          </div>
        </form>
      </Modal>

      {/* 2. Cancel Confirmation Modal */}
      <Modal
        isOpen={Boolean(cancelLeaveId)}
        onClose={() => setCancelLeaveId(null)}
        title="Confirm Application Cancellation"
        maxWidth="440px"
        footer={
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              onClick={() => setCancelLeaveId(null)}
              className="btn btn-secondary"
            >
              No, Keep Application
            </button>
            <button
              onClick={handleCancelLeave}
              disabled={cancelling}
              className="btn btn-danger"
            >
              {cancelling ? 'Cancelling...' : 'Yes, Cancel Leave'}
            </button>
          </div>
        }
      >
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
          <AlertTriangle size={32} style={{ color: 'var(--danger)', flexShrink: 0 }} />
          <div>
            <p style={{ fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 600 }}>
              Are you sure you want to cancel this pending leave request?
            </p>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
              This action will revoke the application from your HOD review queue. You can submit a new request at any time.
            </p>
          </div>
        </div>
      </Modal>

      {/* 3. Document Viewer Modal */}
      <DocumentViewerModal
        isOpen={Boolean(viewDocPath)}
        onClose={() => setViewDocPath(null)}
        documentPath={viewDocPath}
        leaveType={viewDocType}
        facultyName={user?.name}
      />
    </div>
  );
}
