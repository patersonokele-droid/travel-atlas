# Atlas & Elsewhere — implementation plan

## Product and implementation

A responsive, international travel discovery experience covering country information and statistics, top attractions, local weather and forecasts, currency conversion, and a real hotel search. The project uses JavaScript ES modules, React JSX, Vite and a small Express server; all application source is `.js` or `.jsx`, with no TypeScript compiler or source files. OpenWeather uses `/weather` and `/forecast` through the server proxy with a protected server-side credential. Country browsing uses the server-side REST Countries v5 proxy when `REST_COUNTRIES_API_KEY` is configured; the key stays in the server environment and never enters client bundles. The bundled 250-place directory remains the fallback when the key is missing or the provider is unavailable. Optional city/place searches resolve through a server-side Open-Meteo geocoding proxy. Comma-separated region/country qualifiers constrain results; duplicate records for the same place and area are collapsed. Every unique match displays its place name, administrative area and country separately, with related country cards in the directory. Currency conversion uses a live reference-rate source and never invents a rate. Booking.com uses the verified DataCrawler API-specific host `booking-com15.p.rapidapi.com`: search destinations at `/api/v1/hotels/searchDestination?query=...`, select a returned `dest_id` and `search_type`, then search hotels at `/api/v1/hotels/searchHotels` with arrival/departure dates, adults and rooms. Provider keys stay out of browser code.

The project includes a VS Code-ready ZIP archive generated from the source and public assets before dev/build. The archive excludes local `.env` values, Git history, installed dependencies, build output and any nested ZIP. The app header links to the generated archive; the ZIP includes `.env.example`, JavaScript setup instructions and editor settings.

For local development, require Node.js 22.9+ and pnpm. Provider credentials may be set in a local ignored `.env` file or in the managed project's protected environment. Integrations expose configuration, loading, unavailable and error states. Desktop and mobile layouts share accessible interaction patterns, keyboard-operable navigation and forms, locale-aware number formatting, responsive image crops and reduced-motion support.

### Project structure

- `src/`: React application entry (`main.jsx`), interface (`App.jsx`) and styles.
- `server/`: Express runtime, safe provider proxy routes, configuration validation and HMR WebSocket integration.
- `scripts/`: portable source-ZIP generator using `fflate`.
- `public/`: route manifest, favicon, photographs, offline country data and generated download archive.
- `README.md`, `TODO.md`, `plan.md`: setup, acceptance outcomes and product/design decisions.
- `package.json`, `pnpm-lock.yaml`, `jsconfig.json`, `vite.config.js`: pinned JavaScript toolchain and editor/build configuration.

### Three visual directions

- Editorial atlas / sunlit travel journal — 0.07.
- Quiet alpine field guide — 0.04.
- Night-market urban explorer — 0.03.

**Chosen: Editorial atlas / sunlit travel journal.**

- **Design Movement:** Contemporary travel-editorial design, informed by premium print atlases, generous magazine typography and warm Mediterranean light.
- **Core Principles:** Image-led discovery; calm hierarchy; precise geographic facts; practical tools always within reach.
- **Color Philosophy:** Ivory paper and warm ink make detail easy to scan; vivid cobalt-teal signals interactive discovery; a restrained coral accent gives warmth without crowding destination photography.
- **Layout Paradigm:** A broad editorial canvas with an asymmetric feature story, narrow utility rail, and flowing destination strips rather than a repetitive centered dashboard grid.
- **Signature Elements:** Fine cartographic linework and coordinate notations; softly rounded photo windows; compact compass/wayfinding marker.
- **Interaction Philosophy:** Clear, tactile controls with immediate state feedback; search and filters stay simple; interactive fields never hide the currency source or API connection state.
- **Animation:** Gentle 180–280ms fades and short low-distance rises for section reveals, soft image zoom on hover and a subtle floating compass accent. Respect reduced-motion preferences; avoid motion that delays core interaction.
- **Typography System:** `DM Sans` for UI, labels and facts with crisp compact weights; `Playfair Display` for expressive destination/editorial headlines. Use sensible sans-serif and serif fallbacks.
- **Brand Essence:** A thoughtful pocket atlas for curious travelers, connecting place context with practical trip-planning tools; **curious, cultivated, useful**.
- **Brand Voice:** Knowledgeable but warm, never salesy. Examples: “The world, a little closer.” and “Find the feeling of somewhere new.”
- **Wordmark & Logo:** A custom compact compass-star/latitude mark paired with the Atlas & Elsewhere wordmark, rendered as a simple inline SVG so it scales sharply.
- **Signature Brand Color:** Deep passage blue, `#176B68`, balanced by paper ivory and sunlit coral.

## Booking.com hotel-search flow

Use DataCrawler Booking COM on RapidAPI at the API-specific host `booking-com15.p.rapidapi.com`. The guest-facing flow has two steps: call `GET /api/v1/hotels/searchDestination?query=...`; let the user select a result containing `dest_id` and `search_type`; then call `GET /api/v1/hotels/searchHotels` with those IDs plus `arrival_date`, `departure_date`, `adults`, and `room_qty`. Optional search parameters include `children_age`, `currency_code`, and `languagecode`; the tested default is `en-us` (the provider rejects bare `en` for hotel search). Hotel IDs identify individual returned properties and are not destination-search inputs. Keep `RAPIDAPI_KEY` on the server, use fixed endpoint paths with endpoint-specific parameters, validate dates and guest counts, and show actual hotel results and provider errors rather than raw JSON. Live results return a hotel list whose name, photo URLs, price breakdown, class and review score may be nested under `property`. Booking search is live only when the server-side key is configured and the RapidAPI subscription permits calls; never fabricate results. Provider docs: https://rapidapi.com/DataCrawler/api/booking-com15.
