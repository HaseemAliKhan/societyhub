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

// Never throws: a failed email must not break registration or password reset
export const sendMail = async ({ to, subject, text, html }) => {
  try {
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