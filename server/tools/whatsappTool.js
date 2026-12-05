// whatsappTool.js - WhatsApp Messaging Engine for ELITE Online Shop
require('dotenv').config();

const fs = require('node:fs');
const path = require('node:path');

// Root data directory for WhatsApp outbox
const rootDir = path.resolve(__dirname, '..', '..');
const outboxDir = path.join(rootDir, 'data', 'whatsapp-outbox');

try {
    fs.mkdirSync(outboxDir, { recursive: true });
} catch {
    // Directory exists
}

/**
 * Format and normalize a phone number into international E.164 format.
 * Defaults to South Africa (+27) if local 10-digit number starting with 0.
 * Examples: '0724927020' -> '+27724927020', '072 492 7020' -> '+27724927020'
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
    return `+${cleaned.replace(/\D/g, '')}`;
}

/**
 * Clean phone number to digits only with country code (for wa.me links)
 * Example: '0724927020' -> '27724927020'
 */
function getWhatsAppDigits(rawPhone, defaultCountryCode = '27') {
    const formatted = formatPhoneNumber(rawPhone, defaultCountryCode);
    return formatted.replace(/\D/g, '');
}

/**
 * Generate a direct WhatsApp click-to-chat URL (opens in WhatsApp Web or Mobile App)
 */
function getWhatsAppLink(rawPhone, message = '') {
    const digits = getWhatsAppDigits(rawPhone);
    if (!digits) return '';
    const base = `https://wa.me/${digits}`;
    if (!message) return base;
    return `${base}?text=${encodeURIComponent(message)}`;
}

/**
 * Check if a token/credential is a placeholder rather than real credentials
 */
function isPlaceholder(value) {
    if (!value || typeof value !== 'string') return true;
    const lower = value.trim().toLowerCase();
    return lower === ''
        || lower.includes('your-')
        || lower.includes('placeholder')
        || lower.includes('your_')
        || lower === 'demo'
        || lower.length < 8;
}

/**
 * Get current WhatsApp configuration
 */
function getWhatsAppConfig() {
    const defaultSenderPhone = process.env.WHATSAPP_PHONE_NUMBER?.trim()
        || process.env.SENDER_PHONE_NUMBER?.trim()
        || '0724927020';
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim() || '';
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() || '';
    const apiVersion = process.env.WHATSAPP_API_VERSION?.trim() || 'v23.0';

    const hasRealToken = !isPlaceholder(accessToken);
    const hasRealId = !isPlaceholder(phoneNumberId) && /^\d+$/.test(phoneNumberId) && phoneNumberId.length >= 10;
    const isCloudConfigured = hasRealToken && hasRealId;

    return {
        senderPhone: defaultSenderPhone,
        accessToken,
        phoneNumberId,
        apiVersion,
        hasCloudApi: isCloudConfigured,
        isConfigured: true, // Always ready to deliver (via Cloud API or Outbox / Click-to-chat)
        mode: isCloudConfigured ? 'Meta Cloud API' : 'Simulated Outbox'
    };
}

/**
 * Save WhatsApp message to the outbox file
 */
function saveWhatsAppToOutbox({ to, message, provider, status, extra = {} }) {
    fs.mkdirSync(outboxDir, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const sanitizedTo = to.replace(/\D/g, '');
    const filename = `whatsapp-${sanitizedTo}-${timestamp}.json`;
    const filePath = path.join(outboxDir, filename);

    const record = {
        id: `whatsapp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        to,
        message,
        provider,
        status,
        whatsappUrl: getWhatsAppLink(to, message),
        createdAt: new Date().toISOString(),
        ...extra
    };

    fs.writeFileSync(filePath, JSON.stringify(record, null, 2), 'utf8');
    return { filename, filePath, record };
}

/**
 * Send via Meta WhatsApp Cloud API (when real credentials configured)
 */
async function sendViaCloudApi({ to, message, config }) {
    const url = `https://graph.facebook.com/${config.apiVersion}/${config.phoneNumberId}/messages`;
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${config.accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: to.replace(/^\+/, ''),
            type: 'text',
            text: { preview_url: false, body: message }
        }),
        signal: AbortSignal.timeout(8000)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        throw new Error(data.error?.message || `WhatsApp Cloud API error ${response.status}`);
    }

    return {
        messageId: data.messages?.[0]?.id,
        status: data.messages?.[0]?.message_status || 'accepted'
    };
}

/**
 * Send a WhatsApp text message (either live via Meta Cloud API or via simulated outbox + wa.me link)
 */
async function sendWhatsAppMessage({ to, message, reason = 'general' }) {
    const rawTo = to || process.env.WHATSAPP_PHONE_NUMBER || process.env.SENDER_PHONE_NUMBER || '0724927020';
    const formattedTo = formatPhoneNumber(rawTo);
    const digits = formattedTo.replace(/\D/g, '');

    if (digits.length < 8 || digits.length > 15) {
        throw new Error(`Invalid phone number: "${to}". Use a valid South African mobile number (e.g. 0724927020) or international format.`);
    }

    const trimmedMessage = String(message || '').trim();
    if (!trimmedMessage) throw new Error('WhatsApp message content cannot be empty.');
    if (trimmedMessage.length > 4096) throw new Error('WhatsApp text messages cannot exceed 4096 characters.');

    const config = getWhatsAppConfig();
    const whatsappUrl = getWhatsAppLink(formattedTo, trimmedMessage);

    // If live Meta Cloud API credentials are valid and configured
    if (config.hasCloudApi) {
        try {
            const result = await sendViaCloudApi({ to: formattedTo, message: trimmedMessage, config });
            const outbox = saveWhatsAppToOutbox({
                to: formattedTo,
                message: trimmedMessage,
                provider: 'whatsapp_cloud_api',
                status: 'ACCEPTED',
                extra: { messageId: result.messageId, reason }
            });

            return {
                sent: true,
                live: true,
                provider: 'whatsapp_cloud_api',
                recipient: formattedTo,
                messageId: result.messageId,
                status: result.status,
                whatsappUrl,
                outbox
            };
        } catch (error) {
            console.warn('[whatsappTool] Live Cloud API failed, falling back to simulated outbox:', error.message);
            const outbox = saveWhatsAppToOutbox({
                to: formattedTo,
                message: trimmedMessage,
                provider: 'simulation',
                status: 'SIMULATED_DELIVERED',
                extra: { cloudApiError: error.message, reason }
            });

            return {
                sent: true,
                live: false,
                simulation: true,
                provider: 'simulation',
                recipient: formattedTo,
                whatsappUrl,
                outbox,
                note: `Cloud API note: ${error.message}. Saved to outbox and direct WhatsApp link generated.`
            };
        }
    }

    // Development / Outbox Mode with 1-click WhatsApp Web/App Link
    const outbox = saveWhatsAppToOutbox({
        to: formattedTo,
        message: trimmedMessage,
        provider: 'simulation',
        status: 'SIMULATED_DELIVERED',
        extra: { reason }
    });

    console.log(`\n===========================================`);
    console.log(`[whatsappTool] 💬 WHATSAPP DISPATCHED`);
    console.log(`To      : ${formattedTo}`);
    console.log(`Message : "${trimmedMessage}"`);
    console.log(`Direct  : ${whatsappUrl}`);
    console.log(`Outbox  : ${outbox.filename}`);
    console.log(`===========================================\n`);

    return {
        sent: true,
        live: false,
        simulation: true,
        provider: 'simulation',
        recipient: formattedTo,
        whatsappUrl,
        outbox,
        note: `Message saved to data/whatsapp-outbox/${outbox.filename}. You can also open the direct WhatsApp link to send immediately.`
    };
}

/**
 * Send order tracking update via WhatsApp
 */
async function sendOrderTrackingWhatsApp({ phone, orderReference, status, customerName }) {
    if (!phone) return null;
    const name = String(customerName || 'Customer').split(' ')[0];
    const message = `Hello ${name}, your ELITE order #${orderReference} status has been updated: ${status.toUpperCase()}. Track your delivery at ${(process.env.APP_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')}/customer.html#orders`;
    return sendWhatsAppMessage({ to: phone, message, reason: 'order_status_update' });
}

/**
 * Send welcome registration WhatsApp
 */
async function sendWelcomeWhatsApp({ name, phone }) {
    if (!phone) return null;
    const firstName = String(name || 'there').split(' ')[0];
    const message = `Welcome to ELITE, ${firstName}! Your customer account is ready. Discover our latest collections and track orders anytime at ${process.env.APP_BASE_URL || 'http://localhost:3000'}`;
    return sendWhatsAppMessage({ to: phone, message, reason: 'customer_registration' });
}

/**
 * List recent messages in outbox
 */
function listOutbox(limit = 10) {
    if (!fs.existsSync(outboxDir)) return [];
    const files = fs.readdirSync(outboxDir)
        .filter(file => file.endsWith('.json'))
        .sort()
        .reverse()
        .slice(0, limit);

    return files.map(file => {
        try {
            const content = fs.readFileSync(path.join(outboxDir, file), 'utf8');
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
            const message = args[2] || 'Hello from ELITE shop via WhatsApp!';
            console.log(`Sending WhatsApp message to ${to}...`);
            const result = await sendWhatsAppMessage({ to, message, reason: 'cli_send' });
            console.log('Result:', JSON.stringify(result, null, 2));
        } else if (command === 'test') {
            const to = '0724927020';
            const message = `Test message from ELITE Shop at ${new Date().toLocaleTimeString('en-ZA')}`;
            console.log(`Running test WhatsApp dispatch to ${to}...`);
            const result = await sendWhatsAppMessage({ to, message, reason: 'test' });
            console.log('Result:', JSON.stringify(result, null, 2));
        } else if (command === 'outbox') {
            const messages = listOutbox(15);
            console.log(`Found ${messages.length} WhatsApp outbox records:\n`);
            for (const item of messages) {
                console.log(`• [${item.status || 'UNKNOWN'}] To: ${item.to} at ${item.createdAt}`);
                console.log(`  Message: "${item.message}"`);
                if (item.whatsappUrl) console.log(`  Link: ${item.whatsappUrl}`);
                console.log('');
            }
        } else {
            console.log(`
ELITE WhatsApp Tool CLI
=======================
Usage:
  node server/tools/whatsappTool.js send [phone] [message]
  node server/tools/whatsappTool.js test
  node server/tools/whatsappTool.js outbox

Default recipient: 0724927020 (+27724927020)
Config mode: ${getWhatsAppConfig().mode}
            `);
        }
    })().catch(err => {
        console.error('Error:', err.message);
        process.exit(1);
    });
}

module.exports = {
    formatPhoneNumber,
    getWhatsAppDigits,
    getWhatsAppLink,
    getWhatsAppConfig,
    sendWhatsAppMessage,
    sendOrderTrackingWhatsApp,
    sendWelcomeWhatsApp,
    saveWhatsAppToOutbox,
    listOutbox
};
