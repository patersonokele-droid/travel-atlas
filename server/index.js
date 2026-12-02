import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const app = express();
const httpServer = createServer(app);
const port = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production' || process.argv.includes('--production');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const bucket = new Map();
app.use(express.json({ limit: '20kb' }));
function allowRequest(req, res, next) {
    const now = Date.now();
    const key = req.ip || 'unknown';
    const value = bucket.get(key);
    if (!value || now - value.start > 60_000)
        bucket.set(key, { count: 1, start: now });
    else if (value.count >= 45)
        return res.status(429).json({ error: 'A few too many requests. Please wait a minute and try again.' });
    else
        value.count++;
    next();
}
app.use('/api', allowRequest);
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/api/status', (_req, res) => res.json({ weatherConfigured: Boolean(process.env.OPENWEATHER_API_KEY), rapidApiConfigured: Boolean(process.env.RAPIDAPI_KEY), restCountriesConfigured: Boolean(process.env.REST_COUNTRIES_API_KEY) }));
let restCountriesCache = { expiresAt: 0, records: null };
function normalizeRestCountry(record) {
    const name = record.names?.common || record.names?.official || 'Unknown';
    const alpha2 = String(record.codes?.alpha_2 || '').toUpperCase();
    const alpha3 = String(record.codes?.alpha_3 || '').toUpperCase();
    const currencies = Object.fromEntries(Object.entries(record.currencies || {}).map(([code, value]) => [code, {
        name: typeof value === 'string' ? value : value?.name || value?.english_name || code,
        symbol: typeof value === 'object' ? value?.symbol || '' : '',
    }]));
    const languageEntries = Array.isArray(record.languages)
        ? record.languages.map((language, index) => [
            language?.iso_639_3 || language?.iso639_3 || language?.iso_639_1 || language?.code || `language-${index + 1}`,
            typeof language === 'string' ? language : language?.name || language?.english_name || language?.english || language?.native_name || language?.native || '',
        ])
        : Object.entries(record.languages || {}).map(([code, value]) => [code, typeof value === 'string' ? value : value?.name || value?.english_name || '']);
    const languages = Object.fromEntries(languageEntries.filter(([, label]) => label));
    const capital = (record.capitals || []).map((item) => typeof item === 'string' ? item : item?.name).filter(Boolean);
    const latitude = Number.isFinite(record.coordinates?.lat) ? record.coordinates.lat : null;
    const longitude = Number.isFinite(record.coordinates?.lng) ? record.coordinates.lng : null;
    const flagPng = record.flag?.url_png || (alpha2 ? `https://flagcdn.com/w320/${alpha2.toLowerCase()}.png` : '');
    const area = typeof record.area === 'number' ? record.area : record.area?.kilometers;
    return {
        name: { common: String(name), official: String(record.names?.official || name) },
        cca2: alpha2,
        cca3: alpha3 || alpha2 || String(name),
        capital,
        region: String(record.region || ''),
        subregion: String(record.subregion || ''),
        population: Number.isFinite(record.population) ? record.population : 0,
        flags: { png: flagPng, alt: record.flag?.description || `${name} flag` },
        currencies,
        languages,
        area: Number.isFinite(area) ? area : 0,
        timezones: Array.isArray(record.timezones) ? record.timezones : [],
        latlng: latitude !== null && longitude !== null ? [latitude, longitude] : [],
        continents: Array.isArray(record.continents) ? record.continents : [],
        maps: { googleMaps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(name)}` },
    };
}
app.get('/api/countries', async (_req, res) => {
    const apiKey = process.env.REST_COUNTRIES_API_KEY;
    if (!apiKey)
        return res.status(503).json({ error: 'REST_COUNTRIES_API_KEY is not configured. Add it to your local .env to enable live country data.' });
    if (restCountriesCache.records && Date.now() < restCountriesCache.expiresAt)
        return res.json({ countries: restCountriesCache.records, source: 'rest-countries-v5' });
    try {
        const records = [];
        for (let offset = 0; offset < 500; offset += 100) {
            const url = new URL('https://api.restcountries.com/countries/v5');
            url.searchParams.set('limit', '100');
            url.searchParams.set('offset', String(offset));
            url.searchParams.set('response_fields', 'names.common,names.official,codes.alpha_2,codes.alpha_3,capitals,region,subregion,population,flag.url_png,flag.description,currencies,languages,area.kilometers,timezones,coordinates.lat,coordinates.lng,continents');
            const response = await fetch(url, {
                headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
                signal: AbortSignal.timeout(12_000),
            });
            const body = await response.json().catch(() => null);
            if (!response.ok) {
                const providerMessage = body?.errors?.map((item) => item.message).filter(Boolean).join(' ');
                const message = response.status === 401
                    ? 'REST Countries rejected the configured key. Check REST_COUNTRIES_API_KEY in .env.'
                    : providerMessage || `REST Countries v5 returned HTTP ${response.status}.`;
                return res.status(response.status === 401 ? 401 : 502).json({ error: message });
            }
            const objects = body?.data?.objects;
            if (!Array.isArray(objects))
                return res.status(502).json({ error: 'REST Countries v5 returned an unexpected response. Using the bundled directory instead.' });
            records.push(...objects.map(normalizeRestCountry));
            if (body.data.meta?.more === false || objects.length < 100)
                break;
        }
        if (!records.length)
            return res.status(502).json({ error: 'REST Countries v5 returned an empty directory.' });
        restCountriesCache = { expiresAt: Date.now() + 30 * 60_000, records };
        res.setHeader('Cache-Control', 'private, max-age=1800');
        return res.json({ countries: records, source: 'rest-countries-v5' });
    }
    catch {
        return res.status(502).json({ error: 'REST Countries v5 could not be reached. The bundled country directory will be used.' });
    }
});
app.get('/api/places/search', async (req, res) => {
    const name = String(req.query.name || '').trim();
    if (name.length < 2 || name.length > 100)
        return res.status(400).json({ error: 'Enter a location name between 2 and 100 characters.' });
    try {
        const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
        url.searchParams.set('name', name);
        url.searchParams.set('count', '20');
        url.searchParams.set('language', 'en');
        url.searchParams.set('format', 'json');
        const response = await fetch(url, { signal: AbortSignal.timeout(8_000) });
        const data = await response.json();
        if (!response.ok || data.error)
            return res.status(502).json({ error: data.reason || 'Location lookup is temporarily unavailable.' });
        const normalize = (value) => String(value || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/g, ' ');
        const [requestedPlace, ...qualifiers] = name.split(',').map(normalize).filter(Boolean);
        const seenPlaces = new Set();
        const results = Array.isArray(data.results) ? data.results
            .filter((place) => {
            const placeName = normalize(place.name);
            if (qualifiers.length ? placeName !== requestedPlace : !placeName.startsWith(requestedPlace))
                return false;
            const locationContext = normalize(`${place.admin1 || ''} ${place.country || ''} ${place.country_code || ''}`);
            return qualifiers.every((qualifier) => locationContext.includes(qualifier));
        })
            .filter((place) => {
            const identity = normalize(`${place.name}|${place.admin1}|${place.country}|${place.country_code}`);
            if (seenPlaces.has(identity))
                return false;
            seenPlaces.add(identity);
            return true;
        })
            .slice(0, 8).map((place) => ({
            name: String(place.name || ''),
            country: String(place.country || ''),
            country_code: String(place.country_code || '').toUpperCase(),
            admin1: String(place.admin1 || ''),
            feature_code: String(place.feature_code || ''),
        })) : [];
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.json({ results });
    }
    catch {
        return res.status(502).json({ error: 'Location lookup could not reach its provider. Search a country or capital instead.' });
    }
});
async function weatherRequest(req, res, endpoint) {
    const city = String(req.query.city || '').trim();
    if (!city || city.length > 100)
        return res.status(400).json({ error: 'Enter a city name up to 100 characters.' });
    const key = process.env.OPENWEATHER_API_KEY;
    if (!key)
        return res.status(503).json({ error: 'Add an OpenWeather API key in protected project settings to enable live weather.' });
    try {
        const url = new URL(`https://api.openweathermap.org/data/2.5/${endpoint}`);
        url.searchParams.set('q', city);
        url.searchParams.set('appid', key);
        url.searchParams.set('units', 'metric');
        const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
        const data = await response.json();
        if (!response.ok)
            return res.status(response.status === 404 ? 404 : 502).json({ error: data.message || 'OpenWeather could not find that location.' });
        res.setHeader('Cache-Control', 'no-store');
        return res.json(data);
    }
    catch {
        return res.status(502).json({ error: 'Weather provider did not respond. Please try again shortly.' });
    }
}
app.get('/api/weather', (req, res) => void weatherRequest(req, res, 'weather'));
app.get('/api/forecast', (req, res) => void weatherRequest(req, res, 'forecast'));
const BOOKING_HOST = 'booking-com15.p.rapidapi.com';
function bookingErrorMessage(message, fallback) {
    if (Array.isArray(message)) return message.map((item) => typeof item === 'string' ? item : Object.entries(item || {}).map(([key, value]) => `${key}: ${value}`).join(' ')).join(' · ') || fallback;
    if (typeof message === 'string' && message.trim()) return message;
    return fallback;
}
async function bookingRequest(path, params) {
    const apiKey = process.env.RAPIDAPI_KEY;
    if (!apiKey) {
        const error = new Error('Booking.com hotel search is not configured. Add RAPIDAPI_KEY in protected project settings.');
        error.status = 503;
        throw error;
    }
    const url = new URL(`https://${BOOKING_HOST}${path}`);
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && String(value) !== '') url.searchParams.set(key, String(value));
    }
    const response = await fetch(url, {
        headers: { 'X-RapidAPI-Key': apiKey, 'X-RapidAPI-Host': BOOKING_HOST, Accept: 'application/json' },
        signal: AbortSignal.timeout(15_000),
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
        const error = new Error(bookingErrorMessage(body?.message, `DataCrawler returned HTTP ${response.status}. Check your RapidAPI subscription and quota.`));
        error.status = response.status === 429 ? 429 : 502;
        throw error;
    }
    if (body?.status === false) {
        const error = new Error(bookingErrorMessage(body.message, 'DataCrawler could not complete this search. Check the search details and try again.'));
        error.status = 422;
        throw error;
    }
    return body;
}
function sendBookingError(res, error, fallback) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') return res.status(504).json({ error: 'Booking.com search took too long. Please try again.' });
    return res.status(error?.status || 502).json({ error: error?.message || fallback });
}
app.get('/api/booking/destinations', async (req, res) => {
    const query = String(req.query.query || '').trim();
    if (query.length < 2 || query.length > 100) return res.status(400).json({ error: 'Enter a destination between 2 and 100 characters.' });
    try {
        const body = await bookingRequest('/api/v1/hotels/searchDestination', { query });
        const data = Array.isArray(body?.data) ? body.data : [];
        res.setHeader('Cache-Control', 'private, max-age=60');
        return res.json({ data });
    }
    catch (error) {
        return sendBookingError(res, error, 'Booking.com destination search could not be completed.');
    }
});
function isISODate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
app.post('/api/booking/hotels', async (req, res) => {
    const { dest_id, search_type, arrival_date, departure_date, adults, room_qty, children_age, currency_code, languagecode } = req.body || {};
    if ((typeof dest_id !== 'string' && typeof dest_id !== 'number') || String(dest_id).length > 100 || !String(dest_id).trim()) return res.status(400).json({ error: 'Choose a valid Booking.com destination.' });
    if (typeof search_type !== 'string' || search_type.length > 40 || !/^[a-z][a-z0-9_-]*$/i.test(search_type)) return res.status(400).json({ error: 'The selected destination is missing a valid search type. Choose it again.' });
    if (!isISODate(arrival_date) || !isISODate(departure_date) || departure_date <= arrival_date) return res.status(400).json({ error: 'Use valid stay dates and make sure check-out is after check-in.' });
    if (!Number.isInteger(adults) || adults < 1 || adults > 30) return res.status(400).json({ error: 'Choose between 1 and 30 adults.' });
    if (!Number.isInteger(room_qty) || room_qty < 1 || room_qty > 30) return res.status(400).json({ error: 'Choose between 1 and 30 rooms.' });
    if (children_age !== undefined && (typeof children_age !== 'string' || children_age.length > 100 || !/^(?:[0-9]|1[0-7])(?:,(?:[0-9]|1[0-7]))*$/.test(children_age))) return res.status(400).json({ error: 'Child ages must be comma-separated whole numbers from 0 to 17.' });
    if (typeof currency_code !== 'string' || !/^[A-Z]{3}$/.test(currency_code)) return res.status(400).json({ error: 'Choose a valid three-letter currency code.' });
    if (typeof languagecode !== 'string' || !/^[a-z]{2}(?:-[a-z]{2,3})?$/i.test(languagecode)) return res.status(400).json({ error: 'Choose a valid language code, such as en-us.' });
    try {
        const body = await bookingRequest('/api/v1/hotels/searchHotels', { dest_id, search_type, arrival_date, departure_date, adults, room_qty, children_age, currency_code, languagecode });
        res.setHeader('Cache-Control', 'no-store');
        return res.json({ data: body?.data || {} });
    }
    catch (error) {
        return sendBookingError(res, error, 'Booking.com hotel search could not be completed.');
    }
});
if (isProduction) {
    app.use(express.static(path.join(root, 'dist'), { maxAge: '1h', index: false }));
    app.use((_req, res) => res.sendFile(path.join(root, 'dist', 'index.html')));
}
else {
    const vite = await createViteServer({
        root,
        appType: 'custom',
        server: {
            middlewareMode: true,
            // Share Express's listening server with Vite so the Preview proxy can forward HMR upgrades.
            hmr: { server: httpServer },
        },
    });
    app.use(vite.middlewares);
    app.use(async (req, res, next) => {
        const url = req.originalUrl;
        try {
            let html = await (await import('node:fs/promises')).readFile(path.join(root, 'index.html'), 'utf-8');
            html = await vite.transformIndexHtml(url, html);
            res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
        }
        catch (error) {
            vite.ssrFixStacktrace(error);
            next(error);
        }
    });
}
httpServer.listen(port, '0.0.0.0', () => console.log(`Atlas & Elsewhere listening on :${port}`));
