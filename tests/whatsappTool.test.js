const test = require('node:test');
const assert = require('node:assert/strict');
const {
    formatPhoneNumber,
    getWhatsAppDigits,
    getWhatsAppLink,
    sendWhatsAppMessage
} = require('../server/tools/whatsappTool');

test('formats South African phone numbers correctly', () => {
    assert.equal(formatPhoneNumber('0724927020'), '+27724927020');
    assert.equal(formatPhoneNumber('072 492 7020'), '+27724927020');
    assert.equal(formatPhoneNumber('+27724927020'), '+27724927020');
    assert.equal(getWhatsAppDigits('0724927020'), '27724927020');
});

test('generates direct WhatsApp click-to-chat links', () => {
    const link = getWhatsAppLink('0724927020', 'Hello there');
    assert.equal(link, 'https://wa.me/27724927020?text=Hello%20there');
});

test('dispatches message to simulated outbox when live credentials not present', async () => {
    const result = await sendWhatsAppMessage({
        to: '0724927020',
        message: 'Order ready for dispatch'
    });

    assert.equal(result.sent, true);
    assert.equal(result.recipient, '+27724927020');
    assert.ok(result.whatsappUrl.includes('https://wa.me/27724927020'));
    assert.ok(result.outbox.filename.startsWith('whatsapp-27724927020'));
});

test('rejects empty message or invalid phone number', async () => {
    await assert.rejects(
        () => sendWhatsAppMessage({ to: '123', message: 'Hello' }),
        /Invalid phone number/
    );

    await assert.rejects(
        () => sendWhatsAppMessage({ to: '0724927020', message: '   ' }),
        /WhatsApp message content cannot be empty/
    );
});
