import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import LiveClock from '../common/LiveClock';

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <span style={{ fontSize: '1.5rem' }}>🌐</span>
          <span className="sidebar-logo">
            <span className="text-gradient">TimeSync</span>
          </span>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
            <span className="nav-icon">🏠</span>
            Dashboard
          </NavLink>
          <NavLink to="/converter" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">🔄</span>
            Converter
          </NavLink>
          <NavLink to="/teams" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">👥</span>
            Teams
          </NavLink>
          <NavLink to="/share" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span className="nav-icon">🔗</span>
            Share Time
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Live local clock */}
              <div style={{ textAlign: 'center' }}>
                <LiveClock timezone={user.homeTimezone || 'UTC'} size="sm" showDate={true} />
                <div className="time-zone-badge" style={{ marginTop: '8px' }}>
                  {user.homeTimezone || 'UTC'}
                </div>
              </div>

              {/* User info */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 0',
                  borderTop: '1px solid var(--border-glass)',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{user.name}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{user.email}</div>
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={handleLogout}
                  title="Logout"
                  style={{ fontSize: '0.8rem' }}
                >
                  ↪
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content fade-in">{children}</main>
    </div>
  );
}
