const assert = require('node:assert/strict');
const { after, test } = require('node:test');
const nodemailer = require('nodemailer');

const originalCreateTransport = nodemailer.createTransport;
const previousEnvironment = {
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_SECURE: process.env.SMTP_SECURE
};
let capturedMessage;

process.env.SMTP_USER = 'shop@example.test';
process.env.SMTP_PASS = 'test-password';
process.env.SMTP_HOST = 'smtp.example.test';
process.env.SMTP_PORT = '587';
process.env.SMTP_SECURE = 'false';
nodemailer.createTransport = () => ({
    sendMail: async message => {
        capturedMessage = message;
        return { messageId: 'demo-email-test' };
    }
});

const emailTool = require('../server/tools/emailTool');

after(() => {
    nodemailer.createTransport = originalCreateTransport;
    for (const [key, value] of Object.entries(previousEnvironment)) {
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
    }
});

test('demo purchase email includes the image-bearing invoice attachment', async () => {
    const image = 'data:image/jpeg;base64,/9j/2Q==';
    const order = {
        reference: 'EL-123',
        customerName: 'Demo Customer',
        email: 'customer@example.test',
        deliveryAddress: '1 Demo Street, Cape Town',
        deliveryDate: '2026-10-29',
        createdAt: '2026-10-23T00:00:00.000Z',
        paymentMode: 'demo',
        items: [{
            name: 'Soft Form Throw',
            quantity: 1,
            price: 64,
            size: 'L',
            color: 'White',
            image
        }],
        subtotal: 54.4,
        tax: 9.6,
        shippingFee: 50,
        total: 114
    };
    const invoiceHtml = emailTool.generateInvoiceHtml(order);
    assert.match(invoiceHtml, /data:image\/jpeg;base64,/);
    assert.match(invoiceHtml, /Demo payment — no money charged/);

    const result = await emailTool.sendOrderConfirmationEmail({
        name: order.customerName,
        email: order.email,
        reference: order.reference,
        deliveryDate: order.deliveryDate,
        items: order.items,
        subtotal: order.subtotal,
        tax: order.tax,
        shippingFee: order.shippingFee,
        paid: true,
        paymentMode: 'demo',
        invoiceHtml
    });

    assert.equal(result.sent, true);
    assert.equal(capturedMessage.to, order.email);
    assert.match(capturedMessage.subject, /Demo purchase confirmation/);
    assert.match(capturedMessage.text, /No payment was taken/);
    assert.match(capturedMessage.text, /invoice is attached/i);
    assert.equal(capturedMessage.attachments.length, 1);
    assert.equal(capturedMessage.attachments[0].filename, 'ELITE-invoice-EL-123.html');
    assert.match(capturedMessage.attachments[0].content, /data:image\/jpeg;base64,/);
});
