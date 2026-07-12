import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { DateTime } from 'luxon';
import { sharedTimeAPI } from '../../services/api';
import { detectTimezone, friendlyZoneName, getOffsetLabel } from '../../utils/time';
import LiveClock from '../common/LiveClock';

/**
 * Public page for resolving a shared time link.
 * No auth required — auto-detects viewer's timezone.
 */
export default function ResolvedView() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const viewerTz = detectTimezone();

  useEffect(() => {
    sharedTimeAPI
      .resolve(id, viewerTz)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, viewerTz]);

  if (loading) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div className="spinner" style={{ width: '32px', height: '32px', margin: '0 auto', borderWidth: '3px' }} />
          <p style={{ marginTop: 'var(--space-md)', color: 'var(--text-secondary)' }}>Loading shared time…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: 'var(--space-md)' }}>⚠️</span>
          <h2 style={{ marginBottom: 'var(--space-sm)' }}>Link Not Found</h2>
          <p style={{ color: 'var(--text-secondary)' }}>{error}</p>
        </div>
      </div>
    );
  }

  const shared = data.sharedTime || data;
  const viewerDt = shared.viewerTime
    ? DateTime.fromISO(shared.viewerTime.datetime, { zone: viewerTz })
    : DateTime.fromISO(shared.utcDatetime).setZone(viewerTz);
  const sourceDt = shared.sourceTime
    ? DateTime.fromISO(shared.sourceTime.datetime, { zone: shared.sourceTime.timezone })
    : DateTime.fromISO(shared.utcDatetime).setZone(shared.sourceTimezone);

  return (
    <div className="auth-page">
      <div className="auth-card slide-up" style={{ maxWidth: '520px', textAlign: 'center' }}>
        <div style={{ fontSize: '2rem', marginBottom: 'var(--space-sm)' }}>🌐</div>
        <h2 className="text-gradient" style={{ fontSize: '1.5rem', marginBottom: '4px' }}>TimeSync</h2>
        {shared.label && (
          <p style={{ fontSize: '1.1rem', fontWeight: 500, marginBottom: 'var(--space-lg)' }}>
            {shared.label}
          </p>
        )}

        {/* Viewer's time — prominent */}
        <div
          style={{
            padding: 'var(--space-xl)',
            background: 'var(--bg-glass)',
            border: '1px solid var(--border-glass)',
            borderRadius: 'var(--radius-lg)',
            marginBottom: 'var(--space-lg)',
          }}
        >
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-secondary)', marginBottom: '8px' }}>
            Your local time
          </div>
          <div className="time-display">{viewerDt.toFormat('h:mm a')}</div>
          <div className="time-date">{viewerDt.toFormat('cccc, LLLL d, yyyy')}</div>
          <div className="time-zone-badge" style={{ marginTop: '12px' }}>
            {friendlyZoneName(viewerTz)} · {getOffsetLabel(viewerTz)}
          </div>
        </div>

        {/* Source time — secondary */}
        <div
          style={{
            padding: 'var(--space-md)',
            background: 'rgba(255,255,255,0.02)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-glass)',
          }}
        >
          <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: '4px' }}>
            Original time (sender)
          </div>
          <div style={{ fontWeight: 500, fontSize: '1rem' }}>
            {sourceDt.toFormat('h:mm a')} · {sourceDt.toFormat('ccc, LLL d')}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
            {friendlyZoneName(shared.sourceTimezone)} ({getOffsetLabel(shared.sourceTimezone)})
          </div>
        </div>

        {/* Current time in viewer's zone */}
        <div style={{ marginTop: 'var(--space-xl)', paddingTop: 'var(--space-md)', borderTop: '1px solid var(--border-glass)' }}>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>
            Current time right now
          </div>
          <LiveClock timezone={viewerTz} size="sm" showDate={false} />
        </div>
      </div>
    </div>
  );
}
