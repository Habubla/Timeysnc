import React, { useState } from 'react';
import { DateTime } from 'luxon';
import { teamAPI } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { friendlyZoneName } from '../../utils/time';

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
    <div className="glass-panel p-lg rounded-xl fade-in-up delay-200">
      <div className="flex justify-between items-center mb-lg border-b border-primary/20 pb-sm">
        <h3 className="font-label-mono text-label-mono text-primary uppercase tracking-widest text-glow flex items-center gap-xs">
          <span className="material-symbols-outlined text-sm">search</span>
          Find Meeting Window
        </h3>
      </div>

      <div className="flex flex-col md:flex-row gap-lg items-end mb-xl">
        <div className="flex-1 w-full">
          <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input"
          />
        </div>
        <div className="flex-1 w-full relative">
          <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Duration</label>
          <select
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm pl-0 pr-8 appearance-none neon-input"
          >
            <option value={15} className="bg-surface-container">15 min</option>
            <option value={30} className="bg-surface-container">30 min</option>
            <option value={45} className="bg-surface-container">45 min</option>
            <option value={60} className="bg-surface-container">1 hour</option>
            <option value={90} className="bg-surface-container">1.5 hours</option>
            <option value={120} className="bg-surface-container">2 hours</option>
          </select>
          <span className="material-symbols-outlined absolute right-0 top-1/2 translate-y-[2px] text-on-surface-variant pointer-events-none">arrow_drop_down</span>
        </div>
        <button
          onClick={handleFind}
          disabled={loading}
          className="px-lg py-md text-on-primary font-label-mono text-label-mono uppercase tracking-widest rounded-DEFAULT btn-glossy disabled:opacity-50"
        >
          {loading ? 'Searching...' : 'Find Overlap'}
        </button>
      </div>

      {/* Results */}
      {windows && windows.length > 0 && (
        <div className="space-y-md">
          <h4 className="font-label-mono text-label-mono text-on-surface-variant uppercase tracking-widest border-b border-primary/20 pb-sm mb-md">
            Optimal Windows Found: {windows.length}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
            {windows.map((win, i) => (
              <div key={i} className="bg-surface-container p-md rounded border border-primary/30 hover:border-primary/60 transition-colors shadow-[inset_0_0_20px_rgba(185,28,28,0.1)]">
                <div className="flex justify-between items-center mb-md border-b border-primary/20 pb-xs">
                  <span className="font-label-mono text-secondary-fixed-dim cyber-cyan-glow uppercase text-xs">Option {i + 1}</span>
                  <span className="material-symbols-outlined text-primary text-glow text-sm">schedule</span>
                </div>
                <div className="space-y-xs">
                  {win.memberTimes && win.memberTimes.map((mt, j) => (
                    <div key={j} className="flex justify-between items-center py-1">
                      <span className="font-body-md text-on-surface text-sm">{mt.userName || friendlyZoneName(mt.timezone)}</span>
                      <span className="font-label-mono text-xs text-on-surface-variant">
                        {DateTime.fromISO(mt.start).toFormat('HH:mm')} – {DateTime.fromISO(mt.end).toFormat('HH:mm')}
                      </span>
                    </div>
                  ))}
                  {!win.memberTimes && (
                    <div className="text-center font-label-mono text-sm text-on-surface-variant py-sm">
                      {DateTime.fromISO(win.startUtc).toFormat('HH:mm')} – {DateTime.fromISO(win.endUtc).toFormat('HH:mm')} UTC
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {windows && windows.length === 0 && (
        <div className="text-center py-xl border border-primary/20 rounded-lg bg-surface-container/30">
          <span className="material-symbols-outlined text-4xl text-on-surface-variant opacity-30 mb-md block">event_busy</span>
          <p className="font-body-md text-on-surface-variant opacity-60">No overlapping work hours found. Try a different date or shorter duration.</p>
        </div>
      )}
    </div>
  );
}
