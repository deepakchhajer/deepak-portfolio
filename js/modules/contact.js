import { booking as config } from '../config.js';
import { $, $$ } from './dom.js';

/**
 * "Contact me" panel. An email link does nothing on a computer without an email app,
 * so the plain email links open a choice instead: Gmail in the browser, the email app, or copying the address.
 */
export function initContact() {
  const dialog = $('.contact-panel'), openers = $$('[data-contact]');
  if (!dialog?.showModal || !openers.length) return; // The plain email links still work.
  const status = $('.booking-status', dialog);

  for (const link of openers) link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    status.textContent = '';
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add('booking-open'); // Holds the page still behind the panel.
  });
  $('[data-reach=app]', dialog).addEventListener('click', () => {
    status.textContent = 'Your email app should open. Nothing happened? Use Gmail or copy the address.';
  });
  $('[data-reach=copy]', dialog).addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(config.email);
      status.textContent = 'Address copied.';
    } catch { status.textContent = `Copy this address: ${config.email}`; } // Clipboard blocked.
  });
  dialog.addEventListener('close', () => document.documentElement.classList.remove('booking-open'));
  $('.booking-close', dialog).addEventListener('click', () => dialog.close());
  dialog.addEventListener('pointerdown', event => { if (event.target === dialog) dialog.close(); });
}
