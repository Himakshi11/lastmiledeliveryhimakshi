const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
  return transporter;
}


async function sendStatusEmail({ toEmail, customerName, orderId, status, extra = '' }) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('Email not configured — skipping notification. Set EMAIL_USER / EMAIL_PASS in .env');
    return;
  }
  try {
    const mailer = getTransporter();
    await mailer.sendMail({
      from: `"Last-Mile Delivery" <${process.env.EMAIL_USER}>`,
      to: toEmail,
      subject: `Order ${orderId} update: ${status}`,
      text: `Hi ${customerName},\n\nYour order ${orderId} status is now: ${status}.\n${extra}\n\nThanks,\nDelivery Team`,
    });
  } catch (err) {
    console.error('Failed to send status email:', err.message);
  }
}

module.exports = { sendStatusEmail };