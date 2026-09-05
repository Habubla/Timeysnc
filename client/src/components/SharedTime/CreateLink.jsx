import React, { useState } from 'react';
import { DateTime } from 'luxon';
import { sharedTimeAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import TimezoneSelect from '../common/TimezoneSelect';

export default function CreateLink() {
  const { user } = useAuth();
  const toast = useToast();

  const [date, setDate] = useState(() => DateTime.now().toFormat('yyyy-MM-dd'));
  const [time, setTime] = useState(() => DateTime.now().toFormat('HH:mm'));
  const [sourceTz, setSourceTz] = useState(user?.homeTimezone || 'UTC');
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [createdLink, setCreatedLink] = useState(null);

  const handleCreate = async () => {
    if (!date || !time) { toast.error('Please select a date and time'); return; }
    setLoading(true);
    try {
      const datetime = date + 'T' + time;
      const res = await sharedTimeAPI.create({ datetime, sourceTimezone: sourceTz, label: label || undefined });
      const id = res.data.id;
      const key = res.data.accessKey;
      setCreatedLink(window.location.origin + '/s/' + id + '/' + key);
      toast.success('Shared time link created!');
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  const copyLink = () => {
    if (createdLink) navigator.clipboard.writeText(createdLink).then(() => toast.success('Copied!'));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-lg">
      <div className="glass-panel crimson-glow rounded-xl p-xl md:col-span-8 space-y-lg">
        <div className="flex flex-col md:flex-row gap-lg items-end">
          <div className="flex-1 w-full flex gap-md">
            <div className="flex-1">
              <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Date</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input" />
            </div>
            <div className="flex-1">
              <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Time</label>
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input" />
            </div>
          </div>
          <div className="flex-1 w-full">
            <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Your Timezone</label>
            <TimezoneSelect value={sourceTz} onChange={setSourceTz} label="" id="share-tz" />
          </div>
        </div>
        <div>
          <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Label (Optional)</label>
          <input type="text" placeholder="e.g., Sprint Planning Call" value={label} onChange={(e) => setLabel(e.target.value)} className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input" />
        </div>
      </div>

      <div className="glass-panel rounded-xl p-lg md:col-span-4 flex flex-col items-center justify-center space-y-md">
        <span className="material-symbols-outlined text-4xl text-primary opacity-80 mb-sm text-glow">link</span>
        <p className="font-label-mono text-label-mono text-center text-on-surface-variant opacity-70">
          {createdLink ? 'Link generated.' : 'Configure parameters above.'}
        </p>
        <button onClick={handleCreate} disabled={loading} className="w-full py-md text-on-primary font-label-mono text-label-mono uppercase tracking-widest rounded-DEFAULT btn-glossy disabled:opacity-50">
          {loading ? 'Generating...' : 'Create Link'}
        </button>
      </div>

      {createdLink && (
        <div className="md:col-span-12 glass-panel rounded-xl p-lg flex items-center gap-md">
          <span className="material-symbols-outlined text-primary text-glow">link</span>
          <input readOnly value={createdLink} className="flex-1 bg-transparent border-0 text-secondary-fixed-dim font-label-mono text-sm focus:ring-0 outline-none" />
          <button onClick={() => window.open(createdLink, '_blank')} className="px-lg py-sm font-label-mono text-label-mono uppercase tracking-widest rounded-DEFAULT bg-primary/10 border border-primary/50 text-primary hover:bg-primary/20 transition-all flex items-center gap-xs">
            <span className="material-symbols-outlined text-[16px]">open_in_new</span>
            Open
          </button>
          <button onClick={copyLink} className="px-lg py-sm font-label-mono text-label-mono uppercase tracking-widest rounded-DEFAULT bg-primary border border-primary text-on-primary hover:bg-primary/80 transition-all">Copy</button>
        </div>
      )}
    </div>
  );
}
