// Escape anything a user typed (names, titles) before putting it in HTML
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const when = (d) => new Date(d).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' });
const clientUrl = () => process.env.CLIENT_URL || 'http://localhost:5173';

const wrap = (title, body) => `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#172033">
    <h2 style="color:#173b70;margin-bottom:4px">SocietyHub</h2>
    <h3>${title}</h3>${body}
    <p style="color:#667085;font-size:12px;margin-top:24px">Discover. Connect. Participate.</p>
  </div>`;

export const ticketEmail = ({ name, event, ticketId }) => ({
  subject: `You're registered: ${event.title}`,
  text: `Hi ${name}, you are registered for ${event.title} on ${when(event.date)} at ${event.venue}. Ticket ID: ${ticketId}. Show your QR code from My Tickets at the entrance: ${clientUrl()}/my-tickets`,
  html: wrap('Registration confirmed', `
    <p>Hi ${esc(name)}, you are registered for <strong>${esc(event.title)}</strong>.</p>
    <p>${esc(when(event.date))}<br>${esc(event.venue)}<br>Organised by ${esc(event.society)}</p>
    <p>Ticket ID: <strong>${esc(ticketId)}</strong></p>
    <p><a href="${clientUrl()}/my-tickets" style="color:#3478d4">Open My Tickets</a> and show the QR code at the entrance.</p>`),
});

export const resetEmail = ({ name, link }) => ({
  subject: 'Reset your SocietyHub password',
  text: `Hi ${name}, use this link to reset your password (valid for 30 minutes): ${link}. If you did not ask for this, ignore this email.`,
  html: wrap('Reset your password', `
    <p>Hi ${esc(name)}, click the button to choose a new password. The link works for 30 minutes.</p>
    <p><a href="${link}" style="background:#3478d4;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Reset password</a></p>
    <p style="color:#667085;font-size:13px">If you did not ask for this, you can ignore this email.</p>`),
});

export const reminderEmail = ({ name, event }) => ({
  subject: `Reminder: ${event.title} is coming up`,
  text: `Hi ${name}, ${event.title} starts on ${when(event.date)} at ${event.venue}. Bring your QR ticket from ${clientUrl()}/my-tickets`,
  html: wrap('Your event is coming up', `
    <p>Hi ${esc(name)}, <strong>${esc(event.title)}</strong> starts soon.</p>
    <p>${esc(when(event.date))}<br>${esc(event.venue)}</p>
    <p><a href="${clientUrl()}/my-tickets" style="color:#3478d4">Open My Tickets</a> to get your QR code.</p>`),
});