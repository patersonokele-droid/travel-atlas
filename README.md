# Atlas & Elsewhere

A responsive, international travel discovery experience built with **JavaScript, React, JSX, Vite and Express**. No TypeScript source or compiler is required.

## Open in VS Code

Download `Atlas-Elsewhere-VSCode.zip` using the **Download project** button in the site header. Extract it, then open the `Atlas-Elsewhere` folder in VS Code (`File → Open Folder`). The archive contains the source, images, local country data, license, JavaScript editor settings and dependency lockfile. It intentionally excludes `.env` credentials, Git history, `node_modules`, build output and nested ZIP files.

Requires Node.js 22.9+ and pnpm. In the VS Code terminal:

```sh
pnpm install
cp .env.example .env
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`. If `.env` already exists, do not overwrite it. Open `.env` in VS Code and enter any credentials you want to use, for example `REST_COUNTRIES_API_KEY=your_key_here`, `OPENWEATHER_API_KEY=your_key_here`, and `RAPIDAPI_KEY=your_rapidapi_key`. Save the file and restart `pnpm dev`. Never commit or share `.env`.

```sh
pnpm dev
```

The app opens on port 3000 by default. `pnpm build` creates the production site in `dist`; `pnpm start` serves that built site. The source-download archive is regenerated automatically before `pnpm dev` and `pnpm build`.

## API configuration

`REST_COUNTRIES_API_KEY`, `OPENWEATHER_API_KEY` and `RAPIDAPI_KEY` are read only by the Express server. They stay out of browser code and generated ZIPs. The environment template contains blank placeholders only. OpenWeather current conditions and forecasts proxy through `/api/weather` and `/api/forecast`; Lisbon is the default weather location when a key is configured. For a hosted Preview, set keys as protected server-side project secrets; the local `.env` file is not uploaded.

With `REST_COUNTRIES_API_KEY` set in `.env`, the Express server calls the current `https://api.restcountries.com/countries/v5` API using a server-only `Authorization: Bearer …` header. It paginates the country list and adapts v5 records for the app; the key is never sent to the browser. The former v1–v4 endpoints are deprecated. Without a configured or valid key, the app uses its bundled 250-country directory in `public/data/countries-fallback.json`. See the [REST Countries v5 docs](https://restcountries.com/docs/countries) and [version guide](https://restcountries.com/docs/countries/api-versions).

Searches for non-capital cities and locations use the server route `/api/places/search`, which queries the keyless Open-Meteo Geocoding API and maps matches to countries in the bundled directory. Place lookup is an optional online enhancement; country names and capitals remain searchable if it is unavailable. Open-Meteo's free geocoding service is for non-commercial use; see its [official documentation](https://open-meteo.com/en/docs/geocoding-api).

Currency conversion uses live Frankfurter reference rates and shows the rate source/date. The bundled fallback dataset is derived from `world-countries` 5.1.0 and is available under the Open Database License 1.0; see `public/data/LICENSE.world-countries.txt`.

## Booking.com hotel search

Hotel search uses DataCrawler's Booking COM API through RapidAPI at `booking-com15.p.rapidapi.com`. The app first looks up destinations at `/api/v1/hotels/searchDestination?query=...` and displays selectable results. After a destination is selected, it searches `/api/v1/hotels/searchHotels` with that result's `dest_id` and `search_type`, your check-in and check-out dates, adults, rooms, and optional child ages. The app displays real hotel listings and any available photos, price and review details. The API returns some hotel details nested under each result's `property` object. Its hotel-search language parameter uses the supported `en-us` value. This integration retrieves availability and prices; it does not complete bookings.

For a hosted Preview, add `RAPIDAPI_KEY` in protected project settings. For local VS Code use, set `RAPIDAPI_KEY=your_rapidapi_key` in your ignored `.env` file. The key is only sent from Express to RapidAPI and is never stored in browser settings. See the [DataCrawler Booking COM API docs](https://rapidapi.com/DataCrawler/api/booking-com15).

## Project structure

- `src/App.jsx`, `src/main.jsx`, `src/styles.css`: React interface and styling.
- `server/index.js`: Express API proxy, location lookup and Vite development-server integration.
- `scripts/package-project.js`: creates the downloadable ZIP while excluding secrets and generated folders.
- `public/`: images, route manifest, offline country data, license and generated ZIP location.
- `jsconfig.json`: JavaScript/JSX editor hints for VS Code.
