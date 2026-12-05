const test = require('node:test');
const assert = require('node:assert/strict');
const { prepareChatAttachments, createChatAttachmentContent } = require('../server/tools/chatAttachments');

function attachment(name, buffer) {
    return { name, data: buffer.toString('base64') };
}

test('accepts a valid image and returns a model-ready image payload', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const result = await prepareChatAttachments([attachment('product.png', png)]);
    assert.equal(result.images.length, 1);
    assert.equal(result.images[0].mimeType, 'image/png');
    assert.equal(result.images[0].data, png.toString('base64'));
    assert.deepEqual(result.display, [{ name: 'product.png', mimeType: 'image/png' }]);
});

test('extracts text documents for the chat model', async () => {
    const result = await prepareChatAttachments([
        attachment('question.txt', Buffer.from('Please help me find this product.', 'utf8'))
    ]);
    assert.match(result.documentText, /question\.txt/);
    assert.match(result.documentText, /Please help me find this product/);
});

test('includes extracted document contents and image bytes in Kyliee model messages', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const prepared = await prepareChatAttachments([
        attachment('question.txt', Buffer.from('The item label says blue cotton.', 'utf8')),
        attachment('photo.png', png)
    ]);
    const content = createChatAttachmentContent('What does this file show?', prepared);
    assert.equal(content[0].type, 'text');
    assert.match(content[0].text, /The item label says blue cotton/);
    assert.match(content[0].text, /What does this file show/);
    assert.equal(content[1].type, 'image_url');
    assert.equal(
        content[1].image_url.url,
        `data:image/png;base64,${png.toString('base64')}`
    );
});

test('asks Kyliee to discuss attachments even when the customer sends no text', async () => {
    const prepared = await prepareChatAttachments([
        attachment('notes.txt', Buffer.from('Key finding: sales increased by 20%.', 'utf8'))
    ]);
    const content = createChatAttachmentContent('', prepared);
    assert.match(content, /summarize the main points/);
    assert.match(content, /discuss anything important or interesting/);
    assert.match(content, /sales increased by 20%/);
});

test('rejects unsupported types, invalid image contents, and oversized files', async () => {
    await assert.rejects(
        prepareChatAttachments([attachment('notes.exe', Buffer.from('bad'))]),
        /Choose an image, PDF, Word document/
    );
    await assert.rejects(
        prepareChatAttachments([attachment('fake.png', Buffer.from('not an image'))]),
        /does not match its image type/
    );
    await assert.rejects(
        prepareChatAttachments([attachment('large.txt', Buffer.alloc(4 * 1024 * 1024 + 1, 0x61))]),
        /4 MB or smaller/
    );
});

test('rejects attachments whose combined size exceeds 8 MB', async () => {
    const file = Buffer.alloc(4 * 1024 * 1024, 0x61);
    await assert.rejects(
        prepareChatAttachments([
            attachment('first.txt', file),
            attachment('second.txt', file),
            attachment('third.txt', Buffer.from('extra'))
        ]),
        /Attachments must total 8 MB or less/
    );
});
