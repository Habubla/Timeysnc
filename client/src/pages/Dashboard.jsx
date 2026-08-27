import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { teamAPI } from '../services/api';
import LiveClock from '../components/common/LiveClock';
import { friendlyZoneName, getOffsetLabel, avatarColor, getInitials } from '../utils/time';

export default function Dashboard() {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [invites, setInvites] = useState([]);
  const [loadingTeams, setLoadingTeams] = useState(true);

  const fetchDashboardData = () => {
    Promise.all([
      teamAPI.list().then(res => setTeams(res.data.teams || [])),
      teamAPI.getInvites().then(res => setInvites(res.data.invites || []))
    ]).catch(() => {}).finally(() => setLoadingTeams(false));
  };

  useEffect(() => { fetchDashboardData(); }, []);

  const handleAccept = async (teamId) => {
    try { await teamAPI.acceptInvite(teamId, user.id); fetchDashboardData(); } catch (err) { console.error(err); }
  };
  const handleDecline = async (teamId) => {
    try { await teamAPI.declineInvite(teamId, user.id); fetchDashboardData(); } catch (err) { console.error(err); }
  };

  return (
    <main className="flex-1 p-margin-mobile md:p-margin-desktop overflow-y-auto">
      <div className="max-w-6xl mx-auto space-y-xxl">
        {/* Hero: Live Clock */}
        <section className="flex flex-col items-center justify-center py-xl fade-in-up">
          <div className="text-center relative">
            <p className="font-label-mono text-label-mono text-primary uppercase tracking-widest mb-sm opacity-80">Local System Time</p>
            <div className="font-display-time text-display-time text-on-surface tracking-tighter font-black text-glow">
              <LiveClock timezone={user?.homeTimezone || 'UTC'} size="lg" showDate={false} />
            </div>
            <div className="flex items-center justify-center gap-xs mt-xs opacity-70">
              <span className="material-symbols-outlined text-sm text-secondary-fixed-dim">check_circle</span>
              <span className="font-label-mono text-label-mono text-on-surface-variant">
                {friendlyZoneName(user?.homeTimezone || 'UTC')} ({getOffsetLabel(user?.homeTimezone || 'UTC')}) Synced
              </span>
            </div>
          </div>
        </section>

        {/* Quick Actions Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-lg">
          <Link to="/converter" className="glass-panel p-lg rounded-xl fade-in-up delay-100 flex flex-col justify-between cursor-pointer group h-40 hover:shadow-[0_0_20px_rgba(239,68,68,0.15)] hover:border-primary transition-colors">
            <div className="flex justify-between items-start">
              <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center border border-primary/40 group-hover:border-primary transition-colors">
                <span className="material-symbols-outlined text-primary text-glow">public</span>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">arrow_forward</span>
            </div>
            <div>
              <h3 className="font-headline-md text-headline-md text-on-surface mb-xs group-hover:text-primary transition-colors">Converter</h3>
              <p className="font-body-md text-body-md text-on-surface-variant text-sm">Quick global translations</p>
            </div>
          </Link>

          <Link to="/teams" className="glass-panel p-lg rounded-xl fade-in-up delay-200 flex flex-col justify-between cursor-pointer group h-40 hover:shadow-[0_0_20px_rgba(239,68,68,0.15)] hover:border-primary transition-colors">
            <div className="flex justify-between items-start">
              <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center border border-primary/40 group-hover:border-primary transition-colors">
                <span className="material-symbols-outlined text-primary text-glow">group</span>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">arrow_forward</span>
            </div>
            <div>
              <h3 className="font-headline-md text-headline-md text-on-surface mb-xs group-hover:text-primary transition-colors">Team View</h3>
              <p className="font-body-md text-body-md text-on-surface-variant text-sm">Cross-timezone alignment</p>
            </div>
          </Link>

          <Link to="/share" className="glass-panel p-lg rounded-xl fade-in-up delay-300 flex flex-col justify-between cursor-pointer group h-40 relative overflow-hidden hover:shadow-[0_0_20px_rgba(239,68,68,0.15)] hover:border-primary transition-colors">
            <div className="absolute bottom-0 left-0 h-1 w-0 bg-primary group-hover:w-full transition-all duration-500 ease-in-out" />
            <div className="flex justify-between items-start">
              <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center border border-primary/40 group-hover:border-primary transition-colors">
                <span className="material-symbols-outlined text-primary text-glow">share</span>
              </div>
              <span className="material-symbols-outlined text-on-surface-variant opacity-0 group-hover:opacity-100 transition-opacity">arrow_forward</span>
            </div>
            <div>
              <h3 className="font-headline-md text-headline-md text-on-surface mb-xs group-hover:text-primary transition-colors">Share Time</h3>
              <p className="font-body-md text-body-md text-on-surface-variant text-sm">Generate visual schedules</p>
            </div>
          </Link>
        </section>

        {/* Data Section */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-lg fade-in-up delay-400">
          {/* Your Teams */}
          <div className="glass-panel p-lg rounded-xl">
            <div className="flex justify-between items-center mb-lg border-b border-primary/20 pb-sm">
              <h3 className="font-label-mono text-label-mono text-primary uppercase tracking-widest text-glow">Your Teams</h3>
              <Link to="/teams" className="text-on-surface-variant hover:text-primary transition-colors">
                <span className="material-symbols-outlined text-sm text-glow">add</span>
              </Link>
            </div>
            {loadingTeams ? (
              <div className="space-y-md">
                {[1,2,3].map(i => (
                  <div key={i} className="h-14 bg-surface-container-high/30 animate-pulse rounded-lg" />
                ))}
              </div>
            ) : teams.length === 0 ? (
              <div className="text-center py-xl">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant opacity-30 mb-md block">group_off</span>
                <p className="font-body-md text-on-surface-variant opacity-60">No teams yet</p>
                <Link to="/teams" className="font-label-mono text-label-mono text-primary uppercase mt-md inline-block hover:text-glow">Create One →</Link>
              </div>
            ) : (
              <ul className="space-y-0">
                {teams.map((team) => (
                  <Link key={team.id} to={`/teams/${team.id}`} className="block">
                    <li className="py-md border-b border-primary/10 flex justify-between items-center hover:bg-surface-container/30 px-2 rounded-lg transition-colors cursor-pointer group">
                      <div className="flex items-center gap-md">
                        <div className="w-8 h-8 rounded bg-surface-container-high border border-primary/40 flex items-center justify-center group-hover:border-primary transition-colors">
                          <span className="font-label-mono text-xs text-on-surface group-hover:text-primary transition-colors">{getInitials(team.name)}</span>
                        </div>
                        <div>
                          <p className="font-body-md text-body-md text-on-surface">{team.name}</p>
                          <p className="font-label-mono text-[10px] text-on-surface-variant opacity-70">{team._count?.members || team.members?.length || 0} Members</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-label-mono text-xs text-secondary-fixed-dim cyber-cyan-glow">Synced</p>
                      </div>
                    </li>
                  </Link>
                ))}
              </ul>
            )}
          </div>

          {/* Pending Invites */}
          <div className={`glass-panel p-lg rounded-xl relative ${invites.length > 0 ? 'crimson-glow' : ''}`}>
            {invites.length > 0 && (
              <>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full animate-ping" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full" />
              </>
            )}
            <div className="flex justify-between items-center mb-lg border-b border-primary/20 pb-sm">
              <h3 className="font-label-mono text-label-mono text-on-surface-variant uppercase tracking-widest flex items-center gap-xs text-glow">
                <span className="material-symbols-outlined text-sm">mail</span>
                Pending Invites
              </h3>
              {invites.length > 0 && (
                <span className="font-label-mono text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full border border-primary/30 shadow-[0_0_10px_rgba(239,68,68,0.3)]">{invites.length}</span>
              )}
            </div>
            {invites.length === 0 ? (
              <div className="text-center py-xl">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant opacity-30 mb-md block">mark_email_read</span>
                <p className="font-body-md text-on-surface-variant opacity-60">No pending invites</p>
              </div>
            ) : (
              <div className="space-y-md">
                {invites.map(invite => (
                  <div key={invite.id} className="bg-surface-container p-md rounded border border-primary/30 hover:border-primary/60 transition-colors shadow-[inset_0_0_20px_rgba(185,28,28,0.1)]">
                    <div className="flex justify-between items-start mb-md">
                      <div>
                        <p className="font-body-md text-body-md text-on-surface font-medium">{invite.name}</p>
                        <p className="font-label-mono text-[10px] text-on-surface-variant mt-1">Invited by {invite.owner?.name || 'Unknown'}</p>
                      </div>
                      <span className="material-symbols-outlined text-primary text-glow">schedule</span>
                    </div>
                    <div className="flex gap-sm">
                      <button onClick={() => handleDecline(invite.id)} className="flex-1 bg-transparent border border-primary text-primary font-label-mono text-xs uppercase py-2 rounded hover:bg-primary/10 transition-colors shadow-[0_0_10px_rgba(239,68,68,0.2)]">Decline</button>
                      <button onClick={() => handleAccept(invite.id)} className="flex-1 bg-primary text-on-primary font-label-mono text-xs uppercase py-2 rounded btn-glossy">Accept</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {/* Decorative line */}
            <div className="mt-lg pt-md border-t border-primary/20 flex justify-between items-end opacity-50">
              <div className="w-1/3 h-[1px] bg-gradient-to-r from-primary to-transparent" />
              <span className="font-label-mono text-[8px] text-primary">SYS_MSG_0XF</span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
