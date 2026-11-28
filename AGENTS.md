## Project Configuration

- **Language**: TypeScript
- **Package Manager**: npm
- **Add-ons**: prettier, eslint, tailwindcss, sveltekit-adapter, ai-tools

---

You are able to use the Svelte MCP server, where you have access to comprehensive Svelte 5 and SvelteKit documentation. Here's how to use the available tools effectively:

## Available Svelte MCP Tools:

### 1. list-sections

Use this FIRST to discover all available documentation sections. Returns a structured list with titles, use_cases, and paths.
When asked about Svelte or SvelteKit topics, ALWAYS use this tool at the start of the chat to find relevant sections.

### 2. get-documentation

Retrieves full documentation content for specific sections. Accepts single or multiple sections.
After calling the list-sections tool, you MUST analyze the returned documentation sections (especially the use_cases field) and then use the get-documentation tool to fetch ALL documentation sections that are relevant for the user's task.

### 3. svelte-autofixer

Analyzes Svelte code and returns issues and suggestions.
You MUST use this tool whenever writing Svelte code before sending it to the user. Keep calling it until no issues or suggestions are returned.

### 4. playground-link

Generates a Svelte Playground link with the provided code.
After completing the code, ask the user if they want a playground link. Only call this tool after user confirmation and NEVER if code was written to files in their project.

## UI Principles (apply to every UI change)

- **Work from UI/UX first principles.** Start from what the user is trying to do, the information
  they need at that moment and the single next action. Keep one clear primary action per screen
  or sheet, and make state visible (what it costs, what happens next, why something is disabled).
- **Consistency:** the same kind of action uses the same pattern everywhere. Spending glimmers
  (buying, upgrading) always uses the bottom sheet `ItemSheet` (title, price with `Glimmer`,
  description, `InfoLine`, primary `Button`, "Not now"). Confirmations use `Toast`. Sub-pages use
  `PageHeader`. Disabled buttons say why ("Need 12 glimmers more", "Ready in 3 days").
- **Reuse before you build.** Check `src/lib/components/` first and extend an existing component
  rather than creating a look-alike. If a pattern appears a second time, extract it into a
  component and use it in both places.
- **Progress bars never look empty.** Always use `ProgressBar`: it shows the real value through
  `displayProgress` (small base value, eases out towards the end, only full when done) and still
  reports the true value to assistive tech.
- **Write UI text like Apple: simple, clean, plain.** Short sentences with normal punctuation.
  No decorative separators or typical AI-generated filler: no middle dots (`Subscribe · €10`),
  no `--` or em dashes, no arrows or ellipses as decoration, no stacked labels. Write
  "Subscribe for €10 a month", not "Subscribe · €10 / month".
- **No lonely words or icons on a line.** Headings balance and body text avoids orphans
  (`text-wrap` in `layout.css`); a value and its icon or unit never wrap apart. Check new text at
  the phone width (390 px).
- Follow `DESIGN_DOCUMENT.md` for visuals (colours, radii, fonts, press shadows, no emoji) and
  respect `prefers-reduced-motion` for every animation.

---

# Charity Cabin – Project Specification

## 1. Problem

Charities often receive large spikes in donations following catastrophes or fundraising events. This creates uneven cash flow and difficulties spending funds within required time frames. Recurring donations enable better financial planning and sustainable long-term investments.

## 2. Solution

Charity Cabin is an app that gamifies recurring donations by allowing users to build and decorate their own virtual cozy cabin. It incentivizes long-term commitment to charities through daily rewards and exclusive unlockable assets.

## 3. Core Features

### Onboarding

1. **Categories:** Users select causes they care about (climate, animals, education, health, food & hunger, oceans, inclusion, disaster relief).
2. **NGO selection:** Four relevant NGOs are suggested. Users distribute their donations among them using sliders.
3. **Monthly donation:** Users define their total monthly contribution.

### Token System ("Glimmers")

- In the UI the tokens are called **Glimmers** (a cute golden sparkle icon, `Glimmer.svelte`); code and DB keep the name "tokens".
- 1 € donated = 1 token.
- Tokens are distributed gradually throughout the month in daily increments.
- Tokens serve as the in-app currency for purchasing decorative assets.
- **Welcome gift (signup bonus):** when a user starts giving, they get a one-time gift of as many
  glimmers as their first monthly amount (at least 15), so they have something to spend right away. It comes on
  top of the first month's payouts (it does not replace them) and is collected with the Collect
  button like daily glimmers.

### Charity Cabin

- Each user has a customizable virtual cozy cabin.
- Users can purchase and place assets such as beds, rugs, chairs and tables using tokens.
- The cabin is the home screen: a large room that fills the screen and can be zoomed and panned
  (pinch, scroll wheel, drag, double-tap).
- Every asset has its own fixed spot in the room. Assets never replace each other, but they may
  overlap (e.g. a record player standing on a table); a z value per asset decides what is in front.
- Assets can only be bought in the shop. The room has no empty "+" placeholders.
- **Night mode:** a light switch on the wall above the record player, beside the fireplace,
  turns the room lights off and on. With the lights off the room is dark and the fireplace, lamps
  and candle still light it warmly, and Mochi hops into bed (if there is one) and sleeps until the
  lights come back on. The choice is remembered per browser.
- The shop is a carousel: one asset is shown large in the middle; swipe to see the others. No
  categories.
- It offers five assets at a time (assets the user doesn't own yet): unlocked NGO exclusives first, then
  the fireplace, bed, table and record player, then the rest.
  At least one offer is affordable whenever any available asset is. Prices count uncollected
  glimmers too: buying or upgrading collects them first.
  When one is bought, it is replaced by a new one.
- Buying follows the reference mockup: preview the asset in the room (bottom sheet with price and
  "Buy and place"), then the app returns to the room, briefly highlights the new asset and shows a
  toast at the bottom.

### Upgrades

- Every asset has up to three levels. Upgrading costs glimmers and gets more expensive each level.
- After buying or upgrading, an asset needs a build period before the next upgrade.
- When the build period is over, a round cream badge with a sage plus appears on the centre of the asset (`UpgradeBadge`, colours from the design guide). It pops in, floats,
  pulses a soft "ready" ring and squishes when tapped.
- Tapping an asset (or its plus) in the room opens the same bottom sheet as buying: level, upgrade
  price and "Upgrade" button, or a progress bar for the build period. Tapping the same asset or
  plus again (or empty floor) closes it. After upgrading, the asset briefly glows and the same
  toast as after a purchase confirms it.
- Upgrades are purely cosmetic (new art per level). Decorations resting on furniture (a candle on
  the mantel, a book on the desk) stay on it when the furniture is upgraded.

### Record player and vinyls

- Tapping the record player in the room opens its upgrade sheet, which links to the fullscreen
  **record player page** (`/record-player`): the player with the vinyl on it, a **Vinyl store** tab
  and a **My vinyls** tab.
- The vinyl store is separate from the shop (no room assets there). It reuses the shop's carousel
  cards and `ItemSheet` and offers one NGO-branded vinyl per NGO the donor currently supports.
- Buying ("Buy") adds the vinyl to **My vinyls**: the page switches to that tab, highlights
  it and a toast confirms. Choosing a vinyl there ("Put on the player") puts it on the player and
  returns to the room: the player glows and a toast confirms. The vinyl is drawn in
  the NGO's colour with its logo on the label and spins slowly on the player (static with
  prefers-reduced-motion). No audio.

### Navigation

- No bottom navigation bar. On the room screen, Shop, Impact and Settings are floating round icons.
- Share is a round icon in the top right of the Impact dashboard.
- They open fullscreen pages with a back button in the top left.

### Donation & Impact Dashboard

- Total donations and breakdown per NGO.
- Number of months contributed to each NGO.
- News and updates posted by NGOs to communicate the impact of donations.

### Loyalty Rewards

- Exclusive NGO-specific assets are unlocked after recurring donation milestones (e.g. 5, 10 or 12 months).
- Progress bars visualize the remaining time until each milestone.
- Unlocked assets can be purchased with tokens and placed in the cabin.
- Exclusive assets always show where they come from: the NGO's logo and name and the giving time
  that unlocks them (`NgoExclusive`), both in the purchase sheet (with progress) and in the
  upgrade sheet of owned assets.

## 4. Objective

Transform one-time donors into long-term supporters by making recurring donations engaging, rewarding and transparent, while providing NGOs with predictable and sustainable income.

## 5. Visual Design

- The style of the app is similar to the app "Focus Friend".
- Follow the guidelines in `DESIGN_DOCUMENT.md` and the reference mockup `design_example.jpeg` (room view, item preview with bottom sheet; its shop grid was replaced by the carousel).
- Mobile-first: centered mobile column on the cream background; the room itself is fullscreen.

## 6. Design Decisions

- **Platform:** SvelteKit on Cloudflare Workers. Persistence in **Cloudflare D1** (binding `DB`, Drizzle ORM, migrations in `drizzle/`). Uploaded media in **R2** (binding `MEDIA`). After changing `wrangler.jsonc`, run `npm run gen` and commit `worker-configuration.d.ts` (the build runs `wrangler types --check`).
- **Auth:** simple email/password auth (PBKDF2 via Web Crypto, session token in an httpOnly cookie, hashed in DB). Roles: `donor` and `ngo` (NGO accounts are linked to one NGO).
- **Payments:** Stripe Checkout in subscription mode (`src/lib/server/payments.ts`). One subscription per donor with an inline `price_data` item, so any whole-euro amount works. Onboarding saves the choices and sends the donor to Checkout; `/payments/return` verifies the session, starts the gift and records the first invoice. In Settings, a new amount is never charged silently: the donor first sees a confirmation (old → new amount, next payment date), then the running subscription is updated with `proration_behavior: 'none'` (applies from the next payment) using our own product `charity_cabin_gift` (created on first use); donors without a subscription go through Checkout. The webhook `/payments/webhook` handles `invoice.paid` (one donation month per invoice, idempotent via `donation.stripe_invoice_id`), `checkout.session.completed` and `customer.subscription.deleted`. Without the `STRIPE_SECRET_KEY` secret, payments are mocked (staging); with the var `PAYMENTS_SKIPPABLE = "true"` the onboarding shows the one-tap demo checkout (`DemoCheckout`, test card filled in) instead of sending donors to Stripe. The NGO split is not sent to Stripe: Charity Cabin collects one amount and splits it internally.
- **Donation rows:** Stripe donors (with `stripe_customer_id`) get them from paid invoices, plus simulated rows (no invoice id) for months they skip ahead with the time machine (only when `time_offset_days > 0`). Mocked/skipped donors get them simulated from the virtual clock (`syncDonations`). A later real invoice takes the next free month, so it never collides with a simulated one. Demo time controls ("skip day" / "skip month") shift a per-user virtual clock so token drips and loyalty milestones can be shown live in the pitch.
- **Signup bonus:** `user.signup_bonus` stores the welcome gift (= first monthly amount, at least `MIN_WELCOME_GIFT` = 15); it is set once when the subscription first starts (mocked: onboarding; Stripe: after the paid checkout, `activateFromSession`) and counts as earned tokens in the wallet (`signupBonus` in `src/lib/domain.ts`).
- **Tokens:** 1 € = 1 token, dripped daily over a 30-day month. Accrued tokens are collected via a daily "collect" button (daily reward moment). Balance = collected − spent. Collected glimmers fly from the Collect button into the balance pill, which counts up; the room's balance glimmer breathes and twinkles (all off with prefers-reduced-motion).
- **Placement:** every item has its own fixed spot: each level's sprite has an explicit placement from the art pack. Items never replace each other; everything a user owns is shown. Items may overlap and are stacked by an explicit per-item `z` (higher = in front): wall items from 0, rugs from 5000, furniture from 10000 (the NGO studio suggests `kind base + bottom y`). An item resting on another one (`parent_id`: candle and decorations on the fireplace, book/mug/lamp/pencil cup on the desk, lamp on the nightstand) is drawn just in front of the parent, is only offered once the parent is owned, and **moves with the parent's level**: `item_sprite.offsets` shifts it onto the parent's surface at each parent level (computed by the art import). No "+" placeholders.
- **Room view:** canvas 1798 × 1876 px (from the art pack, `src/lib/cabin/art.ts`); fullscreen with pinch/wheel/drag/double-tap zoom (1× = whole room, starts at 1.4×, max 4×).
- **Shop:** carousel of 5 offers per user: available items (not owned, loyalty-unlocked, parent owned), unlocked NGO exclusives first, then the key pieces fireplace, bed, table, record player (`SHOP_PRIORITY`), then a stable per-user order (`pickOffers` in `src/lib/domain.ts`); if none of the 5 is affordable, the last slot goes to the next affordable item; buying refills from the same order. Spending uses `wallet.spendable` (balance + uncollected); `walletForSpending` collects first when needed. Buy → `/room?placed=<id>` → glow + auto-zoom on the item + toast.
- **Demo:** where payments are skippable, Settings has a "+1 day / +1 month" time machine. `npm run demo:reset` (or `demo:reset:remote`) puts the pitch accounts into their states: `demo@charitycabin.app` (€150/month, start of month 5, half-furnished room, glimmers to collect, the bed ready to upgrade, the WWF jungle plant as the one unlocked exclusive (a count badge on the Shop button, the only badge in the room), the last 2 news posts unread (marked new on the impact page); `scripts/demo-reset.sql`) and `maxed@charitycabin.app` (month 14, every item at its top level, a vinyl on the player; `scripts/maxed-reset.sql`). The pitch uses three personas: maxed (first and last slide), fresh (onboarding), demo (months later, impact); each is reset when the deck's phone switches to it.
- **Vinyls:** `vinyl` (one per NGO, seeded in `drizzle/0008_vinyls.sql`, not managed in the NGO studio), `owned_vinyl` (price_paid counts as spent glimmers in the wallet) and `user.vinyl_id` (the vinyl on the player). Store = active vinyls of NGOs with a share > 0 that the donor doesn't own (`getVinylShelf`). The disc is drawn in code (`Vinyl.svelte`, `VinylCover.svelte`, share card) on the platter spot `PLATTER` (`art/catalog.json` → `src/lib/cabin/art.ts`); the record player's room layer carries `vinyl`.
- **Night mode:** `Room` `night` draws `NightLight`: a small canvas light map multiplied over the room (masked by the room base, so only the room darkens). Deep blue darkness, and per light a bright core, a flat pool of light on the floor and a faint wide spill, minus soft shadows of the standing furniture in front of it (its outline laid on the floor away from the light). Each light is drawn once; per frame only the fire and candle flicker (brightness and size), still with prefers-reduced-motion. Light points come from the art catalog (`light` on an item: radius and spot per level in sprite px) via `npm run art` into `LIGHTS` in `src/lib/cabin/art.ts`; `lightsOf` places them on the current art. The light switch (`LIGHT_SWITCH` in `src/lib/cabin/canvas.ts`, slanted onto the left wall) is drawn by `Room` when it gets `onlightswitch`; it's a real `role="switch"` button (ZoomPan leaves taps on buttons alone) with a larger tap area than the plate, and at night a small amber indicator shows where it is. The room page keeps the state (`localStorage` `cabin-night`) and darkens the page background too (`html.night`).
- **Navigation:** room has floating Shop / Impact / Settings icons (no text labels); Share is a round icon in the Impact page header (`PageHeader` `action`) and `/share` goes back to Impact; sub-pages are fullscreen with a round back button top left (`PageHeader`). On Impact and Shop, one mouse wheel or trackpad scroll glides to the next section (`sectionSnap` in `src/lib/sectionSnap.ts`, for the pitch demo; touch scrolling stays native).
- **Sharing:** `/share` draws a 1080 × 1920 story card in the browser (`src/lib/cabin/shareCard.ts`, canvas): room snapshot on top, total donated, "regular giver since", months and NGOs below. Shared as a PNG via the Web Share API where supported, otherwise saved as a download. No public share links.
- **NGOs:** use **real, recognizable NGOs**, at least one per cause (needed for the pitch). No political or religious organisations. Each NGO has a name, tagline, accent color and a square logo icon taken from its own website (`static/ngos/<id>.png|svg`, `ngo.logo_url`); the onboarding falls back to initials when there is no logo. Order within a cause via `ngo.sort` (the Amsterdam education NGOs come first).
- **Onboarding:** four steps as in the onboarding mocks: causes grid (8 causes) → four matches to keep or drop → "Share your 100%" sliders that always add up to 100 (`rebalanceLocked` in `src/lib/domain.ts`: sliders the donor moved keep their share, the untouched ones split the rest evenly; once all were moved, the least recently moved one gives way) → monthly amount → "Continue to payment". Where payments are skippable (demo, pitch), that opens `DemoCheckout`: a checkout sheet with Stripe's test card already filled in (one tap, nothing charged; with Stripe on, a ghost link still leads to the real Checkout).
- **Upgrades:** levels 1–3, each with its own sprite and placement (`item_sprite`, one row per level; an upgrade may be bigger or sit slightly differently; an item without level-2 art has no upgrades). Level art comes from the art pack's scene levels: an item's variants `level_1..3` in order become its levels (e.g. an item that only appears in scenes 2 and 3 has two levels); a level may combine several sprites (plants on the level-2 bookshelf; the landscape and botanical pictures grow into gallery walls). Price of the upgrade to level 2 / 3: 1.5× / 2.5× the item price (rounded). Build period: 3 days after buying until level 2, then 7 days until level 3, measured on the user's virtual clock (the demo time machine skips it). `owned_item.level` / `level_since` store the state; `price_paid` sums purchase and upgrades. Rules in `upgradeState` (`src/lib/domain.ts`). The upgrade badge keeps a constant screen size at any zoom; taps hit the topmost item whose pixel under the finger is opaque.
- **NGO backend:** NGO accounts manage their **news posts** and their own **exclusive loyalty assets** (name, description, price, required months, placement kind, layer order z, image uploads incl. optional level 2/3 layers). NGOs upload a layer of the whole room canvas; the browser crops it to a sprite and sends its placement.
- **Pitch deck:** `/pitch` (code in `src/lib/pitch/`, see its README) is a 1920 × 1080 scaled stage with a live phone iframe of the app that signs in as demo personas (`/pitch/as`); `/pitch/presenter` is the speaker view. The last slide shows a QR code to `/try`, which creates a guest account for each visitor and signs them in (no login). Only where payments are skippable. Keep slide text in sync when features change. A service worker (`src/service-worker/index.ts`) stores every build and static file (and uploaded media) on the device and serves them cache first; pages always go to the server, except a network-down reload of `/pitch` and `/pitch/presenter`. The speaker view's **Ready to present** card (`Readiness.svelte`, `/pitch/health`) shows files stored, server round trip and local vs. internet; `npm run pitch:local` runs the whole thing on the laptop for a talk without internet.
- **Art comes from the cozy-room art pack:** `art/cozy-room/` holds transparent sprites with explicit placements per scene level (`metadata.json`, editable in the pack's offline `preview.html`); preserve those placements. `art/catalog.json` maps asset groups to shop items (names, prices, z, parents, support surfaces, NGO exclusives, Mochi, platter) and `npm run art` (`scripts/import-art.py`, Python + Pillow) writes `static/cabin/`, `src/lib/cabin/art.ts` and, with `--migration`, the item/sprite migration. The shop thumbnail is the level-1 sprite (or an optional `thumb_url`). Art never lives in code. See `static/cabin/README.md`.
- **Mochi** is the pack's pink plush: always in the room, starting on the bed (its spot follows the bed level) or on the floor without a bed. Not a shop item. It wanders the whole floor (`WANDER_AREA` in `src/lib/cabin/mochi.ts`) but keeps a realistic distance to furniture: wherever it is level with an item, its feet stay `GAP` in front of the item's front edge, measured from the art's lowest visible pixels (`clearOf`); spots, every hop on the way and the bed take-off spot follow this rule, and the same outlines decide whether Mochi is drawn in front of or behind an item. It moves in small squishy hops (squash, stretch, arc, land) instead of walking, and with a bed now and then leaps onto it and back down (`Mochi.svelte`, Web Animations). When the bed is bought, Mochi waits on the floor beside it while it drops in and hops on once it has landed. It blinks every few seconds (closed lids drawn over the eyes, `MOCHI_EYES`). With the lights off (`sleepy`) it goes to bed (or stays where it is without one) and sleeps: closed eyes, slow breaths and little z's drawn above the night; the lights on wake it with a stretch. Tapping Mochi in the room makes it bounce up and down in place for joy (7 quick squishy bounces, a side-to-side wiggle, happy ^ ^ eyes) instead of selecting an item; with prefers-reduced-motion it only smiles. Room layers stack by z-index 2 × z so Mochi slips between them at an odd z-index. Still with prefers-reduced-motion.
- **NGO exclusives (art pack):** NABU botanical print (3 months), Ocean Cleanup landscape painting (3), Tafel cocoa mug (3), WWF jungle hanging plant (5), MSF bedside lamp (5), UNICEF pencil cup (5), Aktion Mensch mantel garland (5), Welthungerhilfe mantel candle (5), Save the Children study lamp (10), DRK red stocking (10), Tierschutzbund green stocking (10), Vier Pfoten winter wreath (12), SOS-Kinderdörfer family photo (12).
