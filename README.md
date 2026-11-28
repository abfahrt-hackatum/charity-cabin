# Charity Cabin

Gamified recurring donations: give monthly to real NGOs, collect daily glimmers and decorate a cozy
isometric cabin. Long-term supporters unlock exclusive NGO items. The full spec and design decisions
are in [AGENTS.md](AGENTS.md), and the visual style is in [DESIGN_DOCUMENT.md](DESIGN_DOCUMENT.md).

**Stack:** SvelteKit 3 (Svelte 5), Tailwind 4, Cloudflare Workers, D1 (Drizzle ORM) and R2.

## Getting started

```sh
npm install
npm run db:migrate:local   # creates the local D1 database with seed data
npm run dev
```

Demo accounts (password `cabin-demo`):

- Donor: `demo@charitycabin.app` (about 5 months of giving, some furniture)
- NGO studio: `<ngo-id>@demo.charitycabin.app`, e.g. `wwf@`, `msf@`, `unicef@`, `greenpeace@`,
  `nabu@`, `drk@`, `welthungerhilfe@`, `save-the-children@`, `sos-kinderdoerfer@`, `amnesty@`,
  `tafel@`, `tierschutzbund@`, `vier-pfoten@`

Payments are **mocked** unless a Stripe key is configured (see [Payments](#payments-stripe)). Use the "Demo time machine" in Settings to skip days or months and see
daily glimmers and loyalty unlocks.

## Native OpenHarmony/Oniro client

The native client uses the versioned REST API on the `feat/rest-api` branch. The existing web
client and the native app share D1, R2 and the server services. See the
[API and isolated local setup](API.md) and [OpenAPI specification](docs/openapi.yaml).
The [independent native repository](https://github.com/abfahrt-hackatum/charity-cabin-app) provides
the emulator bridge, build, signing and launch instructions.

## How it works

- **Glimmers** (the in-app currency, called tokens in code): 1 € = 1 glimmer. Each month's donation drips in over 30 days and is collected from
  the room. Rules live in `src/lib/domain.ts` (unit tested).
- **Donations:** when a donor's (virtual) month starts, one donation row per NGO is created from the
  current allocation (`syncDonations` in `src/lib/server/account.ts`, run from `hooks.server.ts`).
- **Loyalty:** an exclusive item unlocks once the donor has given to its NGO for `required_months`
  months.
- **Cabin:** a fullscreen, zoomable room (`Room.svelte`, `ZoomPan.svelte`, math in `src/lib/zoom.ts`).
  The art comes from the cozy-room art pack (`art/cozy-room`, imported with `npm run art`): each
  item level is a sprite with its own placement and a z order; decorations on furniture move with
  its level. See [static/cabin/README.md](static/cabin/README.md).
- **Upgrades:** every item has up to 3 levels with their own art, a price that grows per level
  and a build period (3 days, then 7) before the next upgrade. Tap an item in the room to upgrade
  it. Rules: `upgradeState` in `src/lib/domain.ts`.
- **Shop:** a carousel with 5 offers per user (`pickOffers` in `src/lib/domain.ts`). Buying an
  item returns to the room, which highlights the new item.
- **NGO studio** (`/ngo`): NGO accounts manage news posts and their loyalty rewards. Uploads go
  to R2 and are served from `/media/...`.

## Payments (Stripe)

The monthly gift is a Stripe subscription, paid via Stripe Checkout. Code:
`src/lib/server/payments.ts`.

- **No Stripe key: payments are mocked.** Nothing is charged and donations are simulated by the
  demo clock, as before. Use this for staging.
- **With a key:** onboarding and Settings open Stripe Checkout. Changing the amount in Settings
  updates the subscription from the next month. Each paid invoice becomes one donation month
  (webhook `invoice.paid`); cancelling ends the gift.
- **Skip button:** while `PAYMENTS_SKIPPABLE` is `"true"` in `wrangler.jsonc`, donors can also
  "Skip payment (demo)" and are then treated as mocked.

### Try it locally (Stripe test mode, no real money)

1. `cp .dev.vars.example .dev.vars` and paste your test key (`sk_test_...`, from
   [Stripe → Developers → API keys](https://dashboard.stripe.com/test/apikeys)).
2. Forward webhooks with the [Stripe CLI](https://docs.stripe.com/stripe-cli) (keep it running) and
   paste the printed `whsec_...` into `.dev.vars` as `STRIPE_WEBHOOK_SECRET`:
   ```sh
   stripe login
   stripe listen --forward-to localhost:5173/payments/webhook \
     --events checkout.session.completed,invoice.paid,customer.subscription.deleted
   ```
3. `npm run db:migrate:local && npm run dev`
4. Register, finish onboarding and pay with `4242 4242 4242 4242` (any future date, any CVC). You
   land in the room and Impact shows the first month.
5. Optional checks:
   - Change the amount in Settings: the subscription in the Stripe dashboard shows the new price.
   - Next month's payment:
     `stripe subscriptions update sub_... --billing-cycle-anchor now --proration-behavior none`
     (Impact then shows two months).
   - Cancel: `stripe subscriptions cancel sub_...` (Settings shows "No payment set up yet").
   - Declined card: `4000 0000 0000 0002`.

### Production

1. `npx wrangler secret put STRIPE_SECRET_KEY`
2. In Stripe → Developers → Webhooks, add `https://<your-domain>/payments/webhook` with the three
   events above, then `npx wrangler secret put STRIPE_WEBHOOK_SECRET` with its signing secret.
3. `npm run deploy`, and remove `PAYMENTS_SKIPPABLE` once payment must not be skippable.

## Scripts

| Script                      | What                                                                                          |
| --------------------------- | --------------------------------------------------------------------------------------------- |
| `npm run dev`               | Dev server with local D1/R2 (stored in `.wrangler/state`)                                     |
| `npm run check` / `lint`    | Types and lint                                                                                |
| `npm run test:api`          | HTTP integration tests against a built local Worker and isolated D1/R2 state                  |
| `npm test`                  | Unit tests                                                                                    |
| `npm run db:generate`       | Generate a migration after changing `src/lib/server/db/schema.ts`                             |
| `npm run db:migrate:local`  | Apply migrations locally                                                                      |
| `npm run db:migrate:remote` | Apply migrations to the production D1 database                                                |
| `npm run deploy`            | Deploy and apply remote migrations                                                            |
| `npm run gen`               | Regenerate `worker-configuration.d.ts` after changing `wrangler.jsonc` or `.dev.vars.example` |

## Deployment (Cloudflare Workers Builds)

`wrangler.jsonc` declares the `DB` (D1) and `MEDIA` (R2) bindings without IDs, so Wrangler creates
them on the first deploy. Set the deploy command to `npm run deploy` so migrations run on every
deploy. To reset local data, delete `.wrangler/state` and run `npm run db:migrate:local`.
