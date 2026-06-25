import nodemailer from 'nodemailer';

export function createTransporter() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  });
}

export function getSystemMailOptions() {
  return { from: getSystemFromAddress() };
}

export function getSystemFromAddress(): string {
  const name = process.env.EMAIL_FROM_NAME || 'School Management';
  const address = process.env.EMAIL_FROM_ADDRESS || 'noreply@schoolmanagement.com';
  return `"${name}" <${address}>`;
}
