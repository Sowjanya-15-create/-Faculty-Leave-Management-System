import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Toast from './components/Toast';
import LoginPage from './pages/LoginPage';
import FacultyDashboard from './dashboards/FacultyDashboard';
import HODDashboard from './dashboards/HODDashboard';
import AdminDashboard from './dashboards/AdminDashboard';
import { api } from './services/api';

function readStoredUser() {
  try {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  } catch {
    localStorage.removeItem('user');
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(readStoredUser);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [activeTab, setActiveTab] = useState(() => {
    const initial = readStoredUser();
    if (!initial) return 'leaves';
    if (initial.role === 'admin') return 'overview';
    if (initial.role === 'hod') return 'pending';
    return 'leaves';
  });

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [hodPendingCount, setHodPendingCount] = useState(0);
  const [publicSettings, setPublicSettings] = useState({
    college_name: 'National Institute of Technology & Science',
    academic_year: '2026-2027',
    document_mandatory_sick_days: 3,
    max_consecutive_leave_days: 15,
  });
  const [healthInfo, setHealthInfo] = useState({ status: 'checking', database_engine: 'sqlite' });

  // Sync theme with DOM
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const showToast = useCallback((message, type = 'info', duration = 4200) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, message, type, duration }]);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleLogout = useCallback(
    (silent = false) => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
      setHodPendingCount(0);
      if (!silent) {
        showToast('You have been signed out.', 'info');
      }
    },
    [showToast]
  );

  // Load public settings & backend health probe
  const loadSystemMeta = useCallback(() => {
    api
      .getPublicSettings()
      .then((res) => {
        if (res.success && res.settings) {
          setPublicSettings(res.settings);
        }
      })
      .catch(() => {});

    api
      .getHealth()
      .then((res) => {
        if (res) setHealthInfo(res);
      })
      .catch(() => {
        setHealthInfo({ status: 'offline', database_engine: 'offline' });
      });
  }, []);

  useEffect(() => {
    loadSystemMeta();
  }, [loadSystemMeta]);

  // Verify active JWT token on startup (only log out on explicit 401/403)
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api
        .getCurrentUser()
        .then((res) => {
          if (res.success && res.user) {
            setUser(res.user);
            localStorage.setItem('user', JSON.stringify(res.user));
          }
        })
        .catch((err) => {
          if (err.status === 401 || err.status === 403) {
            handleLogout(true);
            showToast('Your session expired. Please sign in again.', 'info');
          }
        });
    } else if (user) {
      handleLogout(true);
    }
  }, []);

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    if (loggedInUser.role === 'admin') setActiveTab('overview');
    else if (loggedInUser.role === 'hod') setActiveTab('pending');
    else setActiveTab('leaves');
    loadSystemMeta();
  };

  const refreshUserData = async () => {
    try {
      const res = await api.getCurrentUser();
      if (res.success && res.user) {
        setUser(res.user);
        localStorage.setItem('user', JSON.stringify(res.user));
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (!user) {
    return (
      <>
        <LoginPage
          onLoginSuccess={handleLoginSuccess}
          showToast={showToast}
          theme={theme}
          onToggleTheme={toggleTheme}
          publicSettings={publicSettings}
          healthInfo={healthInfo}
        />
        <Toast toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="app-container">
      {mobileSidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <div className={`sidebar ${mobileSidebarOpen ? 'open' : ''}`}>
        <Sidebar
          user={user}
          activeTab={activeTab}
          pendingCount={hodPendingCount}
          academicYear={publicSettings.academic_year}
          collegeName={publicSettings.college_name}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setMobileSidebarOpen(false);
          }}
        />
      </div>

      {/* Main View Area */}
      <div className="main-content">
        <Navbar
          user={user}
          onLogout={() => handleLogout(false)}
          theme={theme}
          onToggleTheme={toggleTheme}
          onToggleMobileSidebar={() => setMobileSidebarOpen((prev) => !prev)}
          collegeName={publicSettings.college_name}
          dbEngine={healthInfo.database_engine}
        />

        <main style={{ flex: 1 }}>
          {user.role === 'faculty' && (
            <FacultyDashboard
              user={user}
              activeTab={activeTab}
              showToast={showToast}
              onRefreshUser={refreshUserData}
              publicSettings={publicSettings}
            />
          )}

          {user.role === 'hod' && (
            <HODDashboard
              user={user}
              activeTab={activeTab}
              showToast={showToast}
              onRefreshUser={refreshUserData}
              onPendingCountChange={setHodPendingCount}
            />
          )}

          {user.role === 'admin' && (
            <AdminDashboard
              user={user}
              activeTab={activeTab}
              showToast={showToast}
              onRefreshUser={refreshUserData}
              onSettingsUpdated={loadSystemMeta}
              healthInfo={healthInfo}
            />
          )}
        </main>
      </div>

      {/* Notification Alerts */}
      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
