import React, { useState, useEffect } from 'react';
import { DateTime } from 'luxon';
import { conversionAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import TimezoneSelect from '../common/TimezoneSelect';
import Button from '../common/Button';
import { useToast } from '../../contexts/ToastContext';
import { friendlyZoneName, getOffsetLabel, isDifferentDay } from '../../utils/time';

export default function Converter() {
  const { user } = useAuth();
  const toast = useToast();

  const [datetime, setDatetime] = useState('');
  const [fromTz, setFromTz] = useState(user?.homeTimezone || 'UTC');
  const [targetTzInput, setTargetTzInput] = useState('');
  const [targets, setTargets] = useState(['America/New_York', 'Europe/London', 'Asia/Tokyo']);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  // Initialize datetime to current time
  useEffect(() => {
    const now = DateTime.now().setZone(fromTz);
    setDatetime(now.toFormat("yyyy-MM-dd'T'HH:mm"));
  }, [fromTz]);

  const addTarget = (tz) => {
    if (tz && !targets.includes(tz)) {
      setTargets([...targets, tz]);
    }
  };

  const removeTarget = (tz) => {
    setTargets(targets.filter((t) => t !== tz));
  };

  const handleConvert = async () => {
    if (!datetime || targets.length === 0) {
      toast.error('Please enter a time and at least one target timezone');
      return;
    }

    setLoading(true);
    try {
      const res = await conversionAPI.convert({
        datetime,
        fromTimezone: fromTz,
        toTimezones: targets,
      });
      setResults(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="converter-section slide-up">
      {/* Input row */}
      <div className="converter-input-row">
        <div className="input-group" style={{ flex: 2, minWidth: '220px' }}>
          <label htmlFor="conv-datetime">Date & Time</label>
          <input
            type="datetime-local"
            id="conv-datetime"
            className="input-field"
            value={datetime}
            onChange={(e) => setDatetime(e.target.value)}
          />
        </div>
        <TimezoneSelect
          value={fromTz}
          onChange={setFromTz}
          label="Source Timezone"
          id="conv-from-tz"
        />
        <Button onClick={handleConvert} loading={loading} icon="🔄" style={{ alignSelf: 'flex-end' }}>
          Convert
        </Button>
      </div>

      {/* Target zones */}
      <div style={{ marginBottom: 'var(--space-lg)' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>
          Target Timezones
        </div>
        <div className="converter-targets">
          {targets.map((tz) => (
            <span key={tz} className="converter-target-chip">
              {friendlyZoneName(tz)}
              <button onClick={() => removeTarget(tz)} title="Remove">✕</button>
            </span>
          ))}
          <TimezoneSelect
            value={targetTzInput}
            onChange={(tz) => {
              addTarget(tz);
              setTargetTzInput('');
            }}
            label=""
            id="conv-add-target"
          />
        </div>
      </div>

      {/* Results */}
      {results && results.conversions && (
        <div className="converter-results">
          {results.conversions.map((conv, i) => {
            const sourceDt = DateTime.fromISO(results.source.datetime, { zone: results.source.timezone });
            const convDt = DateTime.fromISO(conv.datetime, { zone: conv.timezone });
            const dayChanged = isDifferentDay(sourceDt, convDt);

            return (
              <div key={conv.timezone} className="converter-result-card" style={{ animationDelay: `${i * 0.05}s` }}>
                <div className="time-zone-badge" style={{ marginBottom: '8px' }}>
                  {getOffsetLabel(conv.timezone)}
                </div>
                <div className="time-display-sm">{convDt.toFormat('h:mm a')}</div>
                <div className="time-date">{convDt.toFormat('cccc, LLL d, yyyy')}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>
                  {friendlyZoneName(conv.timezone)}
                </div>
                {dayChanged && <div className="date-changed-badge">Different day!</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
