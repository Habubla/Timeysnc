import React, { useState } from 'react';
import { DateTime } from 'luxon';
import { teamAPI } from '../../services/api';
import Button from '../common/Button';
import Input from '../common/Input';
import { useToast } from '../../contexts/ToastContext';
import { friendlyZoneName } from '../../utils/time';

/**
 * Meeting overlap finder component.
 * Lets users select a duration and date, then queries the backend for overlap windows.
 */
export default function OverlapFinder({ teamId, members }) {
  const toast = useToast();
  const [duration, setDuration] = useState(60);
  const [date, setDate] = useState(() => DateTime.now().toISODate());
  const [loading, setLoading] = useState(false);
  const [windows, setWindows] = useState(null);

  const handleFind = async () => {
    if (!teamId) return;
    setLoading(true);
    try {
      const res = await teamAPI.findOverlap(teamId, duration, date);
      setWindows(res.data.windows);
      if (res.data.windows.length === 0) {
        toast.info('No overlapping windows found for this date and duration');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="slide-up">
      <h3 className="section-title">🔍 Find Meeting Window</h3>

      <div className="overlap-controls">
        <div className="input-group" style={{ minWidth: '180px' }}>
          <label htmlFor="overlap-date">Date</label>
          <input
            type="date"
            id="overlap-date"
            className="input-field"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="input-group" style={{ minWidth: '140px' }}>
          <label htmlFor="overlap-duration">Duration (min)</label>
          <select
            id="overlap-duration"
            className="select-field"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
          >
            <option value={15}>15 min</option>
            <option value={30}>30 min</option>
            <option value={45}>45 min</option>
            <option value={60}>1 hour</option>
            <option value={90}>1.5 hours</option>
            <option value={120}>2 hours</option>
          </select>
        </div>
        <Button onClick={handleFind} loading={loading} icon="📅" style={{ alignSelf: 'flex-end' }}>
          Find Windows
        </Button>
      </div>

      {/* Results */}
      {windows && windows.length > 0 && (
        <div className="converter-results">
          {windows.map((win, i) => (
            <div key={i} className="converter-result-card" style={{ animationDelay: `${i * 0.05}s`, textAlign: 'left' }}>
              <div style={{ fontWeight: 600, marginBottom: '8px', color: 'var(--accent-green)' }}>
                ✓ Window {i + 1}
              </div>
              {win.memberTimes && win.memberTimes.map((mt, j) => (
                <div key={j} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0', borderBottom: j < win.memberTimes.length - 1 ? '1px solid var(--border-glass)' : 'none' }}>
                  <span style={{ fontSize: '0.85rem' }}>{mt.userName || friendlyZoneName(mt.timezone)}</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
                    {DateTime.fromISO(mt.start).toFormat('h:mm a')} – {DateTime.fromISO(mt.end).toFormat('h:mm a')}
                  </span>
                </div>
              ))}
              {/* Fallback: show UTC window if no memberTimes */}
              {!win.memberTimes && (
                <div style={{ fontSize: '0.9rem', fontVariantNumeric: 'tabular-nums' }}>
                  {DateTime.fromISO(win.startUtc).toFormat('HH:mm')} – {DateTime.fromISO(win.endUtc).toFormat('HH:mm')} UTC
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {windows && windows.length === 0 && (
        <div className="glass-card-static" style={{ padding: 'var(--space-xl)', textAlign: 'center' }}>
          <span style={{ fontSize: '2rem', display: 'block', marginBottom: 'var(--space-sm)' }}>😔</span>
          <p style={{ color: 'var(--text-secondary)' }}>No overlapping work hours found. Try a different date or shorter duration.</p>
        </div>
      )}
    </div>
  );
}
