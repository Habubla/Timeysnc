import React, { useState, useMemo, useRef, useEffect } from 'react';
import { friendlyZoneName, getOffsetLabel } from '../../utils/time';

// Comprehensive list of common IANA timezones, grouped by region
const TIMEZONE_LIST = [
  'Pacific/Midway', 'Pacific/Honolulu', 'America/Anchorage',
  'America/Los_Angeles', 'America/Phoenix', 'America/Denver',
  'America/Chicago', 'America/New_York', 'America/Halifax',
  'America/St_Johns', 'America/Sao_Paulo', 'America/Argentina/Buenos_Aires',
  'Atlantic/Azores', 'UTC',
  'Europe/London', 'Europe/Paris', 'Europe/Berlin', 'Europe/Helsinki',
  'Europe/Moscow', 'Europe/Istanbul',
  'Africa/Cairo', 'Africa/Nairobi', 'Africa/Lagos',
  'Asia/Dubai', 'Asia/Karachi', 'Asia/Kolkata', 'Asia/Kathmandu',
  'Asia/Dhaka', 'Asia/Bangkok', 'Asia/Singapore', 'Asia/Shanghai',
  'Asia/Tokyo', 'Asia/Seoul',
  'Australia/Perth', 'Australia/Adelaide', 'Australia/Sydney',
  'Pacific/Auckland', 'Pacific/Fiji',
];

/**
 * Searchable timezone dropdown select.
 */
export default function TimezoneSelect({ value, onChange, label, id }) {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const filtered = useMemo(() => {
    if (!search) return TIMEZONE_LIST;
    const lower = search.toLowerCase();
    return TIMEZONE_LIST.filter(
      (tz) =>
        tz.toLowerCase().includes(lower) ||
        friendlyZoneName(tz).toLowerCase().includes(lower),
    );
  }, [search]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const selectedLabel = value ? `${friendlyZoneName(value)} (${getOffsetLabel(value)})` : 'Select timezone…';

  return (
    <div className="input-group" ref={containerRef} style={{ position: 'relative' }}>
      {label && <label htmlFor={id}>{label}</label>}
      <div
        className="input-field"
        onClick={() => setIsOpen(!isOpen)}
        style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
        role="combobox"
        aria-expanded={isOpen}
        id={id}
      >
        <span style={{ opacity: value ? 1 : 0.5 }}>{selectedLabel}</span>
        <span style={{ fontSize: '0.65rem', opacity: 0.5 }}>▼</span>
      </div>
      {isOpen && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            marginTop: '4px',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-glass)',
            borderRadius: 'var(--radius-md)',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 500,
            maxHeight: '260px',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <input
            type="text"
            className="input-field"
            placeholder="Search timezones…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
            style={{ borderRadius: 0, border: 'none', borderBottom: '1px solid var(--border-glass)' }}
          />
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {filtered.length === 0 && (
              <div style={{ padding: '12px 14px', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No timezones found
              </div>
            )}
            {filtered.map((tz) => (
              <div
                key={tz}
                onClick={() => {
                  onChange(tz);
                  setIsOpen(false);
                  setSearch('');
                }}
                style={{
                  padding: '8px 14px',
                  cursor: 'pointer',
                  fontSize: '0.85rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: tz === value ? 'rgba(59, 130, 246, 0.15)' : 'transparent',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-glass-hover)')}
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = tz === value ? 'rgba(59, 130, 246, 0.15)' : 'transparent')
                }
              >
                <span>{friendlyZoneName(tz)}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{getOffsetLabel(tz)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export { TIMEZONE_LIST };
