<img src="assets/icon.png" alt="Pinwall app icon" width="88">

# Pinwall

**Find where you can legally post a flyer in New York City.** Pinwall maps public bulletin boards, tells you what the rules are, and plans the shortest walk to post at several of them.

**[Open the live map](https://pinwall-chi.vercel.app)** (no account needed) · iOS, Android, and web from one codebase

`TypeScript` `React Native` `Expo` `React 19` `Leaflet` `NYC Open Data` `Supabase (optional)`

![Pinwall's map of New York City with a pin for every public library branch](docs/screenshots/map.jpg)

## Why it exists

Posting a flyer on a lamppost in New York can get you fined, and the places where it's allowed are hard to find. Pinwall starts with a real map on day one and lets the people who use it keep it current.

## What it does

- **Starts full, not empty.** All 216 public library branches in the city's open data are on the map, plus every spot people add.
- **Is honest about what it knows.** Each spot is allowed, ask first, no posting, or unconfirmed. Starting spots are marked unconfirmed until someone checks.
- **Tracks freshness.** One-tap check-ins (still there, full, or gone) show when each board was last seen.
- **Plans flyer routes.** Pick a start and a number of boards, get a short walking order, and open it in your maps app.
- **Makes adding a spot quick.** Type an address or use your location, pick a type and status, and add a photo if you like.

## How it works

| Problem | Approach | Code |
| --- | --- | --- |
| Ordering stops for the shortest walk is a traveling salesman problem | Build a nearest-neighbor route, then improve it with 2-opt. It runs instantly on the phone | [`geo.ts`](src/lib/geo.ts) |
| One map screen, two map engines | A shared interface with Leaflet on the web and native maps on phones | [`SpotMap.web.tsx`](src/components/SpotMap.web.tsx), [`SpotMap.tsx`](src/components/SpotMap.tsx) |
| A crowdsourced app should still work without a server | Edits are saved on the device first, and sync to Supabase only if it's configured, with row-level security | [`store.ts`](src/lib/store.ts), [`supabase.sql`](docs/supabase.sql) |

## Run it

```bash
npm install
npx expo start          # scan the QR code with Expo Go
npx expo start --web    # or open it in a browser
npm run typecheck
```

## Status and limits

Pinwall is an early personal project.

- Photos stay on the device until a shared backend with file storage is set up.
- Library posting rules are a general tip until someone confirms them per branch.
- On Android release builds, the map needs a Google Maps API key in `app.json`. Expo Go works without one.

More: [build plan and the risks that shaped it](docs/PLAN.md) · [shared data, deployment, and phone builds](docs/SETUP.md)

Library locations are from NYC Open Data. Web maps are © OpenStreetMap contributors.

---

Made by [Mark Rubakh](https://markrubakh.com). Also see [Arielle](https://github.com/mrubakh/arielle), stories for your run, and [Orbit](https://github.com/mrubakh/close-orbit), an app for keeping in touch.
