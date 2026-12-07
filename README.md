# Velora — beauty & wellness booking marketplace

A full-stack booking marketplace with three clients on one API:

| Part | Stack | What it does |
|---|---|---|
| **Customer app** | React Native (Expo SDK 58, Expo Router, TypeScript) | Search venues, pick a service → professional → time slot, pay (test mode), manage/cancel/review bookings |
| **Pro app** | same codebase, role-based navigation | Accept/decline requests, day calendar, earnings & instant payout, working hours |
| **Admin console** | React 19 + Vite | Marketplace KPIs, 30-day booking chart, bookings table with filters/search/CSV, provider verification queue |
| **API** | Spring Boot 3.4, Java 21, PostgreSQL, Flyway, JWT | REST + OpenAPI docs, availability engine, booking rules, payments abstraction |

**Live demo:** `https://velora-api-wqej.onrender.com/` (app) · `/admin` (console) · `/swagger-ui.html` (API docs)

| Role | Email | Password |
|---|---|---|
| Customer | `alex@velora.app` | `velora123` |
| Professional | `emma@velora.app` | `velora123` |
| Admin | `admin@velora.app` | `velora123` |

The login screen has one-tap demo buttons. The free hosting tier sleeps when idle, so the first request after a quiet period can take up to ~2 minutes.

**Android:** installable APK under [Releases → android-latest](../../releases/tag/android-latest).

## Things worth looking at

- **No double bookings, guaranteed by the database.** `bookings` has a PostgreSQL exclusion constraint
  (`EXCLUDE USING gist (professional_id WITH =, tstzrange(start_at, end_at) WITH &&) WHERE status IN ('PENDING','CONFIRMED')`).
  The service layer also locks the professional row (`SELECT … FOR UPDATE`) before checking, so racing requests are
  serialized and get a clean `409 SLOT_TAKEN`. `BookingFlowTest` fires 8 concurrent requests at one slot and asserts exactly one wins.
- **Availability engine** — 30-minute grid from each professional's working hours minus active bookings, service
  duration must fit before closing, 1-hour minimum lead time, "any professional" merges calendars and assigns the first free pro.
- **Business rules in one place** — off-peak pricing (weekday 1–4 PM, 15% off), free cancellation until 24 h before
  then a 50% late fee, auto-accept for returning clients, pending requests expire, finished appointments auto-complete
  and capture payment (scheduled job), 10% platform fee in pro earnings, instant payouts.
- **Payments behind an interface** — `PaymentGateway` (authorize → capture/void). The demo uses a test-mode gateway
  (`pm_card_declined` simulates a decline); a Stripe PaymentIntent implementation drops in without touching booking code.
- **Provider verification** — new pros sign up as `PENDING`; the API refuses approval until ID, license and insurance are on file.
- **Times are correct across zones** — stored as `timestamptz`, computed and displayed in the venue time zone (America/New_York).
- **Self-refreshing demo data** — first boot seeds 8 NYC venues, 16 pros, 45 customers and 60 days of history;
  a daily job keeps the next week populated so the demo never looks empty.

## Project layout

```
backend/   Spring Boot API (also serves the two web builds from /static)
mobile/    Expo app — customer + professional experiences (iOS, Android, web)
admin/     Admin console (Vite + React)
```

## Run locally

```bash
# API (needs PostgreSQL 14+; btree_gist extension is created by Flyway)
cd backend && SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/velora mvn spring-boot:run

# App
cd mobile && npm install && EXPO_PUBLIC_API_URL=http://localhost:8080 npx expo start

# Admin
cd admin && npm install && npm run dev      # proxies /api to :8080

# Tests (Testcontainers spins up Postgres)
cd backend && mvn verify

# Rebuild the web bundles served by the API
./build-web.sh
```

## API overview

`POST /api/auth/login` · `POST /api/auth/register` · `POST /api/auth/register-pro` · `GET /api/me`
`GET /api/venues?q=&category=` · `GET /api/venues/{id}` · `GET /api/venues/{id}/availability?serviceId=&professionalId=&date=`
`POST /api/bookings` · `GET /api/bookings` · `POST /api/bookings/{id}/cancel` · `POST /api/bookings/{id}/review`
`GET /api/pro/dashboard|requests|calendar|earnings|hours|settings|services` · `POST /api/pro/bookings/{id}/accept|decline` · `POST /api/pro/payouts`
`GET /api/admin/overview|bookings|providers` · `POST /api/admin/providers/{id}/approve|reject`

Full, interactive docs at `/swagger-ui.html`.

## Design

[Figma file](https://www.figma.com/design/OmHuXfUQp6NgQlGCFfdIoM) with tokens (78 variables), 18 component sets and all 16 screens.
Colors and type in `mobile/src/lib/theme.ts` and `admin/src/styles.css` mirror the Figma variables.
