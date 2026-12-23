# Call Fuel

Call Fuel is an India-focused fuel and EV energy aggregation application. The repository includes a React web client, an Expo/React Native Android and iOS client, a Spring Boot API, PostgreSQL persistence, role-aware dashboards, and independently configurable provider adapters. Web and mobile clients share the API client in `shared/`; business rules remain in the backend.

## What works in this baseline

- Search mock provider stations by provider, service, vehicle type, and browser location.
- Display station details, prices when supplied, hours, availability, an OpenStreetMap map, and directions.
- Register/sign in, add vehicles, create mock service requests, and load role-specific dashboards.
- Keep consumer, outlet, internal, and super-admin API access role-gated.
- Keep browser JWTs in memory only and native JWTs in platform secure storage.
- Register Expo push tokens with the authenticated backend; send booking confirmation pushes after the booking transaction commits.
- Configure IOCL, BPCL, HPCL, Nayara, Jio-bp, Shell, and generic EV provider adapters independently.
- See provider/integration data marked as `MOCK`; no real company API, payment, or fuel order is represented as live.

Company API access, credentials, merchant accounts, and authorized fuel-supply partnerships must be obtained separately. Do not enable real transactions based on sample data. The application is technically structured for a pan-India target, but actual service coverage depends on verified partners and applicable operating approvals in each area.

## Run the full stack locally

Requirements: Docker with Compose. Node.js 24+ is needed for the web client; Java 17+ and Maven are needed only when running the API outside Docker.

```sh
cp .env.example .env
# Generate values with: openssl rand -hex 32 (database password) and openssl rand -base64 48 (JWT secret).
# Put both generated values in .env before starting the stack.
docker compose -f docker-compose.yml -f docker-compose.demo.yml up --build
```

- Web client: <http://localhost:4173>
- API: <http://localhost:8080/api>
- PostgreSQL: `localhost:5432` (bound to loopback)
- Health endpoint, when enabled: <http://localhost:4173/actuator/health>

The web container serves the built React app and proxies `/api` to the backend. In Codespaces, forward port `4173` in the Ports panel and keep it private unless you intentionally share it. The API and database ports can remain private. The base Compose configuration defaults to the `prod` profile; use the explicit demo override only for local testing. The override seeds public demo credentials and mock stations.

For an existing PostgreSQL volume, changing `POSTGRES_PASSWORD` in `.env` does not rotate the password stored in that database. Keep the matching credential or explicitly rotate the database role before updating the environment; do not delete a volume to resolve a credential mismatch.

To run the client in Vite instead of the web container, start the API and database with `docker compose up db api`, then run:

```sh
npm ci
npm run dev
```

Run checks:

```sh
npm run build
npm test
npm audit
npm audit --omit=dev
cd backend && mvn test
npx expo-doctor
```

## Environment

Copy `.env.example` to `.env`, then fill in the required database and JWT secrets. Compose fails closed when either is missing. `.env` is ignored by Git.

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Browser API base URL; use `/api` only when the web host proxies that path to the backend, otherwise set the backend's full URL |
| `API_PROXY_TARGET` | Backend target used by the local Vite development server |
| `DATABASE_URL` | Full PostgreSQL JDBC URL (`jdbc:postgresql://host:port/db`); optional when setting `DATABASE_HOST`, `DATABASE_PORT`, and `DATABASE_NAME` |
| `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME` | PostgreSQL host, port, and database name used to construct the JDBC URL when `DATABASE_URL` is unset (defaults: `localhost`, `5432`, `callfuel`) |
| `POSTGRES_USER`, `POSTGRES_PASSWORD` | Local PostgreSQL credentials; password is required |
| `JWT_SECRET` | JWT signing secret (minimum 32 bytes); use a secret manager and a strong unique secret outside development |
| `SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES` | Java regex matching only trusted reverse-proxy source addresses; keep the Compose default unless the ingress network differs |
| `WEB_PORT`, `API_PORT`, `DATABASE_PORT` | Local published ports |
| `EXPO_PUBLIC_API_URL` | Mobile API base URL; use `http://10.0.2.2:8080/api` for Android emulator, `http://localhost:8080/api` for iOS simulator, or your HTTPS Codespace/API URL on a device |
| `EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY` | Optional Android Maps key; restrict it to the app identifier and signing certificate |
| `EXPO_PUBLIC_EAS_PROJECT_ID` | EAS project UUID required to register remote push tokens |

Provider secrets must be injected through a secret manager/environment at deployment time. Provider configuration responses must never expose credentials. The demo profile and sample data are for development only. Browser JWTs are memory-only and a page refresh requires signing in again; mobile JWTs use Expo SecureStore.

## Android and iOS

The native client uses the same REST API and role permissions as the web app. It supports consumer registration/login, provider/service/vehicle filters, location-based discovery, map pins and directions, mock service requests, vehicle records, activity, and role-specific outlet/internal/admin views. Native push tokens are registered through authenticated `/api/notifications/push-token` endpoints; booking confirmation messages are sent through Expo's push service after the database transaction commits.

Start the Android emulator build/dev server:

```sh
EXPO_PUBLIC_API_URL=http://10.0.2.2:8080/api npx expo start
```

For an iOS simulator, use `EXPO_PUBLIC_API_URL=http://localhost:8080/api npx expo start --ios`. A physical phone needs a reachable HTTPS API URL. Add a restricted Android Maps key with `EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY`. Remote push requires `npx eas-cli init`, an EAS project ID, and configured FCM/APNs credentials; local booking notifications work without those credentials.

Create signed preview binaries through EAS after signing in and configuring the project:

```sh
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform ios --profile preview
```

This Linux Codespace has no Android SDK/ADB or Xcode. Android/iOS Metro bundles can be exported here with `npx expo export --platform android` and `npx expo export --platform ios`, but APK/AAB and IPA signing require Android tooling or EAS credentials.

## Structure

```text
src/                  React web application, API integration, station map, dashboards
App.js                Expo/React Native Android and iOS application
mobile/               Native API configuration
shared/               Shared API client and frontend contract tests
backend/              Spring Boot REST API, authentication, persistence, adapters, tests
docker-compose.yml    Local PostgreSQL + API + web stack
docker-compose.demo.yml Explicit local demo profile and sample accounts
web.Dockerfile        Production React build served by Nginx
nginx.conf.template   SPA routing, security headers, API reverse proxy
```

## Security notes

Authentication and registration are rate-limited at 10 login attempts per minute and 5 registrations per hour per client address. Production counters use atomic PostgreSQL upserts, so API replicas share the same limits; demo/test profiles use a bounded in-memory counter. HTTP 429 responses include `Retry-After`, and the API fails closed with HTTP 503 if the production counter store is unavailable. Behind a proxy, configure Tomcat's `SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES` to match only trusted ingress addresses; never trust arbitrary forwarded-IP headers. Compose requires unique database/JWT secrets and defaults to `prod`; the known demo accounts exist only when the explicit demo override is enabled. Passwords use BCrypt, roles are enforced by Spring Security, and administrative provider changes are audited.

## Integrations and production deployment

Each provider adapter defaults to mock mode until an official API or documented partner integration and credentials are available. No undocumented company endpoint or production credential is assumed. The payment flow is mock/sandbox only and does not charge funds.

For a real deployment, use HTTPS at the ingress, a managed PostgreSQL instance on a private network, a secret manager, backups and migrations, monitoring/alerts, distributed rate limiting, and separate staging/production configuration. Set the API's production profile and explicitly configure each partner adapter and payment provider. Configure and verify the Expo push project and FCM/APNs credentials. Review the applicable fuel-supply, transport, consumer-protection, privacy, and payments requirements before accepting real orders anywhere in India.

## Deploy on Render

A Render Blueprint is included in [`render.yaml`](render.yaml) matching the `Call fuel` / `Production` (`singapore`) setup:

- `call-fuel-db`: PostgreSQL 17 database (`free` plan expires after 30 days on Render; upgrade for persistent data).
- `call-fuel-api`: Spring Boot Docker web service built from `backend/Dockerfile`, wired to `call-fuel-db` via `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USERNAME`, and `DATABASE_PASSWORD`, with auto-generated `JWT_SECRET` and health check at `/actuator/health`.
- `call-fuel`: Node web service running [`server.mjs`](server.mjs) (serves `dist/` with security headers and proxies `/api/*` and `/actuator/health` to `API_PROXY_TARGET`). `render.yaml` wires `API_PROXY_TARGET` from `call-fuel-api`'s public `RENDER_EXTERNAL_URL` because Render free web services do not accept inbound private-network traffic.

Apply the Blueprint in Render (**New → Blueprint**), select this repository, and let it create/sync all three resources. Verify both endpoints return JSON:

- `https://<your-api-service>.onrender.com/actuator/health`
- `https://call-fuel.onrender.com/api/public/providers`

If you manage the services manually instead of using the Blueprint, set the `call-fuel` **Start Command** to `node server.mjs` and set `API_PROXY_TARGET=https://<your-api-service>.onrender.com` (or set `VITE_API_BASE_URL=https://<your-api-service>.onrender.com/api` and rebuild). Note that `SPRING_PROFILES_ACTIVE=prod` starts with an empty database (no mock providers/stations are seeded).

## Use Antigravity in Codespaces

The Google Antigravity CLI is installed in the current Codespace. Sign in with your Google account and start the agent from the repository:

```sh
agy login
agy
```

The CLI installation is scoped to this Codespace environment; a newly created Codespace may need the CLI installed again.
