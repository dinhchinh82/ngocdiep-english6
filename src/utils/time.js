/**
 * Injectable clock and time formatting helpers.
 */

export const defaultClock = {
  now: () => Date.now(),
};

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationVi(totalSeconds) {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  if (mins === 0) return `${secs} giây`;
  return `${mins} phút ${secs} giây`;
}

export function formatLocalDate(utcMs) {
  if (!utcMs) return '—';
  try {
    return new Date(utcMs).toLocaleDateString('vi-VN');
  } catch {
    return new Date(utcMs).toISOString().slice(0, 10);
  }
}

export function formatLocalDateTime(utcMs) {
  if (!utcMs) return '—';
  try {
    return new Date(utcMs).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return new Date(utcMs).toISOString().slice(0, 16).replace('T', ' ');
  }
}
