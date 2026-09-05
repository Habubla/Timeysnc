import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { DateTime } from 'luxon';
import { sharedTimeAPI } from '../../services/api';
import { detectTimezone, friendlyZoneName, getOffsetLabel } from '../../utils/time';
import LiveClock from '../common/LiveClock';
import TimezoneSelect from '../common/TimezoneSelect';

export default function ResolvedView() {
  const { id, accessKey: pathAccessKey } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTz, setSelectedTz] = useState(() => detectTimezone());
  const searchParams = new URLSearchParams(window.location.search);
  const accessKey = pathAccessKey || searchParams.get('key');

  useEffect(() => {
    sharedTimeAPI
      .resolve(id, accessKey, selectedTz)
      .then((res) => setData(res.data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, accessKey, selectedTz]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background relative">
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px] opacity-40 mix-blend-screen" />
        </div>
        <div className="glass-panel rounded-xl p-xl text-center z-10">
          <span className="material-symbols-outlined text-primary text-4xl animate-pulse text-glow">sync</span>
          <p className="font-label-mono text-label-mono text-on-surface-variant mt-md uppercase tracking-widest">Resolving time vector...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background relative">
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px] opacity-40 mix-blend-screen" />
        </div>
        <div className="glass-panel crimson-glow rounded-xl p-xl text-center z-10 max-w-md">
          <span className="material-symbols-outlined text-primary text-4xl text-glow">error</span>
          <h2 className="font-headline-md text-headline-md text-on-surface mt-md">Link Not Found</h2>
          <p className="font-body-md text-on-surface-variant opacity-70 mt-sm">{error}</p>
        </div>
      </div>
    );
  }

  const shared = data.sharedTime || data;
  const viewerDt = shared.viewerTime
    ? DateTime.fromISO(shared.viewerTime.datetime, { zone: selectedTz })
    : DateTime.fromISO(shared.utcDatetime).setZone(selectedTz);
  const sourceDt = shared.sourceTime
    ? DateTime.fromISO(shared.sourceTime.datetime, { zone: shared.sourceTime.timezone })
    : DateTime.fromISO(shared.utcDatetime).setZone(shared.sourceTimezone);

  return (
    <div className="min-h-screen flex flex-col bg-background relative">
      {/* Ambient Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px] opacity-40 mix-blend-screen" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-primary-container/10 rounded-full blur-[120px] opacity-30 mix-blend-screen" />
      </div>

      {/* Top Nav */}
      <header className="flex justify-between items-center w-full px-lg h-xxl z-50 bg-surface/80 backdrop-blur-xl border-b border-primary/20 shadow-[0px_10px_30px_rgba(185,28,28,0.15)] sticky top-0">
        <div className="flex items-center gap-sm">
          <span className="material-symbols-outlined text-primary text-headline-md" style={{ fontVariationSettings: "'FILL' 1" }}>sync</span>
          <span className="font-headline-md text-headline-md font-black tracking-tighter text-primary text-glow">TimeSync</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow flex items-center justify-center p-4 md:p-margin-desktop relative z-10">
        <div className="glass-panel crimson-glow w-full max-w-2xl p-xl rounded-xl relative z-10 flex flex-col items-center text-center space-y-xl">
          {/* Header */}
          <div className="space-y-sm">
            <div className="flex items-center justify-center gap-xs text-on-surface-variant font-label-mono text-label-mono tracking-widest uppercase opacity-60">
              <span className="material-symbols-outlined text-sm">link</span>
              <span>Shared Event Time</span>
            </div>
            {shared.label && (
              <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-background tracking-tight">{shared.label}</h1>
            )}
          </div>

          {/* Viewer's Local Time */}
          <div className="w-full py-xl border-t border-b border-primary/20 flex flex-col items-center justify-center space-y-md relative group">
            <div className="absolute inset-0 bg-gradient-to-t from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
            <span className="font-label-mono text-label-mono text-primary tracking-widest uppercase flex items-center gap-xs">
              <span className="w-2 h-2 rounded-full bg-secondary-container shadow-[0_0_10px_rgba(0,241,254,0.8)]" />
              Viewing in ({getOffsetLabel(selectedTz)})
            </span>
            <div className="font-display-time text-display-time text-on-background tracking-tighter text-glow leading-none">
              {viewerDt.toFormat('HH:mm')}<span className="text-primary text-4xl opacity-80">.00</span>
            </div>
            <div className="font-body-lg text-body-lg text-primary opacity-80 mb-sm">
              {viewerDt.toFormat('cccc, LLLL d')}
            </div>
            <div className="w-64 max-w-full relative z-20">
              <TimezoneSelect value={selectedTz} onChange={setSelectedTz} label="" id="viewer-tz-select" />
            </div>
          </div>

          {/* Source/UTC Comparison */}
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-lg pt-md">
            <div className="bg-surface-container-lowest/50 p-md rounded-lg border border-primary/20 flex flex-col items-start text-left gap-xs hover:border-primary transition-colors hover:shadow-[0_0_20px_rgba(239,68,68,0.15)]">
              <span className="font-label-mono text-label-mono text-on-surface-variant opacity-60">Origin Time ({friendlyZoneName(shared.sourceTimezone)})</span>
              <span className="font-headline-md text-headline-md text-on-surface text-glow">{sourceDt.toFormat('HH:mm')}</span>
            </div>
            <div className="bg-surface-container-lowest/50 p-md rounded-lg border border-primary/20 flex flex-col items-start text-left gap-xs hover:border-primary transition-colors hover:shadow-[0_0_20px_rgba(239,68,68,0.15)]">
              <span className="font-label-mono text-label-mono text-on-surface-variant opacity-60">{friendlyZoneName(selectedTz)}</span>
              <span className="font-headline-md text-headline-md text-on-surface text-glow">{getOffsetLabel(selectedTz)}</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-md border-t border-primary/20 bg-surface/50 backdrop-blur-md flex justify-center items-center z-40 relative">
        <div className="font-label-mono text-label-mono text-on-surface-variant flex items-center gap-sm opacity-70">
          <span className="material-symbols-outlined text-[14px] text-primary animate-pulse text-glow">schedule</span>
          Current Time: <LiveClock timezone={selectedTz} size="sm" showDate={false} />
        </div>
      </footer>
    </div>
  );
}
