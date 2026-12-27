# Kiflet web: architecture

The Next.js app that serves everything Kiflet shows in a browser: the
public pages (landing, shipment tracking, delivery confirmation), signing
in and up, the company dashboard (`/app`) and the operator's pages
(`/platform`).

It holds no business rules and no database. Everything it shows and
changes goes through the backend's one API, `/api/v1`. The whole system,
including the backend's modules, RabbitMQ, Redis and deployment, is in
[Kiflet/backend `docs/architecture.md`](https://github.com/Kiflet/backend/blob/main/docs/architecture.md).
This document covers this repository's part: `docs/design.md` is what
people see and do, and `docs/migration.md` is the plan for building it
from the pages the Go app renders today. The backend comes first: its
plan, revised on 2026-11-19 after its audit (`docs/audit-2026-11-19.md`
there), decides the hosts, the paths, the API and its conventions,
cross-site requests, lists, the words for codes and the map tiles, and
this follows it. What this app needs beyond that plan is marked "asked
for" in section 18.

Contents:

1. [Where it sits](#1-where-it-sits)
2. [Stack](#2-stack)
3. [Routes](#3-routes)
4. [Rendering and data](#4-rendering-and-data)
5. [Changes: server actions](#5-changes-server-actions)
6. [Signing in, sessions and cross-site requests](#6-signing-in-sessions-and-cross-site-requests)
7. [The API client and its conventions](#7-the-api-client-and-its-conventions)
8. [Live updates](#8-live-updates)
9. [Maps](#9-maps)
10. [Languages and formatting](#10-languages-and-formatting)
11. [The design system and `@kiflet/tokens`](#11-the-design-system-and-kiflettokens)
12. [Security](#12-security)
13. [Performance](#13-performance)
14. [Observability](#14-observability)
15. [Testing](#15-testing)
16. [Build and deployment](#16-build-and-deployment)
17. [Repository layout](#17-repository-layout)
18. [What this needs from the backend](#18-what-this-needs-from-the-backend)

---

## 1. Where it sits

```mermaid
flowchart LR
  B["Browser<br/>dispatcher, admin, operator,<br/>customer on a phone"]
  C["Caddy<br/>app.kiflet.et and<br/>the public pages' host"]
  subgraph Web["Kiflet/web (this repository)"]
    NX["Next.js server<br/>2+ replicas"]
  end
  subgraph Backend["Kiflet/backend"]
    API["/api/v1/*"]
    WS["/ws (live)"]
    GO["pages not yet moved"]
  end
  T["/tiles/<br/>vector map tiles"]
  F[("files.kiflet.et<br/>Garage")]
  PKG[["@kiflet/api<br/>published by Kiflet/backend"]]

  B -- "moved pages, /_next/*" --> C --> NX
  B -- "/api/*" --> C --> API
  B -- "/ws" --> C --> WS
  B -- "every other path" --> C --> GO
  NX -- "server side, private network:<br/>/api/v1/* with the cookie,<br/>client address, traceparent" --> API
  B -- "/tiles/*" --> C --> T
  B -. "media, by short-lived links" .-> F
  PKG -. "types and client" .-> NX
```

- **Two hosts, each one origin** (the backend's architecture, sections 3
  and 10):
  - `app.kiflet.et`: the dashboard, the operator's pages, signing in and
    up, password resets;
  - the public pages' address, `track.kiflet.et` or `kiflet.et/track`
    (still to decide in the backend's plan; the short form matters in an
    SMS): tracking, finding shipments by phone, confirming a delivery; the
    landing page on `kiflet.et`.

  On each, Caddy sends `/api/*`, `/ws` and the paths not yet moved to the
  backend. The browser calls the API only on the page's own origin, so
  there is no CORS, and the backend's session cookie (`session`,
  host-only, set on `app.kiflet.et`) works for both apps. The browser also
  loads stored files from `files.kiflet.et`, by short-lived links; the map's
  tiles are on the page's own origin, at `/tiles/`. `api.kiflet.et` is the same API for
  companies' own systems; this app doesn't use it. Today everything is on
  one host; its addresses redirect to the new ones, so links already sent
  by SMS and e-mail keep working (`docs/migration.md`, section 1).
- **Server-side calls** go straight to the backend on the private network
  (`API_INTERNAL_URL`), not back through Caddy.
- **The contract** is `api/openapi/v1.yaml` in Kiflet/backend, the one
  specification for every client, published as the `@kiflet/api` package;
  this app pins a version. It calls the operations tagged `app` (the
  session only) and `public` (API keys too), never the `driver` ones. A
  breaking change shows up as a type error when the package is updated.

---

## 2. Stack

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router, the current major), React 19, server components | server rendering for small public pages and fast first views; server actions for forms |
| Language | TypeScript, `strict` | the API's types come generated |
| Packages | a pnpm workspace (`packages/tokens`); lockfile; `minimumReleaseAge`; `allowBuilds` | section 12 |
| Styling | Tailwind CSS v4, the tokens as `@theme` variables | the design is token-based already |
| Components | our own, on Radix primitives where the keyboard is hard (menus, dialogs), styled in `styles/*.css` | accessible menus and dialogs; the look has little in common with shadcn/ui's, so restyling it would be more code than writing them |
| Icons | lucide-react | the names today's pages use |
| Fonts | Barlow and Barlow Condensed (`next/font/local`); Noto Sans Ethiopic, subset, by `unicode-range` | the look (`docs/design.md`, section 16); no font CDN |
| Server data in the browser | TanStack Query, hydrated from the server's fetch | live invalidation (section 8) |
| URL state | nuqs | filters, tabs and pages in the URL, typed |
| Forms | server actions with `useActionState`; Zod only to parse `FormData` | the server validates; no second set of rules in TypeScript |
| Tables | TanStack Table (headless) | column choice, selection |
| Maps | MapLibre GL JS, loaded on demand | draws the platform's vector tiles in the day and night styles, the trails and gaps (section 9) |
| Languages | next-intl | English and Amharic |
| Dates and numbers | `Intl`, in the company's time zone; `lib/format` | no date library |
| Charts | drawn by server components, in HTML and CSS | no chart library in the browser |
| Tests | Vitest, Testing Library, Playwright, axe, Lighthouse CI | section 15 |
| Traces and errors | OpenTelemetry's trace SDK; the Sentry SDK, to Sentry or GlitchTip | section 14 |

Left out on purpose: React Hook Form (client-side validation rules would
drift from the server's), a chart library, a global client state store,
CSS-in-JS.

Installed so far: the framework, styling, Radix, the icons, the fonts,
next-intl, TanStack Query, MapLibre, OpenTelemetry, `@kiflet/api` and the test tools.
The rest (TanStack Table, nuqs, Zod, Sentry) come with the first page that
uses them. ESLint stays at 9 until its React rules run on 10,
and TypeScript at 6.0 until `eslint-config-next` reads a newer one.

---

## 3. Routes

```
app/
  (public)/                       public layout; no session needed
    page.tsx                      landing
    login/  signup/  signup/verify/  forgot/  reset/[token]/  reset/phone/
    verify-email/[token]/         the e-mailed link, a GET, as today
    track/  track/[number]/  track/phone/  track/mine/
    c/[token]/                    delivery confirmation
  app/                            /app: the shell; needs a staff session
    layout.tsx                    the shell, from GET /api/v1/me
    page.tsx                      overview
    shipments/  shipments/new/  shipments/import/
    shipments/[id]/  shipments/[id]/edit/  shipments/[id]/waybill/
    drivers/  drivers/new/  drivers/message/  drivers/[id]/  drivers/[id]/edit/
    vehicles/  vehicles/new/  vehicles/[id]/  vehicles/[id]/edit/
    alerts/  alerts/recipients/  reports/
    team/  team/new/  team/[id]/edit/
    settings/  settings/api/  settings/webhooks/  settings/webhooks/[id]/  settings/sms/
    audit/  billing/  billing/invoices/[id]/  billing/payments/[id]/
    help/  help/new/  help/[id]/  account/  account/password/
  platform/                       /platform: the operator's pages, in the same shell
    page.tsx  tenants/[id]/  billing/  invoices/[id]/  support/  support/[id]/  audit/  health/
  dev/                            the parts and pages with sample data: `pnpm dev`, or DEV_PAGES=1
  healthz/route.ts                the container's health check
  web-vitals/route.ts             Web Vitals from browsers (section 14)
proxy.ts                          (Next.js 16's name for middleware) CSP nonce and headers; to /login without a session cookie
```

- **The paths are today's,** except the operator's, which move from
  `/app/platform/` to `/platform/` (the backend's architecture, section
  10). The old addresses redirect
  (`next.config.ts`), and sign-in's `next` accepts both.
- **Which host serves what:** tracking (`/track/…`) and confirmation
  (`/c/…`) on the public pages' address, the landing page on `kiflet.et`,
  everything else on `app.kiflet.et`. Caddy maps each host to these routes, so the
  routes don't change with the choice of public address.
- **Links to pages still in the Go app** are plain ones, which the browser
  loads whole (`components/ui/to.tsx`). `lib/here.ts` lists this app's
  pages; the browser tests' stand-in for Caddy reads the same list.
- **Links the backend sends** keep resolving: `/track/{number}`,
  `/c/{token}`, `/reset/{token}`, `/verify-email/{token}`, `/app/billing`,
  `/app/billing/invoices/{id}`, `/app/billing/payments/{id}` (the payment
  providers' return address), `/app/alerts`, `/app/shipments/{id}`,
  `/app/drivers/{id}`, `/app/vehicles/{id}`, `/app/help/{id}`, and
  `/app/platform/support/{id}` (redirected to `/platform/support/{id}`).
  The backend builds them on the new hosts once they exist; links on the
  old host redirect.
- **`/app/live` and `/app/api/*`** belong to the Go app until it serves no
  pages (`docs/migration.md`, section 1).

---

## 4. Rendering and data

Three patterns, chosen per page in `docs/migration.md`'s inventory:

| Pattern | For | How |
|---|---|---|
| A. Rendered on the server | pages that don't change while open: forms, settings, reports, account, the public pages | a server component fetches with the person's cookie and renders HTML; after a change, the server action revalidates and redirects |
| B. Rendered on the server, then live | pages that change while open: the overview, the shipment list, a shipment, drivers, alerts | the server component prefetches into a TanStack Query cache and hands it over (`HydrationBoundary`); client components read the same keys with `useQuery`; live messages invalidate keys (section 8) |
| C. Positions | the maps | live position messages move markers in a small map store, without fetching |

Query keys, shared by the prefetch, the components and the live
invalidation:

| Key | What |
|---|---|
| `['me']` | the person, company, role, standing, unread count |
| `['overview', { board }]` | figures, needs attention, the board, activity |
| `['map', 'fleet']` | drivers' last positions and active loads |
| `['shipments', filters]` | a page of the list, with tab counts |
| `['shipment', id]` | a shipment's overview: also how far along it is, so it is asked for again as its driver moves |
| `['of-shipment', id, part]` | its timeline, trail, positions, documents or charges, whichever its open tab shows |
| `['drivers', filters]`, `['driver', id]` | |
| `['alerts', filters]`, `['alerts', 'unread']` | |
| `['billing']`, `['invoice', id]`, `['payment', id]` | |

- **Nothing is cached across people:** every server fetch with a session
  is `no-store`.
- **Fetches run in parallel;** slow parts sit behind `Suspense`, so the
  shell and the first content stream first.
- **The API's answers become pages:**

  | Answer | Here |
  |---|---|
  | 401 | to `/login?next=…` |
  | 403, `password_change_required` | to `/app/account/password` |
  | 403, for the operator, who has no company | to their own pages |
  | 403, otherwise | "You don't have access to this page" |
  | 404 | not found (another company's IDs look like nothing). A customer's page draws its own, with status 200: Next.js draws its not-found page only in the browser, which would be blank without JavaScript |
  | a refusal with `fields` | each message beside its field, all at once |
  | 412, `version_mismatch`, on an edit | the conflict view, from the current record the answer carries (`docs/design.md`, section 5) |
  | 429 | "Slow down", and how long to wait (`Retry-After`). Its status is 200: a Next.js page can't answer 429 |
  | 5xx | the error page, with the request ID (`request_id`, `X-Request-Id`) to quote |

---

## 5. Changes: server actions

- **Every change is a server action** calling the API. A refusal returns
  the field errors, the message and the submitted values (React clears an
  uncontrolled form after an action, so the values come back to refill
  it). Success revalidates what changed and redirects, or returns the
  toast's words.
- **Creates carry an `Idempotency-Key`,** made when the form renders, so a
  submit retried after a dropped connection books one shipment, not two:
  the backend answers a replay with its first response.
- **Edits carry `If-Match`** with the version the form was rendered from;
  a `412` `version_mismatch` brings the current record for the conflict
  view.
- **Straight from the browser** to `/api/v1` (same origin, with the
  cookie, which the backend's cross-origin check accepts; section 6), and
  not through this server:
  - uploads: shipment documents (up to 10 MB) and CSV imports, so large
    bodies don't pass through Next.js;
  - downloads: CSVs, the data export (a form posting to the API),
    documents and delivery media.
- **Releases and open pages.** A server action's ID belongs to a build.
  Every replica runs the same build with the same
  `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`; a page left open across a release
  that calls an action that no longer exists shows "Kiflet was updated.
  Reload the page." and keeps what was typed.
- **`app` operations change by expand and contract** (the backend's
  architecture, section 11): the new shape is added, this app moves to
  it, and the old one goes a release later. Neither app has to be
  released at the same moment as the other, and the previous image of
  this app keeps working for a release. In the backend's CI a breaking
  change to an `app` operation needs the `api-break` label, and one to a
  `public` operation fails.

---

## 6. Signing in, sessions and cross-site requests

```mermaid
sequenceDiagram
  participant B as Browser
  participant NX as Next.js
  participant API as backend /api/v1
  B->>NX: POST /login (server action: phone or e-mail, password, remember)
  NX->>API: POST /api/v1/session (X-Forwarded-For: the client's address)
  API-->>NX: 201, Set-Cookie: the session (HttpOnly)
  NX-->>B: the same Set-Cookie header, unchanged, and a redirect to next
  B->>NX: GET /app
  NX->>API: GET /api/v1/me (cookie forwarded)
  API-->>NX: person, company, role, navigation, standing, counts, time zone
  NX-->>B: the overview, rendered
```

- **The backend owns sessions:** tokens stored hashed in Postgres; a web
  session ends after 8 hours idle, or 30 days with "Remember me"; the
  backend notes activity on its side, at most once a minute, so no
  ordinary response needs to refresh the cookie (a server component
  couldn't set one).
- **The cookie passes through unchanged.** Sign-in, the end of sign-up,
  and password resets get a `Set-Cookie` from the backend; the server
  action copies it to its own response as it came (`lib/api/cookies.ts`),
  so the cookie's name and attributes are the backend's alone. Sign-out
  calls `DELETE /api/v1/session` and passes on the clearing header the
  same way.
- **A sign-up waiting for its code** is a cookie of the backend's too,
  `signup`, for `/signup` only: the server action on `/signup/verify`
  receives it and sends it on, as the page does to read
  `GET /api/v1/signup`. The `lookup` cookie of `/track/mine` works the
  same way under `/track`.
- **What a refusal means** is in its code: `wrong_app` (a driver: show the
  driver app's link), `account_locked`, `account_inactive`,
  `tenant_suspended`, and `password_change_required`: until someone has
  replaced the password they were given, they may only read
  `GET /api/v1/me`, choose their own and sign out.
- **`next`** must be a local path under `/app` or `/platform`, as the Go
  app's `safeNext` requires of `/app`.
- **Leaving for the dashboard** loads the page anew (`lib/leave.ts`): a
  redirect in a server action is followed inside this app, and the page may
  still be the Go app's. The action says where to go, and the form's component
  goes there; without JavaScript it is a redirect. An action that sets a
  cookie also has its page drawn again, by when the link or the code is used
  up: such a page gives `<Keep />`, which keeps the form until the browser
  has left.
- **On `app.kiflet.et` only:** sign-in, sign-up and the resets, whose
  answers set the cookie, are on the dashboard's host; the public pages
  need no session.
- **`proxy.ts`** only checks that a session cookie exists, to send
  people without one to sign-in quickly; the API decides whether it is
  valid.
- **Every server-side call** forwards the cookie, the client's address as
  Caddy gave it in `X-Forwarded-For` (never adding this server's own),
  `Accept-Language` and, with traces on, this server's own `traceparent`,
  and never the browser's `Origin` or `Sec-Fetch-*` headers (below).
  Without the address, every person
  would appear to come from this server, and the backend's per-address
  sign-in limit (30 a minute) would lock everyone out. The backend reads
  the header's last address (`TRUST_PROXY`), which is the one Caddy saw as
  long as this app adds nothing to it.
- **Cross-site requests: the backend's cross-origin check, and no CSRF
  tokens** (its architecture, section 12; decided on 2026-11-19, its
  audit's A2). Every request the session cookie authenticates goes through
  Go's `http.CrossOriginProtection`, which refuses a change whose
  `Sec-Fetch-Site` or `Origin` shows another site, and the cookie is
  `SameSite=Lax`, so other sites' forms don't carry it.
  - **The browser's own calls** (uploads, client components' changes) are
    same-origin, and pass.
  - **Server actions** are checked first by Next.js, which refuses one
    whose `Origin` doesn't match the host. Their calls to the API come
    from this server with neither header, as a server's requests do, and
    the check lets them through as requests from outside a browser.
    Forwarding the browser's `Origin` would get them refused, since the
    API's host on the private network isn't `app.kiflet.et`.
  - **A request with an `Authorization` header** is authenticated by it
    alone, never by the cookie; this app sends none.
- **The live socket** checks the origin and re-checks the session every
  30 s, as `/app/live` does today.

---

## 7. The API client and its conventions

- **`@kiflet/api`** provides the types (openapi-typescript) and a client
  (openapi-fetch), published to GitHub Packages with every change to the
  specification merged to the backend's `main` (its migration, phase 2,
  step 2). This app pins a version and moves to the next in the pull
  request whose code needs it. A change across the two repositories lands
  in the backend first.
- **`lib/api/server.ts`** (`server-only`): the base URL
  `API_INTERNAL_URL`, the forwarded headers of section 6, a 10 s timeout,
  one retry of a `GET` on a connection error.
- **`lib/api/answer.ts`** gives the data or the refusal; an API that can't
  be reached is a refusal too, so a form keeps what was typed.
  **`lib/api/refused.tsx`** turns a page's refusal into the pages of
  section 4.
- **`lib/api/browser.ts`:** same origin, `credentials: "same-origin"`, an
  `Idempotency-Key` on every create.
- **No hand-written types for API data.** A missing field is a change in
  Kiflet/backend first, then a new package version here.

The conventions every operation follows, all of them the backend's plan
(its architecture, section 11; its migration, phase 2, step 4), and what
this app does with each:

| Convention | Shape | Here |
|---|---|---|
| Errors | `{ "error": { "code", "message", "fields", "request_id" } }`: `code` stable, in lowercase snake case (`not_found`, `version_mismatch`, `plan_limit`); `message` in the reader's language; `fields` lists every invalid field at once (`{ "stops.1.phone": "message" }`) | each message beside its field; the request ID on the error page |
| What a person may do | `actions` on each record (`["assign", "cancel"]`), and a `disabled_reason` (a code and its words) on each option that can't be chosen | the buttons and choices shown, a disabled one with its reason; nothing worked out here |
| Codes and their words | `{ "code", "label" }`, the label in the reader's language and for the reader's audience (the office, or a customer) | shown as sent; no list of words here (section 10) |
| Who is signed in | `GET /api/v1/me`: the person, company, role, navigation, standing, counts, the company's time zone | the shell (section 3) |
| Lists | `?page=&per_page=` (at most 100) with `total`; a cursor (`?after=`) only for endless feeds: activity, the audit log, positions | numbered pages; **Older** on the feeds (`docs/design.md`, section 5) |
| IDs | UUIDs; a shipment also by its tracking number | |
| Times and money | RFC 3339 in UTC, the company's time zone in `me`; whole santim, as integers | `lib/format` (section 10) |
| Enums | open | a value this build doesn't know shows with its label, never as an error |
| Creating | `Idempotency-Key`, kept 24 hours: a replay gets the first response, and the same key with another body `422` `idempotency_key_reused` | made when the form renders (section 5) |
| Editing | the record's `version` as its `ETag`; `If-Match` checked when sent; a mismatch is `412` `version_mismatch` with the current record | the conflict view |
| Every answer | `X-Request-Id`; `429` with `Retry-After` when a limit is reached | the error pages (section 4) |

---

## 8. Live updates

`LiveUpdates` (`components/live`), in the `/app` layout, opens `wss://app.kiflet.et/ws`. The
backend serves the live socket at `/ws` as well as today's `/app/live`,
with the same checks, from W3 (its migration, phase 4), so Caddy can send
`/app/*` here and `/ws` there. It runs in the backend's `web` role until
the Go pages are gone, then in a `realtime` role of its own (its phase
5).

Messages are one JSON document per frame, `{ "type", "data" }`, from the
server only, described in `api/asyncapi/live.yaml`. A message names what
changed (a shipment, the alerts, a position) and its IDs, goes only to
the roles that may receive it, and carries nothing its reader couldn't
read anyway; positions come coalesced, every 5 s and up to twenty trucks
in a message (the backend's architecture, sections 8 and 15; its migration, phase 1,
step 10). This app treats each message as "fetch these keys again",
except positions, which move markers. Today's messages, and what this app
does with each (`live.yaml` fixes their final shapes):

| `type` | `data` | What this app does |
|---|---|---|
| `shipment` | `id`, `tracking_number`, `status`, `status_label`, `change` (created, edited, assigned, status_changed, note, pod_recorded, pod_held, customer_confirmed, conflict, …) | invalidates `['shipment', id]` and `['of-shipment', id]`; the lists, the drivers, the overview, the fleet map, the alerts and their count (a load that moves on resolves its alerts) after 1 s, once for a burst |
| `locations` | `drivers`: for each truck that moved, `driver_id`, `name`, `lat`, `lng`, `at`, `speed_kph`, `battery` | moves the markers in the map store, but for a position older than the one shown; the drivers' "last seen" and the shipments' progress, at most every 30 s. An open shipment's map draws the road on from the last position it fetched, and the fleet map is asked for again at most every 30 s too, for how far along each load is |
| `alert` | `id`, `type`, `label`, `severity`, `message`, `shipment_id` | invalidates the alerts, the unread count and the overview; a toast; a browser notification when critical and the tab is hidden |
| `payment`, `invoice` | `id`, `status` | invalidates the billing keys; sent to admins only |

- **A live part of a page** is drawn by the server first and kept by `useLive`
  (`lib/live/use-live.ts`), which also moves "4 min ago" on each minute. React
  changes only what differs, so focus, an open menu and an open dialog stay.
- **What is in use waits** (`useLive`'s `inUse`): while rows are ticked, their list
  isn't fetched again, and it catches up 5 s after none is.
- **Reconnecting:** backoff from 1 s to 30 s, with jitter. Each time it opens, the
  first included, every query on screen is fetched again, since the socket
  doesn't replay what was missed. The shell's indicator shows the state.
- **Without WebSockets** (a proxy that blocks them), after three failed
  attempts in a row the live queries poll every 30 s until the socket
  connects.
- **A session that ended** while a page is open is found by the next query,
  which leads to signing in, and back.
- **A hidden tab** keeps its socket (critical alerts need it); its queries
  refetch when it comes back after a minute or more.
- **Best effort:** whatever the socket did, a page is right after its next
  fetch.

---

## 9. Maps

One `Map` client component on MapLibre GL JS, loaded with `next/dynamic`
only where a map shows (`components/map`). Its worker is served from this
app's static files, so `worker-src 'self'` holds. The page scrolls past a map:
moving it takes two fingers, and zooming it Ctrl and the wheel.

| Map | Where | Draws |
|---|---|---|
| Fleet | overview | drivers at their last position (online, quiet, offline), a ring for loads late or with a problem, dashed lines from origin to destination; a driver's routes on selection |
| Shipment | a shipment's page | pickup; drop-off with its tolerance circle; the newest 2,000 positions, gaps over 20 minutes dashed with their length; the truck; where the delivery was recorded |
| Driver | a driver's page | the last position, moving live |
| Tracking | public tracking page | the rough position and the destination, no trail; loaded when scrolled into view, and only on a tap when the phone asks to save data |
| Pin picker | booking form | a dropped pin for the drop-off |

- **Tiles:** with `MAP_TILES=on`, the platform's own vector tiles, an extract of
  Ethiopia and the Djibouti corridor from OpenStreetMap, which Caddy serves at
  `/tiles/` on this app's address (the backend's `docs/deploy.md`, "The map"). They are
  drawn in our colours, by day and by night (`lib/map/style.ts`): the land, roads and
  names are quiet, so that the trucks stand out, and nothing on them is yellow. Names
  are in English, with a town's own under it, in the page's fonts: MapLibre draws the
  letters itself, so no font files are served for it. When the page turns to night the
  map does too, where it stands.
- **Until it is on:** pictures, the tiles the Go pages use (`MAP_TILE_URL` and
  `MAP_TILE_ATTRIBUTION`, the backend's settings, with the same defaults), dark by
  night through a CSS filter on the map's canvas. The default is OpenStreetMap's own
  servers, which are not for production apps.
- **Where trucks are now** comes from the live socket into a small store
  (`lib/live/positions.ts`), outside the queries: a position every few seconds
  moves a marker and fetches nothing.
- **Satellite** (AC-028.7): `MAP_SATELLITE_URL`, offered only when the
  backend sets a source whose licence covers this use (`docs/design.md`,
  section 20).
- **Without WebGL,** the map says so; the same information is in the lists
  beside it.

---

## 10. Languages and formatting

- **next-intl,** with `messages/en.json` and `messages/am.json`; a test
  checks they have the same keys.
- **Customer pages** are in both languages. The language is the first of
  `?lang=`, the `lang` cookie, the company's language, the browser's, and
  English, as today. The company's comes with the load or the delivery, so
  `lib/i18n/request.ts` asks for it, by the address `proxy.ts` passes on,
  and the page gets the same answer without a second call. The switch sets
  the `lang` cookie with today's name and lifetime (a year).
- **Words for codes** (statuses, reasons, moves, alert types, roles,
  invoice and payment states) come with the API's data as `{ "code",
  "label" }`, in the reader's language and for the reader's audience, from
  the backend's one catalogue in `internal/platform/text` (its migration,
  phase 1, step 9). This app keeps no list of them, and shows a code it
  doesn't know by its label (`docs/design.md`, section 15). The public
  pages' calls ask for the customer's language with `?lang=`; the
  dashboard's send `Accept-Language`.
- **The dashboard** is in English until the Amharic is reviewed (the
  backend's ROADMAP, "Toward the first paying customer", item 3; its
  first audit's W1). Then the words for codes come in Amharic from the
  same catalogue, and the dashboard's own words from `messages/am.json`.
- **Text messages and e-mails** stay in the backend; Settings previews them
  through the API.
- **`lib/format`:** dates and times in the company's time zone, relative
  times (rendered exact on the server and made relative in the browser),
  money from santim, distances, weights, phone numbers. If the review asks
  for the Ethiopian calendar, it is added here (`Intl`'s `ethiopic`
  calendar).

---

## 11. The design system and `@kiflet/tokens`

The look, by day and by night, is `docs/design.md`'s section 16.

- **`packages/tokens`,** in this repository's pnpm workspace, is
  `@kiflet/tokens`, for this app and the driver app. It isn't published
  yet: that waits for the driver app to use the package. Its one source is
  `tokens.json`: every colour with its value by day and by night and what
  it is for, the status badges, the corners and the fonts. `build.mjs`, a
  short script of our own (Style Dictionary would be a dependency for
  three small files), writes `dist/`, which is committed so that a change
  of colour shows in review:
  - `tokens.css`: CSS variables, with the `prefers-color-scheme` and
    `[data-theme]` blocks;
  - `theme.css`: Tailwind's `@theme`;
  - `index.js` and its types: a typed object for React Native;
  - later, the map's colours and its day and night styles for the
    platform's vector tiles (section 9).
- **Its tests** check that `dist/` is up to date, that every colour is
  set in both themes, and the contrast of every pair in use: 4.5:1 or more
  for text, 3:1 for the edges of controls.
- **`/dev/components`** shows every colour with its use, the type, and
  every component by day and by night.
- **Styles** are classes in `styles/components.css` and `styles/road.css`
  (Tailwind's `components` layer), so a utility on an element still wins.
  A component's markup carries one class, and its variants are props.

### Colours that carry meaning

| Token | Day | Night | Use |
|---|---|---|---|
| `green` | `#00663a` | `#4fc98a` | the main action, a moving load |
| `late` | `#ffcf33` | the same | a load is late, and nothing else |
| `bad` | `#c3231a` | `#ff7d6e` | something is wrong |
| `road` | `#29322c` | `#050807` | the road, and only the road |
| `plate` | `#00663a` | the same | a number plate and the road sign, which don't change at night |

The rest are in `tokens.json`; copy from there, never from here.

### Components

Built: the shell, the public pages' frame, buttons, fields, checks, status
badges, panels, figures, notes, tabs and segmented controls, tables (rows
that become cards on phones), dialogs, menus, banners, toasts, the live
indicator, the road and its parts, and
the route's sketch, which stands in for the map until there are tiles.

To come with the page that needs them first: the town picker, sorting, column choice
and selection in tables, skeletons, the map.

**View props.** A page component takes what it shows as props typed beside
it (`components/shipments/types.ts`), or the API's own once it has them. They describe the view, not the API:
when `@kiflet/api` has the page's operation, the route maps one to the
other or the props become its types, and nothing under `/dev` is ever
mistaken for the contract.

---

## 12. Security

- **CSP,** with a nonce per request, set in `proxy.ts` (built by
  `lib/security.ts`, which adds the hosts below as they come into use):

  ```
  default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic';
  style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:
  https://files.kiflet.et; font-src 'self';
  connect-src 'self' wss://app.kiflet.et <a satellite source, if any>;
  worker-src 'self'; frame-ancestors 'none'; base-uri 'self';
  object-src 'none'; form-action 'self'
  ```

  As strict for scripts as the Go app's `script-src 'self'`. A nonce
  makes every page rendered per request, which these pages are anyway.
  Paying an invoice ends at the provider's page, but no form is sent there: the
  action answers with the address, and the browser goes to it. MapLibre fetches its
  tiles, so their host is in `connect-src`: this app's own with `MAP_TILES=on`, and
  until then that of the tiles in use (section 9).
- **Cross-site requests:** the backend's cross-origin check, with no
  tokens (section 6).
- **Other headers as today:** HSTS, `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options:
  DENY`, `Permissions-Policy` allowing only geolocation (the pin picker's
  "use my location").
- **No secrets in the browser:** only `NEXT_PUBLIC_*` reach it, and none
  is a secret; server modules import `server-only`.
- **No HTML from data:** `dangerouslySetInnerHTML` is refused by lint.
- **Files** go to the backend, which checks their type and size and stores
  them; media come back from the backend, or a short-lived link to
  storage, with the backend's sandboxing headers.
- **Supply chain:** pnpm with a frozen lockfile; `minimumReleaseAge` (a new
  version waits a week); install scripts only for listed packages
  (`allowBuilds`); Dependabot; `pnpm audit` in CI.
- **Limits** stay in the backend; this app forwards the client's address
  (section 6).

---

## 13. Performance

| Page | Budget, on a mid-range Android phone over a slow 3G profile |
|---|---|
| Tracking, confirmation | 150 KB of JavaScript (gzipped) at most, React and Next.js's runtime being about 137 KB of it; the main content within 2.5 s; everything works without JavaScript |
| Sign-in, sign-up | 150 KB |
| Dashboard pages | 300 KB on first load, the map's code (about 250 KB) loaded only where a map shows; the first view within 3 s (AC-027.6) |

- **A page's server time** is the slowest of its API calls, made in
  parallel, plus rendering; the shell streams first.
- **Why 150 KB:** the plan said 130, taking the runtime for 100 KB; Next.js
  16.5's is 137. What the pages add is about 10. None of it holds up what a
  customer came for: on a slow 3G profile (400 kbit/s, 400 ms) with a
  processor slowed four times, the tracking page's main content shows after
  2.1 s, and its scripts arrive after it (measured 2026-12-26).
- **Checked in CI:** the public pages' JavaScript, by a browser test. To
  come: Lighthouse CI on the public pages, a JavaScript limit
  per route on the rest.
- **The fallback** if the public pages can't meet their budget with React:
  route handlers that return plain HTML for tracking and confirmation,
  with a small script for the map. Wave 1 decides (`docs/migration.md`).

---

## 14. Observability

- **Traces:** OpenTelemetry's trace SDK (`instrumentation.ts`,
  `lib/tracing/`), with `OTEL_EXPORTER_OTLP_ENDPOINT` set and off without
  it. A request's trace has Next.js's own spans, one for each API call
  (`lib/tracing/call.ts`), and, as the call carries a `traceparent`, what
  the backend did for it: its queries, its messages and its workers. They go
  to the backend's collector (its `docs/deploy.md`, "Traces"), which decides
  what is kept, and Grafana shows them.
  - **A span says what kind of work it was, never whose.** Next.js puts the
    address asked for in its spans, with a tracking number or a reset link
    in it, so each is written anew on its way out (`lib/tracing/said.ts`)
    with the method, the route's pattern, the status and whether it failed.
    Whatever else it held stays here, an error's words included.
  - Next.js's own span for a `fetch` is off, for the address in its name.
  - The checks that this server is well and its own files aren't traced.
- **Logs:** JSON to stdout, with the request ID, without personal data;
  collected into Loki with the backend's.
- **Browser errors:** the Sentry SDK, sending to Sentry or to GlitchTip
  (decided with the driver app in W0). Neither is in the backend's
  monitoring, so GlitchTip would be a new service in its `deployments/`.
  Names, phone numbers, e-mails and
  addresses removed before sending; source maps uploaded at build, never
  served.
- **Web Vitals** from a sample of browsers to `POST /web-vitals`, recorded
  as metrics by route pattern.
- **No third-party analytics.**
- **Metric labels** are route patterns and other short fixed lists, never
  a company, person or shipment.

---

## 15. Testing

| Kind | Tool | What |
|---|---|---|
| Unit | Vitest, Testing Library | components; `lib/format`; the error mapping; passing on `Set-Cookie` (against the backend's real header); the live hold; the en/am keys |
| Tokens | Vitest in `packages/tokens` | contrast in both themes; every token defined in both |
| End to end | Playwright | each page's steps from the backend's `docs/E2E_TEST_GUIDE.md`, for each role that can open it; read-only standing; a person moving between a Go page and a page here (one session, links both ways, signing out from either) |
| Accessibility | axe in Playwright | no serious violations on any page |
| Visual | Playwright screenshots | the shell, the overview and a shipment's page in both themes and at phone width |
| Performance | Lighthouse CI, per-route JavaScript limits | section 13 |

Until a page has its API, Playwright opens the production build with its
sample pages (`DEV_PAGES=1`): every page by day and night, at computer and
phone width, with no error in the browser, no sideways scrolling and
nothing from axe; then the headers, the language, the error pages, the
keyboard in a dialog and what works without JavaScript. A second server
without the setting checks that production has no `/dev`.

From wave 1, Playwright also runs against a published backend image
(`ghcr.io/kiflet/backend` at a pinned tag, with `ghcr.io/kiflet/sandbox`
for the providers), started by the compose file the backend publishes for
the clients' tests, with the demo data (`tests/backend`, `pnpm
test:backend`). A small server in front of both does
Caddy's part.
That is this side of the contract test: the backend validates every
response its own API tests receive against the specification, and these
tests see what the pages do with them.

---

## 16. Build and deployment

- `next build` with `output: "standalone"`, in Node 24's slim Debian image run
  as a non-root user (`ghcr.io/kiflet/web`), built by CI on every push to
  `main` and tagged with the commit.
- **Settings,** each added with the code that reads it. Today
  `API_INTERNAL_URL` (the backend on the private network, without
  `/api/v1`), `MAP_TILES`, and without it `MAP_TILE_URL` and `MAP_TILE_ATTRIBUTION`
  (section 9; the address's host goes into the CSP) and `DEV_PAGES` (never in production). To come: `APP_URL` and
  `PUBLIC_PAGES_URL` (the two hosts); `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (a secret, the same for
  every replica); a satellite source, if any (section 9);
  `OTEL_EXPORTER_OTLP_ENDPOINT`; the Sentry DSN;
  `NEXT_PUBLIC_DEV_PAYMENTS`.
- **Deployed** by Kiflet/backend's `deployments/` compose files: two or more
  replicas behind Caddy, restarted one at a time; one image per release, so
  every replica serves the same assets and server actions; a health check
  on `GET /healthz`, called only by the container runtime.
- **Caddy** sends `/_next/*` and every page here once `WEB_PAGES` is on
  (`docs/migration.md`, section 1).
- **Caching:** `/_next/static/*` for a year (the names carry a hash);
  pages `no-store`.

---

## 17. Repository layout

```
app/                    routes (section 3)
components/
  ui/                   buttons, fields, tables, tabs, dialogs, menus, status badges
  road/                 the road, trucks, signs, number plates, the route's sketch
  shell/                the top bar and the phone's tabs, the public pages' frame, banners
  map/                  the MapLibre map, its layers and store
  live/                 LiveUpdates and its indicator
  shipments/ drivers/ vehicles/ alerts/ billing/ …   feature components
lib/
  api/                  server.ts, answer.ts, refused.tsx, cookies.ts, customer.ts, browser.ts, gate.ts
  frame.ts              what the shell shows a person, from GET /api/v1/me
  here.ts               the pages that are this app's; every other is the Go app's
  live/                 the live socket, and what each message invalidates
  format/               dates, money, distances, weights, phone numbers
  i18n/                 next-intl, the public pages' choice of language
  query/                query keys, prefetch and hand-over (wave 3)
messages/               en.json, am.json
packages/
  tokens/               @kiflet/tokens: source, build, contrast test; later the map styles
styles/                 components.css, road.css: the components' classes
scripts/                start.mjs: serves the build as the container does
tests/                  Playwright; tests/backend: on a real backend
docs/                   architecture.md, design.md, migration.md
proxy.ts                CSP, headers, the language in the address
```

---

## 18. What this needs from the backend

### In the backend's plan

What this app relies on, where the backend's `docs/migration.md` and
`docs/architecture.md` have it, and when this app needs it.

| Change in Kiflet/backend | Where in its plan | Needed by (`docs/migration.md`) |
|---|---|---|
| Images published to `ghcr.io/kiflet/backend` and `ghcr.io/kiflet/sandbox`, and a compose file that starts a given tag with the demo data, for the clients' CI | phase 0, step 4 (audit G2) | W1 |
| `app.kiflet.et`, the public pages' address, and `files.kiflet.et`; links already sent redirecting | phase 0, step 3; "Still to decide", 3 | W1: the Go app served on them before any page moves |
| One catalogue of the words for codes, for the office, customers and drivers, in English and Amharic | phase 1, step 9 (audit D8) | wave 1 |
| A `version` on every record people edit, and `idempotency_keys` | phase 1, steps 7 and 8 (audit D7) | wave 2, the first forms |
| Live messages only to the roles that may receive them | phase 1, step 10 (audit P1) | W3 |
| `api/openapi/v1.yaml`, each operation tagged `app`, `public` or `driver`; `@kiflet/api` published with every change merged to `main`; oasdiff in CI | phase 2, steps 1 and 2 (audit A1) | W1 for the package, wave 1 for its operations |
| The conventions of section 7: errors, `{ code, label }`, `actions` and `disabled_reason`, numbered pages, `Idempotency-Key`, `ETag` and `If-Match`, `X-Request-Id`, `429` | phase 2, step 4; architecture, section 11 | wave 1 |
| The cross-origin check on every request the cookie authenticates, in place of today's exemption for all of `/api/` | phase 2, step 5 (audit A2) | wave 1 |
| Each wave's operations, a wave ahead (the page inventory) | phase 4, its table | each wave |
| `POST` and `DELETE /api/v1/session` (the cookie both apps read); sign-up, resets and e-mail confirmation; `GET /api/v1/me`; the socket at `/ws` beside `/app/live`, with `api/asyncapi/live.yaml` | phase 4, "W3 and 2" | W3 and wave 2 |
| Caddy moving the pages with one switch, `WEB_PAGES`; one session for both apps; a Go page deleted a week after it moves, once its flows are tested through the API | phase 4, steps 1 to 3; section 8 | each wave |
| Map tiles at `/tiles/` (done), drawn in the day and night styles here | phase 5, step 6 | wave 5 |
| An OpenTelemetry collector on the monitoring server | phase 5, step 7 | traces, optional until then |

### Asked for, not yet in the backend's plan

| Change in Kiflet/backend | Why | Needed by |
|---|---|---|
| A satellite source whose licence covers this use, or none (AC-028.7) | the shipment map's satellite view; today's default imagery (`MAP_SATELLITE_URL`) | wave 5 |
| GlitchTip as a service in `deployments/`, if W0 chooses it over Sentry's | browser error reports (section 14) | W1, optional until then |
