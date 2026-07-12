import React, { useState } from 'react';
import { DateTime } from 'luxon';
import { sharedTimeAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import TimezoneSelect from '../common/TimezoneSelect';
import Button from '../common/Button';
import Input from '../common/Input';

/**
 * Form to create a shareable time link.
 */
export default function CreateLink() {
  const { user } = useAuth();
  const toast = useToast();

  const [datetime, setDatetime] = useState(() => DateTime.now().toFormat("yyyy-MM-dd'T'HH:mm"));
  const [sourceTz, setSourceTz] = useState(user?.homeTimezone || 'UTC');
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [createdLink, setCreatedLink] = useState(null);

  const handleCreate = async () => {
    if (!datetime) {
      toast.error('Please select a date and time');
      return;
    }

    setLoading(true);
    try {
      const res = await sharedTimeAPI.create({
        datetime,
        sourceTimezone: sourceTz,
        label: label || undefined,
      });
      const id = res.data.sharedTime?.id || res.data.id;
      const link = `${window.location.origin}/s/${id}`;
      setCreatedLink(link);
      toast.success('Shared time link created!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
    if (createdLink) {
      navigator.clipboard.writeText(createdLink).then(() => {
        toast.success('Link copied to clipboard!');
      });
    }
  };

  return (
    <div className="slide-up">
      <div className="glass-card-static" style={{ padding: 'var(--space-xl)' }}>
        <h3 className="section-title" style={{ marginBottom: 'var(--space-lg)' }}>🔗 Create Shareable Time Link</h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          <div className="input-group">
            <label htmlFor="share-datetime">Date & Time</label>
            <input
              type="datetime-local"
              id="share-datetime"
              className="input-field"
              value={datetime}
              onChange={(e) => setDatetime(e.target.value)}
            />
          </div>

          <TimezoneSelect
            value={sourceTz}
            onChange={setSourceTz}
            label="Your Timezone"
            id="share-source-tz"
          />

          <Input
            label="Label (optional)"
            id="share-label"
            placeholder="e.g., Sprint Planning Call"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />

          <Button onClick={handleCreate} loading={loading} icon="🔗" block>
            Create Link
          </Button>
        </div>

        {/* Created link display */}
        {createdLink && (
          <div
            style={{
              marginTop: 'var(--space-lg)',
              padding: 'var(--space-md)',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-sm)',
            }}
          >
            <span style={{ flex: 1, fontSize: '0.85rem', wordBreak: 'break-all', color: 'var(--accent-green)' }}>
              {createdLink}
            </span>
            <Button variant="secondary" size="sm" onClick={copyLink} icon="📋">
              Copy
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
