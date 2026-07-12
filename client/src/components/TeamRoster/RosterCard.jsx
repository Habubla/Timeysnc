import React, { useState, useEffect } from 'react';
import { nowInZone, formatTimeWithSeconds, formatDate, friendlyZoneName, getOffsetLabel, getWorkingStatus, avatarColor, getInitials } from '../../utils/time';
import LiveClock from '../common/LiveClock';

/**
 * A single team member roster card with live ticking time.
 */
export default function RosterCard({ member }) {
  const { user } = member;
  const tz = user.homeTimezone || 'UTC';
  const status = getWorkingStatus(tz, user.workStartLocal, user.workEndLocal);

  const statusConfig = {
    working: { label: 'Working hours', dotClass: 'pulse-dot', badgeClass: 'badge-green' },
    near: { label: 'Near work hours', dotClass: 'pulse-dot-amber', badgeClass: 'badge-amber' },
    off: { label: 'Off hours', dotClass: 'pulse-dot-red', badgeClass: 'badge-red' },
  };

  const { label, dotClass, badgeClass } = statusConfig[status];
  const bgColor = avatarColor(user.name);
  const initials = getInitials(user.name);

  return (
    <div className="roster-card slide-up">
      <div className="roster-avatar" style={{ background: bgColor }}>
        {initials}
      </div>
      <div className="roster-name">{user.name}</div>
      <div className="roster-timezone">{friendlyZoneName(tz)}</div>
      <LiveClock timezone={tz} size="sm" showDate={true} showSeconds={false} />
      <div className="time-zone-badge">{getOffsetLabel(tz)}</div>
      <div className="roster-status">
        <span className={dotClass} />
        <span className={`badge ${badgeClass}`}>{label}</span>
      </div>
    </div>
  );
}
