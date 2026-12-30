// Everything you are likely to edit lives here.
export const booking = Object.freeze({
  bookingUrl: '', // Paste an https Cal.com or Calendly link to use that page instead of the picker.
  allowedHosts: ['cal.com', 'calendly.com'],
  email: 'deepakchhajer3@gmail.com',
  minutes: 30,
  daysShown: 10, // Upcoming days to offer, starting tomorrow.
  closedDays: [0], // 0 = Sunday ... 6 = Saturday.
  times: ['11:00', '12:00', '15:00', '16:00', '17:00', '18:00'], // India time (IST).
});
