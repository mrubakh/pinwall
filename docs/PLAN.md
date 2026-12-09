# Pinwall: build plan, and a challenge to it

## First plan
A crowdsourced map of places where the public can read posted flyers, with photos and ratings, like Yelp for bulletin boards.

## Challenge
| Risk | What happens | Change to the plan |
| --- | --- | --- |
| An empty map on day one | Nobody contributes to an empty app | Start with all 216 NYC public library branches from NYC Open Data, so the map is full on first open. |
| Wrong rules get people fined or flyers torn down | Trust dies fast | Every spot shows a clear status (allowed, ask first, not allowed, unknown) and who said so. Seed spots start as "unknown" with a general tip, never a made-up rule. |
| Stale boards | A spot that was great last year is useless today | Freshness is front and center: "checked 3 days ago" and one-tap check-ins (still there, board full, gone). |
| Posting is a chore | People give up after two boards | **Flyer routes:** pick how many boards and where to start, get the shortest walking order, open it in Maps, and tick boards off as you go. |
| Too many taps to contribute | No data comes in | Add a spot in under 20 seconds: your location is filled in, type and status are big buttons, photo optional. |
| Works only with an account and a server | Slow to launch, costs money | Works fully on the phone with no account. A free Supabase project switches on shared community data when configured. |
| Map apps differ on phone and web | Broken experience somewhere | Apple or Google Maps in the apps, OpenStreetMap on the web, the same features in both. |

## Final scope (v1)
1. Map of spots with color by status, search, type filters and "near me".
2. Spot page: status, rules, freshness, photos, check-ins, directions, report rules.
3. Add a spot: location, name, type, status, rules, photo.
4. Flyer route builder: start point, number of boards, walking order, open in Maps, progress checklist.
5. Your activity: spots added, check-ins, photos.
6. Optional shared backend (Supabase, free tier) behind two environment variables.

## Later
OCR so boards are searchable, paid flyer routes for local businesses, leaderboards, more cities.
