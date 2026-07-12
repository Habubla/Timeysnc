import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { teamAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useSocket } from '../contexts/SocketContext';
import RosterGrid from '../components/TeamRoster/RosterGrid';
import OverlapFinder from '../components/MeetingFinder/OverlapFinder';
import Modal from '../components/common/Modal';
import Input from '../components/common/Input';
import Button from '../components/common/Button';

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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, [id]);

  // Join Socket.IO room for this team
  useEffect(() => {
    if (!socket || !id) return;
    socket.emit('join-team', id);
    socket.on('team-update', () => fetchTeam());
    return () => {
      socket.emit('leave-team', id);
      socket.off('team-update');
    };
  }, [socket, id]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    setAddLoading(true);
    try {
      await teamAPI.addMember(id, addEmail);
      toast.success(`Invited ${addEmail}`);
      setAddEmail('');
      setAddModalOpen(false);
      await fetchTeam();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAddLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fade-in">
        <div className="page-header">
          <div className="skeleton" style={{ width: '200px', height: '32px' }} />
        </div>
        <div className="card-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton" style={{ height: '200px' }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in">
      {/* Header */}
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', marginBottom: '4px' }}>
            <Link to="/teams" style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Teams</Link>
            <span style={{ color: 'var(--text-muted)' }}>/</span>
          </div>
          <h1 className="page-title">{team?.name}</h1>
          <p className="page-subtitle">{overview.length} members · Live clocks</p>
        </div>
        <Button onClick={() => setAddModalOpen(true)} icon="➕">
          Add Member
        </Button>
      </div>

      {/* Roster grid */}
      <div style={{ marginBottom: 'var(--space-2xl)' }}>
        <h3 className="section-title">👥 Team Members</h3>
        <RosterGrid members={overview} />
      </div>

      {/* Meeting finder */}
      <div style={{ marginBottom: 'var(--space-2xl)' }}>
        <OverlapFinder teamId={id} members={overview} />
      </div>

      {/* Add member modal */}
      <Modal open={addModalOpen} onClose={() => setAddModalOpen(false)} title="Add Team Member">
        <form onSubmit={handleAddMember}>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
            Enter the email of a registered TimeSync user to add them to this team.
          </p>
          <Input
            label="Email Address"
            id="add-member-email"
            type="email"
            placeholder="teammate@company.com"
            value={addEmail}
            onChange={(e) => setAddEmail(e.target.value)}
            required
          />
          <div className="modal-actions">
            <Button variant="ghost" type="button" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={addLoading} icon="➕">
              Add Member
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
