import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export default function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative">
      {/* Ambient Background */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px] opacity-40 mix-blend-screen" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-primary-container/10 rounded-full blur-[120px] opacity-30 mix-blend-screen" />
      </div>

      <div className="glass-panel crimson-glow rounded-xl p-xl w-full max-w-md z-10 fade-in-up">
        <div className="text-center mb-xl">
          <span className="material-symbols-outlined text-primary text-4xl text-glow mb-sm block">schedule</span>
          <h1 className="font-headline-lg text-headline-lg-mobile text-primary text-glow tracking-tighter">TimeSync</h1>
          <p className="font-label-mono text-label-mono text-on-surface-variant opacity-60 uppercase tracking-widest mt-xs">Authentication Required</p>
        </div>

        {error && (
          <div className="bg-error-container/20 border border-primary/30 rounded p-md mb-lg">
            <p className="font-label-mono text-label-mono text-primary">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-lg">
          <div>
            <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Email</label>
            <input type="email" placeholder="operative@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input" />
          </div>
          <div>
            <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Password</label>
            <input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input" />
          </div>
          <button type="submit" disabled={loading} className="w-full py-md text-on-primary font-label-mono text-label-mono uppercase tracking-widest rounded-DEFAULT btn-glossy disabled:opacity-50">
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center mt-lg font-body-md text-on-surface-variant opacity-70">
          No credentials? <Link to="/signup" className="text-primary hover:text-glow transition-all">Register</Link>
        </p>
      </div>
    </div>
  );
}
