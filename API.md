# Charity Cabin native REST API

The SvelteKit app exposes versioned JSON endpoints under `/api/v1`. It shares credentials, D1
records, R2 uploads, glimmer and loyalty rules, and donor and studio services with the web app.
Read the machine-readable [OpenAPI contract](docs/openapi.yaml) for individual fields and responses.

## Private local setup

Run in the backend repository on `feat/rest-api`.

```sh
npm ci
npm run db:migrate:local -- --persist-to .wrangler/native-demo
CHARITY_CABIN_NATIVE_DEV=1 npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

This mode uses the dedicated `.wrangler/native-demo` D1/R2 state, disables remote bindings, and reads
the local-only [.env.example](.env.example) with empty Stripe keys. Donations, time jumps and accounts
in that environment are test data. The server binds to host loopback. Use the private forwarding
route from the native repository when running the Oniro emulator. The standard web development
command continues to use its normal state and environment.

To restore the two seeded donor personas in this local state:

```sh
npx wrangler d1 execute DB --local --persist-to .wrangler/native-demo --file scripts/demo-reset.sql
npx wrangler d1 execute DB --local --persist-to .wrangler/native-demo --file scripts/maxed-reset.sql
```

Use only the seeded demo accounts from [the web setup](README.md) or register a synthetic donor.
The health check is `curl --fail http://127.0.0.1:5173/api/v1/health`.

## Native sessions

- `POST /auth/login` accepts email and password for a donor or NGO account. `POST /auth/register`
  adds a donor. Both return a fresh opaque bearer token plus its expiry and the public account DTO.
- Send `Authorization: Bearer <token>` to subsequent API requests. The existing session table
  stores only the SHA-256 of the random token. The API recognises native sessions exclusively, and
  the web app continues to use its HTTP-only session cookie. Native session expiry slides when the
  remaining validity falls below 15 days. `GET /auth/session` returns current account state and
  expiry. `DELETE /auth/session` revokes the presented native session and is idempotent.
- Keep bearer credentials in device-private secure storage. Never send them to Stripe or add them
  to art, share links, logs, URLs, or screenshots.
- Auth attempts are limited per account key and client address within 15-minute windows. Responses
  use `429` with `Retry-After: 900` after the limit. The API omits password hashes, Stripe customer
  and subscription identifiers, and the internal author UUID of an NGO post.
- The API requires HTTPS. The explicit `NATIVE_ALLOW_INSECURE_HTTP=true` override is for a private
  local route only.

Example login using a locally registered synthetic account. Populate `CC_TEST_PASSWORD` in the shell
from that test account and keep the response out of recordings.

```sh
jq -n --arg email 'synthetic@example.org' --arg password "$CC_TEST_PASSWORD" \
  '{email: $email, password: $password}' |
  curl --fail-with-body http://127.0.0.1:5173/api/v1/auth/login \
    --header 'Content-Type: application/json' --data-binary @-
```

For private requests, supply your synthetic bearer token as `CC_TEST_TOKEN`.

```sh
curl --fail-with-body http://127.0.0.1:5173/api/v1/room \
  --header "Authorization: Bearer $CC_TEST_TOKEN"
```

## Contracts and authorization

All paths in this table are relative to `/api/v1`.

| Client          | Endpoints                                                                                      | Behavior                                                                                 |
| --------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Any             | `GET /health`, `POST /auth/login`, `POST /auth/register`                                       | Local D1 availability and native sign-in.                                                |
| Signed-in       | `GET, DELETE /auth/session`                                                                    | Recheck identity or revoke the session.                                                  |
| Donor           | `GET, POST /onboarding`                                                                        | Categories, NGO choices, giving split, and mocked or Stripe start.                       |
| Onboarded donor | `GET /room`, `POST /room/collect`, `POST /room/items/{id}/upgrade`                             | Ordered room art, wallet, unread news, unlocked rewards, glimmer claims and upgrades.    |
| Onboarded donor | `GET /shop`, `GET /shop/{id}`, `POST /shop/{id}/purchase`                                      | Five rotating offers, loyalty milestones, item previews and placement.                   |
| Onboarded donor | `GET /record-player`, `POST /record-player/vinyls/{id}/purchase`, `PUT /record-player/playing` | Store, collection, and owned vinyl placement or removal.                                 |
| Onboarded donor | `GET /impact`, `GET /share`, `GET, PUT /settings`, `POST /settings/time`                       | Impact history and news, private card data, giving settings and demo clock.              |
| Donor           | `GET /payments/checkout`                                                                       | Read or reconcile that donor's native checkout.                                          |
| NGO             | `GET /ngo`, `PUT /ngo/impact`                                                                  | Own aggregate studio dashboard and unit estimates.                                       |
| NGO             | `GET, POST /ngo/posts`, `GET, PUT, DELETE /ngo/posts/{id}`                                     | Read or manage only own posts and optional media. The list accepts `limit` and `offset`. |
| NGO             | `GET, POST /ngo/assets`, `GET, PUT /ngo/assets/{id}`                                           | List, create, edit or deactivate own loyalty rewards and placed sprites.                 |

A positive allocation is required across 1–12 onboarding NGOs or 1–4 distinct Settings NGOs. The
server normalizes the submitted weights for the donor. Whole-euro input ranges from 1 to 1,000.
Donation totals are cents. Glimmer values are integer units. DB dates are UTC ISO 8601 strings.
Existing domain clock times such as `readyAt`, `since` and `nextPayment` are Unix milliseconds.
Art coordinates use the 1,798 × 1,876 room canvas. Asset and logo URL paths resolve against the
same backend origin, outside `/api/v1`.

Server-handled errors use `{"error":{"code":"invalid_input","message":"…"}}`. Browser-level
rejections, including SvelteKit's origin check, occur before the endpoint can format the error.
Stable machine-readable status and code should drive recovery. Handle expired sessions and
unexpected response bodies explicitly. API responses are `Cache-Control: no-store`.

Wallet changes, purchases and upgrades repeat ownership, cooldown, duplicate and affordability
checks on the server. A successful purchase is a guarded D1 write, so two purchases cannot spend
the same glimmers. Consecutive claims transfer only newly accrued glimmers. If a mutation times out,
reload the affected state before retrying. Advance-time and create-post/reward actions represent
new work on each accepted request.

## Multipart and media

For native multipart writes, put `Origin` equal to the scheme, host and optional port of the
backend, with no trailing slash. The built SvelteKit server enforces same-origin form protection
before the handlers. Bodyless mutating requests also need this header or the JSON content type.
Every studio mutation additionally requires the correct bearer role and NGO account. A different
NGO receives `404` for the requested record.

Posts accept `title`, `body`, optional raster `image` and optional `removeImage=on`. Rewards accept
`name`, `description`, `price`, `requiredMonths`, `kind`, `z`, optional `active=on`, optional
`thumb` or `removeThumb=on`, and PNG sprite fields `layer1` through `layer3` with each
`xN`, `yN`, `wN` and `hN` marking its position. Send cropped transparent PNG art and its canvas
rectangle. A new reward needs level 1. Level 3 requires level 2. Update requests can remove optional
levels with `removeLayer2=on` and `removeLayer3=on`. Uploads are capped at 4 MiB per file and
the API limits requests to 17 MiB for multipart and 64 KiB for JSON.

The existing `GET /media/{key}` serves public art and news images by their random immutable R2 keys,
using the uploaded MIME type and browser sandbox headers. Upload art intended to be public.
Native share cards are rendered locally from `/share` data and have no public share URL.

## Stripe handoff

The verified local setup has Stripe disabled. For a Stripe test deployment, use existing secret
configuration and webhook setup, and set `NATIVE_CHECKOUT_ORIGIN` to the backend's public HTTPS
origin. Leave the plaintext flag off. The native client opens the exact
`https://checkout.stripe.com` origin in the system browser. The browser's neutral completion screen
asks the donor to return to the app. It does not authenticate the donor or confirm payment itself.
The already authenticated native client checks `GET /payments/checkout` and refreshes state after
verified payment or the existing signed webhook. The API never accepts a Checkout Session ID from
the client. Identical native start retries reuse the reserved Stripe request, and a different setup
is rejected while the current native Checkout session is active. The donor must explicitly confirm
a new live subscription amount using `confirmAmount` after reviewing the quoted amount and next
payment date.

Live Stripe transactions and public deployment were outside the validation environment. The
existing demo personas and their documented sample credentials are for isolated demonstration
data. The original Cloudflare preview configuration shares production storage. The local workflow
above does not use that configuration remotely.

## Verification

```sh
npm test
npm run check
npm run build
npm run test:api
```

The API suite boots the compiled Cloudflare Worker on a separate ephemeral loopback port. It
applies migrations to fresh temporary D1/R2 state, provisions ephemeral synthetic donors, and
exercises the real HTTP handlers and both roles. It uses the committed empty-secret configuration
and removes its temporary state when finished. Keep the dev process running for device work while
the compiled Worker runs these tests on a separate port and database. The pre-existing repository
lint failure in the pitch Svelte component is tracked separately from checks on the API changes.
