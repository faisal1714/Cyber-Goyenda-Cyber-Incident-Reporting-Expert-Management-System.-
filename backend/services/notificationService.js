const nodemailer = require('nodemailer');
const pool = require('../db/pool');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST) return null;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
  return transporter;
}

const STATUS_TEXT = {
  submitted: 'has been received',
  assigned: 'has been assigned to a cybersecurity expert',
  in_progress: 'is now being worked on by your expert',
  completed: 'has been marked as completed',
};

function buildMessage(incident, status) {
  const text = STATUS_TEXT[status] || `status changed to "${status}"`;
  return {
    subject: `Cyber Goyenda - Incident #${incident.id} update`,
    body: `Hello ${incident.username || 'there'},\n\nYour incident #${incident.id} (${
      incident.type || 'Unknown'
    }) ${text}.\n\nYou can follow the case and chat with your expert from your Cyber Goyenda account.\n\n- Cyber Goyenda Team`,
  };
}

async function recordNotification({ userId, incidentId, channel, deliveryStatus, detail }) {
  try {
    await pool.query(
      `INSERT INTO notifications (user_id, incident_id, channel, delivery_status, detail)
       VALUES (?, ?, ?, ?, ?)`,
      [userId, incidentId, channel, deliveryStatus, detail ? String(detail).slice(0, 250) : null]
    );
  } catch (err) {
    console.error('Could not record notification:', err.message);
  }
}

async function sendEmail(to, subject, body) {
  const t = getTransporter();
  if (!t) {
    console.log(`[notify:email:dev] to=${to} subject="${subject}"`);
    return { status: 'skipped', detail: 'SMTP not configured (dev mode)' };
  }
  await t.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to, subject, text: body });
  return { status: 'sent' };
}

// Generic HTTP SMS gateway: POST { to, message } with a Bearer key.
async function sendSMS(to, body) {
  if (!process.env.SMS_API_URL) {
    console.log(`[notify:sms:dev] to=${to} message="${body.slice(0, 60)}..."`);
    return { status: 'skipped', detail: 'SMS gateway not configured (dev mode)' };
  }
  const res = await fetch(process.env.SMS_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.SMS_API_KEY ? { Authorization: `Bearer ${process.env.SMS_API_KEY}` } : {}),
    },
    body: JSON.stringify({ to, message: body, sender: process.env.SMS_SENDER || 'CyberGoyenda' }),
  });
  if (!res.ok) throw new Error(`SMS gateway responded ${res.status}`);
  return { status: 'sent' };
}

/**
 * Notify the incident owner by email (and SMS if a phone number exists).
 * Never throws: delivery failures are recorded in the notifications table
 * so a broken gateway cannot break the main request.
 */
async function notifyStatusChange(incidentId, status) {
  try {
    const [rows] = await pool.query(
      `SELECT ui.id, ui.type, ui.user_id, u.username, u.email, u.phone
       FROM user_incidents ui JOIN users u ON ui.user_id = u.id
       WHERE ui.id = ?`,
      [incidentId]
    );
    const incident = rows[0];
    if (!incident) return;

    const { subject, body } = buildMessage(incident, status);
    const jobs = [];
    if (incident.email) jobs.push({ channel: 'email', run: () => sendEmail(incident.email, subject, body) });
    if (incident.phone) jobs.push({ channel: 'sms', run: () => sendSMS(incident.phone, body) });

    for (const job of jobs) {
      try {
        const result = await job.run();
        await recordNotification({
          userId: incident.user_id,
          incidentId,
          channel: job.channel,
          deliveryStatus: result.status,
          detail: result.detail,
        });
      } catch (err) {
        await recordNotification({
          userId: incident.user_id,
          incidentId,
          channel: job.channel,
          deliveryStatus: 'failed',
          detail: err.message,
        });
      }
    }
  } catch (err) {
    console.error('notifyStatusChange failed:', err.message);
  }
}

module.exports = { notifyStatusChange, buildMessage };
