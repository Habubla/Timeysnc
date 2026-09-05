import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { teamAPI } from '../services/api';
import { useToast } from '../contexts/ToastContext';

export default function JoinTeamPage() {
  const { token } = useParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [joining, setJoining] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    
    if (!user) {
      toast.error('Please log in or sign up to join the team');
      navigate('/signup');
      return;
    }

    const joinTeam = async () => {
      try {
        const res = await teamAPI.joinViaLink(token);
        toast.success('Successfully joined team!');
        navigate(`/teams/${res.data.teamId}`);
      } catch (err) {
        toast.error(err.response?.data?.error?.message || err.message);
        navigate('/teams');
      } finally {
        setJoining(false);
      }
    };

    joinTeam();
  }, [user, authLoading, token, navigate, toast]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background relative w-full flex-1">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px] opacity-40 mix-blend-screen" />
      </div>
      <div className="glass-panel rounded-xl p-xl text-center z-10">
        <span className="material-symbols-outlined text-primary text-4xl animate-pulse text-glow">sync</span>
        <p className="font-label-mono text-label-mono text-on-surface-variant mt-md uppercase tracking-widest">
          {authLoading ? 'Verifying Credentials...' : joining ? 'Joining Protocol...' : 'Redirecting...'}
        </p>
      </div>
    </div>
  );
}
