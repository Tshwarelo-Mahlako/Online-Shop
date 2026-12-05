const payfastTool = require('./payfastTool');

function createHostedCheckout({
    reference,
    name,
    email,
    phone,
    amountCents,
    itemCount,
    config = payfastTool.getPayFastConfig()
}) {
    if (!config.isConfigured) {
        throw new Error('PayFast is not configured. Set real merchant credentials and a public APP_BASE_URL.');
    }
    if (!/^EL-[A-F0-9]{32}$/.test(reference)) {
        throw new Error('The payment reference is invalid.');
    }
    if (!Number.isSafeInteger(amountCents) || amountCents < 1) {
        throw new Error('The payment amount is invalid.');
    }
    const normalizedName = String(name || '').trim();
    const firstSpace = normalizedName.indexOf(' ');
    const fields = {
        merchant_id: config.merchantId,
        merchant_key: config.merchantKey,
        return_url: `${config.appBaseUrl}/?payment=return&reference=${reference}`,
        cancel_url: `${config.appBaseUrl}/?payment=cancelled&reference=${reference}`,
        notify_url: `${config.appBaseUrl}/api/payfast/itn`,
        name_first: firstSpace === -1 ? normalizedName : normalizedName.slice(0, firstSpace),
        name_last: firstSpace === -1 ? '' : normalizedName.slice(firstSpace + 1),
        email_address: String(email || '').trim().toLowerCase(),
        cell_number: String(phone || '').trim(),
        m_payment_id: reference,
        amount: (amountCents / 100).toFixed(2),
        item_name: `ELITE order ${reference}`.slice(0, 100),
        item_description: `${itemCount} item${itemCount === 1 ? '' : 's'}`,
        currency: 'ZAR'
    };
    fields.signature = payfastTool.generateSignature(fields, config.passphrase);
    return {
        paymentUrl: config.paymentUrl,
        fields,
        reference,
        amount: fields.amount,
        mode: config.mode
    };
}

module.exports = { createHostedCheckout };
