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
  const [inviteLink, setInviteLink] = useState('');

  const currentUserRole = overview.find(m => m.userId === user?.id)?.role || 'member';

  const fetchTeam = async () => {
    try {
      const [teamRes, overviewRes] = await Promise.all([
        teamAPI.getById(id),
        teamAPI.getOverview(id),
      ]);
      setTeam(teamRes.data.team);
      setOverview(overviewRes.data.members || []);
    } catch (err) {
      toast.error(err.response?.data?.error?.message || err.message);
      navigate('/teams');
    } finally { setLoading(false); }
  };

  const handleUpdateRole = async (targetUserId, newRole) => {
    try {
      await teamAPI.updateRole(id, targetUserId, newRole);
      toast.success('Role updated');
      fetchTeam();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || err.message);
    }
  };

  const handleRemoveMember = async (targetUserId) => {
    if (!window.confirm('Are you sure you want to remove this member?')) return;
    try {
      await teamAPI.removeMember(id, targetUserId);
      toast.success('Member removed');
      fetchTeam();
    } catch (err) {
      toast.error(err.response?.data?.error?.message || err.message);
    }
  };

  const handleGenerateLink = async () => {
    try {
      const res = await teamAPI.getInviteLink(id);
      const link = window.location.origin + '/join/' + res.data.token;
      setInviteLink(link);
    } catch (err) {
      toast.error(err.response?.data?.error?.message || err.message);
    }
  };

  useEffect(() => { fetchTeam(); }, [id]);

  useEffect(() => {
    if (!socket || !id) return;
    socket.emit('join-team', { teamId: id });
    socket.on('team-updated', () => fetchTeam());
    return () => { socket.emit('leave-team', { teamId: id }); socket.off('team-updated'); };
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
    } catch (err) { 
      toast.error(err.response?.data?.error?.message || err.message); 
    }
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
                  <h3 className="font-body-lg text-body-lg text-on-surface font-medium tracking-wide flex items-center gap-2">
                    {member.name}
                    {member.role === 'owner' && <span className="text-[10px] bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded uppercase tracking-widest font-label-mono">Owner</span>}
                    {member.role === 'admin' && <span className="text-[10px] bg-secondary-container/20 text-secondary-container border border-secondary-container/30 px-2 py-0.5 rounded uppercase tracking-widest font-label-mono">Admin</span>}
                  </h3>
                  <span className="font-label-mono text-[10px] text-on-surface-variant opacity-60 uppercase tracking-widest block mb-1">{member.email}</span>
                  
                  {/* Role Management Controls */}
                  {member.userId !== user?.id && (currentUserRole === 'owner' || (currentUserRole === 'admin' && member.role === 'member')) && (
                    <div className="flex gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {currentUserRole === 'owner' && member.role === 'member' && (
                        <button onClick={() => handleUpdateRole(member.userId, 'admin')} className="text-[10px] text-secondary-container border border-secondary-container/30 hover:bg-secondary-container/10 px-2 py-1 rounded font-label-mono uppercase tracking-widest transition-colors">
                          Promote
                        </button>
                      )}
                      {currentUserRole === 'owner' && member.role === 'admin' && (
                        <button onClick={() => handleUpdateRole(member.userId, 'member')} className="text-[10px] text-tertiary-fixed-dim border border-tertiary-fixed-dim/30 hover:bg-tertiary-fixed-dim/10 px-2 py-1 rounded font-label-mono uppercase tracking-widest transition-colors">
                          Demote
                        </button>
                      )}
                      <button onClick={() => handleRemoveMember(member.userId)} className="text-[10px] text-primary border border-primary/30 hover:bg-primary/10 px-2 py-1 rounded font-label-mono uppercase tracking-widest transition-colors ml-auto">
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end relative z-10">
                <span className="font-label-mono text-[10px] text-primary uppercase tracking-widest mb-xs">{friendlyZoneName(member.timezone)}</span>
                {member.status === 'pending' ? (
                  <span className="text-tertiary-fixed-dim font-label-mono text-[10px] uppercase animate-pulse">Pending Invite</span>
                ) : (
                  <span className="cyber-cyan-glow font-label-mono text-[10px] uppercase">Synced</span>
                )}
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
            
            {/* Invite Link Section */}
            {['owner', 'admin'].includes(currentUserRole) && (
              <div className="mb-lg pb-lg border-b border-primary/10">
                <h4 className="font-label-mono text-label-mono text-primary uppercase mb-sm text-glow block">Share Invite Link</h4>
                <p className="font-body-md text-on-surface-variant opacity-70 text-sm mb-md">Anyone with this link can join your team, even if they aren't registered yet.</p>
                {inviteLink ? (
                  <div className="flex items-center gap-2">
                    <input readOnly value={inviteLink} className="flex-1 bg-surface-container-high/30 border border-primary/20 rounded px-3 py-2 text-on-surface-variant font-label-mono text-sm focus:ring-0 outline-none" />
                    <button onClick={() => { navigator.clipboard.writeText(inviteLink); toast.success('Link copied!'); }} className="px-4 py-2 bg-primary/10 border border-primary/50 text-primary hover:bg-primary/20 rounded transition-colors font-label-mono text-sm uppercase">Copy</button>
                  </div>
                ) : (
                  <button onClick={handleGenerateLink} className="w-full py-2 border border-primary text-primary hover:bg-primary/10 rounded font-label-mono uppercase tracking-widest transition-colors flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined text-sm">link</span>
                    Generate Invite Link
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleAddMember} className="space-y-lg">
              <div>
                <h4 className="font-label-mono text-label-mono text-primary uppercase mb-sm text-glow block">Direct Invite</h4>
                <p className="font-body-md text-on-surface-variant opacity-70 text-sm mb-xs">Enter the email of a registered TimeSync user to invite them.</p>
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
