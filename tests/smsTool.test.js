const test = require('node:test');
const assert = require('node:assert/strict');
const {
    formatPhoneNumber,
    getPhoneDigits,
    getSmsLink,
    sendSms,
    sendCustomerRegistrationSms,
    sendOrderTrackingSms
} = require('../server/tools/smsTool');

test('formats South African cell numbers to E.164', () => {
    assert.equal(formatPhoneNumber('0724927020'), '+27724927020');
    assert.equal(formatPhoneNumber('072 492 7020'), '+27724927020');
    assert.equal(formatPhoneNumber('+27724927020'), '+27724927020');
    assert.equal(formatPhoneNumber('27724927020'), '+27724927020');
    assert.equal(getPhoneDigits('0724927020'), '27724927020');
});

test('generates click-to-sms link with body', () => {
    const link = getSmsLink('0724927020', 'Your order is ready');
    assert.equal(link, 'sms:+27724927020?body=Your%20order%20is%20ready');
});

test('dispatches SMS to simulated outbox when Twilio is not configured', async () => {
    const result = await sendSms({
        to: '0724927020',
        message: 'Order #EL-1234 has been packed.'
    });

    assert.equal(result.sent, true);
    assert.equal(result.recipient, '+27724927020');
    assert.equal(result.from, '+27724927020');
    assert.ok(result.smsUrl.includes('sms:+27724927020'));
    assert.ok(result.outbox.filename.startsWith('sms-+27724927020'));
});

test('sends registration and order tracking notifications', async () => {
    const regResult = await sendCustomerRegistrationSms({
        name: 'Washington AM',
        phone: '0724927020'
    });
    assert.equal(regResult.sent, true);
    assert.ok(regResult.outbox.record.message.includes('Welcome to ELITE, Washington!'));

    const orderResult = await sendOrderTrackingSms({
        phone: '0724927020',
        orderReference: 'EL-DEMO-99',
        status: 'shipped',
        customerName: 'Washington AM'
    });
    assert.equal(orderResult.sent, true);
    assert.ok(orderResult.outbox.record.message.includes('EL-DEMO-99 status has been updated: SHIPPED'));
});

test('rejects invalid phone number or empty message', async () => {
    await assert.rejects(
        () => sendSms({ to: '123', message: 'Hello' }),
        /Invalid phone number/
    );

    await assert.rejects(
        () => sendSms({ to: '0724927020', message: '   ' }),
        /SMS message content cannot be empty/
    );
});

test('formats recipient for Zanele number', () => {
    assert.equal(formatPhoneNumber('0728066225'), '+27728066225');
    assert.equal(getPhoneDigits('0728066225'), '27728066225');
    assert.equal(getSmsLink('0728066225', 'Hello Zanele'), 'sms:+27728066225?body=Hello%20Zanele');
});
