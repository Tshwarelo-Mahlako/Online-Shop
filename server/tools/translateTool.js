const LANGUAGE_NAMES = {
    af: 'Afrikaans',
    ar: 'Arabic',
    de: 'German',
    en: 'English',
    es: 'Spanish',
    fr: 'French',
    hi: 'Hindi',
    it: 'Italian',
    ja: 'Japanese',
    nl: 'Dutch',
    nr: 'isiNdebele',
    nso: 'Sepedi',
    pt: 'Portuguese',
    ru: 'Russian',
    sn: 'Shona',
    ss: 'siSwati',
    st: 'Sesotho',
    sw: 'Swahili',
    tn: 'Setswana',
    ts: 'Xitsonga',
    ve: 'Tshivenda',
    xh: 'isiXhosa',
    zh: 'Chinese',
    zu: 'isiZulu'
};

const LANGUAGE_ALIASES = {
    // South African official languages
    afrikaans: 'af',
    af: 'af',
    zulu: 'zu',
    isizulu: 'zu',
    zu: 'zu',
    xhosa: 'xh',
    isixhosa: 'xh',
    xh: 'xh',
    sepedi: 'nso',
    pedi: 'nso',
    'northern sotho': 'nso',
    nso: 'nso',
    sesotho: 'st',
    sotho: 'st',
    'southern sotho': 'st',
    st: 'st',
    setswana: 'tn',
    tswana: 'tn',
    tn: 'tn',
    tsonga: 'ts',
    xitsonga: 'ts',
    ts: 'ts',
    swati: 'ss',
    siswati: 'ss',
    ss: 'ss',
    venda: 've',
    tshivenda: 've',
    ve: 've',
    ndebele: 'nr',
    isindebele: 'nr',
    nr: 'nr',

    // Common international languages
    english: 'en',
    en: 'en',
    french: 'fr',
    francais: 'fr',
    fr: 'fr',
    spanish: 'es',
    espanol: 'es',
    es: 'es',
    portuguese: 'pt',
    portugues: 'pt',
    pt: 'pt',
    german: 'de',
    deutsch: 'de',
    de: 'de',
    italian: 'it',
    italiano: 'it',
    it: 'it',
    dutch: 'nl',
    nederlands: 'nl',
    nl: 'nl',
    chinese: 'zh',
    mandarin: 'zh',
    zh: 'zh',
    japanese: 'ja',
    ja: 'ja',
    hindi: 'hi',
    hi: 'hi',
    arabic: 'ar',
    ar: 'ar',
    russian: 'ru',
    ru: 'ru',
    swahili: 'sw',
    kiswahili: 'sw',
    sw: 'sw',
    shona: 'sn',
    sn: 'sn'
};

function normalizeLanguageCode(input) {
    if (typeof input !== 'string' || !input.trim()) return '';
    const clean = input.trim().toLowerCase().replace(/[-_]/g, ' ');
    if (LANGUAGE_ALIASES[clean]) return LANGUAGE_ALIASES[clean];
    const firstWord = clean.split(/\s+/)[0];
    if (LANGUAGE_ALIASES[firstWord]) return LANGUAGE_ALIASES[firstWord];
    return input.trim().toLowerCase().slice(0, 5);
}

function getLanguageDisplayName(code) {
    return LANGUAGE_NAMES[code] || code;
}

async function fetchGoogleTranslate(text, targetLang, sourceLang, fetchImpl) {
    const url = new URL('https://translate.googleapis.com/translate_a/single');
    url.search = new URLSearchParams({
        client: 'gtx',
        sl: sourceLang || 'auto',
        tl: targetLang,
        dt: 't',
        q: text
    }).toString();

    const response = await fetchImpl(url.toString(), {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) {
        throw new Error(`Google translate responded with HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) {
        throw new Error('Unexpected translation response structure.');
    }

    const translatedParts = data[0].map(item => item[0]).filter(Boolean);
    const translatedText = translatedParts.join('');
    if (!translatedText) {
        throw new Error('Empty translation output.');
    }

    const detectedSource = typeof data[2] === 'string' ? data[2] : (sourceLang !== 'auto' ? sourceLang : 'auto');

    return {
        translatedText,
        detectedSource,
        provider: 'google'
    };
}

async function fetchMyMemoryTranslate(text, targetLang, sourceLang, fetchImpl) {
    const src = (sourceLang && sourceLang !== 'auto') ? sourceLang : 'en';
    const langpair = `${src}|${targetLang}`;
    const url = new URL('https://api.mymemory.translated.net/get');
    url.search = new URLSearchParams({
        q: text,
        langpair
    }).toString();

    const response = await fetchImpl(url.toString(), {
        signal: AbortSignal.timeout(8000)
    });

    if (!response.ok) {
        throw new Error(`MyMemory responded with HTTP ${response.status}`);
    }

    const data = await response.json();
    const translatedText = data?.responseData?.translatedText;
    if (!translatedText) {
        throw new Error('Empty response from translation fallback.');
    }

    return {
        translatedText,
        detectedSource: src,
        provider: 'mymemory'
    };
}

async function translateText({ text, targetLanguage, sourceLanguage = 'auto' }, fetchImpl = fetch) {
    if (typeof text !== 'string' || !text.trim()) {
        throw new Error('Please provide text to translate.');
    }

    const trimmedText = text.trim();
    if (trimmedText.length > 2000) {
        throw new Error('Text exceeds maximum limit of 2000 characters.');
    }

    if (typeof targetLanguage !== 'string' || !targetLanguage.trim()) {
        throw new Error('Please provide a target language for translation.');
    }

    const targetCode = normalizeLanguageCode(targetLanguage);
    if (!targetCode) {
        throw new Error(`Unknown target language: “${targetLanguage}”.`);
    }

    const sourceCode = sourceLanguage ? normalizeLanguageCode(sourceLanguage) : 'auto';

    let result;
    try {
        result = await fetchGoogleTranslate(trimmedText, targetCode, sourceCode, fetchImpl);
    } catch (googleError) {
        try {
            result = await fetchMyMemoryTranslate(trimmedText, targetCode, sourceCode, fetchImpl);
        } catch (myMemoryError) {
            console.error('Translation providers failed:', googleError.message, myMemoryError.message);
            throw new Error('Translation service is temporarily unavailable. Please try again shortly.');
        }
    }

    return {
        originalText: trimmedText,
        translatedText: result.translatedText,
        sourceLanguage: getLanguageDisplayName(result.detectedSource),
        targetLanguage: getLanguageDisplayName(targetCode),
        sourceCode: result.detectedSource,
        targetCode,
        provider: result.provider
    };
}

module.exports = {
    LANGUAGE_NAMES,
    LANGUAGE_ALIASES,
    normalizeLanguageCode,
    getLanguageDisplayName,
    translateText
};
