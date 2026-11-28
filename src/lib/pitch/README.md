# Pitch deck (`/pitch`)

A 3-minute pitch that runs inside the app, so the live demo is the real app, and the deck
picks up app changes automatically.

- `deck.ts`: outline (order, timing, speaker notes, which page the phone shows per slide).
- `slides/`: one component per slide. `LiveSteps` is the text next to the live phone; its items
  highlight to follow the page / onboarding step the phone is on.
- `Phone.svelte`: phone frame with an iframe of the app (`/pitch/as?who=…` signs it in as a demo
  persona: `fresh` = reset, starts onboarding; `demo` = furnished `demo@charitycabin.app`).
- `DonationChart.svelte`: the illustrative "earthquake spike" chart on the problem slide.
- Server: `src/lib/server/pitch.ts`, `src/routes/pitch/{as,reset}`. Only where payments are
  skippable (demo/staging), otherwise the phone shows a note.

## Presenting

1. Open `/pitch` in the window you share (or put on the projector), press **F** for fullscreen.
2. Press **S** for the speaker view (notes, timer against the 3:00 budget, next slide, buttons).
   Keep it on your own screen. **Reset demo accounts** there (or `npm run demo:reset[:remote]`).
3. Keys: → / PageDown / Space next, ← / PageUp back, **B** or **.** blank screen, **R** reload
   the phone, Home / End. Clickers work even while the phone has focus.

The deck is a fixed 1920 × 1080 stage scaled to fit (letterboxed), so any resolution, aspect
ratio, browser zoom or screen share shows the same layout. Text is at least 24 px on that stage.
The slide number is in the URL hash, so a reload lands on the same slide. The cursor hides when
idle, the screen is kept awake, and all animations respect `prefers-reduced-motion`.

The text next to the phone follows the demo: page, onboarding step and the section heading
(`h2` in a `section`) scrolled into the upper half. It never goes backwards within a slide, so
returning to the room after buying keeps "Shop" ticked. Renaming a heading the deck matches
(`Supporter rewards`, `What your gift does`, `News…`) needs the same change in
`routes/pitch/+page.svelte`.

Rehearsing spends the demo account's glimmers and empties its shop: **Reset demo accounts**
right before the real run.

Fallback: record the demo once (screen recording) in case the venue network fails.
