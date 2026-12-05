const mammoth = require('mammoth');
const pdfParse = require('pdf-parse');
const path = require('node:path');

const maxAttachmentCount = 3;
const maxAttachmentBytes = 4 * 1024 * 1024;
const maxTotalAttachmentBytes = 8 * 1024 * 1024;
const maxExtractedTextLength = 12000;

const supportedExtensions = new Set([
    '.jpg', '.jpeg', '.png', '.gif', '.webp',
    '.pdf', '.docx', '.txt', '.md', '.csv', '.json'
]);

function getSafeName(name) {
    return name
        .replace(/[\\/]/g, '_')
        .replace(/[\u0000-\u001f\u007f]/g, '')
        .slice(0, 120);
}

function hasImageSignature(buffer, extension) {
    if (['.jpg', '.jpeg'].includes(extension)) {
        return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (extension === '.png') {
        return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    }
    if (extension === '.gif') return buffer.subarray(0, 3).toString('ascii') === 'GIF';
    if (extension === '.webp') {
        return buffer.subarray(0, 4).toString('ascii') === 'RIFF'
            && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
    }
    return false;
}

function getMimeType(extension) {
    return {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.webp': 'image/webp'
    }[extension];
}

function decodeAttachment(attachment) {
    if (!attachment || typeof attachment.name !== 'string' || typeof attachment.data !== 'string') {
        throw new Error('An attachment is missing its file name or data.');
    }
    const name = getSafeName(attachment.name.trim());
    const extension = path.extname(name).toLowerCase();
    if (!name || !supportedExtensions.has(extension)) {
        throw new Error('Choose an image, PDF, Word document, or text document (TXT, MD, CSV, JSON).');
    }
    if (attachment.data.length > Math.ceil(maxAttachmentBytes / 3) * 4) {
        throw new Error(`Each attachment must be 4 MB or smaller (${name}).`);
    }
    if (attachment.data.length % 4 !== 0
        || /[^A-Za-z0-9+/=]/.test(attachment.data)
        || /=/.test(attachment.data.slice(0, -2))) {
        throw new Error(`The file "${name}" could not be read. Please select it again.`);
    }
    const buffer = Buffer.from(attachment.data, 'base64');
    if (!buffer.length || buffer.toString('base64') !== attachment.data) {
        throw new Error(`The file "${name}" is empty or invalid.`);
    }
    if (buffer.length > maxAttachmentBytes) {
        throw new Error(`Each attachment must be 4 MB or smaller (${name}).`);
    }
    if (['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(extension)) {
        if (!hasImageSignature(buffer, extension)) {
            throw new Error(`The file "${name}" does not match its image type.`);
        }
        return { name, extension, buffer, mimeType: getMimeType(extension) };
    }
    if (extension === '.pdf' && buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
        throw new Error(`The file "${name}" is not a valid PDF.`);
    }
    if (extension === '.docx' && buffer.subarray(0, 2).toString('ascii') !== 'PK') {
        throw new Error(`The file "${name}" is not a valid Word document.`);
    }
    if (['.txt', '.md', '.csv', '.json'].includes(extension)
        && (buffer.includes(0) || !Buffer.from(buffer.toString('utf8'), 'utf8').equals(buffer))) {
        throw new Error(`The file "${name}" must contain readable UTF-8 text.`);
    }
    return { name, extension, buffer };
}

async function extractDocumentText(attachment) {
    let text;
    if (attachment.extension === '.pdf') {
        const parsed = await pdfParse(attachment.buffer, { max: 20 });
        text = parsed.text;
    } else if (attachment.extension === '.docx') {
        const parsed = await mammoth.extractRawText({ buffer: attachment.buffer });
        text = parsed.value;
    } else {
        text = attachment.buffer.toString('utf8');
    }
    const cleaned = text.replace(/\u0000/g, '').trim();
    if (!cleaned) {
        throw new Error(`No readable text was found in "${attachment.name}". Scanned PDFs and image-only documents are not supported yet.`);
    }
    return cleaned.slice(0, maxExtractedTextLength);
}

async function prepareChatAttachments(input) {
    if (input === undefined) return { images: [], documentText: '', display: [] };
    if (!Array.isArray(input) || input.length > maxAttachmentCount) {
        throw new Error('Attach no more than 3 files at a time.');
    }
    const attachments = input.map(decodeAttachment);
    const totalBytes = attachments.reduce((total, attachment) => total + attachment.buffer.length, 0);
    if (totalBytes > maxTotalAttachmentBytes) {
        throw new Error('Attachments must total 8 MB or less.');
    }

    const images = [];
    const documentText = [];
    for (const attachment of attachments) {
        if (attachment.mimeType) {
            images.push({
                name: attachment.name,
                mimeType: attachment.mimeType,
                data: attachment.buffer.toString('base64')
            });
        } else {
            try {
                documentText.push(`Attachment "${attachment.name}":\n${await extractDocumentText(attachment)}`);
            } catch (error) {
                throw new Error(`Could not read "${attachment.name}" as a supported document: ${error.message.slice(0, 180)}`);
            }
        }
    }
    return {
        images,
        documentText: documentText.join('\n\n').slice(0, maxExtractedTextLength * 2),
        display: attachments.map(({ name, extension }) => ({ name, mimeType: getMimeType(extension) || '' }))
    };
}

function createChatAttachmentContent(message, attachments) {
    const text = [
        message || (attachments.display.length
            ? 'Read the attached file(s), summarize the main points, discuss anything important or interesting, and tell me I can ask follow-up questions.'
            : ''),
        attachments.images.length
            ? `Attached image(s): ${attachments.images.map(image => image.name).join(', ')}`
            : '',
        attachments.documentText
    ].filter(Boolean).join('\n\n');

    if (!attachments.images.length) return text;
    return [
        { type: 'text', text },
        ...attachments.images.map(image => ({
            type: 'image_url',
            image_url: { url: `data:${image.mimeType};base64,${image.data}` }
        }))
    ];
}

module.exports = { prepareChatAttachments, createChatAttachmentContent };
