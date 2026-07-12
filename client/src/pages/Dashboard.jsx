import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { teamAPI } from '../services/api';
import LiveClock from '../components/common/LiveClock';
import Converter from '../components/TimeConverter/Converter';
import { friendlyZoneName, getOffsetLabel, avatarColor, getInitials } from '../utils/time';

export default function Dashboard() {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [loadingTeams, setLoadingTeams] = useState(true);

  useEffect(() => {
    teamAPI
      .list()
      .then((res) => setTeams(res.data.teams || []))
      .catch(() => {})
      .finally(() => setLoadingTeams(false));
  }, []);

  return (
    <div className="fade-in">
      {/* Hero section — user's current time */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Welcome, <span className="text-gradient">{user?.name?.split(' ')[0]}</span> 👋
          </h1>
          <p className="page-subtitle">Here's your time zone overview</p>
        </div>
      </div>

      {/* Clock hero card */}
      <div
        className="glass-card-static"
        style={{
          padding: 'var(--space-2xl)',
          textAlign: 'center',
          marginBottom: 'var(--space-2xl)',
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.08), rgba(6, 182, 212, 0.08))',
        }}
      >
        <LiveClock timezone={user?.homeTimezone || 'UTC'} size="lg" showDate={true} />
        <div className="time-zone-badge" style={{ marginTop: 'var(--space-md)', fontSize: '0.8rem' }}>
          {friendlyZoneName(user?.homeTimezone || 'UTC')} · {getOffsetLabel(user?.homeTimezone || 'UTC')}
        </div>
      </div>

      {/* Quick actions */}
      <div className="card-grid" style={{ marginBottom: 'var(--space-2xl)' }}>
        <Link to="/converter" style={{ textDecoration: 'none' }}>
          <div className="glass-card" style={{ padding: 'var(--space-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
            <span style={{ fontSize: '1.75rem' }}>🔄</span>
            <div>
              <div style={{ fontWeight: 600 }}>Time Converter</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Convert times across zones</div>
            </div>
          </div>
        </Link>
        <Link to="/teams" style={{ textDecoration: 'none' }}>
          <div className="glass-card" style={{ padding: 'var(--space-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
            <span style={{ fontSize: '1.75rem' }}>👥</span>
            <div>
              <div style={{ fontWeight: 600 }}>Team View</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>See live team clocks</div>
            </div>
          </div>
        </Link>
        <Link to="/share" style={{ textDecoration: 'none' }}>
          <div className="glass-card" style={{ padding: 'var(--space-lg)', display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
            <span style={{ fontSize: '1.75rem' }}>🔗</span>
            <div>
              <div style={{ fontWeight: 600 }}>Share Time</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Create shareable time links</div>
            </div>
          </div>
        </Link>
      </div>

      {/* Teams overview */}
      <h2 className="section-title">Your Teams</h2>
      {loadingTeams ? (
        <div className="card-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: '80px' }} />
          ))}
        </div>
      ) : teams.length === 0 ? (
        <div className="glass-card-static" style={{ padding: 'var(--space-2xl)', textAlign: 'center' }}>
          <span style={{ fontSize: '2rem', display: 'block', marginBottom: 'var(--space-sm)' }}>🚀</span>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
            You're not in any teams yet.
          </p>
          <Link to="/teams">
            <button className="btn btn-primary">Create Your First Team</button>
          </Link>
        </div>
      ) : (
        <div className="card-grid">
          {teams.map((team) => (
            <Link key={team.id} to={`/teams/${team.id}`} style={{ textDecoration: 'none' }}>
              <div className="glass-card" style={{ padding: 'var(--space-lg)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', marginBottom: 'var(--space-sm)' }}>
                  <div
                    className="roster-avatar"
                    style={{ width: '36px', height: '36px', fontSize: '0.8rem', background: avatarColor(team.name) }}
                  >
                    {getInitials(team.name)}
                  </div>
                  <div style={{ fontWeight: 600 }}>{team.name}</div>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  {team._count?.members || team.members?.length || 0} members
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
