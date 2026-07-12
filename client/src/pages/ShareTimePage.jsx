import React from 'react';
import CreateLink from '../components/SharedTime/CreateLink';

export default function ShareTimePage() {
  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">🔗 Share Time</h1>
          <p className="page-subtitle">
            Create a shareable link that auto-converts to the viewer's timezone
          </p>
        </div>
      </div>
      <CreateLink />
    </div>
  );
}
