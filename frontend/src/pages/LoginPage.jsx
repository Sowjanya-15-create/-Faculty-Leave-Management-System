import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Shield,
  Briefcase,
  User,
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  Sun,
  Moon,
  CheckCircle2,
  Clock,
  FileCheck2,
  BarChart3,
  AlertCircle,
  Sparkles,
  Building2
} from 'lucide-react';
import { api } from '../services/api';

export default function LoginPage({
  onLoginSuccess,
  showToast,
  theme = 'light',
  onToggleTheme,
  publicSettings = {},
  healthInfo = {},
}) {
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');

  // Sign-in form state
  const [email, setEmail] = useState('alan.cse@college.edu');
  const [password, setPassword] = useState('password123');

  // Registration form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regDesignation, setRegDesignation] = useState('Assistant Professor');
  const [regDeptId, setRegDeptId] = useState('');
  const [departments, setDepartments] = useState([]);
  const [deptError, setDeptError] = useState(false);

  const loadDepartments = () => {
    setDeptError(false);
    api
      .getPublicDepartments()
      .then((res) => {
        if (res.success && Array.isArray(res.departments) && res.departments.length > 0) {
          setDepartments(res.departments);
          setRegDeptId((prev) => prev || res.departments[0].id);
        }
      })
      .catch(() => {
        setDeptError(true);
      });
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    setFormError('');
    if (!email.trim() || !password) {
      setFormError('Please enter both your college email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.login({ email: email.trim(), password });
      if (res.success) {
        localStorage.setItem('token', res.token);
        localStorage.setItem('user', JSON.stringify(res.user));
        showToast(`Welcome back, ${res.user.name}!`, 'success');
        onLoginSuccess(res.user);
      }
    } catch (err) {
      const msg = err.message || 'Sign-in failed. Check your credentials and backend connection.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setFormError('');
    if (regPassword.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.register({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        phone: regPhone.trim(),
        designation: regDesignation.trim(),
        department_id: regDeptId ? parseInt(regDeptId, 10) : null,
      });
      if (res.success) {
        localStorage.setItem('token', res.token);
        localStorage.setItem('user', JSON.stringify(res.user));
        showToast('Faculty account created! Welcome to the portal.', 'success');
        onLoginSuccess(res.user);
      }
    } catch (err) {
      const msg = err.message || 'Registration failed.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const setDemoAccount = (demoEmail, demoRole) => {
    setFormError('');
    setIsRegister(false);
    setEmail(demoEmail);
    setPassword('password123');
    showToast(`Loaded ${demoRole} credentials. Click "Sign In to Portal" to continue.`, 'info');
  };

  const collegeName = publicSettings.college_name || 'National Institute of Technology & Science';
  const academicYear = publicSettings.academic_year || '2026-2027';
  const isBackendHealthy = healthInfo.status === 'healthy';

  return (
    <div className="landing-page">
      {/* Professional Navigation Bar */}
      <nav className="landing-nav">
        <div className="landing-nav-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 16px -4px rgba(79, 70, 229, 0.4)',
              }}
            >
              <GraduationCap size={22} />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.02rem', color: 'var(--text-primary)', lineHeight: 1.15 }}>
                CampusLeave
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                {collegeName}
              </div>
            </div>
          </div>

          <div className="landing-nav-links">
            <a href="#features" className="landing-nav-link">Features</a>
            <a href="#workflow" className="landing-nav-link">Approval Workflow</a>
            <a href="#roles" className="landing-nav-link">Role Portals</a>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.3rem 0.72rem',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--bg-surface-secondary)',
                border: '1px solid var(--border-color)',
                fontSize: '0.74rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
              }}
              title="Live API Server Status"
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: isBackendHealthy ? 'var(--success)' : 'var(--warning)',
                }}
              />
              {isBackendHealthy ? 'API Online' : 'Checking API'}
            </span>

            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className="btn btn-secondary btn-icon"
                title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              >
                {theme === 'dark' ? <Sun size={17} style={{ color: '#FBBF24' }} /> : <Moon size={17} />}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setIsRegister(false);
                setFormError('');
              }}
              className="btn btn-primary btn-sm"
            >
              Portal Sign In
            </button>
          </div>
        </div>
      </nav>

      {/* Main Hero & Authentication Section */}
      <main className="landing-main">
        <div className="hero-grid">
          {/* Left Hero Column */}
          <section className="hero-card">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div className="hero-pill">
                <Sparkles size={14} />
                <span>Academic Year {academicYear} &bull; Institutional Platform</span>
              </div>

              <h1
                style={{
                  fontSize: 'clamp(1.9rem, 3.2vw, 2.6rem)',
                  fontWeight: 800,
                  lineHeight: 1.14,
                  letterSpacing: '-0.03em',
                  marginTop: '1.35rem',
                }}
              >
                Modern Faculty Leave & Approval Management
              </h1>

              <p
                style={{
                  marginTop: '1.1rem',
                  fontSize: '0.98rem',
                  lineHeight: 1.7,
                  color: 'rgba(255, 255, 255, 0.86)',
                  maxWidth: '510px',
                }}
              >
                Streamline academic leave applications, automate department-level HOD reviews, and give university administrators real-time visibility into leave quotas and attendance continuity.
              </p>

              {/* Key Highlights */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', marginTop: '1.75rem' }}>
                {[
                  'Real-time leave balance tracking across Casual, Sick, Earned & Emergency quotas',
                  'Department-scoped HOD approval queue with mandatory remarks & document preview',
                  'Centralized administration console with CSV reporting & institutional policy controls',
                ].map((point) => (
                  <div key={point} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.88rem', color: 'rgba(255, 255, 255, 0.92)' }}>
                    <CheckCircle2 size={17} style={{ color: '#22D3EE', flexShrink: 0 }} />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Hero Bottom Metrics */}
            <div className="hero-stats-row" style={{ position: 'relative', zIndex: 1 }}>
              <div className="hero-stat-box">
                <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>3 Portals</div>
                <div style={{ fontSize: '0.74rem', color: 'rgba(255, 255, 255, 0.78)', marginTop: '0.2rem' }}>
                  Faculty, HOD & Admin
                </div>
              </div>
              <div className="hero-stat-box">
                <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>JWT RBAC</div>
                <div style={{ fontSize: '0.74rem', color: 'rgba(255, 255, 255, 0.78)', marginTop: '0.2rem' }}>
                  Role-isolated access
                </div>
              </div>
              <div className="hero-stat-box">
                <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>Cloud Ready</div>
                <div style={{ fontSize: '0.74rem', color: 'rgba(255, 255, 255, 0.78)', marginTop: '0.2rem' }}>
                  SQLite & PostgreSQL
                </div>
              </div>
            </div>
          </section>

          {/* Right Auth Column */}
          <div className="auth-card">
            <div style={{ marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {isRegister ? 'Create Faculty Account' : 'Sign In to Your Dashboard'}
              </h2>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                {isRegister
                  ? 'Register with your institutional email to apply for leave.'
                  : 'Access your Faculty, HOD, or Administrator workspace.'}
              </p>
            </div>

            {/* Auth Mode Switcher */}
            <div
              style={{
                display: 'flex',
                backgroundColor: 'var(--bg-surface-secondary)',
                padding: '4px',
                borderRadius: 'var(--radius-md)',
                marginBottom: '1.35rem',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setIsRegister(false);
                  setFormError('');
                }}
                style={{
                  flex: 1,
                  padding: '0.55rem',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  backgroundColor: !isRegister ? 'var(--bg-surface)' : 'transparent',
                  color: !isRegister ? 'var(--primary)' : 'var(--text-secondary)',
                  boxShadow: !isRegister ? 'var(--shadow-sm)' : 'none',
                }}
              >
                Staff Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRegister(true);
                  setFormError('');
                  if (departments.length === 0) loadDepartments();
                }}
                style={{
                  flex: 1,
                  padding: '0.55rem',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  backgroundColor: isRegister ? 'var(--bg-surface)' : 'transparent',
                  color: isRegister ? 'var(--primary)' : 'var(--text-secondary)',
                  boxShadow: isRegister ? 'var(--shadow-sm)' : 'none',
                }}
              >
                Faculty Register
              </button>
            </div>

            {formError && (
              <div className="alert-banner alert-error">
                <AlertCircle size={17} style={{ flexShrink: 0, marginTop: '1px' }} />
                <span>{formError}</span>
              </div>
            )}

            {!isRegister ? (
              <form onSubmit={handleLogin}>
                <div className="form-group">
                  <label className="form-label">College Email Address</label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={17} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="form-input"
                      style={{ paddingLeft: '38px' }}
                      placeholder="name@college.edu"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Password</label>
                  <div style={{ position: 'relative' }}>
                    <Lock size={17} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="form-input"
                      style={{ paddingLeft: '38px', paddingRight: '38px' }}
                      placeholder="Enter account password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                      }}
                      title={showPassword ? 'Hide Password' : 'Show Password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.78rem' }}
                >
                  {loading ? 'Authenticating...' : 'Sign In to Portal'}
                  {!loading && <ArrowRight size={17} />}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister}>
                <div className="form-group">
                  <label className="form-label">Full Name with Title</label>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="form-input"
                    placeholder="e.g. Dr. John von Neumann"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Institutional Email</label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className="form-input"
                    placeholder="john.cse@college.edu"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select
                    value={regDeptId}
                    onChange={(e) => setRegDeptId(e.target.value)}
                    className="form-select"
                    required
                    disabled={departments.length === 0}
                  >
                    {departments.length === 0 ? (
                      <option value="">
                        {deptError ? 'Unable to load departments (start backend)' : 'Loading departments...'}
                      </option>
                    ) : (
                      departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.code})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div className="form-group">
                    <label className="form-label">Designation</label>
                    <input
                      type="text"
                      value={regDesignation}
                      onChange={(e) => setRegDesignation(e.target.value)}
                      className="form-input"
                      placeholder="Assistant Professor"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input
                      type="text"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      className="form-input"
                      placeholder="+1-555-0123"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Create Password (min. 6 characters)</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="form-input"
                    placeholder="••••••••"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || departments.length === 0}
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '0.4rem', padding: '0.78rem' }}
                >
                  {loading ? 'Creating Account...' : 'Complete Faculty Registration'}
                </button>
              </form>
            )}

            {/* Quick Demo Selector */}
            <div
              style={{
                marginTop: '1.5rem',
                paddingTop: '1.15rem',
                borderTop: '1px solid var(--border-color)',
              }}
            >
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  marginBottom: '0.6rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                Development Quick-Fill Accounts
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setDemoAccount('alan.cse@college.edu', 'Faculty (Alan Turing - CSE)')}
                  className="btn btn-secondary btn-sm"
                  style={{ justifyContent: 'flex-start', fontSize: '0.77rem' }}
                >
                  <User size={13} style={{ color: 'var(--primary)' }} /> Faculty (CSE)
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount('grace.cse@college.edu', 'Faculty (Grace Hopper - CSE)')}
                  className="btn btn-secondary btn-sm"
                  style={{ justifyContent: 'flex-start', fontSize: '0.77rem' }}
                >
                  <User size={13} style={{ color: 'var(--accent)' }} /> Faculty 2 (CSE)
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount('hod.cse@college.edu', 'HOD (Prof. Miller - CSE)')}
                  className="btn btn-secondary btn-sm"
                  style={{ justifyContent: 'flex-start', fontSize: '0.77rem' }}
                >
                  <Briefcase size={13} style={{ color: 'var(--warning)' }} /> HOD (CSE)
                </button>
                <button
                  type="button"
                  onClick={() => setDemoAccount('admin@college.edu', 'Administrator')}
                  className="btn btn-secondary btn-sm"
                  style={{ justifyContent: 'flex-start', fontSize: '0.77rem' }}
                >
                  <Shield size={13} style={{ color: 'var(--secondary)' }} /> Admin
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <section id="features" style={{ marginTop: '4rem' }}>
          <div className="section-heading">
            <span className="badge badge-role" style={{ marginBottom: '0.6rem' }}>Platform Capabilities</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              Designed for University Administration
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginTop: '0.45rem' }}>
              Every module enforces institutional policy checks, transparent audit trails, and role-based access control.
            </p>
          </div>

          <div className="feature-grid">
            <div className="feature-card">
              <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--primary-light)', color: 'var(--primary)', marginBottom: '1rem' }}>
                <Clock size={23} />
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.45rem' }}>
                Automated Policy Validation
              </h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                Automatically prevents overlapping leave dates, checks available annual quotas, and enforces medical certificate uploads for extended sick leave.
              </p>
            </div>

            <div className="feature-card">
              <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--secondary-light)', color: 'var(--secondary)', marginBottom: '1rem' }}>
                <FileCheck2 size={23} />
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.45rem' }}>
                Department-Scoped Approvals
              </h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                Heads of Departments review pending requests strictly within their assigned department with mandatory remarks and inline document previews.
              </p>
            </div>

            <div className="feature-card">
              <div className="stat-icon-wrapper" style={{ backgroundColor: 'var(--accent-light)', color: 'var(--accent-text)', marginBottom: '1rem' }}>
                <BarChart3 size={23} />
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '0.45rem' }}>
                Central Oversight & CSV Reports
              </h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                Administrators manage faculty accounts, assign HODs, adjust leave quotas, configure system policies, and export filtered CSV audit reports.
              </p>
            </div>
          </div>
        </section>

        {/* Workflow & Role Portals Section */}
        <section id="workflow" style={{ marginTop: '3.75rem' }}>
          <div className="card" style={{ padding: '2rem' }}>
            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                End-to-End Leave Approval Workflow
              </h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Consistent, tamper-resistant processing from faculty submission to balance deduction
              </p>
            </div>

            <div className="workflow-grid" id="roles">
              {[
                { step: '01', title: 'Faculty Submits', desc: 'Select leave type, dates, reason, and upload optional or mandatory supporting documents.', color: 'var(--primary)' },
                { step: '02', title: 'Backend Validation', desc: 'Validates date ranges, overlap conflicts, quota availability, and institutional max-day limits.', color: 'var(--secondary)' },
                { step: '03', title: 'HOD Decision', desc: 'Department HOD inspects supporting files and approves or rejects with official remarks.', color: 'var(--accent)' },
                { step: '04', title: 'Atomic Quota Sync', desc: 'Leave balances are deducted exclusively upon approval; Admin monitors records and reports.', color: 'var(--success)' },
              ].map((item) => (
                <div
                  key={item.step}
                  style={{
                    padding: '1.15rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--bg-surface-secondary)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: item.color, letterSpacing: '0.08em' }}>
                    STEP {item.step}
                  </div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 700, marginTop: '0.3rem', color: 'var(--text-primary)' }}>
                    {item.title}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.35rem', lineHeight: 1.55 }}>
                    {item.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--border-color)',
          padding: '1.35rem 1.5rem',
          textAlign: 'center',
          fontSize: '0.8rem',
          color: 'var(--text-secondary)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <div style={{ maxWidth: '1220px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <span>
            <Building2 size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: '6px', color: 'var(--primary)' }} />
            <strong>{collegeName}</strong> &bull; Faculty Leave Management Platform
          </span>
          <span>Academic Year {academicYear} &bull; Secure JWT & SQLAlchemy Architecture</span>
        </div>
      </footer>
    </div>
  );
}
