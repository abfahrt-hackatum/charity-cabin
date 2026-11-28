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

Donations are **mocked**. Use the "Demo time machine" in Settings to skip days or months and see
daily glimmers and loyalty unlocks.

## How it works

- **Glimmers** (the in-app currency, called tokens in code): 1 € = 1 glimmer. Each month's donation drips in over 30 days and is collected from
  the room. Rules live in `src/lib/domain.ts` (unit tested).
- **Donations:** when a donor's (virtual) month starts, one donation row per NGO is created from the
  current allocation (`syncDonations` in `src/lib/server/account.ts`, run from `hooks.server.ts`).
- **Loyalty:** an exclusive item unlocks once the donor has given to its NGO for `required_months`
  months.
- **Cabin:** a fullscreen, zoomable room (`Room.svelte`, `ZoomPan.svelte`, math in `src/lib/zoom.ts`).
  Each item is a swappable full-canvas image layer with its own spot and a z order. See
  [static/cabin/README.md](static/cabin/README.md).
- **Shop:** a carousel with 5 offers per user (`pickOffers` in `src/lib/domain.ts`). Buying an
  item returns to the room, which highlights the new item.
- **NGO studio** (`/ngo`): NGO accounts manage news posts and their loyalty rewards. Uploads go
  to R2 and are served from `/media/...`.

## Scripts

| Script                      | What                                                                   |
| --------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`               | Dev server with local D1/R2 (stored in `.wrangler/state`)              |
| `npm run check` / `lint`    | Types and lint                                                         |
| `npm test`                  | Unit tests                                                             |
| `npm run db:generate`       | Generate a migration after changing `src/lib/server/db/schema.ts`      |
| `npm run db:migrate:local`  | Apply migrations locally                                               |
| `npm run db:migrate:remote` | Apply migrations to the production D1 database                         |
| `npm run deploy`            | Deploy and apply remote migrations                                     |
| `npm run gen`               | Regenerate `worker-configuration.d.ts` after changing `wrangler.jsonc` |

## Deployment (Cloudflare Workers Builds)

`wrangler.jsonc` declares the `DB` (D1) and `MEDIA` (R2) bindings without IDs, so Wrangler creates
them on the first deploy. Set the deploy command to `npm run deploy` so migrations run on every
deploy. To reset local data, delete `.wrangler/state` and run `npm run db:migrate:local`.
