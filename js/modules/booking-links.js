// Pure functions: no page access, so they are easy to test and reuse.
const ZONE = 'Asia/Kolkata', IST_OFFSET = 330 * 60000;

export const formatDate = (date, options, timeZone = ZONE) => new Intl.DateTimeFormat('en-IN', { timeZone, ...options }).format(date);
export const clock = (date, zone) => formatDate(date, { hour: 'numeric', minute: '2-digit', hour12: true }, zone);
export const startTime = (day, time) => new Date(`${day}T${time}:00+05:30`);
export const describe = start => `${formatDate(start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${clock(start)} IST`;

/** Trim, cap the length and drop control characters. Line breaks survive only where allowed. */
export const clean = (value, max, multiline = false) => {
  const text = String(value ?? '').normalize('NFC').replace(/\r\n?/g, '\n');
  const safe = multiline ? text.replace(/[^\P{C}\n]/gu, '') : text.replace(/\p{C}+/gu, ' ');
  return [...safe.trim()].slice(0, max).join('');
};

/** Upcoming open days in India, as YYYY-MM-DD, starting tomorrow. */
export const upcomingDays = ({ daysShown, closedDays }, now = Date.now()) => {
  const today = new Date(now + IST_OFFSET), days = [];
  for (let i = 1; days.length < daysShown && i <= 60; i++) {
    const day = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + i));
    if (!closedDays.includes(day.getUTCDay())) days.push(day.toISOString().slice(0, 10));
  }
  return days;
};

/** Accept only https links on the listed booking sites. */
export const safeBookingUrl = ({ bookingUrl, allowedHosts }) => {
  if (!bookingUrl) return null;
  try {
    const url = new URL(bookingUrl);
    const known = allowedHosts.some(host => url.hostname === host || url.hostname.endsWith(`.${host}`));
    return url.protocol === 'https:' && !url.username && known ? url.href : null;
  } catch { return null; }
};

export const detailLines = ({ name, topic, note, start }, minutes) => [
  `Name: ${name}`, `Topic: ${topic}`, `Preferred time: ${describe(start)} (${minutes} minutes)`, note && `Note: ${note}`,
].filter(Boolean).join('\n');

export const mailLink = (request, { email, minutes }) => {
  const body = `Hi Deepak,\n\nI'd like to book a call.\n\n${detailLines(request, minutes)}\n`.replaceAll('\n', '\r\n');
  return `mailto:${email}?subject=${encodeURIComponent(`Call request: ${request.topic}`)}&body=${encodeURIComponent(body)}`;
};

export const calendarLink = (request, { email, minutes }) => {
  const stamp = date => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const end = new Date(request.start.getTime() + minutes * 60000);
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE', text: `Call with Deepak Chhajer: ${request.topic}`,
    dates: `${stamp(request.start)}/${stamp(end)}`, details: detailLines(request, minutes), add: email,
  })}`;
};
