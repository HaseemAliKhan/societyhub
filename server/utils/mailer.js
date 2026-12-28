import nodemailer from 'nodemailer';

let transporterPromise;

// Real SMTP if SMTP_HOST is set, otherwise a free Ethereal test inbox (nothing is delivered)
const getTransporter = () => {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      if (process.env.SMTP_HOST) {
        const port = Number(process.env.SMTP_PORT) || 587;
        return nodemailer.createTransport({
          host: process.env.SMTP_HOST, port, secure: port === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });
      }
      const acct = await nodemailer.createTestAccount();
      console.log(`Email: using Ethereal test inbox (${acct.user}). Preview links print below.`);
      return nodemailer.createTransport({
        host: 'smtp.ethereal.email', port: 587, auth: { user: acct.user, pass: acct.pass },
      });
    })();
  }
  return transporterPromise;
};

// Brevo's HTTPS API (port 443), which works on Render's free tier
const sendViaBrevo = async ({ to, subject, text, html }) => {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: 'SocietyHub', email: process.env.MAIL_SENDER_EMAIL },
      to: [{ email: to }], subject, htmlContent: html, textContent: text,
    }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${await res.text()}`);
};

// Never throws: a failed email must not break registration or password reset
export const sendMail = async ({ to, subject, text, html }) => {
  try {
    if (process.env.BREVO_API_KEY) {
      await sendViaBrevo({ to, subject, text, html });
      return true;
    }
    const transporter = await getTransporter();
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM || 'SocietyHub <no-reply@societyhub.local>',
      to, subject, text, html,
    });
    const preview = nodemailer.getTestMessageUrl(info);
    if (preview) console.log(`Email preview (${subject}): ${preview}`);
    return true;
  } catch (err) {
    console.error('Email failed:', err.message);
    return false;
  }
};