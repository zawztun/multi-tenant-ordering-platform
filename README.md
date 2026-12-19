# Multi-Tenant Location-Based Ordering Platform

A themeable, multi-tenant QSR (Quick-Service Restaurant) web ordering platform designed for business contractors—featuring dynamic CSS-variable theming, Google Maps / geolocation-powered store selection, McDonald's-inspired home and item customization flows, and a live Contractor Portal.

## Features

- **Multi-Tenant Dynamic Theming Engine**
  - Switch between business contractor tenants (`Sakura Roll Co.`, `BiteBurger Express`, `Verde Bowl Kitchen`) or resolve by `?tenant=<slug>` / subdomain.
  - Runtime CSS Custom Properties (`--color-primary`, `--color-accent`, `--color-bg`, `--radius-card`, `--font-heading`, etc.) injected automatically.
  - Live Contractor Portal (`/portal`) with WCAG 2.1 AA contrast ratio verification (`>= 4.5:1`).
- **Location Services & Store Locator**
  - HTML5 Geolocation detection (`Use My Location`), neighborhood search/presets, Haversine distance ranking, and driving/prep ETA estimation.
  - Supports **Google Maps Platform** (`Maps JavaScript API` + `Places Autocomplete`) when `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is set in `.env.local`, with an interactive built-in store map fallback out of the box.
- **QSR-Inspired Catalog & Item Pages**
  - Home page (`/`) with persistent store indicator, hero promotional banner, horizontal scrollable category rail, and featured item grid.
  - Item customization page (`/items/[itemId]`) with nutrition/allergen badges, required & optional modifier groups (`minSelect` / `maxSelect`), real-time price calculation, and sticky "Add to Order" bar.
- **Slide-Over Cart & Server-Validated Checkout**
  - Tenant-isolated shopping bag with `Pickup` vs `Delivery` toggle, itemized tax/delivery fee calculation, and server-side total validation (`POST /api/v1/orders`).

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Optional Environment Variables

Copy `.env.example` to `.env.local` and set:

```env
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

## API Endpoints

- `GET /api/v1/tenant/config` (`?tenantId=...` or `?all=true`) / `PATCH /api/v1/tenant/config`
- `GET /api/v1/stores/nearby?tenantId=...&lat=...&lng=...&radius=...` / `PATCH /api/v1/stores/nearby`
- `GET /api/v1/menu?tenantId=...&storeId=...` / `POST /api/v1/menu` / `PATCH /api/v1/menu`
- `GET /api/v1/menu/items/[itemId]?tenantId=...`
- `GET /api/v1/orders?tenantId=...` / `POST /api/v1/orders`

## Database Schema

See [db/schema.sql](./db/schema.sql) for the PostgreSQL + PostGIS schema with `GEOGRAPHY(POINT, 4326)` spatial indexing (`GIST`) and nearest-store `ST_DWithin` / `ST_Distance` query.
