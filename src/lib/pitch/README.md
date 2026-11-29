# Pitch deck (`/pitch`)

A 3-minute pitch that runs inside the app, so the live demo is the real app, and the deck
picks up app changes automatically.

- `deck.ts`: outline (order, timing, speaker notes, which page the phone shows per slide).
- `slides/`: one component per slide. `LiveSteps` is the text next to the live phone; its items
  highlight to follow the page / onboarding step the phone is on.
- **Huawei branch:** slides 1 to 3 are unchanged (live app on the phone).
  The demo slides and the last slide play screen recordings on the phone instead:
  `static/pitch/{onboarding,later,impact,end}.mp4` (set in `deck.ts`, `phone.video`). Their size
  is `VIDEO_W` × `VIDEO_H` in `deck.ts` (868 × 1920 now). A video starts when its slide is shown,
  plays once and stays on its last frame (a small sage tick beside the phone's bottom right
  shows it ended); **R** plays it again. A missing file shows "Video
  missing" on the phone. `end.mp4` is the first 24 s of the recording followed by the same
  part reversed, and loops (`phone.loop`), so it plays forward and backward without a jump. The text next to the phone is a short static list. The last slide has no
  QR code (this version is not published on charity-cabin.org).
- `Phone.svelte`: phone frame with an iframe of the app. `/pitch/as?who=…` resets a demo persona
  and signs the phone in as it, so each part of the pitch always starts from the same state:
  `maxed` = every item bought and upgraded, 13 months in (first and last slide,
  `scripts/maxed-reset.sql`); `fresh` = just registered, goes through onboarding; `demo` =
  `demo@charitycabin.app`, 4 months in, half furnished (`scripts/demo-reset.sql`).
- `QrCode.svelte`: the QR code on the last slide (dots, the logo in the middle). It leads to
  `/try`, which gives every visitor their own guest cabin and signs them in, so the audience can
  try the app on their phones without registering. The URL is `APP_URL` in `slides/End.svelte`.
  Keep the finder squares sharp and dark: rounded or clay ones did not decode in testing.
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
(`Supporter rewards`, `What your donation does`, `News…`) needs the same change in
`routes/pitch/+page.svelte`.

Each persona is reset whenever the phone switches to it (moving between slides of the same
persona keeps its progress). **Reset demo accounts** in the speaker view resets all three.

## Offline and slow wifi

The speaker view has a **Ready to present** card (also shown while it waits for the deck). It
says whether every app file (code, fonts, room art, NGO logos, uploaded media) is stored on this
laptop, how fast the server answers, and whether the deck runs locally or from the internet.

- A service worker (`src/service-worker/index.ts`) downloads all files on the first visit and
  serves them from the cache, so art never waits for the network. Open `/pitch` and the speaker
  view once before the talk, and wait for "193 of 193 stored" (the count changes with the build).
  `npm run dev` does not store files (no service worker there); present from a build.
- Pages and the database still need the server. For a talk that must work with no internet at
  all, run the app on the laptop: `npm run pitch:local` (migrates the local D1, builds, serves on
  http://localhost:4173), then open http://localhost:4173/pitch. The card then says "Everything
  runs on this laptop, no internet needed". Personas reset on the local database by themselves.
- If the server goes away mid-talk, the slides keep working (a reload shows the last copy of
  `/pitch`); only the live phone cannot load pages. The card turns red and says so.
- The QR code on the last slide still points to the deployed site, for the audience's phones.

Fallback: record the demo once (screen recording) in case the laptop itself fails.
