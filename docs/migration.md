# Kiflet web: migration

How this repository takes over the pages the Go app renders today
(`internal/web/templates` in Kiflet/backend), one page at a time, without
a day when the product is down or half-built.

It is the web part of the whole plan,
[Kiflet/backend `docs/migration.md`](https://github.com/Kiflet/backend/blob/main/docs/migration.md),
which goes backend first: the data and the flows (its phase 1), one API
and its contract (phase 2), the driver's part with Kiflet/mobile (phase
3), then the web's (phase 4), built a wave ahead of the waves here.
`docs/architecture.md` describes what is being built and
`docs/design.md` what each page shows.

Contents:

1. [How the switch works](#1-how-the-switch-works)
2. [Order, timing and the freeze](#2-order-timing-and-the-freeze)
3. [W0: decisions](#3-w0-decisions)
4. [W1: the empty app](#4-w1-the-empty-app)
5. [W2: the design system and `@kiflet/tokens`](#5-w2-the-design-system-and-kiflettokens)
6. [W3: the shell, sessions and live updates](#6-w3-the-shell-sessions-and-live-updates)
7. [The waves](#7-the-waves)
8. [The page inventory](#8-the-page-inventory)
9. [Parity: when a page is done](#9-parity-when-a-page-is-done)
10. [Words: moving the text](#10-words-moving-the-text)
11. [Rolling back](#11-rolling-back)
12. [Risks](#12-risks)
13. [Done](#13-done)

---

## 1. How the switch works

Caddy (in Kiflet/backend's `deployments/`) decides, path by path, which
app answers. `WEB_PAGES`, a setting of the server (Kiflet/backend#97),
says which of two: off, every page goes to the Go app; on, every page
comes here. The plan was to move them a wave at a time. All nine waves
were built before any was served, so they move together. Each Go
template is deleted a week later if nothing regressed, once the flows
its tests covered are tested through the API.

```mermaid
flowchart LR
  B[Browser] --> C{Caddy}
  C -- "/api/*, /ws" --> GO_API["backend: the API, the live socket"]
  C -- "/app/live, /app/api/*, and Go's<br/>JSON and file routes still in use" --> GO_HTML
  C -- "with WEB_PAGES on: /_next/*,<br/>and every page" --> NX["Next.js (this repository)"]
  C -- "every other path" --> GO_HTML["backend: server-rendered pages"]
  NX -- "/api/v1/* on the private network" --> GO_API
```

- **Both apps read the same cookie** (`session`, set by the backend for the
  host), so a person moves between an old page and a new one without
  signing in again. Links between them are plain links. A test in the
  backend checks it (its phase 4, step 2).
- **The hosts** come before any page moves (W1): the dashboard on
  `app.kiflet.et` and the public pages on `track.kiflet.et` or
  `kiflet.et/track` (still to decide), each served by the Go app at
  first. Today's addresses redirect to them, so links already sent by SMS
  and e-mail keep working.
- **`/_next/*`** goes here with the pages, so this app's assets never reach
  the Go app.
- **A page moves by its own paths, never by a prefix.** Caddy's matchers
  name each moved page's paths (`path_regexp` where an ID is in the
  path), most specific first, so a Go route that a Go page still calls
  stays with Go. Before each move, the remaining templates and
  `static/*.js` are searched for the paths it would take. Known today:

  | Go route | Called by | Needed on Go until |
  |---|---|---|
  | `/app/live`, `/app/api/badge` | every Go company page (`layouts/app.html`, `static/app.js`) | the last company page moves (wave 7) |
  | `/app/api/map`, `/app/shipments/{id}/trail` | the overview's map (`static/map.js`) | the overview moves (wave 6) |
  | `/app/alerts/{id}/ack` | the alert list, on the overview and the alerts page | both have moved (wave 7) |
  | `/app/shipments/estimate` | the booking form (`static/app.js`) | the booking form moves (wave 5) |
  | `/app/shipments/{id}/media/{n}`, `…/pods/{pod}/media/{n}`, `…/documents/{doc}`, `…/locations.csv` | the shipment page | the shipment page moves (wave 5) |
  | `/app/shipments/import/template.csv` | the import page | the import page moves (wave 5) |

  A moved page calls `/api/v1/*` for the same things, so each of these
  routes goes when the last Go page that calls it is deleted.

- **The live socket** is `/app/live` for Go pages and `/ws` for these: the
  backend serves both, with the same checks, from W3
  (`docs/architecture.md`, section 8).

---

## 2. Order, timing and the freeze

- **The backend goes first** (its `docs/migration.md`, sections 1 and 9):
  the data and the flows (phase 1) and one API with its contract (phase
  2) come before any client needs them.
- **Then the driver app** (Kiflet/mobile's `docs/migration.md`):
  recording with the screen off is the pilot's need, so the backend's
  phase 3 builds the driver's operations before its phase 4 builds the
  web's. These pages re-platform pages that work, and the pilot runs on
  the Go dashboard.
- **W0 to W2 run alongside the backend's phase 1.** They need only its
  published images, and W2's `@kiflet/tokens` is the driver app's colours
  as well.
- **The waves start** when the backend's phase 4 has wave 1's operations
  in `@kiflet/api`; the backend then builds each wave's operations a wave
  ahead of this repository. With one backend developer, phase 4 follows
  phase 3, which leaves a gap after W2; with a second, they run side by
  side (its section 11, "Who builds what").
- **The Go pages have been frozen since 2026-11-19:** fixes, and only
  what the pilot needs. A new dashboard feature is an operation of the
  API, shown here. The freeze is the migration's cost, so the waves run
  without pauses once started.

```mermaid
flowchart LR
  B0["backend<br/>phases 0–2"] --> B3["backend phase 3<br/>the driver API"] --> B4["backend phase 4<br/>a wave ahead"]
  W0["W0<br/>decisions"] --> W1["W1<br/>empty app"] --> W2["W2<br/>tokens,<br/>components"]
  W2 --> V1["wave 1<br/>tracking,<br/>confirmation"]
  B4 -. "wave 1's operations" .-> V1
  V1 --> G1{"performance<br/>gate"}
  G1 --> W3["W3 with wave 2<br/>shell, sessions,<br/>live, sign-in"]
  W3 --> G2{"session<br/>gate"}
  G2 --> V3["waves 3–9"]
```

| Milestone | Length (one developer) | Ends with |
|---|---|---|
| W0 | 1 week | the decisions below |
| W1 | 1 week | the empty app deployed behind Caddy |
| W2 | 1.5 weeks | the new look: `@kiflet/tokens`, the components page, the first pages with sample data |
| Wave 1 | 1 week | the public tracking and confirmation pages moved; the performance gate |
| W3 and wave 2 | 2.5 weeks | the shell, sessions and live updates; sign-in moved; the session gate |
| Wave 3 | 1 week | account, help, audit log, reports |
| Wave 4 | 1.5 weeks | drivers, vehicles, team, messages to drivers |
| Wave 5 | 2.5 weeks | shipments |
| Wave 6 | 1 week | the overview and the fleet map |
| Wave 7 | 2 weeks | alerts, settings, billing |
| Wave 8 | 1 week | the operator's pages |
| Wave 9 | 0.5 week | landing |

About 16.5 weeks for one developer, 13 of them for the waves. The
backend's phase 4 takes 6 to 8 weeks, so with one developer here the
backend waits on the waves, not the other way round. With two from W3
on, the waves take about 7 weeks.

---

## 3. W0: decisions

- [ ] **Maps before the platform's tiles:** `tiles.kiflet.et` comes with
      the backend's phase 5, before wave 5 (`docs/architecture.md`,
      section 9). The tracking page (wave 1) and a driver's page (wave 4)
      wait for it, or use today's tiles until then; decided with the
      backend. For now a driver's page uses today's tiles and the tracking
      page a sketch.
- [ ] **Satellite imagery:** a licensed provider, or none.
- [ ] **Crash reports:** Sentry's service or GlitchTip, with the driver app.
- [ ] **GitHub Packages:** access for CI and developers to `@kiflet/api`
      and `@kiflet/tokens` (the backend's phase 0 sets up the accounts).
- [ ] **Node:** the current LTS release, in the Dockerfile and CI together.
- [ ] **The public pages' address,** `track.kiflet.et` or
      `kiflet.et/track`, with the backend (its "Still to decide", 3).
- [ ] **Open questions** in `docs/design.md`, section 20, with their
      deadlines.

Settled by the backend's plan, so not decided here: one API, `/api/v1`;
the cross-origin check, with no CSRF tokens; numbered pages; the words
for codes sent with the data; the map tiles; and the freeze, since
2026-11-19.

## 4. W1: the empty app

- [x] Next.js with TypeScript (`strict`), the App Router, ESLint, Prettier
      and Tailwind; the `@/` alias; a pnpm workspace with
      `packages/tokens`; pnpm's `minimumReleaseAge` and `allowBuilds`.
- [x] lucide-react, Radix and next-intl. TanStack Query and Table, nuqs
      and Zod come with the first page that uses each.
- [x] `proxy.ts` with the CSP and headers (`docs/architecture.md`, section
      12); `/healthz`.
- [x] A `Dockerfile` (standalone output, non-root, health check) and a
      `compose.yml`.
- [x] CI: frozen install, lint, formatting, types, unit tests, `pnpm
      audit`, the browser tests on the production build, the container
      started and checked, and its image to `ghcr.io/kiflet/web` on
      `main`. Dependabot for npm, Docker and Actions.
- [x] `@kiflet/api`, with `.npmrc` for GitHub Packages.
- [x] Playwright against the backend's published image and the compose
      file it publishes for the clients' tests, with the demo data (its
      phase 0): with the first page that calls the API.
- [ ] OpenTelemetry and the Sentry SDK: after W0's choice.
- [ ] Deployed beside the backend on `app.kiflet.et` and the public pages'
      address, with Caddy sending `/_next/*` here and nothing else yet.

**Done when** the image builds in CI and serves an empty page with every
header in place, on staging. The staging part is left.

## 5. W2: the design system and `@kiflet/tokens`

The plan was to copy Desk and Night. The product owner asked for a new
look for the whole front end instead (2026-12-24), so this milestone
designed one (`docs/design.md`, sections 16 and 21).

- [x] `packages/tokens`: the source, the build (CSS variables, Tailwind's
      `@theme`, a typed object) and the contrast test.
- [x] Barlow, Barlow Condensed and Noto Sans Ethiopic (subset),
      self-hosted.
- [x] The components (`docs/architecture.md`, section 11), with
      `/dev/components` by day and by night.
- [x] The first pages, drawn with sample data under `/dev`: the overview,
      the list of shipments, a shipment, booking, drivers, alerts,
      tracking, confirming a delivery, signing in, the landing page and
      the error pages.
- [ ] The rest of the canvas's screens, each in its wave.
- [ ] `@kiflet/tokens` published, once the driver app takes its colours
      from the package.
- [ ] The map styles, with the platform's tiles.

## 6. W3: the shell, sessions and live updates

Built with wave 2, since signing in is how a session starts here.

1. **Sessions:** the sign-in server action (`POST /api/v1/session`),
   `Set-Cookie` passed through unchanged, sign-out (`DELETE`), `next`
   checked; the client's address, language and trace forwarded on every
   server call, and never the browser's `Origin`.
2. **The shell** from `GET /api/v1/me`: the navigation for each of the
   four roles, the company and the person, breadcrumbs, the search box,
   the bell, the banners (standing, e-mail, mock providers), the theme
   switch, the hold on a temporary password, the operator sent to
   `/platform`, the driver app's links.
3. **Live updates:** `LiveProvider` on `/ws`, the messages of
   `api/asyncapi/live.yaml`, the indicator, `useLive`, reconnecting
   with every query refetched, polling when WebSockets are blocked.
4. **Errors:** not found, no access, a company page (operator), too many
   requests, sign-in required, a refusal's fields, the error page with
   the request ID.

**The session gate,** before any dashboard page moves:

- [x] A Playwright test signs in here, opens a Go page, comes back, and
      signs out from each side.
- [x] The backend's cross-origin check refuses a change posted from
      another site to `/api/v1/*` with the cookie, and accepts this app's,
      from the browser and from its server actions.
- [x] Sign-ins are limited by each person's own address: one client
      that reaches the backend's sign-in limit is refused, and another
      client can still sign in (the address is forwarded).
- [x] The shell is right for the dispatcher, fleet manager, admin and
      operator, and for a person holding a temporary password.
- [x] The indicator shows a dropped socket, and a reconnect refreshes the
      page.
- [x] Live messages about payments and invoices reach admins only (the
      backend's `tests/integration/instances_test.go`).

**Here** (2026-12-26): the shell for each role, with its banners, menus,
colours and search; signing out; `/app/account/password`, which holds
someone with a password they were given; live updates of the alert count and
the banners, with toasts for warnings and critical alerts; and the pages for
no access, not found and a failure inside the shell. The browser tests on the
backend are `tests/backend/dashboard.spec.ts`. The operator's links led to
`/app/platform` until wave 8.

---

## 7. The waves

The backend's phase 4 builds each wave's operations a wave ahead, and
moves the modules behind them out of `internal/service`. The pages
move in Caddy together, with `WEB_PAGES` (section 1), once each passes
the parity checks (section 9). The walkthrough is the backend's
`docs/E2E_TEST_GUIDE.md`.

| Wave | Pages | Patterns (`docs/architecture.md`, section 4) | Walkthrough | Why in this order |
|---|---|---|---|---|
| 1 | Tracking, by number and by phone; confirmation; error pages | A | 7 | read-only, the most visited, proves server rendering, both languages and the phone budget |
| 2 | Sign-in and sign-out, sign-up and its code, forgot and reset password, e-mail confirmation | A | 1; 11 (the lockout) | the entry to the dashboard; built with W3 |
| 3 | Account and password, help and questions, the audit log, reports | A | 8: Reports, The rest (audit log, account), Help | mostly reading; uses the shell |
| 4 | Drivers (list and page with a live map), vehicles, team, message drivers | A, B | 2; 8: Drivers | lists and forms; the first live parts and the first map |
| 5 | Shipments: the list, booking, import, a shipment with its tabs, editing, the waybill | A, B, C | 3; 5 (the office's side); 8: Shipments | the core; the shipment map, on the platform's tiles |
| 6 | The overview, with the fleet map | B, C | 8: Overview | uses the list, map and live parts of waves 4 and 5 |
| 7 | Alerts, rules and who gets them; settings, API keys, webhooks, texts, data export; billing, invoices, payments | A, B | 6 (the SMS log); 8: Alerts, The rest (settings), The API, your data; 9; 12 | the remaining company pages |
| 8 | The operator's pages | A | 10 | Kiflet's staff only |
| 9 | Landing | A | 1 (the landing page); 12 | last; the landing page may be redesigned on its own |

The walkthrough's section 11 (another company's IDs, forms from another
site) applies to every page, and its section 13 is the last check, on
staging.

**Wave 1 here** (2026-12-26): `/track`, `/track/[number]`, `/track/phone`,
`/track/mine`, `/c/[token]` and the error pages show the API's data, with
browser tests on the backend. Left before they move: the parity checklist
(section 9), the performance gate on a real phone, and this app deployed
beside the backend. The map is a sketch of the route, drawn on the server,
until W0's choice of tiles.

**Wave 2 here** (2026-12-26): `/login`, `/signup`, `/signup/verify`,
`/forgot`, `/reset/[token]`, `/reset/phone` and `/verify-email/[token]`, with
browser tests on the backend for the walkthrough's section 1 and the lockout
of its section 11. Signing in leads to the Go app's dashboard, and its
**Sign out** back here, where the page says so. Left before they move: the
parity checklist. What differs from the Go pages: phone or e-mail is one field, the
town is chosen from the list, a wrong form lists what to correct, and the
hints that texts or e-mail are simulated are gone (development only).

**Wave 3 here:** `/app/account` (2026-12-26), with browser notifications of
critical alerts, which keep the choice made in the Go app. What differs from the
Go page: the list of browsers shows five and folds the rest, and what was done
is said in a message instead of on the next page. `/app/help`, `/app/help/new`
and `/app/help/[id]` (2026-12-26), whose answers are now in
`components/help/topics.tsx`; how to reach Kiflet is the API's `GET /support`.
`/app/audit` and `/app/reports` (2026-12-26). An address of a report with a
driver or a date the API refuses starts over with the last 30 days.

**Wave 4 here:** `/app/team`, `/app/team/new` and `/app/team/[id]/edit`
(2026-12-26). Inviting has its own page only, and what is done to someone is asked
in a dialog, which then shows their new password. `/app/vehicles`,
`/app/vehicles/new`, `/app/vehicles/[id]` and `…/edit` (2026-12-26). The list shows
three papers running out, with the rest behind a link, and every tab, also an empty
one. `/app/drivers`, `/app/drivers/new`, `/app/drivers/message`, `/app/drivers/[id]`
and `…/edit` (2026-12-26). The list and a driver's page are the first that change
while they are open, and a driver's page has the first map, on which their truck
moves as their phone says where it is.

**Wave 5 here:** `/app/shipments` (2026-12-27). The list opens on all of them, as
the Go page does. Its filters are in a dialog, and what is on is shown above the
list, each with a way to stop it. Several shipments are given to one driver from the
**Unassigned** tab. While some are ticked the list stays as it is. `/app/shipments/new`
(with `?copy=`) and `/app/shipments/[id]/edit` (2026-12-27) are one form. The
estimate comes from the API as the towns are chosen; the map has no satellite view
until W0's choice. `/app/shipments/[id]` (2026-12-27), with `?tab=` as before: every
action of the Go page, and assigning asks for the version it was opened on, so that two
dispatchers can't give one load to two drivers unseen. A document goes from the browser
to the API itself. So does the file of
`/app/shipments/import` (2026-12-27), once to be checked and again to be booked.
`/app/shipments/[id]/waybill` (2026-12-27) is inside the dashboard and leaves the menus
out when printed; its Amharic words are the Go page's (`messages/waybill.json`). With
these, every page of wave 5 is built.

**Wave 6 here:** `/app` (2026-12-27), with `?board=` as before. The roads are the
first view and the map the other, which a cookie remembers; the Go page has the map
alone. The trucks move with the live positions, and how far along they are is asked for
at most every half minute. The map's loads don't open a card of their own: a truck's
does, with its loads and the road driven with each.

**Wave 7 here:** `/app/alerts` and `/app/alerts/recipients` (2026-12-27). The filter by
how bad an alert is, which the Go page doesn't have. An alert is seen once the page is on
screen, not when it was fetched for a tab in the background. Then `/app/settings` and all
under it (2026-12-27): the Go page's one form is two here, the company's details and, at a
new address, `/app/settings/messages`; each sends only its own fields. The live socket says
nothing of webhooks, so a message on its way is asked about every two seconds until it is
delivered or put off. And `/app/billing` with its invoices and payments (2026-12-27):
the price shown follows the choice of a month or a year, and a plan's button says what it
does. Stopping the renewal is asked first, in a dialog. A meter that is almost full is
black, since yellow is for what is late. The Go invoice also has Kiflet's support address on
it, which came with wave 9.

**Wave 8 here:** all of `/platform` (2026-12-27), its addresses as the inventory has them.
`next.config.ts` sends `/app/platform` there, and Caddy sends that address here too. What asks for a reference, a reason or a name does so in a dialog.
The operator has no live socket, which is a company's: the count of questions is asked for
each minute, and the health page every fifteen seconds. The audit log's list of companies
is the newest hundred, with the one chosen; an older one is reached from its own page.
With these, every page of the dashboard is here.

**Wave 9 here:** the front page (2026-12-27), with the plans, the trial's length and the
support address from `GET /api/v1/plans`. Without them it still says what Kiflet does. The
invoice has the support address too, which wave 7 left out. **The two pages that play a
payment provider stay in the backend:** telebirr's and CBE Birr's, while payments are
simulated. They are the provider's, not Kiflet's, make the provider's signed calls from
inside the backend, and are never in production; the provider sandbox
(Kiflet/backend's `cmd/sandbox`) plays both against the real adapters. `lib/here.ts` leaves
`/dev/payments` and `/dev/cbebirr` to the backend.

**The performance gate** (wave 1): tracking and confirmation meet the
budget of `docs/architecture.md`, section 13, on a real low-end Android
phone over a slow 3G profile. If not, they become plain HTML from route
handlers before wave 2 starts.

---

## 8. The page inventory

Each row is one page of today's Go app, its route here, and the
operations it needs from `/api/v1`, all of them built (the backend's phase
4) and described in its `api/openapi/v1.yaml`. Lists take
`?page=` unless they are endless feeds, which take `?after=`. The pattern
is that of `docs/architecture.md`, section 4. Tick the last column when
the page has moved in Caddy.

### Public

| Page (Go template) | Route here | Needs from the API | Pattern | Wave | Moved |
|---|---|---|---|---|---|
| `public/track_form.html` | `/track`, with `?n=` going to the number | `GET /api/v1/track/{number}` | A | 1 | [ ] |
| `public/track.html` | `/track/[number]` | `GET /api/v1/track/{number}`: carrier, status and its words, on time, expected, distance left, rough position, stages, towns, updates, the company's number. Not what the load is: anyone with the number can read the page | A | 1 | [ ] |
| `public/track_phone.html` | `/track/phone` | `POST /api/v1/track/phone`, `POST /api/v1/track/phone/verify` (sets the `lookup` cookie for `/track`) | A | 1 | [ ] |
| `public/track_mine.html` | `/track/mine` | `GET /api/v1/track/mine`, with the `lookup` cookie | A | 1 | [ ] |
| `public/confirm.html` | `/c/[token]` | `GET` and `POST /api/v1/confirm/{token}`; `GET /api/v1/confirm/{token}/media/{n}` | A | 1 | [ ] |
| `public/error.html` (not found, too many requests, errors) | `not-found.tsx`, `error.tsx`, the 429 page | none | A | 1 | [ ] |
| `public/login.html`, `POST /logout` | `/login`; sign-out from the shell | `POST` and `DELETE /api/v1/session` | A | 2 | [ ] |
| `public/signup.html`, `signup_verify.html` | `/signup` (with `?plan=`), `/signup/verify` | `GET /api/v1/signup/options` (self-serve plans, towns), `GET` and `POST /api/v1/signup`, `…/signup/verify` (sets the session), `…/signup/resend` | A | 2 | [ ] |
| `public/forgot.html`, `reset.html`, `reset_phone.html` | `/forgot`, `/reset/[token]`, `/reset/phone` (with `?phone=`) | `POST /api/v1/password/forgot`; `GET` and `POST /api/v1/password/reset/{token}`; `POST /api/v1/password/reset-phone` (both set the session) | A | 2 | [ ] |
| none (`verifyEmail` confirms, then redirects) | `/verify-email/[token]`, the link in the e-mail | `POST /api/v1/email/verify/{token}` | A | 2 | [ ] |
| `public/landing.html` | `/` | `GET /api/v1/plans`, with the trial's length | A | 9 | [ ] |

### Company dashboard

| Page (Go template) | Route here | Needs from the API | Pattern | Wave | Moved |
|---|---|---|---|---|---|
| `app/account.html`, `password.html` | `/app/account`, `/app/account/password` | `GET` and `PATCH /api/v1/me`; `POST /api/v1/me/password`, `…/me/verify-email`; `GET` and `PUT …/me/alert-emails`; `GET …/me/sessions`, `POST …/me/sessions/{id}/revoke`, `…/me/sessions/revoke-others` | A | 3 | [ ] |
| `app/help.html`, `help_new.html`, `ticket.html` | `/app/help`, `/app/help/new` (with `?subject=`), `/app/help/[id]` | `GET` and `POST /api/v1/tickets`; `GET …/tickets/{id}`; `POST …/{id}/reply`, `…/{id}/close`; `GET /api/v1/support`. The help topics become this repository's content | A | 3 | [ ] |
| `app/audit.html` | `/app/audit` | `GET /api/v1/audit?after=` (no filters, as today) | A | 3 | [ ] |
| `app/reports.html` | `/app/reports` | `GET /api/v1/reports?from=&to=&driver=&group=&origin=&destination=` (with the date presets); `GET /api/v1/reports.csv?section=` (daily, drivers, routes, customers, cancellations). Printing is the browser's | A | 3 | [ ] |
| `app/error.html` | `app/error.tsx`, the 403 pages | none | A | 3 | [ ] |
| `app/drivers.html` | `/app/drivers` | `GET /api/v1/drivers/roster?tab=&q=&page=` (tab counts, plan places, licences due). `GET /api/v1/drivers` is the plain list for companies' own systems | B | 4 | [ ] |
| `app/driver.html` | `/app/drivers/[id]` | `GET /api/v1/drivers/{id}` (figures, last position, recent shipments, papers, the app's facts, 30 days), `…/{id}/reports/{report}`; `POST …/{id}/reset`, `…/active`, `…/anonymise`, `…/licence-reminder` | B, C | 4 | [ ] |
| `app/driver_form.html`, `credential.html` | `/app/drivers/new`, `/app/drivers/[id]/edit` | `POST /api/v1/drivers` (the PIN, once), `PATCH /api/v1/drivers/{id}`, `GET /api/v1/drivers/options` (the vehicles to choose from) | A | 4 | [ ] |
| `app/broadcast.html` | `/app/drivers/message` | `GET` and `POST /api/v1/broadcasts` (recipients with their connection, what was sent) | A | 4 | [ ] |
| `app/vehicles.html`, `vehicle.html`, `vehicle_form.html` | `/app/vehicles`, `/new`, `/[id]`, `/[id]/edit` | `GET` (`?tab=&q=&page=`) and `POST /api/v1/vehicles`; `GET /api/v1/vehicles/options` (the types); `GET` and `PATCH …/vehicles/{id}` (no delete) | A | 4 | [ ] |
| `app/team.html`, `team_form.html`, `credential.html` | `/app/team`, `/new`, `/[id]/edit` | `GET` and `POST /api/v1/team` (the temporary password, once; what each role can do); `GET` and `PATCH …/team/{id}`; `POST …/{id}/reset`, `…/active`, `…/anonymise` | A | 4 | [ ] |
| `app/shipments.html` | `/app/shipments` | `GET /api/v1/shipments/board?tab=&q=&status=&driver=&vehicle=&priority=&origin=&destination=&from=&to=&sort=&page=` (`status` may repeat; tab counts, rows with `actions`); `GET /api/v1/shipments.csv?…`; `GET` and `POST /api/v1/views`, `DELETE …/views/{id}`; `POST /api/v1/shipments/assign` | B | 5 | [ ] |
| `app/shipment_form.html` | `/app/shipments/new` (with `?copy=`), `/app/shipments/[id]/edit` | `GET /api/v1/shipments/options` (towns and their other names, drivers with their loads and `disabled_reason`, vehicles); `GET /api/v1/estimate?from=&to=&pickup=`; `POST /api/v1/shipments`; `PATCH …/shipments/{id}` | A | 5 | [ ] |
| `app/shipment_import.html` | `/app/shipments/import` | `GET /api/v1/shipments/import` (the columns), `…/import/template.csv`; `POST …/shipments/import` (the check); `POST …/shipments/import/confirm` | A | 5 | [ ] |
| `app/shipment.html` | `/app/shipments/[id]`, with `?tab=` | `GET /api/v1/shipments/{id}/overview` with `actions`; `…/timeline`, `…/trail`, `…/positions`, `…/positions.csv`; `…/documents` (list, upload, view, delete); `…/charges`; `…/pods/{pod}/accept`, `…/dismiss`, `…/media/{n}`; `POST …/status`, `…/assign`, `…/cancel`, `…/reopen`, `…/notes` | B, C | 5 | [ ] |
| `app/waybill.html` | `/app/shipments/[id]/waybill` | `GET /api/v1/shipments/{id}/waybill` | A | 5 | [ ] |
| `app/dashboard.html` | `/app` | `GET /api/v1/overview?board=` (figures, set-up steps, needs attention, the chosen board, activity); `GET /api/v1/map/fleet`; `/ws` | B, C | 6 | [ ] |
| `app/alerts.html`, `alert_recipients.html` | `/app/alerts`, `/app/alerts/recipients` | `GET /api/v1/alerts?tab=&type=&severity=&page=`; `POST …/alerts/{id}/resolve`; `POST …/alerts/read`; `GET` and `PUT /api/v1/alert-rules`, `…/alert-recipients` | B | 7 | [ ] |
| `app/settings.html` | `/app/settings` | `GET` and `PATCH /api/v1/settings` (with the texts' previews); `POST /api/v1/export` (the ZIP) | A | 7 | [ ] |
| `app/api_keys.html` | `/app/settings/api` | `GET` and `POST /api/v1/api-keys`; `POST …/{id}/revoke` | A | 7 | [ ] |
| `app/webhooks.html`, `webhook.html` | `/app/settings/webhooks`, `/app/settings/webhooks/[id]` | `GET` and `POST /api/v1/webhooks`; `GET`, `PATCH` and `DELETE …/{id}`; `POST …/{id}/pause`, `…/resume`, `…/secret`, `…/test`; `GET …/{id}/deliveries`; `POST …/deliveries/{d}/resend` | A | 7 | [ ] |
| `app/sms.html` | `/app/settings/sms` | `GET /api/v1/sms?page=`; `POST /api/v1/sms/simulate` (development) | A | 7 | [ ] |
| `app/billing.html`, `invoice.html`, `payment.html` | `/app/billing`, `/app/billing/invoices/[id]`, `/app/billing/payments/[id]` | `GET /api/v1/billing`; `POST …/billing/plan`, `…/cancel`, `…/resume`; `GET /api/v1/invoices/{id}`; `POST …/{id}/pay` (returns the provider's address); `GET /api/v1/payments/{id}` | A | 7 | [ ] |

### Operator

Under `/platform/` (the backend's architecture, section 10); today's
`/app/platform/*` addresses redirect there, links sent by e-mail
included.

| Page (Go template) | Route here | Needs from the API | Pattern | Wave | Moved |
|---|---|---|---|---|---|
| `app/platform.html` | `/platform` | `GET /api/v1/platform/companies?q=&page=` | A | 8 | [ ] |
| `app/platform_tenant.html` | `/platform/tenants/[id]` | `GET /api/v1/platform/companies/{id}`; `POST …/{id}/suspend`, `…/restore`, `…/trial`, `…/delete`; `PUT` and `DELETE …/offer` | A | 8 | [ ] |
| `app/platform_billing.html` | `/platform/billing` | `GET /api/v1/platform/billing`; `POST /api/v1/platform/payments/{id}/refunded` | A | 8 | [ ] |
| `app/invoice.html`, the operator's side | `/platform/invoices/[id]` | `GET /api/v1/platform/invoices/{id}`; `POST …/{id}/paid`, `…/cancel` | A | 8 | [ ] |
| `app/platform_support.html`, `app/ticket.html` | `/platform/support`, `/platform/support/[id]` | `GET /api/v1/platform/tickets?tab=&page=`; the question endpoints of wave 3 | A | 8 | [ ] |
| `app/platform_audit.html` | `/platform/audit` | `GET /api/v1/platform/audit?company=&action=&ip=&from=&to=&after=` | A | 8 | [ ] |
| `app/platform_health.html` | `/platform/health` | `GET /api/v1/platform/health` | A | 8 | [ ] |

### Not moving

The driver PWA (`/driver/*`, replaced by Kiflet/mobile and frozen until
then), the API itself (`/api/v1/*`, the driver's operations included),
the providers' callbacks (`/api/callbacks/*`), `/healthz`, `/readyz`,
`/metrics`, `/robots.txt`, `/static/*`, the provider sandbox and the pages
that play a payment provider (`/dev/payments/*`, `/dev/cbebirr`) stay in
the backend.

---

## 9. Parity: when a page is done

`WEB_PAGES` is turned on in production only when all of these hold for
every page:

- [ ] Every step for it in the walkthrough passes on the new page, by hand,
      on staging, and Playwright covers those steps.
- [ ] It shows what the Go page shows, for each role that can open it
      (`docs/design.md`, section 3), and offers only what the API's
      `actions` allow.
- [ ] Read-only standing, a temporary password and the operator's
      redirect behave as on the Go page.
- [ ] Its errors are the Go page's: not found for another company's IDs,
      no access, too many requests.
- [ ] Both themes; phone width without sideways scrolling; keyboard use;
      axe reports nothing serious.
- [ ] Its live parts update as on the Go page, and wait while in use.
- [ ] No CSP violation in the console.
- [ ] Links the backend sends to it (`docs/architecture.md`, section 3)
      resolve.
- [ ] Go routes under its path that remaining Go pages call still reach
      the Go app (section 1).
- [ ] Public pages: both languages; the performance budget; what matters
      works with JavaScript slow or failing.

A week after moving with no regression, a pull request in Kiflet/backend
deletes the Go template, its HTML handler and its page tests, once the
flows those tests covered are tested through the API (the backend's
`docs/migration.md`, section 8).

---

## 10. Words: moving the text

- **Public pages:** the keys they use move from the backend's
  `internal/platform/text/en.go` and `am.go` into `messages/en.json` and
  `messages/am.json`, under the same names (`track.*`, `confirm.*`, …).
  A native speaker reviews the Amharic before the pilot (the backend's
  ROADMAP, "Toward the first paying customer", item 3); the reviewed words
  are the ones that move, and if the review comes later, its note moves
  with them.
- **Words for codes** (statuses, reasons, alert types) don't move: the API
  sends them with the data as `{ code, label }`, from the backend's one
  catalogue (its phase 1, step 9; `docs/design.md`, section 15).
- **The waybill's** paired English and Amharic labels move into both
  message files.
- **Dashboard pages:** their English is in the Go templates; it moves into
  `messages/en.json` under each page's namespace as the page is built, so
  the Amharic can be added later in one place.
- **Text messages and e-mails** stay in the backend.

---

## 11. Rolling back

- **The pages:** set `WEB_PAGES=off` on the server and start Caddy again
  (the backend's `docs/deploy.md`, "The web app"); one page is pointed back
  by taking its path out of the backend's Caddyfile. The Go
  template stays at least a week after the move, so this is always
  possible in that window. After the template is deleted, rolling back
  means a revert in Kiflet/backend.
- **A release of this app:** deploy the previous image tag. The `app`
  operations change by expand and contract, the old shape kept a release
  after this app moves off it, so the previous build still works against
  the API (`docs/architecture.md`, section 5).

---

## 12. Risks

| Risk | What reduces it |
|---|---|
| Features added to the Go pages while this repository catches up | the freeze since 2026-11-19; a new feature is an operation of the API, shown here |
| Rules creeping into TypeScript | `actions`, `disabled_reason` and labels from the API; no client-side validation library; review checks for status or role logic |
| The API late, holding up a wave | phases 1 and 2 before any wave; the backend builds a wave ahead; a change across the repositories lands in the backend first |
| An `app` operation changed under this app | `@kiflet/api` pinned and moved on by pull request; expand and contract; the `api-break` label in the backend's CI |
| Two layouts during the move: the Go pages keep their sidebar, these have the top bar | the Go pages took the new colours and lettering (2026-12-24, an exception to their freeze); whole waves move together, so a person crosses between layouts at a section, not within a task |
| A slow public page on cheap phones | the budget gate in wave 1, and its fallback |
| Session or cross-origin mismatches between the apps | one cookie, set by the backend and passed through unchanged; the cross-origin check, with no tokens to keep in step; the session gate in W3 |
| A Go page's JSON or file route sent here by a Caddy change | the search before each move (section 1); a smoke test of every remaining Go page after each Caddy change |
| Every person sharing this server's address, and being rate-limited together | the address forwarded; a test in the session gate |
| A release breaking pages left open | one image per release; the shared action key; "Reload the page" keeping what was typed |
| OpenStreetMap's tile servers used by many people | the platform's own tiles (`tiles.kiflet.et`) before wave 5; until then, only on the maps W0 allows |

---

## 13. Done

When Caddy sends every page here, the Go app serves no HTML, and
Kiflet/backend's phase 6 has deleted its templates. Then delete this
file's finished parts, as the backend's ROADMAP does with finished
sections.
