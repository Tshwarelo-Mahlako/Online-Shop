const test = require('node:test');
const assert = require('node:assert/strict');
const {
    normalizeLanguageCode,
    getLanguageDisplayName,
    translateText
} = require('../server/tools/translateTool');

test('normalizes language names and common aliases', () => {
    assert.equal(normalizeLanguageCode('isiZulu'), 'zu');
    assert.equal(normalizeLanguageCode('zulu'), 'zu');
    assert.equal(normalizeLanguageCode('ZU'), 'zu');
    assert.equal(normalizeLanguageCode('isiXhosa'), 'xh');
    assert.equal(normalizeLanguageCode('xhosa'), 'xh');
    assert.equal(normalizeLanguageCode('Afrikaans'), 'af');
    assert.equal(normalizeLanguageCode('Sepedi'), 'nso');
    assert.equal(normalizeLanguageCode('Northern Sotho'), 'nso');
    assert.equal(normalizeLanguageCode('Setswana'), 'tn');
    assert.equal(normalizeLanguageCode('Sesotho'), 'st');
    assert.equal(normalizeLanguageCode('siSwati'), 'ss');
    assert.equal(normalizeLanguageCode('Tshivenda'), 've');
    assert.equal(normalizeLanguageCode('Xitsonga'), 'ts');
    assert.equal(normalizeLanguageCode('isiNdebele'), 'nr');
    assert.equal(normalizeLanguageCode('French'), 'fr');
    assert.equal(normalizeLanguageCode('Spanish'), 'es');
    assert.equal(normalizeLanguageCode('English'), 'en');
});

test('gets friendly display name for language codes', () => {
    assert.equal(getLanguageDisplayName('zu'), 'isiZulu');
    assert.equal(getLanguageDisplayName('xh'), 'isiXhosa');
    assert.equal(getLanguageDisplayName('af'), 'Afrikaans');
    assert.equal(getLanguageDisplayName('en'), 'English');
});

test('translates text using Google Translate', async () => {
    const fetchMock = async (url) => {
        assert.ok(url.includes('translate.googleapis.com'));
        return {
            ok: true,
            json: async () => [
                [['Sawubona, ngingakusiza ngani?', 'Hello, how can I help you?']],
                null,
                'en'
            ]
        };
    };

    const result = await translateText(
        { text: 'Hello, how can I help you?', targetLanguage: 'isiZulu' },
        fetchMock
    );

    assert.equal(result.originalText, 'Hello, how can I help you?');
    assert.equal(result.translatedText, 'Sawubona, ngingakusiza ngani?');
    assert.equal(result.targetLanguage, 'isiZulu');
    assert.equal(result.targetCode, 'zu');
    assert.equal(result.provider, 'google');
});

test('falls back to MyMemory when Google Translate fails', async () => {
    let callIndex = 0;
    const fetchMock = async (url) => {
        callIndex++;
        if (callIndex === 1) {
            // Google fails
            return { ok: false, status: 500 };
        }
        // MyMemory succeeds
        assert.ok(url.includes('api.mymemory.translated.net'));
        return {
            ok: true,
            json: async () => ({
                responseData: {
                    translatedText: 'Hoe gaan dit met jou?'
                }
            })
        };
    };

    const result = await translateText(
        { text: 'How are you?', targetLanguage: 'Afrikaans' },
        fetchMock
    );

    assert.equal(result.translatedText, 'Hoe gaan dit met jou?');
    assert.equal(result.targetLanguage, 'Afrikaans');
    assert.equal(result.provider, 'mymemory');
});

test('rejects empty or overly long input', async () => {
    await assert.rejects(
        () => translateText({ text: '   ', targetLanguage: 'zu' }),
        /Please provide text to translate/
    );

    await assert.rejects(
        () => translateText({ text: 'Hello', targetLanguage: '' }),
        /Please provide a target language/
    );

    await assert.rejects(
        () => translateText({ text: 'a'.repeat(2001), targetLanguage: 'zu' }),
        /Text exceeds maximum limit/
    );
});
