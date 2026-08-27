import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import LiveClock from '../common/LiveClock';

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/', icon: 'dashboard', label: 'Dashboard', end: true },
    { to: '/converter', icon: 'public', label: 'Converter' },
    { to: '/teams', icon: 'group', label: 'Team View' },
    { to: '/share', icon: 'share', label: 'Share Time' },
  ];

  return (
    <>
      {/* Ambient Background Effect */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px] opacity-40 mix-blend-screen" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-primary-container/10 rounded-full blur-[120px] opacity-30 mix-blend-screen" />
      </div>

      {/* SideNavBar (Desktop) */}
      <nav className="hidden md:flex flex-col py-xl px-md space-y-lg h-screen w-64 left-0 top-0 fixed bg-surface-container-lowest/80 backdrop-blur-3xl border-r border-primary/20 shadow-[0px_0px_50px_rgba(185,28,28,0.1)] z-40">
        {/* Brand Header */}
        <div className="flex items-center space-x-sm mb-lg px-sm">
          <span className="material-symbols-outlined text-primary text-3xl">schedule</span>
          <div>
            <h1 className="text-headline-md font-headline-md font-black text-primary tracking-tighter leading-none text-glow">TimeSync</h1>
            <p className="font-label-mono text-label-mono text-on-surface-variant opacity-50">Precision: 0.001ms</p>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 space-y-2 mt-md">
          {navItems.map(({ to, icon, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                isActive
                  ? 'flex items-center gap-md p-md rounded-lg bg-gradient-to-r from-primary/20 to-transparent text-primary border-l-2 border-primary shadow-[inset_10px_0_20px_rgba(239,68,68,0.1)] transition-all group'
                  : 'flex items-center gap-md p-md rounded-lg text-on-surface-variant opacity-70 hover:opacity-100 hover:bg-surface-container-high/40 transition-colors duration-200 group'
              }
              onClick={() => setMobileOpen(false)}
            >
              {({ isActive }) => (
                <>
                  <span className={`material-symbols-outlined ${isActive ? 'text-glow' : ''}`}>{icon}</span>
                  <span className={`font-label-mono text-label-mono uppercase tracking-widest ${isActive ? 'font-bold text-glow' : 'group-hover:text-primary transition-colors'}`}>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-auto pt-lg border-t border-primary/20">
          {user && (
            <div className="flex flex-col gap-3">
              <div className="text-center">
                <LiveClock timezone={user.homeTimezone || 'UTC'} size="sm" showDate={true} />
                <div className="font-label-mono text-label-mono text-primary mt-1">{user.homeTimezone || 'UTC'}</div>
              </div>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-primary/10">
                <div>
                  <div className="text-sm font-medium text-on-surface">{user.name}</div>
                  <div className="text-xs text-on-surface-variant">{user.email}</div>
                </div>
                <button onClick={handleLogout} className="text-primary hover:text-white transition-colors p-sm rounded-full hover:bg-surface-container-high/50">
                  <span className="material-symbols-outlined">logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* TopAppBar (Mobile) */}
      <header className="md:hidden flex justify-between items-center w-full px-lg h-xxl z-50 bg-surface/80 backdrop-blur-xl border-b border-primary/20 shadow-[0px_10px_30px_rgba(185,28,28,0.15)] sticky top-0">
        <button onClick={() => setMobileOpen(!mobileOpen)} className="text-primary p-2">
          <span className="material-symbols-outlined text-glow">menu</span>
        </button>
        <h1 className="text-headline-md font-headline-md font-black tracking-tighter text-primary text-glow">TimeSync</h1>
        <div className="flex items-center space-x-md">
          <button className="text-primary hover:bg-surface-container-high/50 transition-all duration-300 p-sm rounded-full">
            <span className="material-symbols-outlined">schedule</span>
          </button>
        </div>
      </header>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <>
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden" onClick={() => setMobileOpen(false)} />
          <nav className="fixed top-0 left-0 w-64 h-screen bg-surface-container-lowest/95 backdrop-blur-3xl border-r border-primary/20 z-50 md:hidden flex flex-col py-xl px-md space-y-lg">
            <div className="flex items-center space-x-sm mb-lg px-sm">
              <span className="material-symbols-outlined text-primary text-3xl">schedule</span>
              <h1 className="text-headline-md font-headline-md font-black text-primary tracking-tighter leading-none text-glow">TimeSync</h1>
            </div>
            <div className="flex-1 space-y-2">
              {navItems.map(({ to, icon, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    isActive
                      ? 'flex items-center gap-md p-md rounded-lg bg-gradient-to-r from-primary/20 to-transparent text-primary border-l-2 border-primary'
                      : 'flex items-center gap-md p-md rounded-lg text-on-surface-variant opacity-70 hover:opacity-100 hover:bg-surface-container-high/40'
                  }
                  onClick={() => setMobileOpen(false)}
                >
                  <span className="material-symbols-outlined">{icon}</span>
                  <span className="font-label-mono text-label-mono uppercase tracking-widest">{label}</span>
                </NavLink>
              ))}
            </div>
          </nav>
        </>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col md:ml-64 w-full z-10 relative">{children}</div>
    </>
  );
}
