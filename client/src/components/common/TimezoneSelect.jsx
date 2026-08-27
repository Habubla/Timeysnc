import React from 'react';
import { friendlyZoneName, getOffsetLabel } from '../../utils/time';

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

export default function TimezoneSelect({ value, onChange, label, id }) {
  return (
    <div className="relative w-full">
      {label && <label className="font-label-mono text-label-mono text-primary uppercase mb-xs block" htmlFor={id}>{label}</label>}
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent border-0 border-b border-primary/40 text-on-surface font-body-lg text-body-lg focus:ring-0 focus:border-primary py-sm pl-0 pr-8 appearance-none neon-input"
        >
          {TIMEZONE_LIST.map((tz) => (
            <option key={tz} value={tz} className="bg-surface-container">
              {friendlyZoneName(tz)} ({getOffsetLabel(tz)})
            </option>
          ))}
        </select>
        <span className="material-symbols-outlined absolute right-0 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">arrow_drop_down</span>
      </div>
    </div>
  );
}

export { TIMEZONE_LIST };
