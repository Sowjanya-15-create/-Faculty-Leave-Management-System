import React from 'react';
import {
  CalendarDays,
  Clock,
  Users,
  Building2,
  BarChart3,
  Sliders,
  UserCheck,
  Award,
  Layers,
  FileCheck
} from 'lucide-react';

export default function Sidebar({
  user,
  activeTab,
  onSelectTab,
  pendingCount = 0,
  academicYear = '2026-2027',
  collegeName = 'NIT Science & Tech',
}) {
  const role = user?.role || 'faculty';

  const menuItems = {
    faculty: [
      { id: 'leaves', label: 'Dashboard & Leaves', icon: <CalendarDays size={18} /> },
      { id: 'balances', label: 'Leave Balances', icon: <Award size={18} /> },
      { id: 'profile', label: 'My Profile', icon: <UserCheck size={18} /> },
    ],
    hod: [
      {
        id: 'pending',
        label: 'Pending Requests',
        icon: <Clock size={18} />,
        badge: pendingCount > 0 ? pendingCount : null,
      },
      { id: 'records', label: 'Department Leaves', icon: <FileCheck size={18} /> },
      { id: 'faculty', label: 'Faculty Directory', icon: <Users size={18} /> },
      { id: 'stats', label: 'Department Stats', icon: <BarChart3 size={18} /> },
      { id: 'profile', label: 'My Profile', icon: <UserCheck size={18} /> },
    ],
    admin: [
      { id: 'overview', label: 'College Overview', icon: <BarChart3 size={18} /> },
      { id: 'users', label: 'Faculty & HODs', icon: <Users size={18} /> },
      { id: 'departments', label: 'Departments', icon: <Building2 size={18} /> },
      { id: 'leaves', label: 'Master Leave Monitor', icon: <Layers size={18} /> },
      { id: 'quotas', label: 'Leave Types & Quotas', icon: <Award size={18} /> },
      { id: 'settings', label: 'System Settings', icon: <Sliders size={18} /> },
      { id: 'profile', label: 'My Profile', icon: <UserCheck size={18} /> },
    ],
  };

  const currentMenu = menuItems[role] || menuItems.faculty;

  return (
    <aside className="sidebar" style={{ height: '100%' }}>
      <div className="sidebar-header">
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 700 }}>
            Active Workspace
          </span>
          <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {role === 'admin' ? 'Administration Portal' : role === 'hod' ? 'HOD Oversight' : 'Faculty Services'}
          </span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {currentMenu.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelectTab(item.id)}
            className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
          >
            {item.icon}
            <span style={{ flex: 1 }}>{item.label}</span>
            {item.badge !== undefined && item.badge !== null && (
              <span
                style={{
                  backgroundColor: 'var(--warning)',
                  color: '#ffffff',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '0.15rem 0.5rem',
                  borderRadius: 'var(--radius-full)',
                }}
              >
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.15rem' }}>
            {user?.department_name && user.department_name !== 'Unassigned' ? user.department_name : collegeName}
          </div>
          <div>Academic Year: {academicYear}</div>
        </div>
      </div>
    </aside>
  );
}
