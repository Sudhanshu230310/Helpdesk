import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.example.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: process.env.SMTP_USER
    ? {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      }
    : undefined,
});

export async function sendOtpEmail({ to, name, code, ticketId }) {
  const subject = `IIT Ropar Helpdesk Ticket #${ticketId} - OTP Verification`;
  const text = `Dear ${name},

Your ticket (#${ticketId}) has been marked as completed by the helpdesk.

Please use the following OTP to confirm that the work has been completed to your satisfaction:

OTP: ${code}

This OTP is valid for 15 minutes.

Regards,
IIT Ropar Helpdesk
`;

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.log('OTP email (mock):', { to, subject, text });
    return;
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
  });
}

