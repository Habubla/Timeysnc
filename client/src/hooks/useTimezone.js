import { useState, useEffect, useMemo } from 'react';
import { detectTimezone, nowInZone, formatTime, formatDate, formatTimeWithSeconds } from '../utils/time';

/**
 * React hook that provides the browser's detected timezone
 * and utility functions for formatting times.
 */
export function useTimezone() {
  const [browserTimezone] = useState(() => detectTimezone());
  const [now, setNow] = useState(() => nowInZone(browserTimezone));

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(nowInZone(browserTimezone));
    }, 1000);
    return () => clearInterval(interval);
  }, [browserTimezone]);

  return useMemo(
    () => ({
      browserTimezone,
      now,
      formatTime: (dt) => formatTime(dt),
      formatDate: (dt) => formatDate(dt),
      formatTimeWithSeconds: (dt) => formatTimeWithSeconds(dt),
    }),
    [browserTimezone, now],
  );
}
