import React from 'react';
import RosterCard from './RosterCard';

/**
 * Grid of RosterCards for all team members.
 */
export default function RosterGrid({ members }) {
  if (!members || members.length === 0) {
    return (
      <div className="glass-card-static" style={{ padding: 'var(--space-2xl)', textAlign: 'center' }}>
        <span style={{ fontSize: '2rem', display: 'block', marginBottom: 'var(--space-md)' }}>👥</span>
        <p style={{ color: 'var(--text-secondary)' }}>No team members yet. Add someone to get started!</p>
      </div>
    );
  }

  return (
    <div className="card-grid">
      {members.map((member, i) => (
        <div key={member.user?.id || i} style={{ animationDelay: `${i * 0.05}s` }}>
          <RosterCard member={member} />
        </div>
      ))}
    </div>
  );
}
