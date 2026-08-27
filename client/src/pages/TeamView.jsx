import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { teamAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useSocket } from '../contexts/SocketContext';
import LiveClock from '../components/common/LiveClock';
import OverlapFinder from '../components/MeetingFinder/OverlapFinder';
import { friendlyZoneName, getOffsetLabel, avatarColor, getInitials } from '../utils/time';

export default function TeamView() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [team, setTeam] = useState(null);
  const [overview, setOverview] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addEmail, setAddEmail] = useState('');
  const [addLoading, setAddLoading] = useState(false);

  const fetchTeam = async () => {
    try {
      const [teamRes, overviewRes] = await Promise.all([
        teamAPI.getById(id),
        teamAPI.getOverview(id),
      ]);
      setTeam(teamRes.data.team);
      setOverview(overviewRes.data.members || []);
    } catch (err) {
      toast.error(err.message);
      navigate('/teams');
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchTeam(); }, [id]);

  useEffect(() => {
    if (!socket || !id) return;
    socket.emit('join-team', id);
    socket.on('team-update', () => fetchTeam());
    return () => { socket.emit('leave-team', id); socket.off('team-update'); };
  }, [socket, id]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setAddLoading(true);
    try {
      await teamAPI.addMember(id, addEmail);
      toast.success('Invited ' + addEmail);
      setAddEmail('');
      setAddModalOpen(false);
      await fetchTeam();
    } catch (err) { toast.error(err.message); }
    finally { setAddLoading(false); }
  };

  if (loading) {
    return (
      <main className="flex-grow p-margin-mobile md:p-margin-desktop w-full max-w-[1600px] mx-auto min-h-screen relative z-10">
        <div className="h-10 w-48 bg-surface-container-high/30 animate-pulse rounded-lg mb-lg" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
          {[1,2,3].map(i => <div key={i} className="h-52 bg-surface-container-high/30 animate-pulse rounded-lg" />)}
        </div>
      </main>
    );
  }

  return (
    <main className="flex-grow p-margin-mobile md:p-margin-desktop w-full max-w-[1600px] mx-auto min-h-screen relative z-10">
      {/* Header */}
      <div className="mb-xxl mt-lg md:mt-0">
        <div className="flex items-center gap-xs mb-xs">
          <Link to="/teams" className="font-label-mono text-label-mono text-on-surface-variant opacity-60 hover:text-primary transition-colors uppercase tracking-widest">Teams</Link>
          <span className="text-on-surface-variant opacity-40">/</span>
        </div>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface tracking-tight uppercase">{team?.name}</h1>
            <p className="font-label-mono text-label-mono text-on-surface-variant opacity-60 uppercase tracking-widest">
              Active Operatives: {overview.length} | Sync Status: <span className="cyber-cyan-glow">Optimal</span>
            </p>
          </div>
          <button onClick={() => setAddModalOpen(true)} className="flex items-center gap-sm bg-primary/10 border border-primary/50 text-primary font-label-mono text-label-mono uppercase px-lg py-sm hover:bg-primary/20 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)] transition-all rounded-DEFAULT">
            <span className="material-symbols-outlined text-sm">person_add</span>
            <span>Add Member</span>
          </button>
        </div>
      </div>

      {/* Roster Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg mb-xxl">
        {overview.map((member) => (
          <div key={member.userId || member.id} className="glass-panel rounded-lg p-lg flex flex-col justify-between group hover:border-primary transition-colors hover:shadow-[0_0_20px_rgba(239,68,68,0.15)] relative overflow-hidden cursor-default min-h-[200px]">
            <div className="flex items-start justify-between mb-xl">
              <div className="flex items-center gap-md relative z-10">
                <div className="w-12 h-12 rounded-full flex items-center justify-center border border-primary/30 font-label-mono text-lg text-white" style={{ background: avatarColor(member.name) }}>
                  {getInitials(member.name)}
                </div>
                <div>
                  <h3 className="font-body-lg text-body-lg text-on-surface font-medium tracking-wide">{member.name}</h3>
                  <span className="font-label-mono text-[10px] text-on-surface-variant opacity-60 uppercase tracking-widest">{member.email}</span>
                </div>
              </div>
              <div className="flex flex-col items-end relative z-10">
                <span className="font-label-mono text-[10px] text-primary uppercase tracking-widest mb-xs">{friendlyZoneName(member.timezone)}</span>
                <span className="cyber-cyan-glow font-label-mono text-[10px] uppercase">Synced</span>
              </div>
            </div>
            <div className="mt-auto relative z-10">
              <div className="font-display-time text-[48px] leading-none text-on-surface font-bold tracking-tighter group-hover:text-glow transition-all">
                <LiveClock timezone={member.timezone} size="raw" showDate={false} />
                <span className="text-[24px] text-on-surface-variant opacity-50 ml-1">{getOffsetLabel(member.timezone)}</span>
              </div>
              <div className="w-full h-1 bg-surface-container-highest mt-md rounded-full overflow-hidden">
                <div className="h-full bg-primary w-3/4 opacity-50" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Meeting Finder */}
      <div className="mb-xxl">
        <OverlapFinder teamId={id} members={overview} />
      </div>

      {/* Add Member Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-panel crimson-glow rounded-xl p-xl max-w-md w-full fade-in-up">
            <div className="flex justify-between items-center mb-lg border-b border-primary/20 pb-sm">
              <h3 className="font-headline-md text-headline-md text-on-surface">Add Team Member</h3>
              <button onClick={() => setAddModalOpen(false)} className="text-on-surface-variant hover:text-primary">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleAddMember} className="space-y-lg">
              <p className="font-body-md text-on-surface-variant opacity-70 text-sm">Enter the email of a registered TimeSync user to add them.</p>
              <div>
                <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Email Address</label>
                <input
                  type="email"
                  placeholder="operative@company.com"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  required
                  className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input"
                />
              </div>
              <div className="flex gap-sm justify-end">
                <button type="button" onClick={() => setAddModalOpen(false)} className="px-lg py-sm font-label-mono text-label-mono text-on-surface-variant uppercase hover:text-primary transition-colors">Cancel</button>
                <button type="submit" disabled={addLoading} className="px-lg py-sm font-label-mono text-label-mono uppercase tracking-widest rounded-DEFAULT btn-glossy text-on-primary disabled:opacity-50">
                  {addLoading ? 'Adding...' : 'Add Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
