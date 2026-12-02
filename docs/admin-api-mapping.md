# Admin API mapping

Reviewed 2026-10-12 against https://documenter.getpostman.com/view/18720296/2sBY4Mt1Fp.
Collection retrieved directly from the Postman documenter gateway. Paths below
are from the published requests, not guesses from the previous caleb API.

## Current authorization agreement

The caleb API branch now uses the normal user credentials for a dedicated admin
login at `POST /auth/admin/login`, but issues an admin-purpose token only when an
active `admin_user_roles` assignment exists. `GET /auth/admin/me` validates the
token and returns the current admin profile. All `/admin/*` data routes require
that token and enforce permissions from the database.

The admin app requires authentication: it stores the token in an HttpOnly,
SameSite=Lax cookie, checks `/auth/admin/me` before rendering dashboard routes,
and forwards the Bearer token to the documented data endpoints. Sign-out clears
the browser cookie. Admin accounts must be provisioned in `admin_user_roles`;
see the API repository's `docs/authorization-model.md`.

Coupon listing and creation use the backend's `restrictedRequest` middleware and
require `X-Internal-Secret`; the admin server must keep `INTERNAL_SECRET` private
and match the API value. Those routes are outside `/admin/*`, so their per-role
permission enforcement must be confirmed or added server-side before assigning
limited admin roles that should not manage coupons.

## Documented endpoints

| UI / purpose | Backend method and path | Parameters / response |
| --- | --- | --- |
| Merchant growth chart | GET /admin/overview/merchant-growth | year; data.chartData and data.momGrowth |
| Signup chart | GET /admin/overview/signups | year; data.chartData |
| Retention chart | GET /admin/overview/retention | year and month (1-12); data.chartData; monthly active merchants |
| Users | GET /admin/users/list (in request description) | search/country; merchantName, storesCount; nested pagination |
| Orders | GET /admin/orders/list | data.data rows and data.meta |
| Transactions | GET /admin/transactions/list | status=Successful example; nested rows/meta |
| Deliveries | GET /admin/deliveries/list | page=2&limit=40 example; no saved response |
| Finance cards | GET /admin/finance/metrics | range=7d/30d/90d/12m; four objects with amount/trend |
| Gateway share | GET /admin/finance/gateway-volume | range=30d; data array of name/percentage |
| Create coupon | POST /api/coupon/create | startDate, expiryDate, usageLimit, amount; optional storeId; backend generates code |
| List coupons | GET /api/coupon/list | page, limit; data array of coupon records |
| Validate coupon | POST /api/coupon/validate | storeId, code |

Coupon routes use `x-internal-secret` enforced by the API's `restrictedRequest`
middleware; this is a server secret, never an admin user's password or a
client-side credential. Other folders do not configure Postman's auth field, but
request descriptions mention Bearer JWTs.
The backend developer's current no-auth instruction takes precedence for this
integration; confirm this documentation inconsistency before enabling auth.

## Mapping implemented in this pass

`lib/admin-endpoints.ts` maps existing BFF users/orders/transactions/deliveries to `/list`.
It also maps individual metric routes and new overview/finance metric BFF routes.
`normalizeAdminEnvelope` converts `{data:{data:[],meta:{totalCount,currentPage,
pageCount,...}}}` to the existing UI `{data:[],meta:{total,page,lastPage,...}}`.
Chart payloads remain unchanged, including momGrowth. No guessed aggregate metrics.
Undocumented routes return 501 rather than making guessed upstream requests.

Overview now requests three separate charts, with a shared year selector and
retention-only month selector. All years/months omits the corresponding parameter.
Finance cards and gateway share both refresh with range=7d/30d/90d/12m, not from/to.
The UI uses the backend momGrowth and trend, without claiming an undocumented
comparison period for finance. Retention is labelled active merchants, not a rate.
One-point charts render; empty/zero/error data never falls back to sample metrics.
Requests are cancelled on filter changes and stale responses ignored.
Orders use channel, deliveries use provider, users use country and transactions
use status. User rows map merchantName and storesCount to existing table columns.

## Pending integration

- Confirm delivery fields; then verify its table adapter against an actual response.
- Overview KPI cards, channel mix and top stores have no documented endpoint;
  unavailable data is not fabricated or derived from unrelated charts.
- No finance revenue-trend, wallet balance or settlement account endpoint exists
  in this collection. Platform revenue is not presented as a wallet balance.
- Stores, subscriptions, invoices, staff, support and audit endpoints are not in
  this collection. Keep outstanding local staff changes separate from this work.
- Overview, finance and the four mapped list pages now use loading/error/empty
  states without sample fallback. Other, undocumented pages still need integration.
- Confirm what merchant growth, retention, markup fees and pending settlements
  actually measure, including currency and percentage conventions.

## Auth rollout checks

The login adapter uses only the dedicated admin endpoints; it never falls back to
vendor login. A successful login is followed by `/auth/admin/me` before setting
the cookie. The API currently issues a seven-day JWT; the browser cookie expires
after one day and logout clears that cookie. There is no server-side token
revocation endpoint, so a copied token remains valid until expiry or the admin
assignment is deactivated.

Before deployment, apply the API migrations, provision the first admin, and
verify rate limiting, password recovery, and MFA expectations. The API must be
deployed from a branch containing the auth routes and permission guards.

## Configuration and testing

Set ADMIN_API_BASE_URL to the backend origin (no /admin suffix). No hardcoded live
fallback. INTERNAL_SECRET is server-only and only needed for contracts requiring it.
Use staging credentials for authentication tests.
Auth tests use mocked fetch to verify missing routes, rejected credentials,
non-admin profiles, malformed responses and valid login/session exchange.
No real account login, deployed auth validation or live write was performed.
