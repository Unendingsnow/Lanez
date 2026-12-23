# Lanez | Men's Textile lane finder

An installable, mobile-first live schedule for the Men's Textile bowling league. Lanez shows the next published matchup (home or away), the following posted date when available, and all six matchups per verified date. Team links use `?team=2`; selections are remembered on each device.

## Run locally

Node 22+; no dependencies. Run `npm test` and `npm run dev`, then open http://127.0.0.1:4173. The development server uses the same API handler as Vercel.

## Deploy

Import this repository into Vercel. Use the repository root, framework **Other**, and a `public` output directory as set in `vercel.json`. No build command or secrets are required. Vercel serves the UI from `public/` and the live API from `api/schedule.js`.

The same code also supports Cloudflare Workers with static assets using `wrangler.toml`. Both hosts use `schedule.mjs` and the current [official league schedule](https://www.cardinalbeachbowl.com/leagues/mens-textile/).

Standings are kept separate from lane assignments and retain the official publication date, including the published record and pin total when available. The API revalidates upstream at each uncached check, caches normal successful responses for 30 seconds, and bypasses caching for manual refresh. The check time is not a new standings publication.

A complete date has six unique lane pairs and twelve teams with no duplicate IDs. A single complete published week is valid; past dates are filtered in America/New_York. A source outage is not presented as a live or cached assignment. The installable service worker caches the app shell only. Use Install app or your browser's Add to Home Screen option; an install from an old domain cannot move itself to a new one.
