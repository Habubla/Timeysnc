import React, { useState, useEffect } from 'react';
import { DateTime } from 'luxon';
import { conversionAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import TimezoneSelect from '../common/TimezoneSelect';
import { friendlyZoneName, getOffsetLabel, isDifferentDay } from '../../utils/time';

export default function Converter() {
  const { user } = useAuth();
  const toast = useToast();

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [fromTz, setFromTz] = useState(user?.homeTimezone || 'UTC');
  const [targets, setTargets] = useState(['America/New_York', 'Europe/London', 'Asia/Tokyo']);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const now = DateTime.now().setZone(fromTz);
    setDate(now.toFormat('yyyy-MM-dd'));
    setTime(now.toFormat('HH:mm'));
  }, [fromTz]);

  const addTarget = (tz) => {
    if (tz && !targets.includes(tz)) setTargets([...targets, tz]);
  };
  const removeTarget = (tz) => setTargets(targets.filter(t => t !== tz));

  const handleConvert = async () => {
    if (!date || !time || targets.length === 0) {
      toast.error('Please enter a time and at least one target timezone');
      return;
    }
    setLoading(true);
    try {
      const datetime = date + 'T' + time;
      const res = await conversionAPI.convert({ datetime, fromTimezone: fromTz, toTimezones: targets });
      setResults(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Input Controls (Bento Layout) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-lg">
        {/* Main Input Card */}
        <div className="glass-panel crimson-glow rounded-xl p-xl md:col-span-8 flex flex-col justify-center space-y-lg">
          <div className="flex flex-col md:flex-row gap-lg items-end">
            <div className="flex-1 w-full">
              <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Source Timezone</label>
              <TimezoneSelect value={fromTz} onChange={setFromTz} label="" id="conv-from-tz" />
            </div>
            <div className="flex-1 w-full flex gap-md">
              <div className="flex-1">
                <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Date</label>
                <input
                  type="date"
                  className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="flex-1">
                <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Time</label>
                <input
                  type="time"
                  className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Action Card */}
        <div className="glass-panel rounded-xl p-lg md:col-span-4 flex flex-col items-center justify-center space-y-md">
          <span className="material-symbols-outlined text-4xl text-primary opacity-80 mb-sm text-glow">settings_timelapse</span>
          <p className="font-label-mono text-label-mono text-center text-on-surface-variant opacity-70">
            {results ? `${results.conversions?.length || 0} vectors resolved.` : 'Awaiting execution protocol.'}
          </p>
          <button
            onClick={handleConvert}
            disabled={loading}
            className="w-full py-md bg-primary/10 border border-primary/50 text-primary font-label-mono text-label-mono uppercase tracking-widest rounded-DEFAULT hover:bg-primary/20 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)] transition-all disabled:opacity-50"
          >
            {loading ? 'Processing...' : 'Recalculate Grid'}
          </button>
        </div>
      </div>

      {/* Results Grid */}
      {results && results.conversions && (
        <div className="space-y-md pt-xl">
          <h3 className="font-label-mono text-label-mono text-on-surface-variant border-b border-primary/20 pb-sm uppercase tracking-widest">Target Vectors</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
            {results.conversions.map((conv) => {
              const convDt = DateTime.fromISO(conv.datetime, { zone: conv.timezone });
              const sourceDt = DateTime.fromISO(results.source.datetime, { zone: results.source.timezone });
              const dayChanged = isDifferentDay(sourceDt, convDt);
              return (
                <div key={conv.timezone} className="glass-panel rounded-lg p-lg flex flex-col justify-between group hover:border-primary transition-colors hover:shadow-[0_0_20px_rgba(239,68,68,0.15)]">
                  <div className="flex justify-between items-start mb-xl">
                    <div>
                      <h4 className="font-body-lg text-body-lg text-on-surface font-medium">{friendlyZoneName(conv.timezone)}</h4>
                      <p className="font-label-mono text-label-mono text-on-surface-variant opacity-60">{getOffsetLabel(conv.timezone)}</p>
                    </div>
                    <span className="material-symbols-outlined text-primary opacity-0 group-hover:opacity-100 transition-opacity">sync_alt</span>
                  </div>
                  <div>
                    <p className="font-display-time text-display-time text-on-background tracking-tighter leading-none mb-xs text-glow">{convDt.toFormat('HH:mm')}</p>
                    <p className="font-label-mono text-label-mono text-primary opacity-80">{convDt.toFormat('LLL dd, yyyy')}</p>
                    {dayChanged && <p className="font-label-mono text-[10px] text-tertiary mt-xs">⚠ Different day</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Target */}
      <div className="flex justify-center pt-xl pb-xl">
        <div className="flex items-center space-x-sm text-primary font-label-mono text-label-mono uppercase">
          <span className="material-symbols-outlined text-sm">add</span>
          <TimezoneSelect
            value=""
            onChange={(tz) => addTarget(tz)}
            label=""
            id="conv-add-target"
          />
        </div>
      </div>

      {/* Target chips */}
      {targets.length > 0 && (
        <div className="flex flex-wrap gap-sm mb-lg">
          {targets.map(tz => (
            <span key={tz} className="inline-flex items-center gap-xs px-md py-xs bg-surface-container border border-primary/20 rounded-full font-label-mono text-label-mono text-on-surface-variant">
              {friendlyZoneName(tz)}
              <button onClick={() => removeTarget(tz)} className="text-primary hover:text-white ml-xs">×</button>
            </span>
          ))}
        </div>
      )}
    </>
  );
}
