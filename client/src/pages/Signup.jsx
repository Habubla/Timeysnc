import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { detectTimezone, friendlyZoneName, getOffsetLabel } from '../utils/time';
import TimezoneSelect from '../components/common/TimezoneSelect';

export default function Signup() {
  const { signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const detectedTz = detectTimezone();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [timezone, setTimezone] = useState(detectedTz);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signup(name, email, password, timezone);
      toast.success('Account created!');
      navigate('/');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background relative">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px] opacity-40 mix-blend-screen" />
        <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-primary-container/10 rounded-full blur-[120px] opacity-30 mix-blend-screen" />
      </div>

      <div className="glass-panel crimson-glow rounded-xl p-xl w-full max-w-md z-10 fade-in-up">
        <div className="text-center mb-xl">
          <span className="material-symbols-outlined text-primary text-4xl text-glow mb-sm block">schedule</span>
          <h1 className="font-headline-lg text-headline-lg-mobile text-primary text-glow tracking-tighter">Join TimeSync</h1>
          <p className="font-label-mono text-label-mono text-on-surface-variant opacity-60 uppercase tracking-widest mt-xs">Create Your Profile</p>
        </div>

        {/* Detected timezone */}
        <div className="bg-surface-container-lowest/50 p-md rounded-lg border border-primary/20 mb-lg flex justify-between items-center">
          <span className="font-label-mono text-label-mono text-on-surface-variant opacity-60">Detected:</span>
          <span className="font-label-mono text-label-mono text-secondary-fixed-dim cyber-cyan-glow">{friendlyZoneName(detectedTz)} ({getOffsetLabel(detectedTz)})</span>
        </div>

        {error && (
          <div className="bg-error-container/20 border border-primary/30 rounded p-md mb-lg">
            <p className="font-label-mono text-label-mono text-primary">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-lg">
          <div>
            <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Full Name</label>
            <input type="text" placeholder="Jane Doe" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input" />
          </div>
          <div>
            <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Email</label>
            <input type="email" placeholder="operative@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input" />
          </div>
          <div>
            <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Password</label>
            <input type="password" placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete="new-password" className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm px-0 neon-input" />
          </div>
          <div>
            <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block">Timezone</label>
            <TimezoneSelect value={timezone} onChange={setTimezone} label="" id="signup-tz" />
          </div>
          <button type="submit" disabled={loading} className="w-full py-md text-on-primary font-label-mono text-label-mono uppercase tracking-widest rounded-DEFAULT btn-glossy disabled:opacity-50">
            {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center mt-lg font-body-md text-on-surface-variant opacity-70">
          Already registered? <Link to="/login" className="text-primary hover:text-glow transition-all">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
