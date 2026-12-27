export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysKey(base: Date, deltaDays: number): string {
  const next = new Date(base);
  next.setDate(next.getDate() + deltaDays);
  return toDateKey(next);
}

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatClockParts(
  date: Date,
  timeZone?: string,
  use24Hour = true
): { hours: string; minutes: string; seconds: string; period: string; dayLabel: string } {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: !use24Hour,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
    });
    const parts = formatter.formatToParts(date);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    return {
      hours: get('hour').padStart(2, '0'),
      minutes: get('minute').padStart(2, '0'),
      seconds: get('second').padStart(2, '0'),
      period: get('dayPeriod'),
      dayLabel: get('weekday'),
    };
  } catch {
    return {
      hours: String(date.getHours()).padStart(2, '0'),
      minutes: String(date.getMinutes()).padStart(2, '0'),
      seconds: String(date.getSeconds()).padStart(2, '0'),
      period: '',
      dayLabel: '',
    };
  }
}

export function getAnalogAngles(date: Date, timeZone?: string): {
  hourAngle: number;
  minuteAngle: number;
  secondAngle: number;
} {
  const { hours, minutes, seconds } = formatClockParts(date, timeZone, true);
  const h = Number(hours) % 12;
  const m = Number(minutes);
  const s = Number(seconds);
  return {
    hourAngle: h * 30 + m * 0.5,
    minuteAngle: m * 6 + s * 0.1,
    secondAngle: s * 6,
  };
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
