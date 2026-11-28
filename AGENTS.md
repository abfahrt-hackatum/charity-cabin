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

### Shop

- The shop is a carousel: one asset is shown large in the middle; swipe to see the others. No
  categories.
- It offers five assets at a time (assets the user doesn't own yet; unlocked NGO exclusives first).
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
- Upgrades are purely cosmetic (new art per level).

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
- **Payments:** Stripe Checkout in subscription mode (`src/lib/server/payments.ts`). One subscription per donor with an inline `price_data` item, so any whole-euro amount works. Onboarding saves the choices and sends the donor to Checkout; `/payments/return` verifies the session, starts the gift and records the first invoice. In Settings, a new amount is never charged silently: the donor first sees a confirmation (old → new amount, next payment date), then the running subscription is updated with `proration_behavior: 'none'` (applies from the next payment) using our own product `charity_cabin_gift` (created on first use); donors without a subscription go through Checkout. The webhook `/payments/webhook` handles `invoice.paid` (one donation month per invoice, idempotent via `donation.stripe_invoice_id`), `checkout.session.completed` and `customer.subscription.deleted`. Without the `STRIPE_SECRET_KEY` secret, payments are mocked (staging); with the var `PAYMENTS_SKIPPABLE = "true"` a "Skip payment (demo)" button is shown. The NGO split is not sent to Stripe: Charity Cabin collects one amount and splits it internally.
- **Donation rows:** Stripe donors (with `stripe_customer_id`) get them from paid invoices, plus simulated rows (no invoice id) for months they skip ahead with the time machine (only when `time_offset_days > 0`). Mocked/skipped donors get them simulated from the virtual clock (`syncDonations`). A later real invoice takes the next free month, so it never collides with a simulated one. Demo time controls ("skip day" / "skip month") shift a per-user virtual clock so token drips and loyalty milestones can be shown live in the pitch.
- **Signup bonus:** `user.signup_bonus` stores the welcome gift (= first monthly amount, at least `MIN_WELCOME_GIFT` = 15); it is set once when the subscription first starts (mocked: onboarding; Stripe: after the paid checkout, `activateFromSession`) and counts as earned tokens in the wallet (`signupBonus` in `src/lib/domain.ts`).
- **Tokens:** 1 € = 1 token, dripped daily over a 30-day month. Accrued tokens are collected via a daily "collect" button (daily reward moment). Balance = collected − spent. Collected glimmers fly from the Collect button into the balance pill, which counts up; the room's balance glimmer breathes and twinkles (all off with prefers-reduced-motion).
- **Placement:** every item has its own fixed spot, defined by where its artwork is drawn on the canvas. Items never replace each other; everything a user owns is shown. Items may overlap and are stacked by an explicit per-item `z` (higher = in front). Suggested z: wall items `0 + bottom y`, rugs `5000 + bottom y`, standing items `10000 + bottom y`; an item resting on another one (`parent_id`) gets the parent's z + 1 and is only offered once the parent is owned. No "+" placeholders.
- **Room view:** canvas 2000 × 2000 px with a large room; fullscreen with pinch/wheel/drag/double-tap zoom (1× = whole room, starts at 1.4×, max 4×).
- **Shop:** carousel of 5 offers per user: available items (not owned, loyalty-unlocked, parent owned), unlocked NGO exclusives first, then a stable per-user order (`pickOffers` in `src/lib/domain.ts`); if none of the 5 is affordable, the last slot goes to the next affordable item; buying refills from the same order. Spending uses `wallet.spendable` (balance + uncollected); `walletForSpending` collects first when needed. Buy → `/room?placed=<id>` → glow + auto-zoom on the item + toast.
- **Demo:** where payments are skippable, Settings has a "+1 day / +1 month" time machine. `npm run demo:reset` (or `demo:reset:remote`) puts `demo@charitycabin.app` into a pitch-ready state (€150/month, month 4, furnished room, 5-month exclusives unlock on the next "+1 month"); see `scripts/demo-reset.sql`.
- **Vinyls:** `vinyl` (one per NGO, seeded in `drizzle/0008_vinyls.sql`, not managed in the NGO studio), `owned_vinyl` (price_paid counts as spent glimmers in the wallet) and `user.vinyl_id` (the vinyl on the player). Store = active vinyls of NGOs with a share > 0 that the donor doesn't own (`getVinylShelf`). The disc is drawn in code (`Vinyl.svelte`, `VinylCover.svelte`, share card) on the platter spot `PLATTER` (`src/lib/cabin/canvas.ts`); the record player's room layer carries `vinyl`.
- **Navigation:** room has floating Shop / Impact / Settings icons (no text labels); Share is a round icon in the Impact page header (`PageHeader` `action`) and `/share` goes back to Impact; sub-pages are fullscreen with a round back button top left (`PageHeader`).
- **Sharing:** `/share` draws a 1080 × 1920 story card in the browser (`src/lib/cabin/shareCard.ts`, canvas): room snapshot on top, total donated, "regular giver since", months and NGOs below. Shared as a PNG via the Web Share API where supported, otherwise saved as a download. No public share links.
- **NGOs:** use **real, recognizable NGOs**, at least one per cause (needed for the pitch). No political or religious organisations. Each NGO has a name, tagline, accent color and a square logo icon taken from its own website (`static/ngos/<id>.png|svg`, `ngo.logo_url`); the onboarding falls back to initials when there is no logo. Order within a cause via `ngo.sort` (the Amsterdam education NGOs come first).
- **Onboarding:** four steps as in the onboarding mocks: causes grid (8 causes) → four matches to keep or drop → "Share your 100%" sliders that rebalance to 100 (`rebalance` in `src/lib/domain.ts`) → monthly amount → "Start donating".
- **Upgrades:** levels 1–3, each with its own full-canvas layer at the same spot (`layer_url`, `layer_url_2`, `layer_url_3`; an item without level-2 art has no upgrades). Price of the upgrade to level 2 / 3: 1.5× / 2.5× the item price (rounded). Build period: 3 days after buying until level 2, then 7 days until level 3, measured on the user's virtual clock (the demo time machine skips it). `owned_item.level` / `level_since` store the state; `price_paid` sums purchase and upgrades. Rules in `upgradeState` (`src/lib/domain.ts`). The upgrade badge keeps a constant screen size at any zoom; taps hit the topmost item whose pixel under the finger is opaque.
- **NGO backend:** NGO accounts manage their **news posts** and their own **exclusive loyalty assets** (name, description, price, required months, placement kind, layer order z, image uploads incl. optional level 2/3 layers; the bounding box is measured from the uploaded layer in the browser).
- **Pitch deck:** `/pitch` (code in `src/lib/pitch/`, see its README) is a 1920 × 1080 scaled stage with a live phone iframe of the app that signs in as demo personas (`/pitch/as`); `/pitch/presenter` is the speaker view. Only where payments are skippable. Keep slide text in sync when features change.
- **Assets are swappable image layers:** each item is a full-canvas transparent PNG/SVG layer (same canvas size as the room base) plus an optional thumbnail (otherwise the layer is cropped to the item's bounding box); the room stacks layers by z. Final art is generated separately and dropped in later; the PoC uses simple demo SVGs. Art never lives in code. See `static/cabin/README.md`.
