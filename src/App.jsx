import { useEffect, useMemo, useState } from 'react';
import { ArrowDownRight, ArrowLeftRight, ArrowRight, ArrowUpRight, Bookmark, Check, Cloud, Compass, Globe2, Heart, MapPin, Menu, Search, Settings2, ShieldCheck, Sun, Wind, X, } from 'lucide-react';
const IMAGE = {
    hero: '/manus-storage/async-images/LALPyPNgdSD5raoZO3977P/image-1.webp',
    coast: '/images/halkidiki-coast.jpg',
    kyoto: '/images/kyoto-shrine.jpg',
    street: '/images/kyoto-street.jpg',
    iceland: '/images/iceland-waterfall.jpg',
    morocco: '/images/marrakech-medina.jpg',
    portugal: '/images/lisbon-tram.jpg',
    thailand: '/images/bangkok-wat-arun.jpg',
};
const COUNTRY_CARD_IMAGES = {
    Greece: IMAGE.coast, Japan: IMAGE.street, Iceland: IMAGE.iceland,
    Morocco: IMAGE.morocco, Portugal: IMAGE.portugal, Thailand: IMAGE.thailand,
};
const FALLBACK_COUNTRIES = [
    { name: { common: 'Japan', official: 'Japan' }, cca3: 'JPN', capital: ['Tokyo'], region: 'Asia', subregion: 'Eastern Asia', population: 123294513, flags: { png: 'https://flagcdn.com/w320/jp.png' }, currencies: { JPY: { name: 'Japanese yen', symbol: '¥' } }, languages: { jpn: 'Japanese' }, area: 377975, latlng: [36, 138], continents: ['Asia'] },
    { name: { common: 'Greece', official: 'Hellenic Republic' }, cca3: 'GRC', capital: ['Athens'], region: 'Europe', subregion: 'Southern Europe', population: 10341277, flags: { png: 'https://flagcdn.com/w320/gr.png' }, currencies: { EUR: { name: 'Euro', symbol: '€' } }, languages: { ell: 'Greek' }, area: 131990, latlng: [39, 22], continents: ['Europe'] },
    { name: { common: 'Portugal', official: 'Portuguese Republic' }, cca3: 'PRT', capital: ['Lisbon'], region: 'Europe', subregion: 'Southern Europe', population: 10425292, flags: { png: 'https://flagcdn.com/w320/pt.png' }, currencies: { EUR: { name: 'Euro', symbol: '€' } }, languages: { por: 'Portuguese' }, area: 92090, latlng: [39.5, -8], continents: ['Europe'] },
    { name: { common: 'Morocco', official: 'Kingdom of Morocco' }, cca3: 'MAR', capital: ['Rabat'], region: 'Africa', subregion: 'Northern Africa', population: 37840044, flags: { png: 'https://flagcdn.com/w320/ma.png' }, currencies: { MAD: { name: 'Moroccan dirham', symbol: 'د.م.' } }, languages: { ara: 'Arabic', ber: 'Amazigh' }, area: 446550, latlng: [32, -5], continents: ['Africa'] },
    { name: { common: 'Iceland', official: 'Iceland' }, cca3: 'ISL', capital: ['Reykjavik'], region: 'Europe', subregion: 'Northern Europe', population: 393349, flags: { png: 'https://flagcdn.com/w320/is.png' }, currencies: { ISK: { name: 'Icelandic króna', symbol: 'kr' } }, languages: { isl: 'Icelandic' }, area: 103000, latlng: [65, -18], continents: ['Europe'] },
    { name: { common: 'Thailand', official: 'Kingdom of Thailand' }, cca3: 'THA', capital: ['Bangkok'], region: 'Asia', subregion: 'South-Eastern Asia', population: 71697030, flags: { png: 'https://flagcdn.com/w320/th.png' }, currencies: { THB: { name: 'Thai baht', symbol: '฿' } }, languages: { tha: 'Thai' }, area: 513120, latlng: [15, 100], continents: ['Asia'] },
];
const REGIONS = ['All places', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];
const FEATURED_COUNTRIES = ['Greece', 'Iceland', 'Japan', 'Morocco', 'Portugal', 'Thailand'];
const formatNumber = (n) => new Intl.NumberFormat(undefined, { notation: n > 1e8 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n);
const titleCase = (s = '') => s.replace(/\b\w/g, (c) => c.toUpperCase());
function getCountryAlpha2(country) {
    if (country.cca2)
        return String(country.cca2).toUpperCase();
    const match = country.flags?.png?.match(/\/([a-z]{2})\.png(?:\?.*)?$/i);
    return match ? match[1].toUpperCase() : '';
}
async function api(path, options) {
    const response = await fetch(path, options);
    const body = await response.json();
    if (!response.ok)
        throw new Error(body.error || 'Something went wrong. Please try again.');
    return body;
}
function Logo() {
    return <a href="#top" className="brand" aria-label="Atlas & Elsewhere home"><span className="brand-mark"><Compass size={19} strokeWidth={1.7}/></span><span>atlas<span className="brand-amp">&</span><i>elsewhere</i></span></a>;
}
function App() {
    const [countries, setCountries] = useState(FALLBACK_COUNTRIES);
    const [countryLoading, setCountryLoading] = useState(true);
    const [countryError, setCountryError] = useState('');
    const [placeLookup, setPlaceLookup] = useState({ query: '', countryCodes: [], locations: [], loading: false, notice: '' });
    const [query, setQuery] = useState('');
    const [region, setRegion] = useState('All places');
    const [countryLimit, setCountryLimit] = useState(6);
    const [activeCountry, setActiveCountry] = useState(null);
    const [weatherCity, setWeatherCity] = useState('Lisbon');
    const [weatherInput, setWeatherInput] = useState('');
    const [weather, setWeather] = useState(null);
    const [forecast, setForecast] = useState(null);
    const [weatherError, setWeatherError] = useState('');
    const [weatherLoading, setWeatherLoading] = useState(false);
    const [weatherConfigured, setWeatherConfigured] = useState(false);
    const [rapidApiConfigured, setRapidApiConfigured] = useState(false);
    const [destinationQuery, setDestinationQuery] = useState('');
    const [destinationResults, setDestinationResults] = useState([]);
    const [selectedDestination, setSelectedDestination] = useState(null);
    const [destinationState, setDestinationState] = useState('idle');
    const [destinationMessage, setDestinationMessage] = useState('');
    const [checkIn, setCheckIn] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 14); return d.toISOString().slice(0, 10); });
    const [checkOut, setCheckOut] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 17); return d.toISOString().slice(0, 10); });
    const [adults, setAdults] = useState(2);
    const [rooms, setRooms] = useState(1);
    const [childrenAges, setChildrenAges] = useState([]);
    const [hotelState, setHotelState] = useState('idle');
    const [hotelMessage, setHotelMessage] = useState('');
    const [hotels, setHotels] = useState([]);
    const [hotelSearchSummary, setHotelSearchSummary] = useState('');
    const [bookingCurrency, setBookingCurrency] = useState('USD');
    const [currencyCodes] = useState(['USD', 'EUR', 'JPY', 'GBP', 'CAD', 'AUD', 'MAD', 'THB', 'ISK', 'CHF', 'SGD', 'MXN']);
    const [fromCurrency, setFromCurrency] = useState('USD');
    const [toCurrency, setToCurrency] = useState('EUR');
    const [amount, setAmount] = useState('100');
    const [converted, setConverted] = useState(null);
    const [rate, setRate] = useState(null);
    const [currencyStatus, setCurrencyStatus] = useState('Fetching live exchange rate…');
    const [currencyError, setCurrencyError] = useState('');
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [saved, setSaved] = useState([]);
    useEffect(() => {
        let mounted = true;
        api('/api/countries')
            .then((payload) => {
            if (!Array.isArray(payload.countries) || !payload.countries.length)
                throw new Error('REST Countries v5 returned an empty directory.');
            if (mounted) {
                setCountries(payload.countries);
                setCountryError('');
            }
        })
            .catch(async (liveError) => {
            if (!mounted)
                return;
            try {
                const response = await fetch('/data/countries-fallback.json');
                if (!response.ok)
                    throw new Error('Bundled country directory is unavailable.');
                const fallback = await response.json();
                if (!Array.isArray(fallback) || !fallback.length)
                    throw new Error('Bundled country directory is empty.');
                if (mounted) {
                    setCountries(fallback);
                    const message = String(liveError?.message || '');
                    setCountryError(message.includes('REST_COUNTRIES_API_KEY')
                        ? 'Live country details are unavailable until the country data key is added in project settings.'
                        : 'Live country details are temporarily unavailable.');
                }
            }
            catch {
                if (mounted)
                    setCountryError('Country details are temporarily unavailable. Please try again later.');
            }
        })
            .finally(() => { if (mounted)
            setCountryLoading(false); });
        api('/api/status').then((s) => { setWeatherConfigured(s.weatherConfigured); setRapidApiConfigured(s.rapidApiConfigured); if (s.weatherConfigured)
            void loadWeather('Lisbon'); }).catch(() => { setWeatherConfigured(false); setRapidApiConfigured(false); });
        const stored = localStorage.getItem('atlas-saved');
        if (stored)
            try {
                setSaved(JSON.parse(stored));
            }
            catch { /* ignore stale local state */ }
        return () => { mounted = false; };
    }, []);
    const countryMatches = useMemo(() => {
        const needle = query.trim().toLocaleLowerCase();
        return countries.filter((c) => (region === 'All places' || c.region === region)
            && (!needle || `${c.name.common} ${c.capital?.[0] || ''} ${c.region}`.toLocaleLowerCase().includes(needle)))
            .sort((a, b) => {
            if (!needle && region === 'All places') {
                const aRank = FEATURED_COUNTRIES.indexOf(a.name.common);
                const bRank = FEATURED_COUNTRIES.indexOf(b.name.common);
                if (aRank !== bRank)
                    return (aRank < 0 ? 999 : aRank) - (bRank < 0 ? 999 : bRank);
            }
            return a.name.common.localeCompare(b.name.common);
        });
    }, [countries, query, region]);
    useEffect(() => {
        const name = query.trim();
        if (name.length < 2 || countryMatches.length > 0) {
            setPlaceLookup({ query: name, countryCodes: [], locations: [], loading: false, notice: '' });
            return;
        }
        const controller = new AbortController();
        setPlaceLookup({ query: name, countryCodes: [], locations: [], loading: true, notice: 'Searching city and place names…' });
        const timer = window.setTimeout(async () => {
            try {
                const payload = await api(`/api/places/search?name=${encodeURIComponent(name)}`, { signal: controller.signal });
                const locations = Array.isArray(payload.results) ? payload.results : [];
                const codes = [...new Set(locations.map((place) => place.country_code).filter(Boolean))];
                const availableCodes = codes.filter((code) => countries.some((country) => getCountryAlpha2(country) === code));
                if (!controller.signal.aborted) {
                    setPlaceLookup({
                        query: name,
                        countryCodes: availableCodes,
                        locations,
                        loading: false,
                        notice: locations.length
                            ? `Found ${locations.length} unique place result${locations.length === 1 ? '' : 's'} for “${name}”. Place, region, and country are listed below.`
                            : 'No matching location found. Try a city, capital, or country name.',
                    });
                }
            }
            catch {
                if (!controller.signal.aborted) {
                    setPlaceLookup({ query: name, countryCodes: [], locations: [], loading: false, notice: 'City lookup is unavailable. You can still search country names and capitals.' });
                }
            }
        }, 350);
        return () => { window.clearTimeout(timer); controller.abort(); };
    }, [query, countryMatches.length, countries]);
    const filteredCountries = useMemo(() => {
        if (countryMatches.length > 0)
            return countryMatches;
        if (placeLookup.query !== query.trim() || !placeLookup.countryCodes.length)
            return [];
        const codes = new Set(placeLookup.countryCodes);
        return countries.filter((country) => codes.has(getCountryAlpha2(country))
            && (region === 'All places' || country.region === region));
    }, [countryMatches, countries, placeLookup, query, region]);
    const visibleCountries = filteredCountries.slice(0, countryLimit);
    useEffect(() => { setCountryLimit(6); }, [query, region]);
    const currencyList = useMemo(() => {
        const found = new Set(currencyCodes);
        countries.forEach((c) => Object.keys(c.currencies || {}).forEach((code) => found.add(code)));
        return [...found].sort();
    }, [countries, currencyCodes]);
    useEffect(() => {
        if (!amount || Number(amount) < 0) {
            setConverted(null);
            return;
        }
        if (fromCurrency === toCurrency) {
            setRate(1);
            setConverted(Number(amount));
            setCurrencyStatus('Same-currency calculation');
            setCurrencyError('');
            return;
        }
        const controller = new AbortController();
        setCurrencyStatus('Updating live rate…');
        fetch(`https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(fromCurrency)}&symbols=${encodeURIComponent(toCurrency)}`, { signal: controller.signal })
            .then(async (r) => { if (!r.ok)
            throw new Error('This currency pair is not available from the rate source.'); return r.json(); })
            .then((data) => {
            const currentRate = data.rates[toCurrency];
            if (!currentRate)
                throw new Error('No live rate returned for this pair.');
            setRate(currentRate);
            setConverted(Number(amount) * currentRate);
            setCurrencyStatus(`Live rate · Frankfurter · ${data.date}`);
            setCurrencyError('');
        }).catch((e) => { if (e.name !== 'AbortError') {
            setRate(null);
            setConverted(null);
            setCurrencyError(e.message);
            setCurrencyStatus('Live rate unavailable');
        } });
        return () => controller.abort();
    }, [fromCurrency, toCurrency, amount]);
    async function loadWeather(city) {
        if (!city.trim())
            return;
        setWeatherLoading(true);
        setWeatherError('');
        setWeather(null);
        setForecast(null);
        try {
            const [current, upcoming] = await Promise.all([
                api(`/api/weather?city=${encodeURIComponent(city.trim())}`),
                api(`/api/forecast?city=${encodeURIComponent(city.trim())}`),
            ]);
            setWeather(current);
            setForecast(upcoming);
            setWeatherCity(current.name);
            setWeatherConfigured(true);
        }
        catch (e) {
            setWeatherError(e instanceof Error ? e.message : 'Weather could not be loaded.');
        }
        finally {
            setWeatherLoading(false);
        }
    }
    function openCountry(country) {
        setActiveCountry(country);
    }
    function toggleSaved(name) {
        setSaved((current) => {
            const next = current.includes(name) ? current.filter((n) => n !== name) : [...current, name];
            localStorage.setItem('atlas-saved', JSON.stringify(next));
            return next;
        });
    }
    async function findHotelDestinations(event) {
        event?.preventDefault();
        const query = destinationQuery.trim();
        if (query.length < 2) {
            setDestinationState('error');
            setDestinationMessage('Enter at least two letters to find a destination.');
            return;
        }
        setDestinationState('loading');
        setDestinationMessage('');
        setDestinationResults([]);
        setSelectedDestination(null);
        setHotels([]);
        setHotelState('idle');
        try {
            const payload = await api(`/api/booking/destinations?query=${encodeURIComponent(query)}`);
            const results = Array.isArray(payload.data) ? payload.data : [];
            setDestinationResults(results);
            setDestinationState('ready');
            setDestinationMessage(results.length ? `Choose the destination that matches your trip (${results.length} found).` : `No Booking.com destinations matched “${query}”. Try a nearby city or a shorter place name.`);
        }
        catch (e) {
            setDestinationState('error');
            setDestinationMessage(e instanceof Error ? e.message : 'Destination search could not be completed.');
        }
    }
    async function searchHotels(event) {
        event?.preventDefault();
        if (!selectedDestination) {
            setHotelState('error');
            setHotelMessage('Choose a destination from the search results first.');
            return;
        }
        if (!checkIn || !checkOut || checkOut <= checkIn) {
            setHotelState('error');
            setHotelMessage('Check-out must be after check-in.');
            return;
        }
        setHotelState('loading');
        setHotelMessage('');
        setHotels([]);
        try {
            const payload = await api('/api/booking/hotels', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ dest_id: selectedDestination.dest_id, search_type: selectedDestination.search_type, arrival_date: checkIn, departure_date: checkOut, adults, room_qty: rooms, children_age: childrenAges.length ? childrenAges.join(',') : undefined, currency_code: bookingCurrency, languagecode: 'en-us' }),
            });
            const records = Array.isArray(payload.data?.hotels) ? payload.data.hotels : Array.isArray(payload.data) ? payload.data : [];
            setHotels(records);
            setHotelState('ready');
            setHotelSearchSummary(`${selectedDestination.name || selectedDestination.label || destinationQuery} · ${checkIn} – ${checkOut} · ${adults} adult${adults === 1 ? '' : 's'} · ${rooms} room${rooms === 1 ? '' : 's'}`);
            setHotelMessage(records.length ? `${records.length} available stay${records.length === 1 ? '' : 's'} found.` : 'No stays were returned for these dates and guests. Try nearby dates or another destination.');
        }
        catch (e) {
            setHotelState('error');
            setHotelMessage(e instanceof Error ? e.message : 'Hotel search could not be completed.');
        }
    }
    function selectBookingDestination(destination) {
        setSelectedDestination(destination);
        setDestinationMessage('Destination selected. Add your stay dates and travellers below.');
        setHotels([]);
        setHotelState('idle');
        setHotelMessage('');
    }
    function updateChildrenCount(count) {
        setChildrenAges((current) => Array.from({ length: Number(count) }, (_, i) => current[i] ?? 8));
    }
    return <div className="app-shell" id="top">
    <header className="topbar">
      <Logo />
      <nav className={`main-nav ${mobileOpen ? 'nav-open' : ''}`} aria-label="Main navigation">
        <a href="#discover" onClick={() => setMobileOpen(false)}>Discover</a><a href="#countries" onClick={() => setMobileOpen(false)}>Countries</a><a href="#weather" onClick={() => setMobileOpen(false)}>Weather</a><a href="#currency" onClick={() => setMobileOpen(false)}>Currency</a><a href="#hotel-search" onClick={() => setMobileOpen(false)}>Find a stay</a>
      </nav>
      <div className="header-actions">{(!weatherConfigured || !rapidApiConfigured) && <button className="icon-button settings-button" aria-label="Connection setup" onClick={() => setSettingsOpen(true)}><Settings2 size={18}/></button>}<a className="top-cta" href="#explore">Start exploring <ArrowUpRight size={15}/></a><button className="icon-button mobile-menu" aria-label="Toggle navigation" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X size={20}/> : <Menu size={20}/>}</button></div>
    </header>

    <main>
      <section className="hero section-wrap" id="discover">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot"/> A WORLD OF STORIES, WAITING</div>
          <h1>The world,<br /><em>a little closer.</em></h1>
          <p className="hero-intro">Find the feeling of somewhere new. Discover the places, people and little details that turn a trip into a story.</p>
          <div className="hero-actions"><a href="#explore" className="button button-dark">Explore the world <ArrowRight size={16}/></a><a href="#countries" className="text-link">Browse countries <ArrowDownRight size={17}/></a></div>
          <div className="hero-footnote"><span className="mini-compass"><Compass size={15}/></span> Curated for the endlessly curious <span className="footnote-sep">·</span> Made for everywhere</div>
        </div>
        <div className="hero-art" role="img" aria-label="Sunlit Mediterranean coast and blue sea">
          <img src={IMAGE.hero} alt="A sunlit Mediterranean coastline, viewed from above" onError={(e) => { e.currentTarget.src = IMAGE.coast; }}/>
          <div className="hero-image-shade"/>
          <div className="hero-tag"><span className="tag-pin"><MapPin size={14}/></span><span><strong>Somewhere in the Aegean</strong><small>36° 59′ N · 24° 45′ E</small></span></div>
          <div className="hero-vertical">A PLACE TO PAUSE · GREECE</div>
        </div>

      </section>

      <section className="search-ribbon section-wrap" id="explore">
        <div className="ribbon-heading"><span className="ribbon-icon"><Globe2 size={19}/></span><div><strong>Where to next?</strong><small>A whole world to wander through.</small></div></div>
        <form className="global-search" onSubmit={(e) => { e.preventDefault(); setRegion('All places'); document.getElementById('countries')?.scrollIntoView({ behavior: 'smooth' }); }}>
          <label htmlFor="destination-search"><MapPin size={17}/><span className="sr-only">Search a country, capital, or city</span><input id="destination-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="A country, capital, or city…"/></label>
          <button aria-label="Search destinations" type="submit"><Search size={18}/></button>
        </form>
        <span className="ribbon-suggestion">Try <button onClick={() => { setQuery('Japan'); document.getElementById('countries')?.scrollIntoView({ behavior: 'smooth' }); }}>Japan</button> or <button onClick={() => { setQuery('Greece'); document.getElementById('countries')?.scrollIntoView({ behavior: 'smooth' }); }}>Greece</button></span>
      </section>

      <section className="story-section section-wrap" aria-label="Places to begin">
        <div className="section-heading"><div><span className="eyebrow muted-eyebrow">A FEW PLACES TO BEGIN</span><h2>Open the atlas.</h2></div><a href="#countries" className="text-link">See the whole world <ArrowRight size={15}/></a></div>
        <div className="story-grid">
          <article className="story-card story-card-large" onClick={() => { setQuery('Greece'); document.getElementById('countries')?.scrollIntoView({ behavior: 'smooth' }); }} tabIndex={0} role="button" onKeyDown={(e) => e.key === 'Enter' && (setQuery('Greece'), document.getElementById('countries')?.scrollIntoView({ behavior: 'smooth' }))}>
            <img src={IMAGE.coast} alt="Clear Aegean water along the Halkidiki coast" loading="lazy"/><div className="story-overlay"/><div className="story-label"><span>COASTLINES · SLOW DAYS</span><h3>The long way<br />around Greece.</h3><span className="story-place"><MapPin size={13}/> Halkidiki, Greece</span></div><span className="story-arrow"><ArrowUpRight size={17}/></span>
          </article>
          <article className="story-card story-card-tall" onClick={() => { setQuery('Japan'); document.getElementById('countries')?.scrollIntoView({ behavior: 'smooth' }); }} tabIndex={0} role="button" onKeyDown={(e) => e.key === 'Enter' && (setQuery('Japan'), document.getElementById('countries')?.scrollIntoView({ behavior: 'smooth' }))}>
            <img src={IMAGE.kyoto} alt="A path winding between vermilion torii gates in Kyoto" loading="lazy"/><div className="story-overlay"/><div className="story-label"><span>RITUALS · QUIET CORNERS</span><h3>Small moments<br />in Kyoto.</h3><span className="story-place"><MapPin size={13}/> Kyoto, Japan</span></div><span className="story-arrow"><ArrowUpRight size={17}/></span>
          </article>
          <div className="story-note"><span className="note-mark">“</span><p>Travel is less about where you end up, and more about how the world opens up along the way.</p><span className="note-byline">— A NOTE FOR THE ROAD</span><div className="note-rule"/><div className="note-coordinates">35° 00′ 00″ N <span>·</span> 135° 46′ 00″ E</div></div>
        </div>
      </section>

      <section className="countries-section section-wrap" id="countries">
        <div className="section-heading countries-heading"><div><span className="eyebrow muted-eyebrow">COUNTRY BY COUNTRY</span><h2>Everywhere, in detail.</h2><p className="section-subtitle">A little context changes the way a place feels.</p></div></div>
        <div className="filter-row"><div className="region-tabs" role="group" aria-label="Filter countries by region">{REGIONS.map((item) => <button key={item} className={region === item ? 'selected' : ''} onClick={() => setRegion(item)}>{item}</button>)}</div><label className="country-filter"><Search size={15}/><span className="sr-only">Filter countries</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find any country, capital, or city"/>{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={14}/></button>}</label></div>
        {countryError && <p className="inline-notice"><span />{countryError}</p>}
        {placeLookup.query === query.trim() && placeLookup.notice && <>
          <p className="inline-notice"><span />{placeLookup.notice}</p>
          {placeLookup.locations?.length > 0 && <div className="place-match-list" role="list" aria-label={`Location results for ${placeLookup.query}`}>
            {placeLookup.locations.map((place, index) => <div className="place-match" role="listitem" key={`${place.country_code}-${place.name}-${place.admin1}-${index}`}>
              <span className="place-match-icon"><MapPin size={15}/></span>
              <span className="place-match-copy"><strong>{place.name}</strong><small>{[place.admin1, place.country].filter(Boolean).join(' · ') || place.country_code}</small></span>
              <span className="place-match-country">{place.country_code}</span>
            </div>)}
          </div>}
        </>}
        <div className="country-grid">{visibleCountries.map((country, index) => <article className="country-card" key={country.cca3} style={{ animationDelay: `${index % 6 * 45}ms` }}>
          <button className="country-cover" onClick={() => openCountry(country)} aria-label={`View ${country.name.common}`}><span className="flag-pill"><img src={country.flags.png} alt={country.flags.alt || `${country.name.common} flag`}/></span><span className="country-region">{country.region || country.continents?.[0]}</span>{COUNTRY_CARD_IMAGES[country.name.common] ? <img className="country-image" src={COUNTRY_CARD_IMAGES[country.name.common]} alt="" loading="lazy"/> : <span className={`country-placeholder region-${country.region.toLowerCase()}`}><Globe2 size={34}/></span>}<span className="country-cover-shade"/><span className="country-name-overlay">{country.name.common}</span><span className="country-open"><ArrowUpRight size={16}/></span></button>
          <div className="country-meta"><div><span className="meta-kicker">CAPITAL</span><strong>{country.capital?.[0] || '—'}</strong></div><div><span className="meta-kicker">{country.population ? 'POPULATION' : 'AREA'}</span><strong>{country.population ? formatNumber(country.population) : country.area ? `${formatNumber(country.area)} km²` : '—'}</strong></div><button className={`save-button ${saved.includes(country.name.common) ? 'is-saved' : ''}`} onClick={() => toggleSaved(country.name.common)} aria-label={saved.includes(country.name.common) ? `Remove ${country.name.common} from saved` : `Save ${country.name.common}`}><Bookmark size={17} fill={saved.includes(country.name.common) ? 'currentColor' : 'none'}/></button></div>
        </article>)}</div>
        {filteredCountries.length === 0 && <div className="empty-state"><Globe2 size={23}/><strong>{placeLookup.loading ? 'Looking up this location…' : 'No place by that name yet.'}</strong><span>{placeLookup.loading ? 'Finding a city or locality and its country.' : placeLookup.notice || 'Try another search or explore a different region.'}</span></div>}
        <div className="country-footer">{countryLimit < filteredCountries.length && <button className="load-more" onClick={() => setCountryLimit((current) => current + 6)}>Explore more <ArrowDownRight size={14}/></button>}</div>
      </section>

      <section className="weather-section" id="weather"><div className="weather-inner section-wrap">
        <div className="weather-copy"><span className="eyebrow light-eyebrow"><span className="eyebrow-dot"/> THE WORLD OUTSIDE</span><h2>Know the weather<br /><em>before you wander.</em></h2><p>One small forecast can change an entire day. Check the skies wherever your next story is unfolding.</p><form className="weather-search" onSubmit={(e) => { e.preventDefault(); loadWeather(weatherInput || weatherCity); }}><MapPin size={16}/><input aria-label="City for weather" value={weatherInput} onChange={(e) => setWeatherInput(e.target.value)} placeholder="Try a city, like Lisbon"/><button aria-label="Search weather"><ArrowRight size={16}/></button></form>
          {!weatherConfigured && !weatherLoading && <div className="weather-hint"><span className="status-dot"/> {weatherError || 'Weather needs an OpenWeather API key in protected project settings.'}<button onClick={() => setSettingsOpen(true)}>Settings</button></div>}
          {weatherError && <div className="weather-error" role="status">{weatherError}</div>}
        </div>
        <div className="weather-card"><div className="weather-card-top"><div><span className="weather-kicker">LOCAL WEATHER</span><h3><MapPin size={15}/> {weather?.name || weatherCity}{weather?.sys?.country ? `, ${weather.sys.country}` : ''}</h3></div><span className={`live-badge ${weather ? 'is-live' : ''}`}><i /> {weather ? 'LIVE' : 'READY'}</span></div>
          {weatherLoading ? <div className="weather-loading"><span className="loader"/><span>Reading the skies…</span></div> : weather ? <><div className="weather-main"><img src={`https://openweathermap.org/img/wn/${weather.weather[0]?.icon}@2x.png`} alt=""/><div><strong>{Math.round(weather.main.temp)}°</strong><span>{titleCase(weather.weather[0]?.description)}</span></div><div className="feels-like">Feels like<br /><b>{Math.round(weather.main.feels_like)}°</b></div></div><div className="weather-details"><div><span>WIND</span><strong><Wind size={14}/> {weather.wind.speed} m/s</strong></div><div><span>HUMIDITY</span><strong><Cloud size={14}/> {weather.main.humidity}%</strong></div><div><span>CONDITIONS</span><strong><Sun size={14}/> {titleCase(weather.weather[0]?.main)}</strong></div></div>
            {forecast?.list?.length ? <div className="forecast-strip">{forecast.list.filter((_, i) => i % 8 === 0).slice(0, 5).map((slot) => <div className="forecast-item" key={slot.dt}><span>{new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(slot.dt * 1000))}</span><img src={`https://openweathermap.org/img/wn/${slot.weather[0]?.icon}.png`} alt=""/><strong>{Math.round(slot.main.temp)}°</strong></div>)}</div> : null}
          </> : <div className="weather-empty"><div className="weather-sun"><Sun size={29}/></div><strong>Your next-day forecast,<br />wherever you are.</strong><span>Enter a city to see current conditions and the 5-day outlook.</span><button onClick={() => { setWeatherInput('Lisbon'); loadWeather('Lisbon'); }}>Check Lisbon <ArrowRight size={14}/></button></div>}
          {weather && <div className="weather-card-foot"><span>Updated locally</span><span>{new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(weather.dt * 1000))}</span></div>}
        </div>
      </div></section>

      <section className="currency-section section-wrap" id="currency"><div className="currency-intro"><span className="eyebrow muted-eyebrow">THE LITTLE DETAILS</span><h2>Go further<br /><em>with the numbers.</em></h2><p>Get a feel for the local currency before you land. No guesswork, just a live reference rate.</p><div className="currency-decoration"><span className="currency-orbit">€</span><span className="currency-orbit orbit-two">¥</span><span className="currency-orbit orbit-three">$</span><div className="orbit-line"/></div></div>
        <div className="converter-card"><div className="converter-head"><div><span className="converter-kicker">CURRENCY CONVERTER</span><h3>A quick sense of the exchange.</h3></div><span className="rate-live"><i /> LIVE RATE</span></div><div className="currency-input-block"><label htmlFor="amount">YOU HAVE</label><div className="currency-input-row"><input id="amount" type="number" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)}/><select aria-label="Source currency" value={fromCurrency} onChange={(e) => setFromCurrency(e.target.value)}>{currencyList.map((c) => <option key={c}>{c}</option>)}</select></div></div><button className="swap-currency" aria-label="Swap currencies" onClick={() => { setFromCurrency(toCurrency); setToCurrency(fromCurrency); }}><ArrowLeftRight size={16}/></button><div className="currency-input-block currency-target"><label htmlFor="converted">THAT'S ABOUT</label><div className="currency-input-row"><output id="converted">{converted === null ? '—' : new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(converted)}</output><select aria-label="Target currency" value={toCurrency} onChange={(e) => setToCurrency(e.target.value)}>{currencyList.map((c) => <option key={c}>{c}</option>)}</select></div></div><div className="converter-foot"><span className={currencyError ? 'rate-error' : ''}>{currencyError || currencyStatus}</span>{rate && !currencyError && <span>1 {fromCurrency} = {rate.toPrecision(4)} {toCurrency}</span>}</div><p className="rate-caveat">Reference rates only · Not financial advice</p></div>
      </section>

      <section className="attractions-section section-wrap" id="attractions"><div className="section-heading"><div><span className="eyebrow muted-eyebrow">WORTH THE DETOUR</span><h2>Somewhere you'll remember.</h2></div></div><div className="attraction-grid">
        {[{ name: 'Fushimi Inari Taisha', place: 'Kyoto, Japan', type: 'SHRINES · WALKING', image: IMAGE.kyoto }, { name: 'Kiyomizu-dera', place: 'Kyoto, Japan', type: 'CULTURE · HISTORY', image: IMAGE.street }, { name: 'Halkidiki Peninsula', place: 'Macedonia, Greece', type: 'COAST · SLOW DAYS', image: IMAGE.coast }].map((item) => <article className="attraction-card" key={item.name}><div className="attraction-photo"><img src={item.image} alt={item.name} loading="lazy"/><button className={`attraction-save ${saved.includes(item.name) ? 'saved' : ''}`} aria-label={`Save ${item.name}`} onClick={() => toggleSaved(item.name)}><Heart size={17} fill={saved.includes(item.name) ? 'currentColor' : 'none'}/></button></div><div className="attraction-meta"><span>{item.type}</span><h3>{item.name}</h3><p><MapPin size={13}/> {item.place}</p></div></article>)}
      </div></section>
      <section className="hotel-search-section section-wrap" id="hotel-search">
        <div className="hotel-intro"><span className="eyebrow muted-eyebrow">A PLACE TO STAY</span><h2>Find your<br/><em>somewhere.</em></h2><p>Choose a destination, shape the dates and discover stays with live availability from Booking.com.</p>{!rapidApiConfigured && <div className="hotel-provider"><span className="provider-dot"/><span>Hotel search is unavailable until its connection is configured.</span><button type="button" className="text-link" onClick={() => setSettingsOpen(true)}>Setup details <ArrowUpRight size={13}/></button></div>}</div>
        <div className="hotel-flow-card">
          <form className="hotel-destination-form" onSubmit={findHotelDestinations}>
            <label className="hotel-field destination-field"><span>WHERE TO?</span><div className="hotel-input-wrap"><MapPin size={17}/><input value={destinationQuery} onChange={(e) => { setDestinationQuery(e.target.value); setSelectedDestination(null); setDestinationResults([]); setHotels([]); setHotelState('idle'); }} placeholder="City, region or hotel" aria-label="Search hotel destination" autoComplete="off"/><button className="button button-dark" type="submit" disabled={destinationState === 'loading'}>{destinationState === 'loading' ? 'Searching…' : 'Find places'} <Search size={15}/></button></div></label>
          </form>
          {destinationMessage && <p className={`booking-feedback ${destinationState === 'error' ? 'is-error' : ''}`} role="status">{destinationState === 'loading' && <span className="loader"/>}{destinationMessage}</p>}
          {destinationResults.length > 0 && <div className="booking-destination-list" role="listbox" aria-label="Booking.com destinations">{destinationResults.slice(0, 8).map((destination, index) => { const label = destination.label || destination.name || destination.city_name || destination.dest_name || destination.region || 'Destination'; const country = destination.country || destination.country_name || ''; return <button type="button" role="option" aria-selected={selectedDestination?.dest_id === destination.dest_id} className={`booking-destination ${selectedDestination?.dest_id === destination.dest_id ? 'is-selected' : ''}`} key={`${destination.dest_id}-${destination.search_type}-${index}`} onClick={() => selectBookingDestination({ ...destination, name: label })}><span className="destination-pin"><MapPin size={15}/></span><span className="destination-result-copy"><strong>{label}</strong><small>{[destination.search_type, country].filter(Boolean).join(' · ')}</small></span><ArrowRight size={16}/></button>; })}</div>}
          {selectedDestination && <form className="hotel-stay-form" onSubmit={searchHotels}>
            <div className="selected-destination"><span className="selected-check"><Check size={15}/></span><span><small>YOUR DESTINATION</small><strong>{selectedDestination.name || selectedDestination.label}</strong></span><button type="button" className="text-link" onClick={() => { setSelectedDestination(null); setHotels([]); }}>Change</button></div>
            <div className="stay-fields"><label className="hotel-field"><span>CHECK-IN</span><input type="date" value={checkIn} min={new Date().toISOString().slice(0,10)} onChange={(e) => setCheckIn(e.target.value)}/></label><label className="hotel-field"><span>CHECK-OUT</span><input type="date" value={checkOut} min={checkIn || new Date().toISOString().slice(0,10)} onChange={(e) => setCheckOut(e.target.value)}/></label><label className="hotel-field"><span>ADULTS</span><select value={adults} onChange={(e) => setAdults(Number(e.target.value))}>{Array.from({length: 10}, (_, i) => i+1).map((n) => <option key={n} value={n}>{n} adult{n > 1 ? 's' : ''}</option>)}</select></label><label className="hotel-field"><span>ROOMS</span><select value={rooms} onChange={(e) => setRooms(Number(e.target.value))}>{Array.from({length: 8}, (_, i) => i+1).map((n) => <option key={n} value={n}>{n} room{n > 1 ? 's' : ''}</option>)}</select></label><label className="hotel-field"><span>CHILDREN</span><select value={childrenAges.length} onChange={(e) => updateChildrenCount(e.target.value)}>{Array.from({length: 5}, (_, i) => i).map((n) => <option key={n} value={n}>{n} child{n === 1 ? '' : 'ren'}</option>)}</select></label><label className="hotel-field"><span>CURRENCY</span><select value={bookingCurrency} onChange={(e) => setBookingCurrency(e.target.value)}>{['USD','EUR','GBP','JPY','CAD','AUD','CHF','SGD'].map((code) => <option key={code}>{code}</option>)}</select></label></div>
            {childrenAges.length > 0 && <div className="children-ages">{childrenAges.map((age, index) => <label className="hotel-field" key={index}><span>CHILD {index + 1} AGE</span><select value={age} onChange={(e) => setChildrenAges((current) => current.map((value, i) => i === index ? Number(e.target.value) : value))}>{Array.from({length:18},(_,n)=><option key={n} value={n}>{n} years</option>)}</select></label>)}</div>}
            <button className="button button-dark hotel-submit" type="submit" disabled={hotelState === 'loading'}>{hotelState === 'loading' ? <><span className="loader loader-light"/> Finding stays…</> : <>Search available stays <ArrowRight size={16}/></>}</button>
            {hotelMessage && hotelState !== 'idle' && <p className={`booking-feedback ${hotelState === 'error' ? 'is-error' : ''}`} role="status">{hotelMessage}</p>}
          </form>}
        </div>
        {hotels.length > 0 && <div className="hotel-results"><div className="hotel-results-heading"><div><span className="eyebrow muted-eyebrow">STAYS THAT FIT</span><h3>{hotels.length} places to stay</h3><p>{hotelSearchSummary}</p></div><span className="live-results-badge"><i/> LIVE RESULTS</span></div><div className="hotel-result-grid">{hotels.slice(0,12).map((hotel,index)=>{const title=hotel.hotel_name||hotel.name||hotel.property?.name||'Stay in '+(selectedDestination?.name||'your destination');const image=hotel.max_photo_url||hotel.main_photo_url||hotel.photo_url||hotel.photo?.url||hotel.property?.photoUrls?.[1]||hotel.property?.photoUrls?.[0];const price=hotel.priceBreakdown?.grossPrice?.value??hotel.min_total_price??hotel.price??hotel.composite_price_breakdown?.gross_amount?.value??hotel.property?.priceBreakdown?.grossPrice?.value;const currency=hotel.priceBreakdown?.grossPrice?.currency??hotel.currency_code??hotel.currency??hotel.property?.priceBreakdown?.grossPrice?.currency??bookingCurrency;const score=hotel.review_score??hotel.rating??hotel.reviewScore??hotel.property?.reviewScore;const address=hotel.address||hotel.address_trans||hotel.city||hotel.location||selectedDestination?.name;const stars=Number(hotel.class||hotel.hotel_class||hotel.property?.accuratePropertyClass||hotel.property?.propertyClass||0);return <article className="hotel-result-card" key={hotel.hotel_id||hotel.id||index}>{image?<img className="hotel-result-image" src={image} alt="" loading="lazy"/>:<div className="hotel-result-image hotel-result-placeholder"><Compass size={31}/></div>}<div className="hotel-result-body"><div className="hotel-result-kicker">{stars>0&&<span>{'★'.repeat(Math.min(5,Math.round(stars)))}</span>}<span>{hotel.accommodation_type_name||hotel.property_type||'HOTEL'}</span></div><h4>{title}</h4><p className="hotel-result-address"><MapPin size={13}/>{address}</p>{score&&<p className="hotel-score"><strong>{Number(score).toFixed(1)}</strong><span>{hotel.review_nr||hotel.review_count||hotel.property?.reviewCount?`${hotel.review_nr||hotel.review_count||hotel.property?.reviewCount} reviews`:(hotel.property?.reviewScoreWord||'Guest rating')}</span></p>}<div className="hotel-price-row">{price!==undefined&&price!==null?<span><small>From</small><strong>{new Intl.NumberFormat(undefined,{style:'currency',currency:String(currency).toUpperCase()}).format(Number(price))}</strong><small>/ stay</small></span>:<span className="price-unavailable">Price shown by provider</span>}<span className="hotel-live-mark">Availability varies</span></div></div></article>})}</div><p className="hotel-results-disclaimer">Rates and availability may change before booking.</p></div>}
        {hotelState === 'ready' && hotels.length === 0 && <div className="hotel-empty-state"><Compass size={24}/><strong>No stays for those details</strong><span>Try changing dates, guests or destination and search again.</span></div>}
      </section>
      <section className="closing-note section-wrap"><span className="closing-mark"><Compass size={26}/></span><p>Go where the light takes you.<br /><em>Keep a little room for the unexpected.</em></p><a href="#top" aria-label="Back to top"><ArrowUpRight size={18}/></a></section>
    </main>

    <footer className="footer section-wrap"><Logo /><span>A thoughtful little atlas for the faraway & the near.</span><span>© {new Date().getFullYear()} Atlas & Elsewhere</span></footer>

    {activeCountry && <div className="modal-scrim" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setActiveCountry(null)}><section className="country-modal" role="dialog" aria-modal="true" aria-labelledby="country-title"><button className="modal-close" onClick={() => setActiveCountry(null)} aria-label="Close details"><X size={19}/></button><div className="detail-cover">{COUNTRY_CARD_IMAGES[activeCountry.name.common] ? <img src={COUNTRY_CARD_IMAGES[activeCountry.name.common]} alt=""/> : <div className={`detail-placeholder region-${activeCountry.region.toLowerCase()}`}><Globe2 size={40}/></div>}<div /><img className="detail-flag" src={activeCountry.flags.png} alt={activeCountry.flags.alt || `${activeCountry.name.common} flag`}/></div><div className="detail-body"><span className="eyebrow muted-eyebrow">{activeCountry.region} · {activeCountry.subregion}</span><h2 id="country-title">{activeCountry.name.common}</h2><p className="official-name">{activeCountry.name.official}</p><div className="detail-stats"><div><span>CAPITAL</span><strong>{activeCountry.capital?.join(', ') || '—'}</strong></div><div><span>POPULATION</span><strong>{activeCountry.population ? formatNumber(activeCountry.population) : 'Not in offline data'}</strong></div><div><span>AREA</span><strong>{activeCountry.area ? `${formatNumber(activeCountry.area)} km²` : '—'}</strong></div><div><span>TIME ZONES</span><strong>{activeCountry.timezones?.[0] || '—'}</strong></div><div><span>LANGUAGES</span><strong>{Object.values(activeCountry.languages || {}).slice(0, 3).join(', ') || '—'}</strong></div><div><span>CURRENCY</span><strong>{Object.entries(activeCountry.currencies || {}).map(([code, c]) => `${c.name} (${code})`).join(', ') || '—'}</strong></div></div><div className="detail-actions"><button className="button button-dark" onClick={() => { setWeatherInput(activeCountry.capital?.[0] || ''); setWeatherCity(activeCountry.capital?.[0] || weatherCity); setActiveCountry(null); document.getElementById('weather')?.scrollIntoView({ behavior: 'smooth' }); }}>Check local weather <ArrowRight size={15}/></button>{activeCountry.maps?.googleMaps && <a className="text-link" href={activeCountry.maps.googleMaps} target="_blank" rel="noreferrer">Open map <ArrowUpRight size={14}/></a>}</div></div></section></div>}

    {settingsOpen && <div className="modal-scrim" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && setSettingsOpen(false)}><section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title"><div className="settings-head"><div className="settings-badge"><Settings2 size={18}/></div><button className="modal-close" onClick={() => setSettingsOpen(false)} aria-label="Close settings"><X size={19}/></button><span className="eyebrow muted-eyebrow">CONNECTIONS & PREFERENCES</span><h2 id="settings-title">Your travel toolkit.</h2><p>Provider credentials stay protected on the server and are never saved in this browser.</p></div><div className="settings-content">{!weatherConfigured && <div className="credential-status"><span className="credential-icon"><Cloud size={17}/></span><div><strong>Weather connection</strong><span>Add the weather key in project settings.</span></div></div>}{!weatherConfigured && !rapidApiConfigured && <div className="settings-divider"/>}{!rapidApiConfigured && <><div className="credential-status"><span className="credential-icon"><Globe2 size={17}/></span><div><strong>Hotel search</strong><span>Add the RapidAPI key in project settings.</span></div></div><p className="settings-explainer booking-settings-note">The hotel-search connection uses the configured Booking.com API host. Add <code>RAPIDAPI_KEY</code> in project settings. For local VS Code use, add it to your ignored <code>.env</code> file.</p><p className="settings-security"><ShieldCheck size={15}/> Keep the RapidAPI key on the server; do not paste it into the app.</p></>}</div><div className="settings-footer"><button className="button button-dark" onClick={() => setSettingsOpen(false)}>Done <Check size={15}/></button></div></section></div>}
  </div>;
}
export default App;
