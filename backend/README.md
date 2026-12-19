# Call Fuel API

Spring Boot 3 REST backend for Indian fuel, EV charging and battery-swap discovery. Java 17+, Maven and PostgreSQL are required. The API is intentionally a mock-first integration shell; it is **not** a production-ready live provider integration.

## Run

Create a PostgreSQL database and user, set unique credentials, then from this directory run:

```sh
DATABASE_URL=jdbc:postgresql://localhost:5432/callfuel \
DATABASE_USERNAME=callfuel DATABASE_PASSWORD=... \
JWT_SECRET="$(openssl rand -base64 48)" mvn spring-boot:run
```

`JWT_SECRET`, `DATABASE_USERNAME`, and `DATABASE_PASSWORD` are required; there are no built-in database or JWT credentials. `JWT_SECRET` must contain at least 32 bytes. Demo users and Indian sample stations are inserted only with the explicit `demo` or `test` profile; demo passwords are public and must never be enabled in deployed environments.

Run tests with `mvn test`. Health is exposed at `/actuator/health`.

## Authentication and API

Register with `POST /api/auth/register` using `{ "displayName", "email", "password", "role" }` (public registration permits CONSUMER only). Login returns `{ "token", "user": { "id", "email", "displayName", "role" } }`. Send the JWT as `Authorization: Bearer <token>`. Roles are CONSUMER, OUTLET, INTERNAL, SUPER_ADMIN. Dashboard roles are isolated.

Public routes: `GET /api/public/providers`, `GET /api/public/services?providerId=...`, and `GET /api/public/stations` with optional `providerId`, `service`, `vehicle`, `lat`, `lng`, `radiusKm` filters. See controller DTOs for request/response fields. Booking only creates a mock payment intent (`MOCK_INTENT_CREATED`); it never charges or represents transfer of funds.

Login allows 10 requests/minute and public registration 5 requests/hour per client address. The `prod` profile stores atomic counters in PostgreSQL so multiple API instances share limits; demo/test profiles use a bounded in-memory counter. The API returns HTTP 429 with `Retry-After` when a limit is exceeded and fails closed with HTTP 503 if PostgreSQL is unavailable. When using a reverse proxy, set `SERVER_TOMCAT_REMOTEIP_INTERNAL_PROXIES` to match only trusted ingress addresses; never trust arbitrary forwarded-IP headers. CORS is origin-allowlisted and stateless bearer auth disables CSRF for API requests.

Consumer vehicle CRUD uses `/api/vehicles` (`GET`, `POST`, `PUT /{id}`, `DELETE /{id}`) and requires CONSUMER. Vehicle payload: `{ "vehicleType", "make", "model", "registrationNumber" }`. Supported values include legacy `PETROL`, `DIESEL`, `CNG`, `ELECTRIC`, `HYBRID`, `TWO_WHEELER`, plus `CAR`, `PETROL_CAR`, `DIESEL_CAR`, `CNG_CAR`, `HYBRID_CAR`, `PETROL_TWO_WHEELER`, `ELECTRIC_TWO_WHEELER`, and `ELECTRIC_FOUR_WHEELER`. Create bookings with `POST /api/bookings` and `{ "stationId", "service", "vehicleType" }`; the result has `id`, `status`, and `paymentStatus`. Consumer dashboard booking records include `stationName` and `service`.

Outlet availability uses `PATCH /api/outlet/stations/{stationId}/availability` with `{ "availability": true|false }`. Outlet dashboards and updates are limited to explicitly assigned stations; demo/test data assigns a small subset to the demo outlet. SUPER_ADMIN provider configuration is listed at `GET /api/admin/providers`, updated at `PUT /api/admin/providers/{code}` with `{ "integrationMode", "baseUrl", "timeoutMs", "authMode" }`, and health is at `GET /api/admin/providers/health`. Updates are persisted in PostgreSQL and create an audit record. Credentials are neither accepted nor stored in provider configuration, and no secret values are returned by admin endpoints.

Authenticated clients register and remove their Expo device token at `POST` and `DELETE /api/notifications/push-token`. Tokens are user-owned, platform-validated, and never returned; the mobile client requests removal on sign-out. After a successful booking transaction, an asynchronous listener sends a confirmation through Expo's push service when a device token exists. Delivery requires a configured Expo/EAS project and valid FCM/APNs credentials; failures are logged without rolling back bookings.

## Provider integration configuration

Separate adapter configuration is provided for IOCL, BPCL, HPCL, Nayara, Jio-bp, Shell, and a generic EV/battery-swap network. Each has independent `*_MODE`, `*_BASE_URL`, `*_TIMEOUT_MS`, and `*_AUTH_MODE` environment settings; all default to explicit `MOCK`. No live endpoint or credential is embedded. `LIVE` mode is reserved pending provider-specific implementation and approved partner API access; it does not silently fall back to made-up URLs. Configure credentials through a future secret-manager-backed integration, not source control. Admin configuration/health responses omit secret values.

CORS origins are controlled by `CORS_ALLOWED_ORIGINS` (comma-separated).

## Demo accounts (demo profile only)

`consumer@example.in`, `outlet@example.in`, `internal@example.in`, and `admin@example.in` all use password `DemoPass123!`. Do not enable these accounts outside demo/test.
