import { config } from '../config.js';

/** Optional email notification for new contact messages. Never blocks or fails the request. */
export async function notifyNewMessage(msg) {
  if (!config.smtp.enabled || !config.smtp.notifyTo) return;
  try {
    const { default: nodemailer } = await import('nodemailer');
    const transport = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: { user: config.smtp.user, pass: config.smtp.pass },
    });
    await transport.sendMail({
      from: config.smtp.from || config.smtp.user,
      to: config.smtp.notifyTo,
      replyTo: msg.email,
      subject: `Portfolio message: ${msg.subject}`.slice(0, 200),
      text: `From: ${msg.name} <${msg.email}>\n\n${msg.message}`,
    });
  } catch (e) {
    console.warn('Contact notification email failed:', e.message); // eslint-disable-line no-console
  }
}
