import React, { useState, useEffect } from 'react';
import { nowInZone, formatTimeWithSeconds, formatDate } from '../../utils/time';

export default function LiveClock({ timezone, size = 'default', showDate = true, showSeconds = true }) {
  const [dt, setDt] = useState(() => nowInZone(timezone));

  useEffect(() => {
    const interval = setInterval(() => {
      setDt(nowInZone(timezone));
    }, 1000);
    return () => clearInterval(interval);
  }, [timezone]);

  if (size === 'raw') {
    return (
      <>
        <span>{showSeconds ? formatTimeWithSeconds(dt) : dt.toFormat('HH:mm')}</span>
        {showDate && <div className="text-sm opacity-70 mt-1">{formatDate(dt)}</div>}
      </>
    );
  }

  return (
    <div className="inline-block">
      <div className="leading-none">
        {showSeconds ? formatTimeWithSeconds(dt) : dt.toFormat('HH:mm')}
      </div>
      {showDate && <div className="text-sm opacity-70 mt-1">{formatDate(dt)}</div>}
    </div>
  );
}
