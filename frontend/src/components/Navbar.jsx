import React from 'react';
import { Sun, Moon, LogOut, Cloud, Menu, Shield, GraduationCap, Briefcase } from 'lucide-react';

export default function Navbar({
  user,
  onLogout,
  theme,
  onToggleTheme,
  onToggleMobileSidebar,
  collegeName = 'National Institute of Technology & Science',
  dbEngine = 'sqlite',
}) {
  const roleBadges = {
    admin: { label: 'Administrator', icon: <Shield size={13} />, className: 'badge-role' },
    hod: { label: 'Head of Department', icon: <Briefcase size={13} />, className: 'badge-role' },
    faculty: { label: 'Faculty', icon: <GraduationCap size={13} />, className: 'badge-role' },
  };

  const currentRole = roleBadges[user?.role] || roleBadges.faculty;
  const dbLabel =
    dbEngine === 'postgresql'
      ? 'Supabase PostgreSQL'
      : dbEngine === 'mysql'
      ? 'MySQL Connected'
      : 'Local SQLite Active';

  return (
    <header className="top-navbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
        <button
          onClick={onToggleMobileSidebar}
          className="btn btn-secondary btn-icon mobile-only-btn"
          id="mobile-menu-btn"
          title="Toggle Navigation"
        >
          <Menu size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '11px',
              background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              flexShrink: 0,
            }}
          >
            <GraduationCap size={21} />
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.02rem', lineHeight: 1.2, color: 'var(--text-primary)' }}>
              Faculty Leave Portal
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)' }}>
              {collegeName}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
        <div
          className="cloud-pill-desktop"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.32rem 0.8rem',
            borderRadius: 'var(--radius-full)',
            backgroundColor: 'var(--bg-surface-secondary)',
            border: '1px solid var(--border-color)',
            fontSize: '0.74rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
          }}
          title={`Database Engine: ${dbLabel}`}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: 'var(--success)',
              display: 'inline-block',
            }}
          />
          <Cloud size={14} style={{ color: 'var(--primary)' }} />
          <span>{dbLabel}</span>
        </div>

        <button
          onClick={onToggleTheme}
          className="btn btn-secondary btn-icon"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? <Sun size={18} style={{ color: '#FBBF24' }} /> : <Moon size={18} />}
        </button>

        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                {user.name}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.12rem' }}>
                <span className={`badge ${currentRole.className}`}>
                  {currentRole.icon}
                  {currentRole.label}
                </span>
                {user.department_code && (
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    ({user.department_code})
                  </span>
                )}
              </div>
            </div>

            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                backgroundColor: 'var(--primary-light)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '0.95rem',
                border: '1px solid var(--border-color)',
                flexShrink: 0,
              }}
            >
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>

            <button
              onClick={onLogout}
              className="btn btn-secondary btn-icon"
              style={{ color: 'var(--danger)' }}
              title="Sign Out"
            >
              <LogOut size={17} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
