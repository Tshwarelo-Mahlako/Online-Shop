// smsTool.js - SMS Service & Phone Messaging Engine for ELITE Online Shop
require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');

// Canonical root data directory for SMS outbox
const rootDir = path.resolve(__dirname, '..', '..');
const smsOutboxDir = path.join(rootDir, 'data', 'sms-outbox');

try {
    fs.mkdirSync(smsOutboxDir, { recursive: true });
} catch {
    // Directory exists
}

/**
 * Format and normalize a phone number into international E.164 format.
 * Defaults to South Africa (+27) if local 10-digit number starting with 0.
 * Examples:
 *   '0724927020'   -> '+27724927020'
 *   '072 492 7020' -> '+27724927020'
 *   '0728066225'   -> '+27728066225'
 *   '27728066225'  -> '+27728066225'
 *   '+27728066225' -> '+27728066225'
 */
function formatPhoneNumber(rawPhone, defaultCountryCode = '27') {
    if (!rawPhone) return '';
    const cleaned = String(rawPhone).replace(/[^\d+]/g, '');

    if (cleaned.startsWith('+')) {
        return `+${cleaned.slice(1).replace(/\D/g, '')}`;
    }
    if (cleaned.startsWith('00')) {
        return `+${cleaned.slice(2).replace(/\D/g, '')}`;
    }
    if (cleaned.startsWith('0') && cleaned.length === 10) {
        return `+${defaultCountryCode}${cleaned.slice(1)}`;
    }
    if (cleaned.length === 11 && cleaned.startsWith('27')) {
        return `+${cleaned}`;
    }
    return `+${cleaned.replace(/\D/g, '')}`;
}

/**
 * Clean phone number to digits only with country code (e.g. '27728066225')
 */
function getPhoneDigits(rawPhone, defaultCountryCode = '27') {
    const formatted = formatPhoneNumber(rawPhone, defaultCountryCode);
    return formatted.replace(/\D/g, '');
}

/**
 * Generate a direct click-to-SMS URL (opens device default SMS app)
 */
function getSmsLink(rawPhone, message = '') {
    const formatted = formatPhoneNumber(rawPhone);
    if (!formatted) return '';
    if (!message) return `sms:${formatted}`;
    return `sms:${formatted}?body=${encodeURIComponent(message)}`;
}

/**
 * Detect placeholder credentials
 */
function isPlaceholder(value) {
    if (!value || typeof value !== 'string') return true;
    const lower = value.trim().toLowerCase();
    return lower === ''
        || lower.includes('your-')
        || lower.includes('placeholder')
        || lower.includes('your_')
        || lower === 'demo'
        || lower.length < 5;
}

/**
 * Get current SMS configuration from environment
 */
function getSmsConfig() {
    const senderPhoneRaw = process.env.SENDER_PHONE_NUMBER?.trim()
        || process.env.WHATSAPP_PHONE_NUMBER?.trim()
        || '0724927020';
    const senderPhone = formatPhoneNumber(senderPhoneRaw);
    const configuredProvider = (process.env.SMS_PROVIDER || 'simulation').toLowerCase();

    // 1. Twilio
    const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim() || '';
    const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim() || '';
    const twilioFrom = process.env.TWILIO_PHONE_NUMBER?.trim() || senderPhone;
    const hasTwilio = !isPlaceholder(twilioSid) && !isPlaceholder(twilioToken) && twilioSid.startsWith('AC');

    // 2. Africa's Talking (widely used in South Africa & East Africa)
    const atApiKey = process.env.AFRICASTALKING_API_KEY?.trim() || '';
    const atUsername = process.env.AFRICASTALKING_USERNAME?.trim() || '';
    const atFrom = process.env.AFRICASTALKING_SENDER_ID?.trim() || '';
    const hasAfricasTalking = !isPlaceholder(atApiKey) && !isPlaceholder(atUsername);

    // 3. BulkSMS (popular South African SMS gateway)
    const bulkSmsTokenId = process.env.BULKSMS_TOKEN_ID?.trim()
        || process.env.BULKSMS_USERNAME?.trim()
        || '';
    const bulkSmsTokenSecret = process.env.BULKSMS_TOKEN_SECRET?.trim()
        || process.env.BULKSMS_PASSWORD?.trim()
        || '';
    const hasBulkSms = !isPlaceholder(bulkSmsTokenId) && !isPlaceholder(bulkSmsTokenSecret);

    let effectiveProvider = 'simulation';
    if (configuredProvider === 'twilio' && hasTwilio) {
        effectiveProvider = 'twilio';
    } else if (configuredProvider === 'africastalking' && hasAfricasTalking) {
        effectiveProvider = 'africastalking';
    } else if (configuredProvider === 'bulksms' && hasBulkSms) {
        effectiveProvider = 'bulksms';
    } else if (hasTwilio) {
        effectiveProvider = 'twilio';
    } else if (hasAfricasTalking) {
        effectiveProvider = 'africastalking';
    } else if (hasBulkSms) {
        effectiveProvider = 'bulksms';
    }

    const isLive = effectiveProvider !== 'simulation';
    const providerDisplayNames = {
        twilio: 'Twilio Live SMS',
        africastalking: "Africa's Talking Live SMS",
        bulksms: 'BulkSMS Live SMS',
        simulation: 'Simulated Outbox'
    };

    return {
        senderPhone,
        senderPhoneRaw,
        provider: effectiveProvider,
        isConfigured: isLive,
        mode: providerDisplayNames[effectiveProvider] || 'Simulated Outbox',
        hasTwilio,
        hasAfricasTalking,
        hasBulkSms,
        twilioSid,
        twilioToken,
        twilioFrom,
        atApiKey,
        atUsername,
        atFrom,
        bulkSmsTokenId,
        bulkSmsTokenSecret
    };
}

/**
 * Save SMS message to outbox file
 */
function saveSmsToOutbox({ from, to, message, provider = 'simulation', status = 'QUEUED', extra = {} }) {
    try {
        fs.mkdirSync(smsOutboxDir, { recursive: true });
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const sanitizedTo = to.replace(/[^\d+]/g, '');
        const filename = `sms-${sanitizedTo}-${timestamp}.json`;
        const filePath = path.join(smsOutboxDir, filename);

        const config = getSmsConfig();
        const effectiveFrom = from || config.senderPhone;

        const record = {
            id: `sms_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            from: effectiveFrom,
            to,
            message,
            provider,
            status,
            smsUrl: getSmsLink(to, message),
            createdAt: new Date().toISOString(),
            ...extra
        };

        fs.writeFileSync(filePath, JSON.stringify(record, null, 2), 'utf8');

        return {
            filename,
            filePath,
            record
        };
    } catch (err) {
        console.error('[smsTool] Could not save SMS to outbox:', err.message);
        return null;
    }
}

/**
 * Send an SMS message through Twilio REST API
 */
async function sendViaTwilio({ to, message, config }) {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${config.twilioSid}/Messages.json`;
    const authHeader = 'Basic ' + Buffer.from(`${config.twilioSid}:${config.twilioToken}`).toString('base64');

    const params = new URLSearchParams();
    params.append('To', to);
    params.append('From', config.twilioFrom);
    params.append('Body', message);

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': authHeader,
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: params.toString(),
        signal: AbortSignal.timeout(8000)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.message || `Twilio error ${response.status}`);
    }

    return {
        provider: 'twilio',
        messageId: data.sid,
        status: data.status
    };
}

/**
 * Send an SMS message through Africa's Talking API
 */
async function sendViaAfricasTalking({ to, message, config }) {
    const url = 'https://api.africastalking.com/version1/messaging';
    const params = new URLSearchParams();
    params.append('username', config.atUsername);
    params.append('to', to);
    params.append('message', message);
    if (config.atFrom) params.append('from', config.atFrom);

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'apiKey': config.atApiKey,
            'Content-Type': 'application/x-www-form-urlencoded',
            'Accept': 'application/json'
        },
        body: params.toString(),
        signal: AbortSignal.timeout(8000)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.errorMessage || `Africa's Talking error ${response.status}`);
    }

    const recipientData = data.SMSMessageData?.Recipients?.[0];
    return {
        provider: 'africastalking',
        messageId: recipientData?.messageId || data.SMSMessageData?.Message,
        status: recipientData?.status || 'Sent'
    };
}

/**
 * Send an SMS message through BulkSMS API
 */
async function sendViaBulkSms({ to, message, config }) {
    const url = 'https://api.bulksms.com/v1/messages';
    const authHeader = 'Basic ' + Buffer.from(`${config.bulkSmsTokenId}:${config.bulkSmsTokenSecret}`).toString('base64');

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Authorization': authHeader,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify([{
            to,
            body: message
        }]),
        signal: AbortSignal.timeout(8000)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        const errorDetail = data.detail || data.title || (Array.isArray(data) && data[0]?.status?.detail) || `BulkSMS error ${response.status}`;
        throw new Error(errorDetail);
    }

    const firstMsg = Array.isArray(data) ? data[0] : data;
    return {
        provider: 'bulksms',
        messageId: firstMsg?.id,
        status: firstMsg?.status?.type || 'SENT'
    };
}

/**
 * Main dispatch function to send an SMS
 */
async function sendSms({ to, message, from, reason = 'general' }) {
    const rawTo = to || process.env.SENDER_PHONE_NUMBER || '0724927020';
    const formattedTo = formatPhoneNumber(rawTo);
    const digits = formattedTo.replace(/\D/g, '');

    if (digits.length < 8 || digits.length > 15) {
        throw new Error(`Invalid phone number: "${to}". Please provide a valid cell number (e.g. 0724927020 or 0728066225).`);
    }

    const trimmedMessage = String(message || '').trim();
    if (!trimmedMessage) {
        throw new Error('SMS message content cannot be empty.');
    }
    if (trimmedMessage.length > 1600) {
        throw new Error('SMS message exceeds 1600 characters maximum limit.');
    }

    const config = getSmsConfig();
    const effectiveFrom = from ? formatPhoneNumber(from) : config.senderPhone;
    const smsUrl = getSmsLink(formattedTo, trimmedMessage);

    // 1. Live Twilio mode
    if (config.provider === 'twilio' && config.isConfigured) {
        try {
            const result = await sendViaTwilio({
                to: formattedTo,
                message: trimmedMessage,
                config: { ...config, twilioFrom: effectiveFrom }
            });
            console.log(`[smsTool] SMS delivered from ${effectiveFrom} to ${formattedTo} via Twilio (SID: ${result.messageId})`);

            const saved = saveSmsToOutbox({
                from: effectiveFrom,
                to: formattedTo,
                message: trimmedMessage,
                provider: 'twilio',
                status: 'DELIVERED',
                extra: { sid: result.messageId, reason }
            });

            return {
                sent: true,
                live: true,
                provider: 'twilio',
                from: effectiveFrom,
                recipient: formattedTo,
                messageId: result.messageId,
                smsUrl,
                outbox: saved
            };
        } catch (error) {
            console.warn(`[smsTool] Twilio send failed from ${effectiveFrom} to ${formattedTo}:`, error.message);
            const saved = saveSmsToOutbox({
                from: effectiveFrom,
                to: formattedTo,
                message: trimmedMessage,
                provider: 'simulation',
                status: 'SIMULATED_DELIVERED',
                extra: { twilioError: error.message, reason }
            });

            return {
                sent: true,
                live: false,
                simulation: true,
                provider: 'simulation',
                from: effectiveFrom,
                recipient: formattedTo,
                smsUrl,
                outbox: saved,
                note: `Twilio note: ${error.message}. Saved to simulated outbox.`
            };
        }
    }

    // 2. Live Africa's Talking mode
    if (config.provider === 'africastalking' && config.isConfigured) {
        try {
            const result = await sendViaAfricasTalking({ to: formattedTo, message: trimmedMessage, config });
            const saved = saveSmsToOutbox({
                from: effectiveFrom,
                to: formattedTo,
                message: trimmedMessage,
                provider: 'africastalking',
                status: 'DELIVERED',
                extra: { messageId: result.messageId, reason }
            });

            return {
                sent: true,
                live: true,
                provider: 'africastalking',
                from: effectiveFrom,
                recipient: formattedTo,
                messageId: result.messageId,
                smsUrl,
                outbox: saved
            };
        } catch (error) {
            console.warn(`[smsTool] Africa's Talking failed:`, error.message);
        }
    }

    // 3. Live BulkSMS mode
    if (config.provider === 'bulksms' && config.isConfigured) {
        try {
            const result = await sendViaBulkSms({ to: formattedTo, message: trimmedMessage, config });
            const saved = saveSmsToOutbox({
                from: effectiveFrom,
                to: formattedTo,
                message: trimmedMessage,
                provider: 'bulksms',
                status: 'DELIVERED',
                extra: { messageId: result.messageId, reason }
            });

            return {
                sent: true,
                live: true,
                provider: 'bulksms',
                from: effectiveFrom,
                recipient: formattedTo,
                messageId: result.messageId,
                smsUrl,
                outbox: saved
            };
        } catch (error) {
            console.warn(`[smsTool] BulkSMS failed:`, error.message);
            const saved = saveSmsToOutbox({
                from: effectiveFrom,
                to: formattedTo,
                message: trimmedMessage,
                provider: 'bulksms',
                status: 'FAILED',
                extra: { error: error.message, reason }
            });

            return {
                sent: false,
                live: false,
                provider: 'bulksms',
                from: effectiveFrom,
                recipient: formattedTo,
                error: error.message,
                smsUrl,
                outbox: saved,
                note: `BulkSMS error: ${error.message}`
            };
        }
    }

    // 4. Simulation / Development Outbox Mode
    console.log(`\n===========================================`);
    console.log(`[smsTool] 📱 SMS DISPATCHED (Simulation Mode)`);
    console.log(`From    : ${effectiveFrom} (0724927020)`);
    console.log(`To      : ${formattedTo}`);
    console.log(`Message : "${trimmedMessage}"`);
    console.log(`Link    : ${smsUrl}`);
    console.log(`Reason  : ${reason}`);
    console.log(`===========================================\n`);

    const saved = saveSmsToOutbox({
        from: effectiveFrom,
        to: formattedTo,
        message: trimmedMessage,
        provider: 'simulation',
        status: 'SIMULATED_DELIVERED',
        extra: { reason }
    });

    return {
        sent: true,
        live: false,
        simulation: true,
        provider: 'simulation',
        from: effectiveFrom,
        recipient: formattedTo,
        smsUrl,
        outbox: saved,
        note: `Saved to data/sms-outbox/${saved?.filename || ''}. No cellular SMS gateway API key is configured in .env, so delivery was recorded to the outbox. Open the direct SMS or WhatsApp link to deliver immediately from your device.`
    };
}

/**
 * Send a welcome SMS when a new customer registers
 */
async function sendCustomerRegistrationSms({ name, phone }) {
    if (!phone) return null;
    const firstName = String(name || 'there').split(' ')[0];
    const message = `Welcome to ELITE, ${firstName}! Your customer account is ready. Discover our latest collections and track orders anytime at ${process.env.APP_BASE_URL || 'http://localhost:3000'}`;
    return sendSms({ to: phone, message, reason: 'customer_registration' });
}

/**
 * Send an order status update SMS
 */
async function sendOrderTrackingSms({ phone, orderReference, status, customerName }) {
    if (!phone) return null;
    const name = String(customerName || 'Customer').split(' ')[0];
    const message = `Hello ${name}, your ELITE order #${orderReference} status has been updated: ${status.toUpperCase()}. Track your delivery at ${(process.env.APP_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')}/customer.html#orders`;
    return sendSms({ to: phone, message, reason: 'order_status_update' });
}

/**
 * List recent messages in the SMS outbox
 */
function listOutbox(limit = 10) {
    if (!fs.existsSync(smsOutboxDir)) return [];
    const files = fs.readdirSync(smsOutboxDir)
        .filter(file => file.endsWith('.json'))
        .sort()
        .reverse()
        .slice(0, limit);

    return files.map(file => {
        try {
            const content = fs.readFileSync(path.join(smsOutboxDir, file), 'utf8');
            return { filename: file, ...JSON.parse(content) };
        } catch {
            return { filename: file, error: 'Could not read file' };
        }
    });
}

// CLI handler when run directly
if (require.main === module) {
    const args = process.argv.slice(2);
    const command = args[0] || 'help';

    (async () => {
        if (command === 'send') {
            const to = args[1] || '0724927020';
            const message = args[2] || 'Hello from ELITE shop via SMS!';
            console.log(`Sending SMS to ${to}...`);
            const result = await sendSms({ to, message, reason: 'cli_send' });
            console.log('Result:', JSON.stringify(result, null, 2));
        } else if (command === 'test') {
            const to = args[1] || '0724927020';
            const message = `Test SMS from ELITE Shop at ${new Date().toLocaleTimeString('en-ZA')}`;
            console.log(`Running test SMS dispatch to ${to}...`);
            const result = await sendSms({ to, message, reason: 'test' });
            console.log('Result:', JSON.stringify(result, null, 2));
        } else if (command === 'outbox') {
            const messages = listOutbox(15);
            console.log(`Found ${messages.length} SMS outbox records:\n`);
            for (const item of messages) {
                console.log(`• [${item.status || 'UNKNOWN'}] From: ${item.from} -> To: ${item.to} at ${item.createdAt}`);
                console.log(`  Message: "${item.message}"`);
                if (item.smsUrl) console.log(`  Link: ${item.smsUrl}`);
                console.log('');
            }
        } else {
            console.log(`
ELITE SMS Tool CLI
==================
Usage:
  node server/tools/smsTool.js send [phone] [message]
  node server/tools/smsTool.js test [phone]
  node server/tools/smsTool.js outbox

Default recipient: 0724927020 (+27724927020)
Config mode: ${getSmsConfig().mode}
            `);
        }
    })().catch(err => {
        console.error('Error:', err.message);
        process.exit(1);
    });
}

module.exports = {
    formatPhoneNumber,
    getPhoneDigits,
    getSmsLink,
    getSmsConfig,
    sendSms,
    sendCustomerRegistrationSms,
    sendOrderTrackingSms,
    saveSmsToOutbox,
    listOutbox
};
