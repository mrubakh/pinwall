# Pinwall

A map of the places in NYC where you can legally post a flyer (library boards, laundromats, cafes, campus boards), kept current by the people who use it.

## What makes it different
- **Legal first.** Each spot lists whether posting is allowed, who approves it, size limits and how long flyers stay up.
- **Freshness from photos.** Users photograph a board; the app dates the photo and reads the text with OCR.
- **Flyer routes.** A curated set of boards, such as "the 15 best boards in the East Village".
- **Searchable boards.** OCR text lets people search what's posted, e.g. "guitar lessons near me".

## MVP plan
1. Add about 200 spots by hand (NYPL, BPL and Queens library branches, laundromats, co-ops, campuses).
2. Build a map app with add-a-spot, photo upload and "still there?" check-ins.
3. Add OCR and text search.
4. Expand one neighborhood at a time, with a contributor leaderboard.

## Stack
Expo plus a map library, Postgres with PostGIS (Supabase free tier), web hosted free on Vercel. Domain later: pinwall.nyc.
