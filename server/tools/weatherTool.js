const deliveryDates = require('./deliveryDates');

const timezone = 'Africa/Johannesburg';
const forecastDays = 16;

const weatherDescriptions = new Map([
    [0, 'clear sky'],
    [1, 'mainly clear'],
    [2, 'partly cloudy'],
    [3, 'overcast'],
    [45, 'fog'],
    [48, 'freezing fog'],
    [51, 'light drizzle'],
    [53, 'moderate drizzle'],
    [55, 'dense drizzle'],
    [56, 'light freezing drizzle'],
    [57, 'dense freezing drizzle'],
    [61, 'slight rain'],
    [63, 'moderate rain'],
    [65, 'heavy rain'],
    [66, 'light freezing rain'],
    [67, 'heavy freezing rain'],
    [71, 'slight snowfall'],
    [73, 'moderate snowfall'],
    [75, 'heavy snowfall'],
    [77, 'snow grains'],
    [80, 'slight rain showers'],
    [81, 'moderate rain showers'],
    [82, 'violent rain showers'],
    [85, 'slight snow showers'],
    [86, 'heavy snow showers'],
    [95, 'thunderstorm'],
    [96, 'thunderstorm with slight hail'],
    [99, 'thunderstorm with heavy hail']
]);

const weatherIcons = new Map([
    [0, '☀️'],
    [1, '🌤️'],
    [2, '⛅'],
    [3, '☁️'],
    [45, '🌫️'],
    [48, '🌫️'],
    [51, '🌦️'],
    [53, '🌦️'],
    [55, '🌧️'],
    [56, '🌧️'],
    [57, '🌧️'],
    [61, '🌧️'],
    [63, '🌧️'],
    [65, '🌧️'],
    [66, '🌧️'],
    [67, '🌧️'],
    [71, '❄️'],
    [73, '❄️'],
    [75, '❄️'],
    [77, '❄️'],
    [80, '🌦️'],
    [81, '🌧️'],
    [82, '🌧️'],
    [85, '❄️'],
    [86, '❄️'],
    [95, '⛈️'],
    [96, '⛈️'],
    [99, '⛈️']
]);

function getWeatherIcon(code) {
    return weatherIcons.get(code) || '🌡️';
}

function normalizeCity(value) {
    return String(value)
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

const localLocations = [
    { name: 'Witbank', admin1: 'Mpumalanga', aliases: ['witbank', 'emalahleni'], latitude: -25.8762, longitude: 29.2100 },
    { name: 'Johannesburg', admin1: 'Gauteng', aliases: ['johannesburg', 'jhb'], latitude: -26.2041, longitude: 28.0473 },
    { name: 'Soweto', admin1: 'Gauteng', aliases: ['soweto'], latitude: -26.2667, longitude: 27.8667 },
    { name: 'Pretoria', admin1: 'Gauteng', aliases: ['pretoria', 'tshwane'], latitude: -25.7479, longitude: 28.2293 },
    { name: 'Midrand', admin1: 'Gauteng', aliases: ['midrand'], latitude: -25.9948, longitude: 28.1403 },
    { name: 'Vanderbijlpark', admin1: 'Gauteng', aliases: ['vanderbijlpark'], latitude: -26.7361, longitude: 27.8333 },
    { name: 'Cape Town', admin1: 'Western Cape', aliases: ['cape town', 'capetown'], latitude: -33.9249, longitude: 18.4241 },
    { name: 'Stellenbosch', admin1: 'Western Cape', aliases: ['stellenbosch'], latitude: -33.9321, longitude: 18.8602 },
    { name: 'George', admin1: 'Western Cape', aliases: ['george'], latitude: -33.9628, longitude: 22.4554 },
    { name: 'Knysna', admin1: 'Western Cape', aliases: ['knysna'], latitude: -34.0407, longitude: 23.0468 },
    { name: 'Durban', admin1: 'KwaZulu-Natal', aliases: ['durban'], latitude: -29.8587, longitude: 31.0218 },
    { name: 'Pietermaritzburg', admin1: 'KwaZulu-Natal', aliases: ['pietermaritzburg'], latitude: -29.6001, longitude: 30.3808 },
    { name: 'Richards Bay', admin1: 'KwaZulu-Natal', aliases: ['richards bay'], latitude: -28.7767, longitude: 32.0361 },
    { name: 'Nelspruit', admin1: 'Mpumalanga', aliases: ['nelspruit', 'mbombela'], latitude: -25.4756, longitude: 30.9694 },
    { name: 'Polokwane', admin1: 'Limpopo', aliases: ['polokwane'], latitude: -23.9045, longitude: 29.4689 },
    { name: 'Bloemfontein', admin1: 'Free State', aliases: ['bloemfontein'], latitude: -29.0852, longitude: 26.1596 },
    { name: 'Welkom', admin1: 'Free State', aliases: ['welkom'], latitude: -27.8644, longitude: 26.8656 },
    { name: 'Gqeberha', admin1: 'Eastern Cape', aliases: ['gqeberha', 'port elizabeth'], latitude: -33.9649, longitude: 25.6012 },
    { name: 'East London', admin1: 'Eastern Cape', aliases: ['east london'], latitude: -32.9836, longitude: 27.9160 },
    { name: 'Kimberley', admin1: 'Northern Cape', aliases: ['kimberley'], latitude: -28.7386, longitude: 24.7869 },
    { name: 'Upington', admin1: 'Northern Cape', aliases: ['upington'], latitude: -28.4560, longitude: 21.2349 },
    { name: 'Rustenburg', admin1: 'North West', aliases: ['rustenburg'], latitude: -25.6650, longitude: 27.2247 },
    { name: 'Klerksdorp', admin1: 'North West', aliases: ['klerksdorp'], latitude: -26.8569, longitude: 26.6602 }
];

function isIsoDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getForecastWindow(now = new Date()) {
    const today = deliveryDates.getSouthAfricanDate(now);
    const lastDate = new Date(`${today}T00:00:00.000Z`);
    lastDate.setUTCDate(lastDate.getUTCDate() + forecastDays - 1);
    return {
        first: today,
        last: lastDate.toISOString().slice(0, 10)
    };
}

async function fetchJson(fetchImpl, url, options = {}) {
    let response;
    try {
        response = await fetchImpl(url, { ...options, signal: AbortSignal.timeout(10000) });
    } catch {
        throw new Error('The weather service could not be reached. Please try again later.');
    }
    if (!response.ok) {
        throw new Error('The weather service is temporarily unavailable. Please try again later.');
    }
    try {
        return await response.json();
    } catch {
        throw new Error('The weather service returned an unreadable forecast. Please try again later.');
    }
}

async function resolveLocation(cityName, fetchImpl) {
    const normalized = normalizeCity(cityName);
    const local = localLocations.find(entry => entry.aliases.some(alias => normalizeCity(alias) === normalized));
    if (local) {
        return {
            name: local.name,
            admin1: local.admin1,
            latitude: local.latitude,
            longitude: local.longitude
        };
    }

    const geocodingUrl = new URL('https://nominatim.openstreetmap.org/search');
    geocodingUrl.search = new URLSearchParams({
        q: `${cityName}, South Africa`,
        format: 'json',
        limit: '1',
        countrycodes: 'za',
        addressdetails: '1'
    }).toString();
    const results = await fetchJson(fetchImpl, geocodingUrl, {
        headers: { 'User-Agent': 'ELITE-Shop/1.0 (ELITE weather assistant)' }
    });
    const place = Array.isArray(results) ? results[0] : null;
    const latitude = place ? Number(place.lat) : NaN;
    const longitude = place ? Number(place.lon) : NaN;
    if (!place || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        throw new Error(`I couldn't find “${cityName}” in South Africa. Please check the city or town name.`);
    }
    const address = place.address || {};
    return {
        name: place.name || cityName,
        admin1: address.state || address.region || '',
        latitude,
        longitude
    };
}

async function getWeatherForecast({ city, date }, fetchImpl = fetch, now = new Date()) {
    if (typeof city !== 'string' || !city.trim() || city.trim().length > 100 || /[\r\n]/.test(city)) {
        throw new Error('Please provide a South African city or town for the forecast.');
    }
    const cityName = city.trim().split(',')[0].trim();
    if (!isIsoDate(date)) {
        throw new Error('Please provide the delivery date in YYYY-MM-DD format.');
    }

    const window = getForecastWindow(now);
    if (date < window.first) {
        throw new Error('A forecast is only available for today or a future date.');
    }
    if (date > window.last) {
        throw new Error(`A reliable forecast is not available that far ahead. Open-Meteo currently provides up to ${window.last}; please check again closer to delivery.`);
    }

    const location = await resolveLocation(cityName, fetchImpl);

    const forecastUrl = new URL('https://api.open-meteo.com/v1/forecast');
    forecastUrl.search = new URLSearchParams({
        latitude: String(location.latitude),
        longitude: String(location.longitude),
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max',
        start_date: date,
        end_date: date,
        timezone
    }).toString();
    const forecast = await fetchJson(fetchImpl, forecastUrl);
    const index = forecast.daily?.time?.indexOf(date) ?? -1;
    if (index < 0) {
        throw new Error('There is no forecast available for that date yet. Please check again closer to delivery.');
    }

    const daily = forecast.daily;
    const weatherCode = daily.weather_code?.[index];
    const precipitationChance = daily.precipitation_probability_max?.[index];
    const precipitation = daily.precipitation_sum?.[index];
    const windSpeed = daily.wind_speed_10m_max?.[index];
    const disruptiveWeather = weatherCode >= 95
        || windSpeed >= 60
        || precipitation >= 20;
    const unsettledWeather = disruptiveWeather
        || [45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86].includes(weatherCode)
        || precipitationChance >= 40
        || windSpeed >= 40;

    return {
        location: [location.name, location.admin1].filter(Boolean).join(', '),
        date,
        description: weatherDescriptions.get(weatherCode) || 'conditions not specified',
        icon: getWeatherIcon(weatherCode),
        outlook: disruptiveWeather
            ? 'Potentially disruptive weather is forecast.'
            : unsettledWeather
                ? 'Unsettled or wet weather is possible.'
                : 'Conditions look generally favorable.',
        temperatureCelsius: {
            minimum: daily.temperature_2m_min?.[index] ?? null,
            maximum: daily.temperature_2m_max?.[index] ?? null
        },
        precipitationProbabilityPercent: precipitationChance ?? null,
        precipitationMillimeters: precipitation ?? null,
        maximumWindKilometersPerHour: windSpeed ?? null,
        note: 'This is a city-level forecast, not a delivery guarantee. Weather can change; check again closer to the date.'
    };
}

module.exports = {
    getForecastWindow,
    getWeatherForecast,
    isIsoDate
};
