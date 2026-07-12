import React, { useState, useEffect } from 'react';
import { nowInZone, formatTimeWithSeconds, formatDate } from '../../utils/time';

/**
 * Animated clock display that ticks every second.
 * Shows current time in the given IANA timezone.
 */
export default function LiveClock({ timezone, size = 'default', showDate = true, showSeconds = true }) {
  const [dt, setDt] = useState(() => nowInZone(timezone));

  useEffect(() => {
    const interval = setInterval(() => {
      setDt(nowInZone(timezone));
    }, 1000);
    return () => clearInterval(interval);
  }, [timezone]);

  const sizeClass = size === 'lg' ? 'time-display-lg' : size === 'sm' ? 'time-display-sm' : 'time-display';

  return (
    <div style={{ animation: 'clockTick 2s ease-in-out infinite' }}>
      <div className={sizeClass}>
        {showSeconds ? formatTimeWithSeconds(dt) : dt.toFormat('h:mm a')}
      </div>
      {showDate && <div className="time-date">{formatDate(dt)}</div>}
    </div>
  );
}
