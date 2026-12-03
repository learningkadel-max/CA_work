import nodemailer from "nodemailer"

// Configure real email delivery by creating server/.env-based environment variables:
//   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM
// Until then, emails are printed to the server console (log mode).
const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env

let transporter = null
if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT || 587) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  })
  console.log("Email: SMTP mode enabled")
} else {
  console.log("Email: LOG mode (set SMTP_* env vars to send real emails)")
}

export async function sendEmail({ to, subject, text, html }) {
  if (!transporter) {
    console.log("----- EMAIL (log mode) -----")
    console.log(`To: ${to}`)
    console.log(`Subject: ${subject}`)
    console.log(text || html)
    console.log("----------------------------")
    return { mode: "log" }
  }
  await transporter.sendMail({
    from: SMTP_FROM || SMTP_USER,
    to,
    subject,
    text,
    html,
  })
  return { mode: "smtp" }
}

export function welcomeEmailHtml({ name, firmName, email, tempPassword, loginUrl }) {
  return `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e5e7eb; border-radius: 8px; padding: 24px;">
    <h2 style="color: #1e3a5f;">Welcome to ${firmName}!</h2>
    <p>Dear ${name},</p>
    <p>Thank you for choosing <strong>${firmName}</strong>. We are delighted to have you on board.</p>
    <p>Your client portal account has been created. You can track the real-time status of your work,
       upload requested documents, and download completed deliverables from the portal:</p>
    <table style="margin: 16px 0; border-collapse: collapse;">
      <tr><td style="padding: 4px 12px 4px 0; color: #6b7280;">Portal:</td><td><a href="${loginUrl}">${loginUrl}</a></td></tr>
      <tr><td style="padding: 4px 12px 4px 0; color: #6b7280;">Login Email:</td><td><strong>${email}</strong></td></tr>
      <tr><td style="padding: 4px 12px 4px 0; color: #6b7280;">Temporary Password:</td><td><strong>${tempPassword}</strong></td></tr>
    </table>
    <p>Please log in and change your password after first sign-in.</p>
    <p>Warm regards,<br/><strong>${firmName}</strong></p>
  </div>`
}
