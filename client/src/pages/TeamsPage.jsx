import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { teamAPI } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Modal from '../components/common/Modal';
import { avatarColor, getInitials } from '../utils/time';

/**
 * Teams list page — shows all teams and lets user create a new one.
 */
export default function TeamsPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  const fetchTeams = async () => {
    try {
      const res = await teamAPI.list();
      setTeams(res.data.teams || []);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;

    setCreateLoading(true);
    try {
      const res = await teamAPI.create(newTeamName.trim());
      toast.success(`Team "${newTeamName}" created!`);
      setNewTeamName('');
      setCreateModalOpen(false);
      navigate(`/teams/${res.data.team.id}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreateLoading(false);
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Teams</h1>
          <p className="page-subtitle">Manage your distributed teams</p>
        </div>
        <Button onClick={() => setCreateModalOpen(true)} icon="➕">
          New Team
        </Button>
      </div>

      {loading ? (
        <div className="card-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: '100px' }} />
          ))}
        </div>
      ) : teams.length === 0 ? (
        <div className="glass-card-static" style={{ padding: 'var(--space-2xl)', textAlign: 'center' }}>
          <span style={{ fontSize: '3rem', display: 'block', marginBottom: 'var(--space-md)' }}>👥</span>
          <h3 style={{ marginBottom: 'var(--space-sm)' }}>No teams yet</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--space-lg)' }}>
            Create a team to start tracking your members' time zones and finding meeting overlaps.
          </p>
          <Button onClick={() => setCreateModalOpen(true)} icon="➕">
            Create Your First Team
          </Button>
        </div>
      ) : (
        <div className="card-grid">
          {teams.map((team, i) => (
            <Link key={team.id} to={`/teams/${team.id}`} style={{ textDecoration: 'none' }}>
              <div className="glass-card slide-up" style={{ padding: 'var(--space-lg)', animationDelay: `${i * 0.05}s` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
                  <div
                    className="roster-avatar"
                    style={{ width: '48px', height: '48px', fontSize: '1rem', background: avatarColor(team.name) }}
                  >
                    {getInitials(team.name)}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '1rem' }}>{team.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {team._count?.members || team.members?.length || 0} members
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create team modal */}
      <Modal open={createModalOpen} onClose={() => setCreateModalOpen(false)} title="Create New Team">
        <form onSubmit={handleCreate}>
          <Input
            label="Team Name"
            id="create-team-name"
            placeholder="e.g., Engineering, Product, Design"
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
            required
          />
          <div className="modal-actions">
            <Button variant="ghost" type="button" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createLoading} icon="➕">
              Create Team
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
