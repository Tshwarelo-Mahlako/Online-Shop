const test = require('node:test');
const assert = require('node:assert/strict');
const { getForecastWindow, getWeatherForecast, isIsoDate } = require('../server/tools/weatherTool');

test('validates ISO calendar dates', () => {
    assert.equal(isIsoDate('2026-10-23'), true);
    assert.equal(isIsoDate('2026-02-30'), false);
    assert.equal(isIsoDate('23-10-2026'), false);
});

test('limits forecast dates to the 16-day Open-Meteo window', () => {
    const now = new Date('2026-10-22T10:00:00.000Z');
    assert.deepEqual(getForecastWindow(now), {
        first: '2026-10-22',
        last: '2026-11-06'
    });
});

test('returns a city-level forecast and summary for a supported date', async () => {
    const requests = [];
    const fetchMock = async (url) => {
        requests.push(new URL(url));
        return {
            ok: true,
            json: async () => ({
                daily: {
                    time: ['2026-10-23'],
                    weather_code: [61],
                    temperature_2m_min: [12],
                    temperature_2m_max: [18],
                    precipitation_probability_max: [70],
                    precipitation_sum: [4.2],
                    wind_speed_10m_max: [25]
                }
            })
        };
    };

    const forecast = await getWeatherForecast(
        { city: 'Cape Town', date: '2026-10-23' },
        fetchMock,
        new Date('2026-10-22T10:00:00.000Z')
    );

    assert.equal(forecast.location, 'Cape Town, Western Cape');
    assert.equal(forecast.description, 'slight rain');
    assert.equal(forecast.icon, '🌧️');
    assert.equal(forecast.outlook, 'Unsettled or wet weather is possible.');
    assert.equal(forecast.precipitationProbabilityPercent, 70);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].searchParams.get('timezone'), 'Africa/Johannesburg');
});

test('resolves Witbank locally without a geocoding request and marks clear skies', async () => {
    const requests = [];
    const fetchMock = async (url) => {
        requests.push(new URL(url));
        return {
            ok: true,
            json: async () => ({
                daily: {
                    time: ['2026-10-23'],
                    weather_code: [0],
                    temperature_2m_min: [12],
                    temperature_2m_max: [25],
                    precipitation_probability_max: [0],
                    precipitation_sum: [0],
                    wind_speed_10m_max: [10]
                }
            })
        };
    };

    const forecast = await getWeatherForecast(
        { city: 'Witbank, Mpumalanga', date: '2026-10-23' },
        fetchMock,
        new Date('2026-10-22T10:00:00.000Z')
    );

    assert.equal(forecast.location, 'Witbank, Mpumalanga');
    assert.equal(forecast.icon, '☀️');
    assert.equal(requests.length, 1);
    assert.equal(requests[0].hostname, 'api.open-meteo.com');
});

test('does not call the weather service for a date outside the forecast window', async () => {
    let requested = false;
    await assert.rejects(
        getWeatherForecast(
            { city: 'Durban', date: '2026-11-07' },
            async () => {
                requested = true;
            },
            new Date('2026-10-22T10:00:00.000Z')
        ),
        /not available that far ahead/
    );
    assert.equal(requested, false);
});

test('reports when no South African city matches', async () => {
    await assert.rejects(
        getWeatherForecast(
            { city: 'Unknown Place', date: '2026-10-23' },
            async () => ({ ok: true, json: async () => ({ results: [] }) }),
            new Date('2026-10-22T10:00:00.000Z')
        ),
        /couldn't find/
    );
});
