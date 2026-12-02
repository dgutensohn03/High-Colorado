# High Colorado · Engineering case study

[Live application](https://dgutensohn03.github.io/High-Colorado/) · [Portfolio](https://dgutensohn03.github.io/dg-portfolio/) · [Technical README](../README.md)

## Problem
Peak discovery, itinerary decisions, weather and route information are often scattered. The prototype brings these tasks into a single planning experience without pretending that every source is equally fresh or every route is verified.

## Walkthrough
Discover a peak in Explore, inspect its source-aware details, select objectives in Plan, consult Conditions, and review route-class education in Learn.

## Architecture and tradeoffs
The static PWA keeps the public experience accessible without paid hosting. Curated data and public NWS requests support discovery, while service-worker caching supports the app shell. Route geometry is not inferred from itinerary order. Media attribution and source freshness are product requirements, not decoration.

## Quality and future work
The current deployment is static. A future backend could normalize source snapshots, enforce private plan ownership, support cross-device synchronization and opt-in event notifications. Test offline failures, mobile map interactions, source outages and freshness labels before expanding the product. No real-world safety outcomes are claimed.
