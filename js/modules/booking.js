import { booking as config } from '../config.js';
import { $, $$, el } from './dom.js';
import { calendarLink, clean, clock, describe, detailLines, formatDate, mailLink, safeBookingUrl, startTime, upcomingDays } from './booking-links.js';

/** "Book a call" dialog. Nothing is stored or sent by this site itself. */
export function initBooking() {
  const openers = $$('[data-book]'), dialog = $('.booking');
  const external = safeBookingUrl(config);
  if (external) {
    for (const link of openers) Object.assign(link, { href: external, target: '_blank', rel: 'noopener noreferrer' });
    return;
  }
  if (!openers.length || !dialog?.showModal) return; // The plain email link still works.

  const form = $('form', dialog), status = $('.booking-status', dialog), summary = $('.booking-summary', dialog);
  const days = $('.booking-days', dialog), times = $('.booking-times', dialog), nameField = form.elements.name;
  const mail = $('[data-send=mail]', dialog), calendar = $('[data-send=calendar]', dialog), copy = $('[data-send=copy]', dialog);

  const option = (name, value, ...face) => el('label', {},
    el('input', { type: 'radio', name, value, required: true }), el('span', {}, ...face));

  const buildDays = () => {
    const chosen = form.elements.day?.value;
    days.replaceChildren(...upcomingDays(config).map(value => {
      const date = new Date(`${value}T00:00:00Z`), part = options => formatDate(date, options, 'UTC');
      const label = option('day', value, el('small', {}, part({ weekday: 'short' })), el('b', {}, part({ day: 'numeric' })), el('small', {}, part({ month: 'short' })));
      const input = $('input', label);
      input.checked = value === chosen;
      input.setAttribute('aria-label', part({ weekday: 'long', day: 'numeric', month: 'long' }));
      return label;
    }));
  };
  times.replaceChildren(...config.times.map(time => option('time', time, clock(startTime('2026-01-01', time)))));

  const read = () => {
    const data = new FormData(form), day = data.get('day'), time = data.get('time');
    return {
      name: clean(data.get('name'), 80), topic: clean(data.get('topic'), 60),
      note: clean(data.get('note'), 600, true), start: day && time ? startTime(day, time) : null,
    };
  };
  const update = () => {
    const { start } = read();
    nameField.setCustomValidity(nameField.value && !clean(nameField.value, 80) ? 'Please enter your name.' : '');
    if (!start) { summary.textContent = 'Pick a day and a time.'; return; }
    const local = Intl.DateTimeFormat().resolvedOptions().timeZone, inIndia = start.getTimezoneOffset() === -330;
    summary.textContent = describe(start) + (inIndia ? '' : ` · your time: ${formatDate(start, { weekday: 'short', day: 'numeric', month: 'short' }, local)}, ${clock(start, local)}`);
  };
  /** Validate on use, so a link can never carry stale or incomplete details. */
  const send = (control, action) => control.addEventListener('click', event => {
    update();
    if (!form.reportValidity()) { event.preventDefault(); status.textContent = ''; return; }
    action(read());
  });

  send(mail, request => {
    mail.href = mailLink(request, config);
    status.textContent = 'Your email app should open with the request ready to send. No email app? Use Google Calendar or copy the details.';
  });
  send(calendar, request => {
    calendar.href = calendarLink(request, config);
    status.textContent = 'Google Calendar is opening in a new tab. Press Save there and choose Send to invite Deepak.';
  });
  send(copy, async request => {
    const text = `To: ${config.email}\n${detailLines(request, config.minutes)}`;
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = `Copied. Paste it into a message to ${config.email}.`;
    } catch { status.textContent = text; } // Clipboard blocked: show it to copy by hand.
  });

  form.addEventListener('input', () => { status.textContent = ''; update(); });
  form.addEventListener('submit', event => { event.preventDefault(); mail.click(); });
  for (const link of openers) link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    buildDays();
    update();
    status.textContent = '';
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add('booking-open');
  });
  dialog.addEventListener('close', () => document.documentElement.classList.remove('booking-open'));
  $('.booking-close', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('pointerdown', event => { if (event.target === dialog) dialog.close(); });
}
