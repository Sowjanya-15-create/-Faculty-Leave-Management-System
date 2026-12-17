import React, { useState, useEffect, useCallback } from 'react';
import {
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Users,
  Search,
  Check,
  X,
  RefreshCw,
  Eye,
  Building
} from 'lucide-react';
import { api } from '../services/api';
import Modal from '../components/Modal';
import DocumentViewerModal from '../components/DocumentViewerModal';
import ProfileSection from '../components/ProfileSection';

export default function HODDashboard({ user, activeTab, showToast, onRefreshUser, onPendingCountChange }) {
  const [departmentLeaves, setDepartmentLeaves] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters for Department Leaves Tab
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [searchFaculty, setSearchFaculty] = useState('');
  const [startDateFilter, setStartDateFilter] = useState('');
  const [endDateFilter, setEndDateFilter] = useState('');

  // Review Modal State (Approve/Reject)
  const [reviewApp, setReviewApp] = useState(null);
  const [reviewDecision, setReviewDecision] = useState('Approved');
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [reviewing, setReviewing] = useState(false);

  // Document Viewer Modal State
  const [viewDocPath, setViewDocPath] = useState(null);
  const [viewDocType, setViewDocType] = useState('');
  const [viewDocFaculty, setViewDocFaculty] = useState('');

  const fetchHODData = useCallback(async () => {
    try {
      setRefreshing(true);
      const [leavesRes, facultyRes, statsRes] = await Promise.all([
        api.getDepartmentLeaves({
          status: activeTab === 'pending' ? 'Pending' : filterStatus,
          leave_type: filterType,
          faculty_name: searchFaculty,
          start_date: startDateFilter,
          end_date: endDateFilter,
        }),
        api.getDepartmentFaculty(),
        api.getDepartmentStats(),
      ]);

      if (leavesRes.success) setDepartmentLeaves(leavesRes.leaves);
      if (facultyRes.success) setFacultyList(facultyRes.faculty);
      if (statsRes.success) {
        setStats(statsRes.stats);
        if (onPendingCountChange) {
          onPendingCountChange(statsRes.stats.pending_leaves || 0);
        }
      }
    } catch (err) {
      showToast(err.message || 'Error fetching department data.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab, filterStatus, filterType, searchFaculty, startDateFilter, endDateFilter, showToast, onPendingCountChange]);

  useEffect(() => {
    fetchHODData();
  }, [fetchHODData]);

  const openReviewModal = (app, initialDecision) => {
    setReviewApp(app);
    setReviewDecision(initialDecision);
    setReviewRemarks(initialDecision === 'Approved' ? 'Approved. Substitute arrangements confirmed.' : 'Rejected.');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewRemarks.trim()) {
      showToast('Review remarks are mandatory for transparency.', 'error');
      return;
    }

    setReviewing(true);
    try {
      const res = await api.reviewLeave(reviewApp.id, {
        decision: reviewDecision,
        remarks: reviewRemarks.trim(),
      });
      if (res.success) {
        showToast(`Leave application #${reviewApp.id} ${reviewDecision.toLowerCase()} successfully.`, 'success');
        setReviewApp(null);
        fetchHODData();
      }
    } catch (err) {
      showToast(err.message || 'Review action failed.', 'error');
    } finally {
      setReviewing(false);
    }
  };

  const pendingLeaves = departmentLeaves.filter((l) => l.application_status === 'Pending');

  return (
    <div className="page-body">
      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Building size={20} style={{ color: 'var(--primary)' }} />
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              {user?.department_name || 'Department Oversight'}
            </h2>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>
            HOD Oversight Panel &bull; Head of Department: <strong>{user?.name}</strong>
          </p>
        </div>

        <button
          onClick={fetchHODData}
          disabled={refreshing}
          className="btn btn-secondary btn-sm"
        >
          <RefreshCw size={15} className={refreshing ? 'spin' : ''} /> Refresh
        </button>
      </div>

      {/* Stats Cards Row */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--warning-light)', color: 'var(--warning)' }}>
              <Clock size={24} />
            </div>
            <div>
              <div className="stat-value">{stats.pending_leaves}</div>
              <div className="stat-label">Pending Approval</div>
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

          <div className="stat-card">
            <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--danger-light)', color: 'var(--danger)' }}>
              <XCircle size={24} />
            </div>
            <div>
              <div className="stat-value">{stats.rejected_leaves}</div>
              <div className="stat-label">Rejected Requests</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)' }}>
              <Users size={24} />
            </div>
            <div>
              <div className="stat-value">{stats.total_faculty}</div>
              <div className="stat-label">Department Faculty</div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: Pending Approvals Queue */}
      {(activeTab === 'pending' || !activeTab) && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Pending Leave Requests Awaiting Review</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                Review, add institutional remarks, and approve or reject department faculty applications
              </p>
            </div>
            <span className="badge badge-pending" style={{ fontSize: '0.82rem', padding: '0.35rem 0.75rem' }}>
              {pendingLeaves.length} Action Needed
            </span>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              Loading pending requests...
            </div>
          ) : pendingLeaves.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem' }}>
              <CheckCircle2 size={48} style={{ color: 'var(--success)', margin: '0 auto 1rem', opacity: 0.8 }} />
              <h4 style={{ fontSize: '1.05rem', fontWeight: 600 }}>All Caught Up!</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
                There are no pending leave applications in your department queue at this time.
              </p>
            </div>
          ) : (
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Faculty Member</th>
                    <th>Leave Category</th>
                    <th>Duration & Dates</th>
                    <th>Reason</th>
                    <th>Supporting Doc</th>
                    <th>Submitted On</th>
                    <th>Decision Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingLeaves.map((app) => (
                    <tr key={app.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{app.faculty_name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {app.faculty_designation || 'Faculty'} &bull; {app.faculty_email}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600 }}>{app.leave_type}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {app.start_date} &rarr; {app.end_date}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          <strong>{app.number_of_days}</strong> {app.number_of_days === 1 ? 'day' : 'days'}
                        </div>
                      </td>
                      <td style={{ maxWidth: '240px' }}>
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
                              setViewDocFaculty(app.faculty_name);
                            }}
                            className="btn btn-secondary btn-sm"
                          >
                            <FileText size={14} style={{ color: 'var(--primary)' }} /> View Doc
                          </button>
                        ) : (
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>None</span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        {app.applied_date ? app.applied_date.split(' ')[0] : 'N/A'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => openReviewModal(app, 'Approved')}
                            className="btn btn-success btn-sm"
                            title="Approve Leave"
                          >
                            <Check size={14} /> Approve
                          </button>
                          <button
                            onClick={() => openReviewModal(app, 'Rejected')}
                            className="btn btn-danger btn-sm"
                            title="Reject Leave"
                          >
                            <X size={14} /> Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Department-wide Leaves Archive & Multi-Filter Search */}
      {activeTab === 'records' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Department Leave Records Archive</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Filter and review complete historical leave records and approval history for {user?.department_name}
              </p>
            </div>
          </div>

          <div className="filter-bar">
            <div style={{ position: 'relative', flex: '1', minWidth: '180px' }}>
              <Search size={15} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Search faculty name..."
                value={searchFaculty}
                onChange={(e) => setSearchFaculty(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '32px', fontSize: '0.85rem' }}
              />
            </div>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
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
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="form-select filter-input"
              style={{ fontSize: '0.85rem' }}
            >
              <option value="all">All Leave Types</option>
              <option value="Casual Leave">Casual Leave</option>
              <option value="Sick Leave">Sick Leave</option>
              <option value="Earned Leave">Earned Leave</option>
              <option value="Emergency Leave">Emergency Leave</option>
            </select>

            <input
              type="date"
              placeholder="From Date"
              value={startDateFilter}
              onChange={(e) => setStartDateFilter(e.target.value)}
              className="form-input filter-input"
              style={{ fontSize: '0.85rem' }}
            />

            <input
              type="date"
              placeholder="To Date"
              value={endDateFilter}
              onChange={(e) => setEndDateFilter(e.target.value)}
              className="form-input filter-input"
              style={{ fontSize: '0.85rem' }}
            />
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ref #</th>
                  <th>Faculty</th>
                  <th>Type</th>
                  <th>Dates</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th>Document</th>
                  <th>Status</th>
                  <th>Approval History & Remarks</th>
                </tr>
              </thead>
              <tbody>
                {departmentLeaves.map((app) => (
                  <tr key={app.id}>
                    <td>#{app.id}</td>
                    <td style={{ fontWeight: 600 }}>{app.faculty_name}</td>
                    <td>{app.leave_type}</td>
                    <td>{app.start_date} &rarr; {app.end_date}</td>
                    <td><strong>{app.number_of_days}</strong></td>
                    <td style={{ maxWidth: '200px', fontSize: '0.82rem' }}>{app.reason}</td>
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
                    <td>
                      <span className={`badge badge-${app.application_status.toLowerCase()}`}>
                        {app.application_status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.82rem', maxWidth: '210px' }}>
                      {app.approval ? (
                        <div>
                          <div>
                            <strong>{app.approval.decision}:</strong> "{app.approval.remarks}"
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                            {app.approval.hod_name} &bull; {app.approval.decision_date ? app.approval.decision_date.split(' ')[0] : ''}
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Awaiting review</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Faculty Roster & Balances Directory */}
      {activeTab === 'faculty' && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Department Faculty Directory & Quota Summary</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Active faculty members in {user?.department_name} with real-time balance tracking
              </p>
            </div>
          </div>

          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Faculty Name</th>
                  <th>Email & Contact</th>
                  <th>Designation</th>
                  <th>Casual Leave</th>
                  <th>Sick Leave</th>
                  <th>Earned Leave</th>
                  <th>Emergency Leave</th>
                </tr>
              </thead>
              <tbody>
                {facultyList.map((fac) => {
                  const getBal = (type) => {
                    const b = fac.balances?.find((x) => x.leave_type === type);
                    return b ? `${b.remaining_days} / ${b.total_allocated_days}` : 'N/A';
                  };

                  return (
                    <tr key={fac.id}>
                      <td style={{ fontWeight: 700 }}>{fac.name}</td>
                      <td>
                        <div>{fac.email}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{fac.phone || 'No phone'}</div>
                      </td>
                      <td>{fac.designation}</td>
                      <td><span className="badge badge-role">{getBal('Casual Leave')}</span></td>
                      <td><span className="badge badge-role">{getBal('Sick Leave')}</span></td>
                      <td><span className="badge badge-role">{getBal('Earned Leave')}</span></td>
                      <td><span className="badge badge-role">{getBal('Emergency Leave')}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Department Leave Statistics */}
      {activeTab === 'stats' && stats && (
        <div className="dashboard-split-grid">
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '1.25rem' }}>Leave Category Breakdown</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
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
          </div>

          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '1.25rem' }}>Department Leave Ratio</h3>
            <div style={{ padding: '1rem', backgroundColor: 'var(--bg-surface-secondary)', borderRadius: 'var(--radius-md)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0', borderBottom: '1px solid var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Total Submitted Leaves:</span>
                <strong>{stats.total_leaves}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0', borderBottom: '1px solid var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Approval Rate:</span>
                <strong style={{ color: 'var(--success)' }}>
                  {stats.total_leaves > 0 ? Math.round((stats.approved_leaves / stats.total_leaves) * 100) : 0}%
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0', borderBottom: '1px solid var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Rejection Rate:</span>
                <strong style={{ color: 'var(--danger)' }}>
                  {stats.total_leaves > 0 ? Math.round((stats.rejected_leaves / stats.total_leaves) * 100) : 0}%
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.6rem 0' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Active Faculty Count:</span>
                <strong>{stats.total_faculty}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: HOD Profile */}
      {activeTab === 'profile' && (
        <ProfileSection user={user} showToast={showToast} onRefreshUser={onRefreshUser} />
      )}

      {/* REVIEW MODAL (APPROVE / REJECT) */}
      {reviewApp && (
        <Modal
          isOpen={Boolean(reviewApp)}
          onClose={() => setReviewApp(null)}
          title={`Review Application #${reviewApp.id} - ${reviewApp.faculty_name}`}
        >
          <form onSubmit={handleReviewSubmit}>
            <div
              style={{
                backgroundColor: 'var(--bg-surface-secondary)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem',
                marginBottom: '1.25rem',
                fontSize: '0.88rem',
              }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Faculty:</span> <strong>{reviewApp.faculty_name}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Category:</span> <strong>{reviewApp.leave_type}</strong>
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Duration:</span> <strong>{reviewApp.number_of_days} days</strong> ({reviewApp.start_date} &rarr; {reviewApp.end_date})
                </div>
                <div>
                  <span style={{ color: 'var(--text-muted)' }}>Document:</span>{' '}
                  {reviewApp.has_document ? (
                    <button
                      type="button"
                      onClick={() => {
                        setViewDocPath(reviewApp.supporting_document_path);
                        setViewDocType(reviewApp.leave_type);
                        setViewDocFaculty(reviewApp.faculty_name);
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '0.15rem 0.5rem', fontSize: '0.75rem' }}
                    >
                      <Eye size={12} /> View File
                    </button>
                  ) : (
                    'None'
                  )}
                </div>
              </div>
              <div style={{ marginTop: '0.65rem', paddingTop: '0.65rem', borderTop: '1px solid var(--border-color)' }}>
                <span style={{ color: 'var(--text-muted)' }}>Reason:</span> "{reviewApp.reason}"
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Review Decision</label>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <label
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-md)',
                    border: `2px solid ${reviewDecision === 'Approved' ? 'var(--success)' : 'var(--border-color)'}`,
                    cursor: 'pointer',
                    backgroundColor: reviewDecision === 'Approved' ? 'var(--success-light)' : 'transparent',
                    color: reviewDecision === 'Approved' ? 'var(--success-text)' : 'inherit',
                    fontWeight: 600,
                  }}
                >
                  <input
                    type="radio"
                    name="decision"
                    value="Approved"
                    checked={reviewDecision === 'Approved'}
                    onChange={() => {
                      setReviewDecision('Approved');
                      setReviewRemarks('Approved. Substitute arrangements confirmed.');
                    }}
                  />
                  Approve Leave
                </label>

                <label
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.75rem',
                    borderRadius: 'var(--radius-md)',
                    border: `2px solid ${reviewDecision === 'Rejected' ? 'var(--danger)' : 'var(--border-color)'}`,
                    cursor: 'pointer',
                    backgroundColor: reviewDecision === 'Rejected' ? 'var(--danger-light)' : 'transparent',
                    color: reviewDecision === 'Rejected' ? 'var(--danger-text)' : 'inherit',
                    fontWeight: 600,
                  }}
                >
                  <input
                    type="radio"
                    name="decision"
                    value="Rejected"
                    checked={reviewDecision === 'Rejected'}
                    onChange={() => {
                      setReviewDecision('Rejected');
                      setReviewRemarks('Rejected due to overlapping academic schedule/exams.');
                    }}
                  />
                  Reject Leave
                </label>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Remarks / Justification (Mandatory)</label>
              <textarea
                required
                rows={3}
                value={reviewRemarks}
                onChange={(e) => setReviewRemarks(e.target.value)}
                className="form-textarea"
                placeholder="Enter remarks visible to the faculty member"
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button
                type="button"
                onClick={() => setReviewApp(null)}
                className="btn btn-secondary"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reviewing}
                className={`btn ${reviewDecision === 'Approved' ? 'btn-success' : 'btn-danger'}`}
              >
                {reviewing ? 'Saving Decision...' : `Confirm ${reviewDecision}`}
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
