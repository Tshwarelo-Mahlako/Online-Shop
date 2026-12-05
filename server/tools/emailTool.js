// emailTool.js - Customer Email Service and Tool for ELITE Online Shop
require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');
const nodemailer = require('nodemailer');

const root = __dirname;
const outboxDir = path.join(root, 'data', 'email-outbox');

// Ensure outbox directory exists for preview/saved emails
try {
    fs.mkdirSync(outboxDir, { recursive: true });
} catch {
    // directory already exists or created
}

/**
 * Escape HTML special characters for safe injection into email templates
 */
function escapeHtml(value) {
    if (!value) return '';
    return String(value).replace(/[&"'<>]/g, character => ({
        '&': '&amp;',
        '"': '&quot;',
        "'": '&#39;',
        '<': '&lt;',
        '>': '&gt;'
    })[character]);
}

/**
 * Get current SMTP configuration from environment
 */
function getEmailConfig() {
    const user = process.env.SMTP_USER?.trim() || process.env.OUTLOOK_EMAIL?.trim() || process.env.EMAIL_USER?.trim() || '';
    const pass = process.env.SMTP_PASS?.trim() || process.env.OUTLOOK_APP_PASSWORD?.trim() || process.env.EMAIL_PASS?.trim() || '';

    let defaultHost = 'smtp-mail.outlook.com';
    let defaultPort = 587;
    let defaultSecure = false;

    if (user.endsWith('@gmail.com') || process.env.EMAIL_SERVICE === 'gmail') {
        defaultHost = 'smtp.gmail.com';
        defaultPort = 465;
        defaultSecure = true;
    }

    const host = process.env.SMTP_HOST?.trim() || defaultHost;
    const port = Number(process.env.SMTP_PORT || defaultPort);
    const secure = process.env.SMTP_SECURE !== undefined ? process.env.SMTP_SECURE === 'true' : (port === 465 || defaultSecure);
    const isConfigured = Boolean(user && pass);

    return {
        user,
        pass,
        host,
        port,
        secure,
        isConfigured
    };
}

/**
 * Create a configured Nodemailer transporter
 */
function createTransporter() {
    const config = getEmailConfig();

    if (!config.isConfigured) {
        return null;
    }

    if (config.user.endsWith('@gmail.com') || process.env.EMAIL_SERVICE === 'gmail') {
        return nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: config.user,
                pass: config.pass
            }
        });
    }

    return nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        requireTLS: !config.secure,
        auth: {
            user: config.user,
            pass: config.pass
        },
        tls: {
            rejectUnauthorized: false
        }
    });
}

/**
 * Generate responsive and branded HTML email for customer registration
 */
function generateRegistrationEmailHtml({ name, email, phone, dateOfBirth, shopUrl, accountUrl }) {
    const safeName = escapeHtml(name || 'Customer');
    const safeEmail = escapeHtml(email || '');
    const safePhone = escapeHtml(phone || 'Not provided');
    const safeDob = escapeHtml(dateOfBirth || 'Not specified');
    const safeShopUrl = escapeHtml(shopUrl);
    const safeAccountUrl = escapeHtml(accountUrl);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to ELITE</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f4f4f0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1a1a1a;
      line-height: 1.6;
    }
    .wrapper {
      width: 100%;
      background-color: #f4f4f0;
      padding: 40px 15px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
    }
    .header {
      background-color: #111827;
      color: #ffffff;
      padding: 36px 30px;
      text-align: center;
    }
    .logo {
      font-size: 28px;
      font-weight: 800;
      letter-spacing: 3px;
      color: #ffffff;
      text-decoration: none;
      display: inline-block;
    }
    .logo span {
      color: #d97706;
    }
    .tagline {
      margin: 8px 0 0 0;
      font-size: 13px;
      letter-spacing: 1px;
      color: #9ca3af;
      text-transform: uppercase;
    }
    .content {
      padding: 36px 32px 28px 32px;
    }
    h1 {
      font-size: 24px;
      font-weight: 700;
      color: #111827;
      margin: 0 0 16px 0;
    }
    p {
      font-size: 15px;
      color: #4b5563;
      margin: 0 0 16px 0;
    }
    .account-card {
      background-color: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 20px 24px;
      margin: 24px 0;
    }
    .account-card-title {
      font-size: 13px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #6b7280;
      margin-bottom: 12px;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 6px 0;
      border-bottom: 1px dashed #e5e7eb;
      font-size: 14px;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .info-label {
      color: #6b7280;
      font-weight: 500;
    }
    .info-value {
      color: #111827;
      font-weight: 600;
    }
    .cta-container {
      text-align: center;
      margin: 32px 0;
    }
    .cta-button {
      background-color: #111827;
      color: #ffffff !important;
      font-size: 15px;
      font-weight: 600;
      text-decoration: none;
      padding: 14px 32px;
      border-radius: 8px;
      display: inline-block;
      transition: background-color 0.2s ease;
    }
    .cta-button:hover {
      background-color: #1f2937;
    }
    .features-grid {
      border-top: 1px solid #e5e7eb;
      padding-top: 24px;
      margin-top: 28px;
    }
    .feature-item {
      padding: 8px 0;
      font-size: 14px;
      color: #4b5563;
    }
    .feature-item strong {
      color: #111827;
    }
    .security-notice {
      background-color: #fef3c7;
      border-left: 4px solid #d97706;
      padding: 12px 16px;
      border-radius: 4px;
      font-size: 13px;
      color: #92400e;
      margin: 24px 0 0 0;
    }
    .footer {
      background-color: #f9fafb;
      border-top: 1px solid #e5e7eb;
      padding: 24px 30px;
      text-align: center;
      font-size: 12px;
      color: #9ca3af;
    }
    .footer a {
      color: #6b7280;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <a href="${safeShopUrl}" class="logo">ELITE<span>.</span></a>
        <p class="tagline">Thoughtful Finds for Wherever You Call Home</p>
      </div>
      
      <div class="content">
        <h1>Welcome, ${safeName}!</h1>
        <p>Thank you for registering an account with <strong>ELITE</strong>. We're thrilled to have you as part of our community.</p>
        <p>Your account is now fully active. You can browse our curated collections, place orders, and follow your parcel tracking in real time.</p>
        
        <div class="account-card">
          <div class="account-card-title">Registered Account Details</div>
          <table width="100%" cellpadding="6" cellspacing="0" style="font-size: 14px;">
            <tr>
              <td style="color: #6b7280; width: 40%;"><strong>Full Name:</strong></td>
              <td style="color: #111827;">${safeName}</td>
            </tr>
            <tr>
              <td style="color: #6b7280;"><strong>Email Address:</strong></td>
              <td style="color: #111827;">${safeEmail}</td>
            </tr>
            <tr>
              <td style="color: #6b7280;"><strong>Phone Number:</strong></td>
              <td style="color: #111827;">${safePhone}</td>
            </tr>
            <tr>
              <td style="color: #6b7280;"><strong>Date of Birth:</strong></td>
              <td style="color: #111827;">${safeDob}</td>
            </tr>
          </table>
        </div>

        <div class="cta-container">
          <a href="${safeAccountUrl}" class="cta-button" target="_blank">Access Your Account &amp; Shop &rarr;</a>
        </div>

        <div class="features-grid">
          <div class="feature-item">&bull; <strong>Seamless Checkout:</strong> Fast and protected checkout with your saved information.</div>
          <div class="feature-item">&bull; <strong>Parcel Tracking:</strong> Track and view shipping stages from dispatch to your door.</div>
          <div class="feature-item">&bull; <strong>Order History:</strong> Access all past and active invoices anytime.</div>
        </div>

        <div class="security-notice">
          <strong>Security Note:</strong> ELITE will never ask for your account password via email or SMS. Keep your login credentials secure.
        </div>
      </div>

      <div class="footer">
        <p>&copy; ${new Date().getFullYear()} ELITE Shop. All rights reserved.</p>
        <p>You received this email because an account was registered with <strong>${safeEmail}</strong>.</p>
        <p><a href="${safeShopUrl}">Visit Store</a> &bull; <a href="${safeAccountUrl}">Customer Portal</a></p>
      </div>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Generate plaintext email body for customer registration
 */
function generateRegistrationEmailText({ name, email, phone, shopUrl, accountUrl }) {
    return `Hello ${name},\n\n` +
        `Welcome to ELITE! Your customer account has been created successfully.\n\n` +
        `Account Details:\n` +
        `- Full Name: ${name}\n` +
        `- Registered Email: ${email}\n` +
        `- Phone Number: ${phone || 'N/A'}\n\n` +
        `You can now sign in to browse products, complete orders, and track your parcels.\n\n` +
        `Visit your account here:\n${accountUrl}\n\n` +
        `Or visit our shop:\n${shopUrl}\n\n` +
        `Security Notice: For your security, ELITE will never ask you to share your password via email.\n\n` +
        `Warm regards,\nThe ELITE Team\nhttps://eliteshop.com`;
}

function generatePasswordResetEmailHtml({ name, email, resetUrl, shopUrl }) {
    const safeName = escapeHtml(name || 'Customer');
    const safeEmail = escapeHtml(email || '');
    const safeResetUrl = escapeHtml(resetUrl);
    const safeShopUrl = escapeHtml(shopUrl);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your Password — ELITE</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f4f4f0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1a1a1a;
      line-height: 1.6;
    }
    .wrapper {
      width: 100%;
      background-color: #f4f4f0;
      padding: 40px 15px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
    }
    .header {
      background-color: #111827;
      color: #ffffff;
      padding: 36px 30px;
      text-align: center;
    }
    .logo {
      font-size: 28px;
      font-weight: 800;
      letter-spacing: 3px;
      color: #ffffff;
      text-decoration: none;
      display: inline-block;
    }
    .logo span {
      color: #d97706;
    }
    .tagline {
      margin: 8px 0 0 0;
      font-size: 13px;
      letter-spacing: 1px;
      color: #9ca3af;
      text-transform: uppercase;
    }
    .content {
      padding: 36px 32px 28px 32px;
    }
    h1 {
      font-size: 22px;
      font-weight: 700;
      color: #111827;
      margin: 0 0 16px 0;
    }
    p {
      font-size: 15px;
      color: #4b5563;
      margin: 0 0 16px 0;
    }
    .cta-container {
      text-align: center;
      margin: 32px 0;
    }
    .cta-button {
      background-color: #111827;
      color: #ffffff !important;
      font-size: 15px;
      font-weight: 600;
      text-decoration: none;
      padding: 14px 32px;
      border-radius: 8px;
      display: inline-block;
    }
    .cta-button:hover {
      background-color: #1f2937;
    }
    .token-box {
      background-color: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 14px 18px;
      font-size: 13px;
      color: #6b7280;
      word-break: break-all;
      margin: 20px 0;
    }
    .security-notice {
      background-color: #fef3c7;
      border-left: 4px solid #d97706;
      padding: 12px 16px;
      border-radius: 4px;
      font-size: 13px;
      color: #92400e;
      margin: 24px 0 0 0;
    }
    .footer {
      background-color: #f9fafb;
      border-top: 1px solid #e5e7eb;
      padding: 24px 30px;
      text-align: center;
      font-size: 12px;
      color: #9ca3af;
    }
    .footer a {
      color: #6b7280;
      text-decoration: underline;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <a href="${safeShopUrl}" class="logo">ELITE<span>.</span></a>
        <p class="tagline">Thoughtful Finds for Wherever You Call Home</p>
      </div>
      <div class="content">
        <h1>Password Reset Request</h1>
        <p>Hello ${safeName},</p>
        <p>We received a request to reset the password for your ELITE account (<strong>${safeEmail}</strong>).</p>
        <p>Click the button below to choose a new password. For your security, this recovery link will expire in <strong>30 minutes</strong>:</p>
        <div class="cta-container">
          <a href="${safeResetUrl}" class="cta-button" target="_blank">Reset My Password &rarr;</a>
        </div>
        <div class="token-box">
          If the button above does not work, copy and paste this link into your browser:<br>
          <a href="${safeResetUrl}" style="color: #2563eb;">${safeResetUrl}</a>
        </div>
        <div class="security-notice">
          <strong>Security Note:</strong> If you did not make this request, you can safely ignore this email. Your password will not change unless you create a new one using this link.
        </div>
      </div>
      <div class="footer">
        <p>&copy; ${new Date().getFullYear()} ELITE Shop. All rights reserved.</p>
        <p><a href="${safeShopUrl}">Visit Store</a> &bull; <a href="${safeShopUrl}#shop">Collections</a></p>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function generatePasswordResetEmailText({ name, email, resetUrl, shopUrl }) {
    return `Hello ${name},\n\n` +
        `We received a request to reset the password for your ELITE account (${email}).\n\n` +
        `Use this link within 30 minutes to reset your password:\n${resetUrl}\n\n` +
        `If you did not request this, you can safely ignore this email.\n\n` +
        `Warm regards,\nThe ELITE Team\nhttps://eliteshop.com`;
}

/**
 * Save an email preview to the local outbox directory
 */
function saveEmailToOutbox(to, subject, htmlContent, reason = 'SMTP fallback', prefix = 'email') {
    try {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const sanitizedTo = to.replace(/[^a-zA-Z0-9@_-]/g, '_');
        const filename = `${prefix}-${sanitizedTo}-${timestamp}.html`;
        const filePath = path.join(outboxDir, filename);

        const banner = `<!-- EMAIL PREVIEW (Saved: ${new Date().toLocaleString()}, Reason: ${reason}, To: ${to}) -->\n`;
        fs.writeFileSync(filePath, banner + htmlContent, 'utf8');

        return {
            filename,
            filePath,
            previewUrl: `/data/email-outbox/${filename}`
        };
    } catch (err) {
        console.error('Could not save email preview to outbox:', err.message);
        return null;
    }
}

/**
 * Send password reset email
 */
async function sendPasswordResetEmail({ name, email, resetUrl, baseUrl }) {
    const config = getEmailConfig();
    const effectiveBaseUrl = baseUrl || process.env.APP_BASE_URL || `http://127.0.0.1:${process.env.PORT || 3000}`;
    const shopUrl = new URL('/', effectiveBaseUrl).href;

    const htmlContent = generatePasswordResetEmailHtml({
        name,
        email,
        resetUrl,
        shopUrl
    });

    const textContent = generatePasswordResetEmailText({
        name,
        email,
        resetUrl,
        shopUrl
    });

    const subject = 'Reset your ELITE password';
    const sender = config.user;

    if (!config.isConfigured) {
        console.warn(`[emailTool] SMTP not configured. Saving password reset email for ${email} to outbox.`);
        const saved = saveEmailToOutbox(email, subject, htmlContent, 'SMTP credentials missing', 'reset');
        return {
            sent: false,
            fallback: true,
            outbox: saved,
            error: 'Email server is not configured in .env. Email saved to outbox.'
        };
    }

    const transporter = createTransporter();
    try {
        const info = await transporter.sendMail({
            from: { name: 'ELITE Shop', address: sender },
            to: email,
            subject,
            text: textContent,
            html: htmlContent
        });

        console.log(`[emailTool] Password reset email successfully delivered to ${email} (messageId: ${info.messageId})`);
        return {
            sent: true,
            fallback: false,
            messageId: info.messageId
        };
    } catch (error) {
        console.error(`[emailTool] Password reset email delivery to ${email} failed: ${error.code || ''} ${error.message}`);
        const saved = saveEmailToOutbox(email, subject, htmlContent, `SMTP failed: ${error.message}`, 'reset');
        return {
            sent: false,
            fallback: true,
            outbox: saved,
            error: error.message,
            errorCode: error.code
        };
    }
}

/**
 * Send the registration welcome message to a newly registered customer
 */
async function sendCustomerRegistrationEmail({ name, email, phone, dateOfBirth, baseUrl }) {
    const config = getEmailConfig();
    const effectiveBaseUrl = baseUrl || process.env.APP_BASE_URL || `http://127.0.0.1:${process.env.PORT || 3000}`;
    const shopUrl = new URL('/', effectiveBaseUrl).href;
    const accountUrl = new URL('/customer.html#account', effectiveBaseUrl).href;

    const htmlContent = generateRegistrationEmailHtml({
        name,
        email,
        phone,
        dateOfBirth,
        shopUrl,
        accountUrl
    });

    const textContent = generateRegistrationEmailText({
        name,
        email,
        phone,
        shopUrl,
        accountUrl
    });

    const subject = `Welcome to ELITE, ${name} — your account is ready`;
    const sender = config.user;

    // 1. If SMTP is not configured at all:
    if (!config.isConfigured) {
        console.warn(`[emailTool] SMTP credentials missing in .env. Saving registration email for ${email} to outbox.`);
        const saved = saveEmailToOutbox(email, subject, htmlContent, 'SMTP credentials missing');
        return {
            sent: false,
            fallback: true,
            outbox: saved,
            error: 'Email server is not configured in .env. Email saved to local preview outbox.'
        };
    }

    // 2. Attempt SMTP delivery:
    const transporter = createTransporter();
    try {
        const info = await transporter.sendMail({
            from: { name: 'ELITE Shop', address: sender },
            to: email,
            subject,
            text: textContent,
            html: htmlContent
        });

        console.log(`[emailTool] Registration email successfully delivered to ${email} (messageId: ${info.messageId})`);
        return {
            sent: true,
            fallback: false,
            messageId: info.messageId
        };
    } catch (error) {
        console.error(`[emailTool] SMTP delivery to ${email} failed: ${error.code || ''} ${error.message}`);
        
        // Save to local preview outbox as a resilient fallback
        const saved = saveEmailToOutbox(email, subject, htmlContent, `SMTP failed: ${error.message}`);

        return {
            sent: false,
            fallback: true,
            outbox: saved,
            error: error.message,
            errorCode: error.code
        };
    }
}

function generateInvoiceHtml(order) {
    const safeImage = image => {
        if (typeof image !== 'string') return '';
        if (image.length <= 1_250_000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(image)) {
            return image;
        }
        if (/^https:\/\/images\.unsplash\.com\/[A-Za-z0-9/?=&._%-]+$/i.test(image)) {
            return image;
        }
        return '';
    };
    const amount = value => Number.isFinite(Number(value))
        ? `R${Number(value).toFixed(2)}`
        : 'R0.00';
    const rows = order.items.map(item => {
        const image = safeImage(item.image);
        const imageMarkup = image
            ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(item.name)}" width="64" height="64" style="width:64px;height:64px;object-fit:cover">`
            : '<span style="display:inline-block;width:64px;height:64px;background:#eee;text-align:center">Photo unavailable</span>';
        const options = [item.size, item.color].filter(Boolean).map(escapeHtml).join(' · ');
        return `<tr><td style="padding:10px;border-bottom:1px solid #ddd">${imageMarkup}</td><td style="padding:10px;border-bottom:1px solid #ddd"><strong>${escapeHtml(item.name)}</strong><br>${options ? `${options}<br>` : ''}Quantity: ${Number(item.quantity)}<br>${amount(item.price)} each incl. VAT</td><td style="padding:10px;text-align:right;border-bottom:1px solid #ddd">${amount(Number(item.price) * Number(item.quantity))}</td></tr>`;
    }).join('');
    const itemsTotal = order.items.reduce((total, item) =>
        total + Number(item.price) * Number(item.quantity), 0);
    const shipping = Number(order.shippingFee) === 0
        ? '<strong style="color:#27834c">Free</strong>'
        : `<strong>${amount(order.shippingFee)}</strong>`;
    const payment = order.paymentMode === 'demo'
        ? 'Demo payment — no money charged'
        : 'Paid via PayFast';
    const note = order.paymentMode === 'demo'
        ? 'This demo invoice is for testing only and is not proof of a real payment.'
        : 'Payment confirmed by PayFast.';
    const createdAt = order.createdAt && !Number.isNaN(Date.parse(order.createdAt))
        ? new Date(order.createdAt).toLocaleString('en-ZA')
        : 'Date unavailable';

    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ELITE Tax Invoice ${escapeHtml(order.reference)}</title></head><body style="margin:0;padding:24px;background:#f4f3ef;color:#252a25;font:14px Arial,sans-serif"><main style="max-width:760px;margin:auto;padding:30px;background:#fff"><header style="display:flex;justify-content:space-between;border-bottom:1px solid #ddd;padding-bottom:20px"><div><p style="color:#35694d;font-weight:bold;letter-spacing:.12em">ELITE SHOP</p><h1>Tax Invoice</h1></div><div><p>Invoice number<br><strong>${escapeHtml(order.reference)}</strong></p><p>${escapeHtml(createdAt)}</p></div></header><section style="display:flex;justify-content:space-between;gap:20px;padding:20px 0;border-bottom:1px solid #ddd"><div><strong>Billed to</strong><p>${escapeHtml(order.customerName)}</p><p>${escapeHtml(order.email)}</p><p>${escapeHtml(order.deliveryAddress)}</p></div><div><strong>Payment</strong><p>${escapeHtml(payment)}</p><p>Requested delivery: ${escapeHtml(order.deliveryDate)}</p></div></section><table style="width:100%;border-collapse:collapse"><tbody>${rows}</tbody></table><section style="width:320px;max-width:100%;margin:20px 0 0 auto"><p>Items subtotal <strong style="float:right">${amount(order.subtotal)}</strong></p><p>Tax (15% of items) <strong style="float:right">${amount(order.tax)}</strong></p><p>Items Total (incl. VAT) <strong style="float:right">${amount(itemsTotal)}</strong></p><p>Shipping <span style="float:right">${shipping}</span></p><p style="border-top:1px solid #ddd;padding-top:12px;font-size:17px"><strong>Total</strong><strong style="float:right">${amount(order.total)}</strong></p></section><p style="margin-top:28px;color:#727871;font-size:12px">${escapeHtml(note)} The selected delivery date is a request and must be confirmed by the shop.</p></main></body></html>`;
}

async function sendOrderConfirmationEmail({
    name,
    email,
    reference,
    deliveryDate,
    items,
    subtotal,
    tax = 0,
    shippingFee = 0,
    paid = false,
    paymentMode = 'payfast',
    invoiceHtml = ''
}) {
    const config = getEmailConfig();
    const safeName = escapeHtml(name || 'there');
    const safeReference = escapeHtml(reference);
    const deliveryDateText = new Date(`${deliveryDate}T12:00:00Z`).toLocaleDateString('en-ZA', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC'
    });
    const itemLines = items.map(item =>
        `${item.quantity} × ${item.name} — R${(item.price * item.quantity).toFixed(2)} (incl. VAT)`
    );
    const itemHtml = items.map(item =>
        `<li>${item.quantity} × ${escapeHtml(item.name)} — R${(item.price * item.quantity).toFixed(2)} (incl. VAT)</li>`
    ).join('');
    const total = subtotal + tax + shippingFee;
    const isDemo = paymentMode === 'demo';
    const subject = isDemo
        ? `Demo purchase confirmation — ${reference}`
        : `${paid ? 'Payment received' : 'Order confirmation'} — ${reference}`;
    const textContent =
        `Hello ${name || 'there'},\n\n` +
        `${isDemo
            ? `Your demo checkout for ELITE order ${reference} is complete. No payment was taken.\n\n`
            : paid
                ? `We received your payment for ELITE order ${reference}.\n\n`
                : `We received your ELITE order request ${reference}.\n\n`}` +
        `Items:\n${itemLines.join('\n')}\n\n` +
        `Items subtotal: R${subtotal.toFixed(2)}\n` +
        `Tax (15% of items): R${tax.toFixed(2)}\n` +
        `Items total (incl. VAT): R${(subtotal + tax).toFixed(2)}\n` +
        `Shipping: R${shippingFee.toFixed(2)}\n` +
        `Total: R${total.toFixed(2)}\n` +
        `Requested delivery date: ${deliveryDateText}\n\n` +
        `${isDemo
            ? 'This is a demo order only; no real payment was taken. The requested delivery date is not booked or confirmed, and shipping arrangements must be confirmed by the shop.\n\n'
            : paid
                ? 'Your payment has been confirmed by PayFast. The requested delivery date is not booked or confirmed; shipping and delivery arrangements must be confirmed by the shop.\n\n'
                : 'No payment was taken. Your requested delivery date is not booked or confirmed, and shipping arrangements must be confirmed by the shop.\n\n'}` +
        `${invoiceHtml ? 'Your invoice is attached to this email.\n\n' : ''}` +
        'The ELITE team';
    const htmlContent =
        `<p>Hello ${safeName},</p>` +
        `<p>${isDemo
            ? 'Your demo checkout for ELITE order'
            : paid
                ? 'We received your payment for ELITE order'
                : 'We received your ELITE order request'} <strong>${safeReference}</strong>${isDemo ? '. No payment was taken.' : '.'}</p>` +
        `<p><strong>Items:</strong></p><ul>${itemHtml}</ul>` +
        `<p><strong>Items subtotal:</strong> R${subtotal.toFixed(2)}<br>` +
        `<strong>Tax (15% of items):</strong> R${tax.toFixed(2)}<br>` +
        `<strong>Items total (incl. VAT):</strong> R${(subtotal + tax).toFixed(2)}<br>` +
        `<strong>Shipping:</strong> R${shippingFee.toFixed(2)}<br>` +
        `<strong>Total:</strong> R${total.toFixed(2)}<br>` +
        `<strong>Requested delivery date:</strong> ${escapeHtml(deliveryDateText)}</p>` +
        `${isDemo
            ? '<p>This is a demo order only; no real payment was taken. The requested delivery date is not booked or confirmed, and shipping arrangements must be confirmed by the shop.</p>'
            : paid
                ? '<p>Your payment has been confirmed by PayFast. The requested delivery date is not booked or confirmed; shipping and delivery arrangements must be confirmed by the shop.</p>'
                : '<p>No payment was taken. Your requested delivery date is not booked or confirmed, and shipping arrangements must be confirmed by the shop.</p>'}` +
        `${invoiceHtml ? '<p>Your invoice is attached to this email.</p>' : ''}` +
        '<p>The ELITE team</p>';
    const attachments = invoiceHtml
        ? [{
            filename: `ELITE-invoice-${reference}.html`,
            content: invoiceHtml,
            contentType: 'text/html; charset=utf-8'
        }]
        : [];
    const previewHtml = invoiceHtml
        ? `${htmlContent}<hr><h2>Invoice attachment preview</h2>${invoiceHtml}`
        : htmlContent;

    if (!config.isConfigured) {
        const saved = saveEmailToOutbox(email, subject, previewHtml, 'SMTP credentials missing', 'order');
        return {
            sent: false,
            fallback: true,
            outbox: saved,
            error: 'Email server is not configured. The order confirmation was saved to the email outbox.'
        };
    }

    try {
        const info = await createTransporter().sendMail({
            from: { name: 'ELITE Shop', address: config.user },
            to: email,
            subject,
            text: textContent,
            html: htmlContent,
            attachments
        });
        console.log(`[emailTool] Order confirmation sent to ${email} (messageId: ${info.messageId})`);
        return { sent: true, fallback: false, messageId: info.messageId };
    } catch (error) {
        console.error(`[emailTool] Order confirmation delivery to ${email} failed: ${error.code || ''} ${error.message}`);
        const saved = saveEmailToOutbox(email, subject, previewHtml, `SMTP failed: ${error.message}`, 'order');
        return {
            sent: false,
            fallback: true,
            outbox: saved,
            error: error.message,
            errorCode: error.code
        };
    }
}

/**
 * Verify SMTP connection and return diagnostics
 */
async function verifyConnection() {
    const config = getEmailConfig();
    if (!config.isConfigured) {
        return {
            ok: false,
            configured: false,
            message: 'Email credentials are missing in .env. Set OUTLOOK_EMAIL and OUTLOOK_APP_PASSWORD.'
        };
    }

    const transporter = createTransporter();
    try {
        await transporter.verify();
        return {
            ok: true,
            configured: true,
            message: `SMTP connection successfully verified with ${config.host} for ${config.user}`
        };
    } catch (error) {
        let hint = '';
        if (error.code === 'EAUTH' || /535/.test(error.message)) {
            hint = 'Authentication failed. If using Outlook, Microsoft requires a generated App Password with 2FA enabled, not your normal account password. If using Gmail, use a 16-character Google App Password.';
        } else if (error.code === 'ESOCKET' || error.code === 'ETIMEDOUT') {
            hint = `Connection timed out to ${config.host}:${config.port}. Check firewall or port settings.`;
        }

        return {
            ok: false,
            configured: true,
            error: error.message,
            errorCode: error.code,
            hint
        };
    }
}

module.exports = {
    getEmailConfig,
    createTransporter,
    generateRegistrationEmailHtml,
    generateRegistrationEmailText,
    sendCustomerRegistrationEmail,
    generateInvoiceHtml,
    sendOrderConfirmationEmail,
    generatePasswordResetEmailHtml,
    generatePasswordResetEmailText,
    sendPasswordResetEmail,
    saveEmailToOutbox,
    verifyConnection
};
