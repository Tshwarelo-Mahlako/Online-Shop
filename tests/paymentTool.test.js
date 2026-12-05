const test = require('node:test');
const assert = require('node:assert/strict');
const paymentTool = require('../server/tools/paymentTool');
const payfastTool = require('../server/tools/payfastTool');

const config = {
    isConfigured: true,
    appBaseUrl: 'https://www.eliteshop.com',
    merchantId: 'merchant-id',
    merchantKey: 'merchant-key',
    passphrase: 'passphrase',
    paymentUrl: 'https://sandbox.payfast.co.za/eng/process',
    mode: 'sandbox'
};

test('builds a hosted checkout request for the public shop domain', () => {
    const checkout = paymentTool.createHostedCheckout({
        reference: 'EL-0123456789ABCDEF0123456789ABCDEF',
        name: 'Zanele Mabuza',
        email: 'zanele@example.com',
        phone: '0720000000',
        amountCents: 12345,
        itemCount: 2,
        config
    });

    assert.equal(checkout.paymentUrl, config.paymentUrl);
    assert.equal(checkout.amount, '123.45');
    assert.equal(checkout.fields.name_first, 'Zanele');
    assert.equal(checkout.fields.name_last, 'Mabuza');
    assert.equal(checkout.fields.return_url, 'https://www.eliteshop.com/?payment=return&reference=EL-0123456789ABCDEF0123456789ABCDEF');
    assert.equal(checkout.fields.notify_url, 'https://www.eliteshop.com/api/payfast/itn');
    assert.equal(payfastTool.signatureMatches(checkout.fields, config.passphrase), true);
});

test('rejects invalid checkout amounts and references', () => {
    assert.throws(() => paymentTool.createHostedCheckout({
        reference: 'invalid',
        name: 'Customer',
        email: 'customer@example.com',
        amountCents: 0,
        itemCount: 1,
        config
    }), /payment reference is invalid/);

    assert.throws(() => paymentTool.createHostedCheckout({
        reference: 'EL-0123456789ABCDEF0123456789ABCDEF',
        name: 'Customer',
        email: 'customer@example.com',
        amountCents: 0,
        itemCount: 1,
        config
    }), /payment amount is invalid/);
});
