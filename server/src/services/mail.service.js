// Sends emails with Nodemailer (Chapter 4.2.2).
// When SMTP_HOST is empty (development), nothing is sent: the email is
// printed in the server console instead, so the system still works offline.
const nodemailer = require('nodemailer');
const env = require('../config/env');

const isConfigured = Boolean(env.mail.host);

const transporter = isConfigured
  ? nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.port === 465,
      auth: env.mail.user ? { user: env.mail.user, pass: env.mail.pass } : undefined,
    })
  : null;

async function sendMail({ to, subject, text }) {
  if (!isConfigured) {
    if (env.nodeEnv === 'test') return { sent: false }; // keep the test output clean
    console.log(
      ['', '----- EMAIL (not sent: SMTP_HOST is empty) -----', `To: ${to}`, `Subject: ${subject}`, '', text, '-----------------------------------------------', ''].join('\n')
    );
    return { sent: false };
  }
  await transporter.sendMail({ from: env.mail.from, to, subject, text });
  return { sent: true };
}

function loginHint(user) {
  return `Login: ${env.clientUrl}/login\nEmail: ${user.email}`;
}

function sendAccountCreated(user, tempPassword) {
  return sendMail({
    to: user.email,
    subject: 'Your TSDPMS account',
    text: [
      `Dear ${user.full_name},`,
      '',
      'An account has been created for you in the TARUMT Student Discipline and Penalty Management System (TSDPMS).',
      '',
      loginHint(user),
      `Temporary password: ${tempPassword}`,
      '',
      'Please keep this password private.',
    ].join('\n'),
  });
}

function sendPasswordReset(user, tempPassword) {
  return sendMail({
    to: user.email,
    subject: 'Your TSDPMS password has been reset',
    text: [
      `Dear ${user.full_name},`,
      '',
      'The administrator has reset your TSDPMS password.',
      '',
      loginHint(user),
      `New temporary password: ${tempPassword}`,
      '',
      'If you did not ask for this, please contact the administrator.',
    ].join('\n'),
  });
}

module.exports = { isConfigured, sendMail, sendAccountCreated, sendPasswordReset };
