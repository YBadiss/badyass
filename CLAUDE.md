# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Overview

Monorepo for badyass.xyz and related side projects. Each top-level folder is an independent project with its own `package.json`, deploy script, and GitHub Actions workflow. There is no root-level build.

| Folder | What | Stack | Served at |
|---|---|---|---|
| `home/` | Personal site: projects, write-ups, poems | Vue 3 + vite-ssg | `badyass.xyz/` |
| `facet/` | 3D interactive image tiler | Three.js + GSAP + Webpack | `badyass.xyz/projects/facet` |
| `swedishfind/` | Swedish Fit class finder (map + filters), fed by a scheduled crawler | Vue 3 + TS + Leaflet, cheerio crawler | `badyass.xyz/projects/swedishfind` |
| `fivefind/` | Live search for free LE FIVE 5-a-side pitches (map + list), fetched on demand | Vue 3 + TS + Leaflet, nginx API proxy | `badyass.xyz/projects/fivefind` |
| `footble/` | Football player guessing game | Vue 3 + TS + PrimeVue, Python data pipeline | `footble.net` (`badyass.xyz/footble` redirects) |
| `config/` | nginx vhost for badyass.xyz + its deploy script | nginx | — |

## Commands

Run commands from inside the project folder. All Node projects use Node 24 and `npm ci`.

- **home**, **swedishfind**, **fivefind**, **footble**: `npm run dev`, `npm run build`, `npm run lint`, `npm run format`, `npm run deploy`
- **swedishfind** crawlers: `npm run crawlLocations`, `npm run crawlClasses` (they write to `public/*.json`)
- **facet**: `npm start` (dev server on :8080), `npm run build`, `npm run deploy`
- **footble/scripting**: `./fetch.py` (Transfermarkt API → `snapshot/`, run from a home connection) then `./build.py` (→ `footble/public/*.json`). Python ≥ 3.12, standard library only. See `footble/scripting/README.md`.

In CI, `npm run deploy` is the only deploy path. Avoid running it locally unless asked, because it pushes straight to production.

## Projects

### home
- `public/content.json` holds the personal info, social links and `publicationSections`. The **Projects** section is edited by hand, not generated. It's the list shown at badyass.xyz/projects, and **every project must have an entry there** (see "Adding a new project"). Keep it newest first. A matching `public/projects/<slug>/meta.json` holds the same fields.
- The **Write Ups** and **Poems** sections are regenerated automatically by a Vite plugin in `vite.config.js`. The plugin reads `src/content/{write-ups,poems}/<slug>/meta.json` and copies their non-md/json assets to `public/content/`. To add one, create a folder with `meta.json` + `article.md` (+ `images/`). Don't edit those sections in `content.json` by hand.
- `src/router.js` generates `/write-ups/<slug>` and `/poems/<slug>` routes from the same `meta.json` globs. `ArticleView.vue` renders the markdown.
- Built with `vite-ssg`, so the output is static, pre-rendered HTML.

### facet
- `src/app.js` is the entry point. It loads `assets/config.json`, sets up the Renderer and ZoomController, and handles click detection (a 5px threshold separates clicks from drags).
- `src/renderer.js` sets up the Three.js scene and blocks (`GLOBAL_HEIGHT_MULTIPLIER` = 0.75). The other modules are `tileSplitter.js`, `hoverAnimation.js` and `zoomController.js`.
- `assets/config.json` sets `gridSize` (e.g. `"4x4"`) and `blocks[]`, each with `id`, `height`, `color`, `title`, and `sides` `[front, back, top, side]`.

### swedishfind (reference pattern for crawled-data projects)
- `crawler/*.ts` scrape swedishfit.fr with cheerio and write `public/locations.json` and `public/classes.json`. Those JSON files are committed to git.
- The `crawl-swedishfind.yml` cron (`25,55 * * * *`, `TZ=Europe/Paris`) runs the crawlers and commits as `github-actions[bot]` with the `SWEDISHFIND_PUSH_TOKEN` secret. That push triggers `deploy-swedishfind.yml`. This explains the many `chore: update swedishfind generated files` commits.
- The frontend loads the JSON at runtime. Its components are `FilterSection`, `MapView` (Leaflet), `ClassList` and `ClassCard`.
- `vite.config.ts` sets `base: "/projects/swedishfind/"`.

### fivefind (reference pattern for live third-party data)
- No crawler and no stored data: the browser calls LE FIVE's unofficial public API on each search. `src/lefive.ts` has the API client, types, a 2-minute in-memory cache, a concurrency pool, and timezone helpers. Centres are in `Europe/Paris`, except La Réunion (`Indian/Reunion`).
- The API only sends CORS headers for `https://www.lefive.fr`, so the app calls same-origin paths, `/projects/fivefind/api/centers` and `/projects/fivefind/api/slots`. A proxy forwards them with `Origin: https://www.lefive.fr`: in dev it's `server.proxy` in `vite.config.ts`, in prod it's the matching `location =` blocks in `config/nginx-config`, which are rate-limited and GET/POST-only. The two must stay in sync.
- One `allFields` request runs per (centre, day), capped at 60 per search (`MAX_REQUESTS` in `App.vue`). Capacity is fixed at 10, because the API returns an error object for any other value. Durations 60/90/120 are always fetched and then filtered on the client.
- `src/slots.ts` groups the flat slots by centre, then start time, then duration, then pitch. Layout: a sticky left sidebar holds `SearchSection` and `FilterSection`, with `MapView`/`SlotList` on the right.
  - `SearchSection` covers centres (region/centre chips from one search box), days (`DatePicker`) and the start-time window. There's no submit button: `App.vue` re-runs the search 600 ms after any change, and drops superseded searches.
  - `FilterSection` (titled "Préférences", always open) filters fetched slots instantly by duration, pitch type, max price per player and filmed.
  - Search, preferences and the map/list tab are auto-saved to localStorage (`fivefind-filters`) and restored on load. "Réinitialiser" resets them to the defaults.
- Booking links (`bookingUrl` in `src/lefive.ts`) open `lefive.fr/reservations/slots?center=<id>&date=DD-MM-YYYY`. lefive.fr reliably applies `center` only. `date` is read by one of its widgets but was not honoured in practice, so the UI must not promise the right day without the extension. Both params survive the login redirect. A `#fivefind?center=…&start=<UTC ISO>` hash is added for the extension.
- `extension/` is a Manifest V3 Chrome extension, with no build step and loaded unpacked:
  - `fivefind.js` marks FiveFind pages with `data-fivefind-extension="<version>"` on `<html>`; the app reads this in `src/extension.ts`.
  - `lefive.js` runs in lefive.fr's main world. It saves the hash target in sessionStorage so it survives login, then on the slots page narrows the list to that start time via `$nuxt.$store.dispatch('sessionStorage/setTimeRange')` and the page's own `getSlotsMobile()`. It depends on lefive.fr internals, so expect breakage when they redeploy.
  - The extension is **not** served by the website. `npm run bundle:extension` builds the store zip, `extension-dist/fivefind-extension-<version>.zip` (gitignored), leaving out the `http://localhost` match; load `extension/` unpacked to use it against the dev server.
  - `.github/workflows/release-fivefind-extension.yml` publishes that zip as a GitHub Release (tag `fivefind-extension-v<version>`) whenever the manifest version is new. It's the same zip you upload to the Chrome Web Store.
  - The extension is published on the Chrome Web Store (unlisted) as ID `ndpgipbibnjbjelbipceehlafmidinae` (`chromeStoreUrl` in `src/extension.ts`). `ExtensionBanner.vue` shows an "Ajouter à Chrome" button to that page when the extension isn't detected. Store installs update themselves.
  - To ship an extension change: bump `version` in `extension/manifest.json` and push. The workflow makes the release zip, which you then upload in the Chrome Web Store dashboard. Without a bump, no release is made.
  - Store listing material (texts, justifications, screenshots, promo tile) lives in `extension-store/`.
- The API is documented in `docs/lefive-api.md`, with a reference Python CLI (`docs/lefive_slots.py`) and an example response (`docs/examples/`). Remember: `startingDate` is local time mislabelled `+00:00`, so always use `startingDateZuluTime`.

### footble
- The game reads static JSON (`public/clubs.json`, `players.json`, `top_players.json`) produced by the Python pipeline in `scripting/`. Data comes from Transfermarkt's unofficial app API (`tmapi-alpha.transfermarkt.technology`); the trimmed `scripting/snapshot/` is committed and is the source of truth. There's no scheduled refresh: Transfermarkt blocks datacenter IPs, so refresh by hand.
- The daily player is `topPlayers[floor(rand(day) * topPlayers.length)]`, so any change to `top_players.json` changes the day's puzzle (including today's) for everyone.
- It has its own nginx vhost in `footble/config/nginx-config`, deployed by `deploy-footble-config.yml`.

## Deployment

- **One user per app:** any new app that runs a program on the droplet, or holds secrets or data, gets its own user, created with `config/server/add-app-user.sh`. Follow [`docs/app-users.md`](docs/app-users.md), from any repo. Never run a new app as `deploy`, and never let an app's user own an nginx file.
- **Server:** a DigitalOcean droplet (1GB RAM + 1GB swap) at `167.71.143.97`, Ubuntu 26.04 LTS (rebuilt 2026-11-21). Memory is tight, so keep long-running processes small.
  - Users: `deploy` (CI only: the static sites and the apps from before the one-user-per-app standard, with their vhost files; runs PM2 via `pm2-deploy.service`, sudo only for `nginx -t` and `systemctl reload nginx`), `ackshually` (that app, its own PM2), `vhosts` (CI only: nginx files of the apps with their own user), `admin` (owner), `claude` (use `ssh badyass` for manual checks; every command is approval-gated). Root SSH login is disabled.
  - Stack: Ubuntu's nginx (HTTP/2 on), Node 24 from NodeSource, Bun, PM2, certbot (apt, `certbot.timer`), ufw (22/80/443 only), fail2ban, unattended-upgrades with automatic reboot at 04:30 UTC.
  - Rebuilding: `config/server/setup-server.sh` sets the box up from a fresh 26.04 image, and `config/server/restore-state.sh` restores host keys, certificates, vhosts and recip.it's data from a backup tarball.
- **Shared with other repos:** the same droplet also serves recipit.me (`../recip.it`, a single TanStack Start app run by PM2 as `recipit` on :3000 from `/var/www/recip.it/app`, env in `/home/deploy/secrets/recipit-backend.env`, SQLite database and uploaded recipe photos in `/var/www/recip.it/data`) and metro-boulot.photos (`../metro-photos`, PM2 `metro-api` on :3001), each with its own vhost in `/etc/nginx/sites-available/`. Backends must stay behind nginx. `badyass.xyz/darija` is `../glossaire-darija` (PM2 `glossaire-darija` on :3004): its nginx rules are in `config/nginx-config`. ackshually.app is `../ackshually` (PM2 under its own user `ackshually`: server on :3002, website on :3003). `/var/www` is root's with the sticky bit: a site can add folders, and only move or delete its own.
- **CI:** each project has `.github/workflows/deploy-<project>.yml`, triggered on push to `main` (paths `<project>/**` and the workflow itself) or by hand (`workflow_dispatch`). It runs `npm ci && npm run build` first, and only then loads `SSH_DEPLOY_KEY` (so dependency code never sees the key), trusts only the host key in the `SSH_KNOWN_HOSTS` secret, and runs `npm run deploy`. Actions are pinned to commit SHAs, workflows get `contents: read`, Node 24.
- **Deploy target:** scripts connect to `${DEPLOY_USER:-root}@${DEPLOY_HOST:-167.71.143.97}`. The `DEPLOY_USER` repo variable is `deploy` (`DEPLOY_HOST` unset). `SSH_KNOWN_HOSTS` holds the server's ED25519 host key; a rebuild must restore the old host keys or update that secret in all three repos.
- **Blue-green deploy:** `deploy.sh` uploads the already-built `dist/` to `/var/www/badyass.xyz/<project>-<timestamp>/` and swaps the `<project>` symlink (`ln -sfn`). `cleanup_deploys.sh` then keeps only the last 2 timestamped directories. Nothing is installed or run on the server for static projects. Config deploys use `sudo -n nginx -t` and `sudo -n systemctl reload nginx`.
- **nginx:** `config/nginx-config` is the badyass.xyz vhost. Each static sub-app gets a block like this:
  ```nginx
  location ^~ /projects/<name> {
      alias /var/www/badyass.xyz/<name>;
      try_files $uri $uri/ /projects/<name>/index.html;
  }
  ```
  and its Vite `base` must be `/projects/<name>/`. Keep every `add_header` at server level (security headers and `Cache-Control`): nginx drops server-level headers in any location that sets its own. Pushing to `config/**` runs `config/deploy.sh`, which uploads the file, runs `nginx -t` (rolling back if it fails) and reloads nginx.

```
/var/www/badyass.xyz/
├── home -> home-<ts>/                 # /
├── facet -> facet-<ts>/               # /projects/facet
├── swedishfind -> swedishfind-<ts>/   # /projects/swedishfind
├── fivefind -> fivefind-<ts>/         # /projects/fivefind
└── footble -> footble-<ts>/           # footble.net
```

## Adding a new project

1. Create `<name>/` by copying the closest existing project. Copy `swedishfind/` for a static site with crawled data, or `fivefind/` for a static site that queries a third-party API live.
2. Add `deploy.sh` and `cleanup_deploys.sh`, replacing the project name inside them.
3. Add `.github/workflows/deploy-<name>.yml`, plus a crawl workflow if the project needs scheduled data.
4. Add a `location ^~ /projects/<name>` block to `config/nginx-config`, and set Vite `base` to match.
5. **List it on badyass.xyz:** add an entry at the top of the "Projects" `publications` array in `home/public/content.json`. Also add the same object, minus `slug`, as `home/public/projects/<name>/meta.json`:
   ```json
   {
     "slug": "/projects/<name>",
     "title": "<Name>",
     "description": "<One sentence, in English>",
     "date": "YYYY-MM-DD",
     "tags": ["<Tag>", "<Tag>", "<Tag>"]
   }
   ```
   Projects hosted elsewhere also get `"url": "https://…"` (e.g. Footble, Metro Boulot Photos). The file is fetched at runtime, so check that the project appears and its link opens on the live https://badyass.xyz/projects after the home deploy.
6. Update the table at the top of this file and the root `README.md`.

If it runs a program on the droplet, or holds secrets or data, it also gets its own user: [`docs/app-users.md`](docs/app-users.md).

## Conventions

- Commit messages use Conventional Commits (`feat:`, `fix:`, `chore:`), optionally scoped, e.g. `feat(fivefind): …`.
- Newer projects use TypeScript, ESLint 9 flat config, and Prettier (`.prettierrc` per project).
