import nodemailer from "nodemailer";

// Minimal SMTP sender — this app's first and only email-sending need so far (password reset
// OTPs). One provider, no abstraction layer, unlike ../orynticlabs-web's multi-provider email
// module — add one only if a second provider is actually needed.

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;

export function isMailerConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransport() {
  if (transport) return transport;
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) {
    throw new Error("SMTP is not configured (SMTP_HOST / SMTP_USER / SMTP_PASS).");
  }
  const port = Number(process.env.SMTP_PORT ?? 587);
  transport = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    auth: { user, pass },
  });
  return transport;
}

export async function sendMail(to: string, subject: string, text: string, html?: string): Promise<void> {
  const from = process.env.SMTP_FROM?.trim() || `"Restaurant & Café OS" <${process.env.SMTP_USER}>`;
  await getTransport().sendMail({ from, to, subject, text, html });
}
