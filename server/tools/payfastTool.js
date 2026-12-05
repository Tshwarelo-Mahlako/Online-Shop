// payfastTool.js - PayFast hosted checkout and ITN verification helpers
const { createHash, timingSafeEqual } = require('node:crypto');

const signatureFields = new Set([
    'merchant_id',
    'merchant_key',
    'return_url',
    'cancel_url',
    'notify_url',
    'notify_method',
    'name_first',
    'name_last',
    'email_address',
    'cell_number',
    'm_payment_id',
    'amount',
    'item_name',
    'item_description',
    'custom_int1',
    'custom_int2',
    'custom_int3',
    'custom_int4',
    'custom_int5',
    'custom_str1',
    'custom_str2',
    'custom_str3',
    'custom_str4',
    'custom_str5',
    'email_confirmation',
    'confirmation_address',
    'currency',
    'payment_method'
]);

function getPayFastConfig() {
    const mode = (process.env.PAYFAST_MODE || 'sandbox').trim().toLowerCase();
    const merchantId = process.env.PAYFAST_MERCHANT_ID?.trim() || '';
    const merchantKey = process.env.PAYFAST_MERCHANT_KEY?.trim() || '';
    const passphrase = process.env.PAYFAST_PASSPHRASE?.trim() || '';
    const appBaseUrl = process.env.APP_BASE_URL?.trim().replace(/\/+$/, '') || '';
    const validMode = mode === 'sandbox' || mode === 'live';
    const hasRealCredentials = value => Boolean(value) && !/^your[-_ ]/i.test(value);
    let publicBaseUrl = false;
    try {
        const parsedBaseUrl = new URL(appBaseUrl);
        publicBaseUrl = ['http:', 'https:'].includes(parsedBaseUrl.protocol)
            && !['localhost', '127.0.0.1', '::1'].includes(parsedBaseUrl.hostname);
    } catch {
        publicBaseUrl = false;
    }

    return {
        mode,
        merchantId,
        merchantKey,
        passphrase,
        appBaseUrl,
        isConfigured: validMode && hasRealCredentials(merchantId) && hasRealCredentials(merchantKey) && publicBaseUrl,
        publicBaseUrl,
        isLive: mode === 'live',
        paymentUrl: mode === 'live'
            ? 'https://www.payfast.co.za/eng/process'
            : 'https://sandbox.payfast.co.za/eng/process',
        validationUrl: mode === 'live'
            ? 'https://www.payfast.co.za/eng/query/validate'
            : 'https://sandbox.payfast.co.za/eng/query/validate'
    };
}

function encodePayFastValue(value) {
    return encodeURIComponent(String(value).trim())
        .replace(/%20/g, '+')
        .replace(/[!'()*~]/g, character =>
            `%${character.charCodeAt(0).toString(16).toUpperCase()}`
        );
}

function buildParameterString(fields, passphrase = '') {
    const parts = [];
    for (const [key, value] of Object.entries(fields)) {
        if (key === 'signature' || !signatureFields.has(key) || value === undefined || value === null) continue;
        const normalized = String(value).trim();
        if (normalized) parts.push(`${key}=${encodePayFastValue(normalized)}`);
    }
    if (passphrase) parts.push(`passphrase=${encodePayFastValue(passphrase)}`);
    return parts.join('&');
}

function generateSignature(fields, passphrase = '') {
    return createHash('md5')
        .update(buildParameterString(fields, passphrase))
        .digest('hex');
}

function signatureMatches(fields, passphrase = '') {
    const signature = typeof fields.signature === 'string' ? fields.signature.toLowerCase() : '';
    if (!/^[a-f0-9]{32}$/.test(signature)) return false;
    const expected = Buffer.from(generateSignature(fields, passphrase), 'hex');
    const actual = Buffer.from(signature, 'hex');
    return timingSafeEqual(expected, actual);
}

function buildNotificationParameterString(fields, passphrase = '') {
    const parts = [];
    for (const [key, value] of Object.entries(fields)) {
        if (key === 'signature') break;
        parts.push(`${key}=${encodePayFastValue(value)}`);
    }
    if (passphrase) parts.push(`passphrase=${encodePayFastValue(passphrase)}`);
    return parts.join('&');
}

function notificationSignatureMatches(fields, passphrase = '') {
    const signature = typeof fields.signature === 'string' ? fields.signature.toLowerCase() : '';
    if (!/^[a-f0-9]{32}$/.test(signature)) return false;
    const expected = createHash('md5')
        .update(buildNotificationParameterString(fields, passphrase))
        .digest();
    const actual = Buffer.from(signature, 'hex');
    return timingSafeEqual(expected, actual);
}

function parseNotification(body) {
    const fields = {};
    for (const [key, value] of new URLSearchParams(body)) {
        if (Object.prototype.hasOwnProperty.call(fields, key)) {
            throw new Error(`Duplicate PayFast notification field: ${key}`);
        }
        fields[key] = value;
    }
    return fields;
}

async function validateNotificationWithPayFast(fields, config = getPayFastConfig()) {
    const body = buildNotificationParameterString(fields, config.passphrase);
    const response = await fetch(config.validationUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) {
        throw new Error(`PayFast ITN validation returned HTTP ${response.status}.`);
    }
    return (await response.text()).trim() === 'VALID';
}

module.exports = {
    getPayFastConfig,
    buildParameterString,
    generateSignature,
    signatureMatches,
    buildNotificationParameterString,
    notificationSignatureMatches,
    parseNotification,
    validateNotificationWithPayFast
};
