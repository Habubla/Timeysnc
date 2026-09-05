import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { teamAPI } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { avatarColor, getInitials } from '../utils/time';

export default function TeamsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  useEffect(() => { fetchTeams(); }, []);

  const fetchTeams = async () => {
    try {
      const res = await teamAPI.list();
      setTeams(res.data.teams || []);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    setCreateLoading(true);
    try {
      const res = await teamAPI.create(newTeamName.trim());
      toast.success('Team created!');
      setNewTeamName('');
      setShowModal(false);
      navigate('/teams/' + res.data.team.id);
    } catch (err) { 
      toast.error(err.response?.data?.error?.message || err.message); 
    }
    finally { setCreateLoading(false); }
  };

  return (
    <main className="flex-1 p-margin-mobile md:p-margin-desktop z-10 relative">
      <div className="max-w-5xl mx-auto space-y-xxl">
        <div className="flex justify-between items-center border-b border-primary/20 pb-sm">
          <div>
            <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface tracking-tight uppercase">Teams</h1>
            <p className="font-label-mono text-label-mono text-on-surface-variant opacity-60 uppercase tracking-widest">Manage your distributed teams</p>
          </div>
          <button onClick={() => setShowModal(true)} className="flex items-center gap-sm bg-primary/10 border border-primary/50 text-primary font-label-mono text-label-mono uppercase px-lg py-sm hover:bg-primary/20 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)] transition-all rounded-DEFAULT">
            <span className="material-symbols-outlined text-sm">add</span>
            <span>New Team</span>
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
            {[1,2,3].map(i => <div key={i} className="h-40 bg-surface-container-high/30 animate-pulse rounded-xl" />)}
          </div>
        ) : teams.length === 0 ? (
          <div className="glass-panel crimson-glow rounded-xl p-xl flex flex-col items-center text-center space-y-md max-w-md mx-auto">
            <span className="material-symbols-outlined text-5xl text-primary opacity-50 text-glow">group_off</span>
            <h3 className="font-headline-md text-headline-md text-on-surface">No teams yet</h3>
            <p className="font-body-md text-on-surface-variant opacity-70">Create a team to start tracking your members' time zones.</p>
            <button onClick={() => setShowModal(true)} className="py-sm px-lg text-on-primary font-label-mono text-label-mono uppercase tracking-widest rounded-DEFAULT btn-glossy">+ Create Team</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-lg">
            {teams.map((team) => (
              <Link key={team.id} to={'/teams/' + team.id} className="glass-panel p-lg rounded-xl flex flex-col justify-between group h-40 hover:shadow-[0_0_20px_rgba(239,68,68,0.15)] hover:border-primary transition-colors cursor-pointer">
                <div className="flex justify-between items-start">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center border border-primary/40 group-hover:border-primary transition-colors" style={{ background: avatarColor(team.name) }}>
                    <span className="font-label-mono text-xs text-white font-bold">{getInitials(team.name)}</span>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">arrow_forward</span>
                </div>
                <div>
                  <h3 className="font-headline-md text-headline-md text-on-surface mb-xs group-hover:text-primary transition-colors">{team.name}</h3>
                  <p className="font-label-mono text-label-mono text-on-surface-variant opacity-60">{team._count?.members || team.members?.length || 0} Operatives</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Create Team Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-panel crimson-glow rounded-xl p-xl max-w-md w-full fade-in-up">
            <div className="flex justify-between items-center mb-lg border-b border-primary/20 pb-sm">
              <h3 className="font-headline-md text-headline-md text-on-surface">Create New Team</h3>
              <button onClick={() => setShowModal(false)} className="text-on-surface-variant hover:text-primary transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-lg">
              <div>
                <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Team Name</label>
                <input
                  type="text"
                  placeholder="e.g., Alpha Protocol"
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  required
                  className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input"
                />
              </div>
              <div className="flex gap-sm justify-end">
                <button type="button" onClick={() => setShowModal(false)} className="px-lg py-sm font-label-mono text-label-mono text-on-surface-variant uppercase hover:text-primary transition-colors">Cancel</button>
                <button type="submit" disabled={createLoading} className="px-lg py-sm font-label-mono text-label-mono uppercase tracking-widest rounded-DEFAULT btn-glossy text-on-primary disabled:opacity-50">
                  {createLoading ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
