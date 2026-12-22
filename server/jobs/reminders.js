import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import { sendMail } from '../utils/mailer.js';
import { reminderEmail } from '../utils/emailTemplates.js';

const HOUR = 60 * 60 * 1000;

export const sendDueReminders = async () => {
  const now = new Date();
  const soon = new Date(now.getTime() + 24 * HOUR);

  // Events starting within the next 24 hours that have not been reminded yet
  const due = await Event.find({ status: 'active', reminderSent: false, date: { $gte: now, $lte: soon } });

  for (const event of due) {
    // Claim the event first, so two overlapping runs can never send the same reminder twice
    const claimed = await Event.findOneAndUpdate(
      { _id: event._id, reminderSent: false },
      { reminderSent: true }
    );
    if (!claimed) continue;

    const regs = await Registration.find({ event: event._id, status: 'confirmed' }).populate('user', 'name email active');
    for (const r of regs) {
      if (r.user && r.user.active !== false) {
        await sendMail({ to: r.user.email, ...reminderEmail({ name: r.user.name, event }) });
      }
    }
    console.log(`Reminders sent for "${event.title}" (${regs.length} students)`);
  }
};

export const startReminderJob = () => {
  const run = () => sendDueReminders().catch((err) => console.error('Reminder job failed:', err.message));
  setTimeout(run, 10 * 1000); // shortly after startup
  setInterval(run, HOUR);     // then every hour
};