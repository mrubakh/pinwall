# Pinwall

**Live:** https://pinwall-chi.vercel.app

A map of the places in NYC where you can legally post a flyer (library boards, laundromats, cafes, campus boards), kept current by the people who use it.

## What makes it different
- **Legal first.** Each spot lists whether posting is allowed, who approves it, size limits and how long flyers stay up.
- **Freshness from photos.** Users photograph a board; the app dates the photo and reads the text with OCR.
- **Flyer routes.** A curated set of boards, such as "the 15 best boards in the East Village".
- **Searchable boards.** OCR text lets people search what's posted, e.g. "guitar lessons near me".

## What's in the app
- **A full map on day one:** about 4,000 NYC spots: all 216 public library branches, senior and NYCHA community centers (NYC Open Data), plus laundromats, independent cafés, community and recreation centers, campuses, food co-ops and notice boards (OpenStreetMap). Every one starts as "unconfirmed" with an honest tip.
- **No poles.** Posting on lampposts, utility poles and street furniture is illegal in NYC (Admin Code 10-119), so Pinwall never maps them.
- **Clear status for every spot:** allowed, ask first, not allowed, or unconfirmed, and who reported it. Seed spots never show made-up rules.
- **Freshness:** "checked 3 days ago" and one-tap check-ins (still there, full, gone).
- **Spot pages:** rules (who approves, size, how long flyers stay up), notes, photos, check-in history, directions.
- **Add a spot in 20 seconds:** location filled in, big buttons for type and status, optional photo.
- **Flyer routes:** choose a start and how many boards, get the shortest walking order, open it in Google Maps, tick boards off as you post.
- **Your Pinwall:** points and levels for spots, rules, photos and check-ins.
- **Search and filters** by name, neighborhood and type, plus "Near me".

See [docs/PLAN.md](docs/PLAN.md) for the plan and the challenges that shaped it.

## Run it
```bash
npm install
npx expo start          # scan the QR code with Expo Go
npx expo start --web    # or open it in a browser
```

## Shared community data (optional, free)
By default everything is saved on the device. To share spots and check-ins between people, create a free Supabase project, run [docs/supabase.sql](docs/supabase.sql), and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

## Deploy the website for free
Import the repo into Vercel; `vercel.json` handles the build.

## Known limits
- Photos stay on the device until a shared backend with file storage is set up.
- Library posting rules are a general tip until someone confirms them per branch.
- On Android release builds, the map needs a Google Maps API key in `app.json`. Expo Go works without one.

## Spot data
`src/data/spots.json` is built by `scripts/fetch-spots.mjs` from OpenStreetMap (Overpass API) and the NYC Facilities Database. To refresh it from your phone: GitHub > Actions > "Refresh flyer spots" > Run workflow. It commits the new file to the branch it ran on.
Google Maps data is not used: its terms forbid storing Places data or showing it on a non-Google map.

Data: NYC Open Data; © OpenStreetMap contributors (ODbL). Web maps © OpenStreetMap contributors (standard OSM tiles).

## Phone apps (iPhone and Android)
Builds run on Expo's servers (EAS), so no Mac build tools are needed.
- One-time: add an `EXPO_TOKEN` repository secret (expo.dev > Account settings > Access tokens).
- Android: Actions > "Phone app build" > Run workflow > `android-apk`. The finished build on expo.dev has an install link and QR code.
- iPhone (TestFlight): needs an Apple Developer account. Run `npx eas-cli@latest build -p ios --profile production --auto-submit` once on a Mac to sign in to Apple and create the certificates; after that, `ios-testflight` in the workflow works on its own.
