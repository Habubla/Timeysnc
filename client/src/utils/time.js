import { DateTime, IANAZone } from 'luxon';

/**
 * Detect the browser's IANA timezone.
 */
export function detectTimezone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return 'UTC';
  }
}

/**
 * Validate an IANA timezone string.
 */
export function isValidTimezone(tz) {
  return IANAZone.isValidZone(tz);
}

/**
 * Get current time in a specific timezone.
 */
export function nowInZone(tz) {
  return DateTime.now().setZone(tz);
}

/**
 * Format a DateTime to a human-readable time string (12-hour).
 */
export function formatTime(dt) {
  return dt.toFormat('h:mm a');
}

/**
 * Format a DateTime to time with seconds.
 */
export function formatTimeWithSeconds(dt) {
  return dt.toFormat('h:mm:ss a');
}

/**
 * Format just the date portion.
 */
export function formatDate(dt) {
  return dt.toFormat('ccc, LLL d');
}

/**
 * Format full datetime.
 */
export function formatFull(dt) {
  return dt.toFormat('ccc, LLL d · h:mm a');
}

/**
 * Get the UTC offset label for a timezone (e.g., "UTC+5:30").
 */
export function getOffsetLabel(tz) {
  const dt = DateTime.now().setZone(tz);
  const offset = dt.offset; // in minutes
  const sign = offset >= 0 ? '+' : '-';
  const absOffset = Math.abs(offset);
  const hours = Math.floor(absOffset / 60);
  const mins = absOffset % 60;
  return mins > 0 ? `UTC${sign}${hours}:${String(mins).padStart(2, '0')}` : `UTC${sign}${hours}`;
}

/**
 * Get a friendly timezone label (e.g., "America/New_York" → "New York").
 */
export function friendlyZoneName(tz) {
  if (!tz) return '';
  const parts = tz.split('/');
  const city = parts[parts.length - 1];
  return city.replace(/_/g, ' ');
}

/**
 * Determine if the current hour falls within working hours.
 * Returns 'working', 'near', or 'off'.
 */
export function getWorkingStatus(tz, workStart = '09:00', workEnd = '17:00') {
  const now = nowInZone(tz);
  const currentMinutes = now.hour * 60 + now.minute;

  const [startH, startM] = workStart.split(':').map(Number);
  const [endH, endM] = workEnd.split(':').map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  // 1 hour buffer around work hours
  const nearBuffer = 60;

  if (currentMinutes >= startMinutes && currentMinutes < endMinutes) {
    return 'working';
  }
  if (
    (currentMinutes >= startMinutes - nearBuffer && currentMinutes < startMinutes) ||
    (currentMinutes >= endMinutes && currentMinutes < endMinutes + nearBuffer)
  ) {
    return 'near';
  }
  return 'off';
}

/**
 * Generate a deterministic color for an avatar based on a string (e.g., name).
 */
export function avatarColor(name) {
  const colors = [
    '#3b82f6', '#06b6d4', '#10b981', '#8b5cf6',
    '#f59e0b', '#ef4444', '#ec4899', '#6366f1',
    '#14b8a6', '#f97316',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

/**
 * Get initials from a name (e.g., "John Doe" → "JD").
 */
export function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .slice(0, 2)
    .join('');
}

/**
 * Parse an ISO datetime string in a specific zone.
 */
export function parseInZone(isoString, zone) {
  return DateTime.fromISO(isoString, { zone });
}

/**
 * Check if two DateTimes are on different calendar dates.
 */
export function isDifferentDay(dt1, dt2) {
  return dt1.toISODate() !== dt2.toISODate();
}
