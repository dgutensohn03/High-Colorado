# High Colorado

**Discover, plan and prepare for Colorado's fourteeners.**

An independent, installable mountain-planning PWA with map-based discovery, explainable itinerary planning and source-aware weather information.

[Live application](https://dgutensohn03.github.io/High-Colorado/) · [Engineering case study](docs/CASE_STUDY.md) · [Developer portfolio](https://dgutensohn03.github.io/dg-portfolio/) · [Deployment checks](https://github.com/dgutensohn03/High-Colorado/actions)

## Explore the product

| Surface | Experience |
| --- | --- |
| [Home](https://dgutensohn03.github.io/High-Colorado/) | Guided entry points |
| [Explore](https://dgutensohn03.github.io/High-Colorado/explore.html) | Searchable 58-peak catalogue, map/list views and peak details |
| [Plan](https://dgutensohn03.github.io/High-Colorado/planner.html) | Map-first multi-peak selection and itinerary planning |
| [Conditions](https://dgutensohn03.github.io/High-Colorado/conditions.html) | NWS forecasts and active alerts with source freshness |
| [Learn](https://dgutensohn03.github.io/High-Colorado/learn.html) | Route-class and risk education |

## Architecture

```mermaid
flowchart TD
  P[Curated peak catalogue] --> E[Explore and planner pages]
  P --> C[Conditions page]
  N[Public NWS endpoints] --> C
  N --> E
  M[Wikimedia Commons metadata] --> E
  E --> T[Trip selection and planning logic]
  S[Service worker and manifest] --> E
  S --> O[Offline app shell]
```

The current demo is a static HTML/CSS/JavaScript PWA with curated peak data, public weather and media requests, and a service worker. The repository includes planning TypeScript. The proposed React/MapLibre/Supabase architecture in [architecture notes](docs/ARCHITECTURE.md) is a future design, not the deployed backend.

## Engineering decisions

- Map selection and trip sequence are distinct from verified hiking or driving routes. Do not infer navigable trails from peak coordinates.
- Show weather source and freshness; stale or unavailable data is not current information.
- Wikimedia imagery is filtered for reuse and attributed. Third-party panoramas remain linked rather than copied.
- The app shell can be cached offline; live weather, imagery and maps may require connectivity.
- Private accounts, cross-device sync, scheduled push delivery and fully downloaded climb packets require further implementation.

## Repository structure

| Path | Purpose |
| --- | --- |
| index.html, explore.html, planner.html | Discovery and trip planning |
| conditions.html, learn.html | Weather and education |
| peaks.js, planning.ts | Catalogue and planning logic |
| media.js | Open media lookup |
| app.css, responsive.css | Shared alpine visual system |
| sw.js, manifest.webmanifest, offline.html | PWA shell and fallback |
| docs/ | Architecture, freshness, media and interview notes |

## Run locally

```sh
python3 -m http.server 4173
```

Open http://localhost:4173. Service workers require HTTP(S), not file URLs. The public demo is served by GitHub Pages; no API secrets belong in frontend code.

## Verification and delivery

The Pages workflow runs service-worker cache isolation and offline fallback regression tests before uploading the static site. Run locally with `node --test tests/cache.test.cjs`. Check [current workflow status](https://github.com/dgutensohn03/High-Colorado/actions). Browser regression, offline behavior, source failures and route accuracy deserve independent verification; deployment alone does not certify them.

## Scope and safety

This is a portfolio planning tool, not a navigation system, guide service or safety determination. Verify routes, trailhead access, weather and current conditions with authoritative sources before travel. No forecast or estimated timeline guarantees safe travel. The catalogue does not imply verified route geometry for every peak.

## Documentation

[Case study](docs/CASE_STUDY.md) · [Proposed architecture](docs/ARCHITECTURE.md) · [Live-data strategy](docs/LIVE_DATA.md) · [Media provenance](docs/MEDIA_SOURCES.md) · [Interview notes](docs/INTERVIEW.md) · [Release history](docs/RELEASE_HISTORY.md)

See [engineering quality review](docs/QUALITY_REVIEW.md) for cache and weather integrity corrections.

The pre-publication browser gate exercises three viewport profiles, deterministic weather failures, list-mode map recovery, saved trip state and Chromium offline navigation. Evidence is available in workflow artifacts; live map rendering and real-device testing remain separate checks.
