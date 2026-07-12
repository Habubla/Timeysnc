import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { detectTimezone, friendlyZoneName, getOffsetLabel } from '../utils/time';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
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
      toast.success('Account created! Welcome to TimeSync.');
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">🌐</div>
        <h1 className="auth-title">
          <span className="text-gradient">Join TimeSync</span>
        </h1>
        <p className="auth-subtitle">Create your account and start coordinating</p>

        {error && <div className="auth-error">{error}</div>}

        {/* Auto-detected timezone notice */}
        <div className="auth-detected-tz" style={{ marginBottom: 'var(--space-md)' }}>
          <span>Detected timezone:</span>
          <strong>{friendlyZoneName(detectedTz)} ({getOffsetLabel(detectedTz)})</strong>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <Input
            label="Full Name"
            id="signup-name"
            type="text"
            placeholder="Jane Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="name"
          />
          <Input
            label="Email"
            id="signup-email"
            type="email"
            placeholder="jane@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          <Input
            label="Password"
            id="signup-password"
            type="password"
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
          <TimezoneSelect
            value={timezone}
            onChange={setTimezone}
            label="Your Timezone"
            id="signup-timezone"
          />
          <Button type="submit" loading={loading} block>
            Create Account
          </Button>
        </form>

        <p className="auth-link">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
