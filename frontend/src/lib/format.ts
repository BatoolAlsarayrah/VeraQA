const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const JORDAN = 'Asia/Amman';

const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: JORDAN });
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: JORDAN });
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: JORDAN });

function jordanDayNumber(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: JORDAN,
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return Math.floor(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day)) / (24 * HOUR));
}

function daysBetweenJordanDates(later: Date, earlier: Date) {
  return jordanDayNumber(later) - jordanDayNumber(earlier);
}

export function when(iso: string, now = Date.now()) {
  const at = new Date(iso);
  const ago = now - at.getTime();
  if (ago < MINUTE) return 'Just now';
  if (ago < HOUR) {
    const minutes = Math.floor(ago / MINUTE);
    return minutes === 1 ? '1 minute ago' : `${String(minutes)} minutes ago`;
  }
  if (ago < 3 * HOUR) {
    const hours = Math.floor(ago / HOUR);
    return hours === 1 ? '1 hour ago' : `${String(hours)} hours ago`;
  }
  const days = daysBetweenJordanDates(new Date(now), at);
  if (days === 0) return `Today, ${time.format(at)}`;
  if (days === 1) return `Yesterday, ${time.format(at)}`;
  if (days < 7) return weekday.format(at);
  return day.format(at);
}

export function clock(iso: string) {
  return time.format(new Date(iso));
}

export function dayHeading(iso: string, now = Date.now()) {
  const at = new Date(iso);
  const days = daysBetweenJordanDates(new Date(now), at);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${weekday.format(at)} ${day.format(at)}`;
}

export function dayLabel(isoDay: string) {
  const [year = 0, month = 1, date = 1] = isoDay.split('-').map(Number);
  return day.format(new Date(year, month - 1, date));
}

export function counted(count: number, one: string, many = `${one}s`) {
  return `${String(count)} ${count === 1 ? one : many}`;
}

export function dueLabel(isoDay: string, now = Date.now()) {
  const [year = 0, month = 1, date = 1] = isoDay.split('-').map(Number);
  const dueDay = Date.UTC(year, month - 1, date) / (24 * HOUR);
  const days = dueDay - jordanDayNumber(new Date(now));
  if (days < 0) return { text: 'Overdue', urgent: true };
  if (days === 0) return { text: 'Due today', urgent: true };
  if (days === 1) return { text: 'Due tomorrow', urgent: false };
  if (days < 7) return { text: 'This week', urgent: false };
  return { text: `Due ${dayLabel(isoDay)}`, urgent: false };
}

export function dayGroup(iso: string, now = Date.now()) {
  const at = new Date(iso);
  const days = daysBetweenJordanDates(new Date(now), at);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return 'Earlier this week';
  return day.format(at);
}

export function fileSize(bytes: number) {
  if (bytes < 1024) return `${String(bytes)} bytes`;
  if (bytes < 1024 * 1024) return `${String(Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function timeLeft(startedAt: string, progress: number, now: number) {
  if (progress <= 0 || progress >= 1) return null;
  const elapsed = Math.max(0, now - Date.parse(startedAt)) / 1000;
  const seconds = (elapsed / progress) * (1 - progress);
  if (seconds <= 10) return 'Almost done';
  if (seconds < 55) return `About ${String(Math.round(seconds / 10) * 10)} seconds left`;
  if (seconds < 90) return 'About 1 minute left';
  return `About ${String(Math.round(seconds / 60))} minutes left`;
}
