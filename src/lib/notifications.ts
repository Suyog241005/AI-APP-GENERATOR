import { Resend } from "resend";

/**
 * sendEmail — sends a transactional email via Resend.
 * Safe to call when RESEND_API_KEY is absent — logs a warning and returns.
 * The Resend client is instantiated lazily to avoid build-time errors.
 */
export async function sendEmail(
  to: string,
  subject: string,
  htmlBody: string,
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.warn(
      "[notifications] RESEND_API_KEY not set — skipping email to",
      to,
    );
    return;
  }

  // Lazy instantiation — avoids "Missing API key" crash at module evaluation time
  const resend = new Resend(apiKey);
  const from = process.env.NOTIFY_FROM_EMAIL ?? "noreply@yourdomain.com";

  const { error } = await resend.emails.send({
    from,
    to,
    subject,
    html: htmlBody,
  });

  if (error) {
    throw new Error(`Resend error: ${error.message}`);
  }
}
