# Engineering quality review

## First hardening increment
- Cache cleanup is restricted to the High Colorado namespace. Requests outside the service-worker origin and scope pass through untouched. Successful responses alone enter the cache, and offline fallback uses the current application cache.
- Conditions rejects failed forecast/hourly/alert requests rather than presenting unavailable alert data as an all-clear. A request sequence prevents older responses replacing the currently selected summit. Incomplete responses produce an unavailable state.
- Five network-independent service-worker regression tests gate Pages publication.

## Remaining work
Planner and Explore have separate weather implementations that still need equivalent request sequencing, success-only freshness and missing-alert handling. Extract a shared tested weather adapter, guard map initialization and local storage, add browser and offline device tests and audit third-party HTML rendering. This increment does not certify mountaineering safety or complete offline route coverage.

## Shared NWS transport increment
All three weather screens use weather.js for response validation, trusted endpoints and escaped display strings. Planner/Explore reject superseded responses; planner freshness is based on successful snapshots and reset by selected peak. Five new transport regression tests complement the cache tests. Browser, offline device, missing precipitation and map-failure behavior need further verification.

## Resilience increment
Trip storage now validates known peaks, deduplicates IDs, validates date/time strings and gear flags, and reports write failures. Explore and Plan switch to list mode when map initialization fails; the detail map reports unavailable status. Four storage tests are included in the existing quality gate. Browser-level verification is still required; map tile failures after initialization and full offline planning remain to be exercised.

## Browser quality gate
The deployment workflow now runs Chromium desktop/tablet and WebKit phone profiles against the actual Pages subpath. Deterministic NWS and Commons fixtures and blocked map dependencies exercise fallback navigation, trip persistence, alert failures and recovery. Chromium also verifies service-worker-controlled offline planning and fallback navigation. Screenshots and JSON results are retained as CI artifacts. This does not verify the real map renderer, external tile availability, actual NWS data, or physical-device behavior. Publication is blocked if any profile fails.

The first browser run passed tablet but failed desktop offline fallback and WebKit map fallback. The fixture suite now blocks service workers, and a separate unrouted Chromium context verifies real service-worker offline behavior. This avoids interception conflicts; both assertions remain mandatory. Verify the next run before treating these failures as resolved.

## Browser audit follow-up
The second audit passed tablet and progressed past mobile map fallback, but mobile save was hidden by responsive CSS and desktop offline fallback still timed out. The save action remains visible on narrow screens and reports actual persistence state. CI now simulates transport failure at the local server as well as browser offline mode, while preserving the offline fallback assertion. New run required to confirm both corrections.
