# AGENTS.md

## Project

Kiflet web: the Next.js app for Kiflet, offline-first shipment tracking and
proof of delivery for Ethiopian trucking companies. It serves the company
dashboard (`/app`), the operator's pages (`/platform`) and the public pages
(tracking, confirmation, sign-in, sign-up).

- `docs/design.md`: what each page shows and does, for each role, the
  patterns they share, the words for each audience, and where a page
  changes from today's
- `docs/architecture.md`: how this app is built
- `docs/migration.md`: the plan for moving each page here from the Go app
- `CHANGELOG.md`: what changed in each release
- The rest of the system is in [Kiflet/backend](https://github.com/Kiflet/backend):
  its `docs/architecture.md` (the whole platform), `docs/migration.md` (all
  phases), `docs/E2E_TEST_GUIDE.md` (every flow, the parity checklist) and
  `docs/functional_requirements.md` (FR numbers referenced in code).

## State

The app builds, with its security headers, the new look
(`docs/design.md`, section 16), its components, and the first pages drawn
with sample data under `/dev`. Wave 1's pages (`/track`, `/c/[token]`) and
wave 2's (`/login`, `/signup`, `/forgot`, `/reset`, `/verify-email`) show the
API's data. The dashboard's frame is built (`app/app/layout.tsx`: the menus of
each role, banners, live updates, signing out), with the first of
its pages (`/app`, `/app/account`, `/app/help`, `/app/audit`, `/app/reports`,
`/app/team`, `/app/vehicles`, `/app/drivers`, `/app/alerts`, `/app/settings` and `/app/billing` with all under them, and `/app/shipments` with all under it), the operator's pages under `/platform`, and the front page (`/`). Every page is built here now, but the two that play a payment provider in development, which stay in the backend. A page that moves is added to `lib/here.ts`. Nothing is served to anyone yet. Until a page has moved here
(`docs/migration.md`, the page inventory), the Go app in Kiflet/backend is
what users see, and it is the reference for how the page must behave, except where
`docs/design.md` (section 19) says otherwise. The Go pages have been
frozen since 2026-11-19: fixes, and only what the pilot needs. A new feature is
an operation of the backend's API, shown here once its page has moved.
The backend goes first (its `docs/migration.md`): it builds the
operations of each wave a wave ahead of this repository.

## Working on it

```bash
pnpm install
pnpm dev                     # http://localhost:3000/dev: every page with sample data
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test
pnpm build && pnpm test:e2e  # the browser tests, on the production build
pnpm test:backend            # the pages on a running backend (README.md)
pnpm tokens                  # after a change to packages/tokens/tokens.json
```

- `app/` holds the routes; what they show is in `components/`, a folder for
  each part of the product. `components/ui` and `components/road` know
  nothing about shipments.
- A page component takes what it shows as props and fetches nothing, so
  `/dev` can show it with sample data (`app/dev/samples.tsx`) and the real
  route with the API's. Its props' types describe the view, not the API.
- A route calls the API through `answer(api().GET(…))` (`lib/api`), returns
  `refused(refusal)` when it says no, and maps the data to the page's props
  in a `view.ts` beside it. A form's action returns what was typed and what
  is wrong, for `useActionState`, so it works without JavaScript.
- A new page gets a `/dev` page and a line in `tests/pages.spec.ts`, which
  checks it by day and night, at both widths, with axe. A page on the API
  gets its flow in `tests/backend` too, on the backend's demo company.
- The road is only for where a load is; yellow is only for late. Colours,
  corners and fonts come from `@kiflet/tokens`, never as values in a
  component.
- Next.js 16 differs from what you may remember: its guides are in
  `node_modules/next/dist/docs`.

## Rules

- **No business rules here.** Roles, statuses and their transitions, plan
  limits and alert conditions live in the backend. Show the buttons the
  API's `actions` allow; never work them out in TypeScript.
- **The API contract is `@kiflet/api`**, generated from Kiflet/backend's
  `api/openapi/v1.yaml`, the one API (`/api/v1`) for every client; this
  app calls its `app` and `public` operations. Don't hand-write types for
  API data. A missing field is a change in the backend first, with a new
  version of the package.
- **Server components by default;** client components only for the map,
  live updates, interactive tables, dialogs and menus.
- **Same origin.** The browser calls `/api/*` and `/ws` on this app's host;
  Caddy routes them to the backend. The session is the backend's
  `HttpOnly` cookie, guarded by its cross-origin check, with no CSRF
  tokens; never put a token in JavaScript.
- **CSP with nonces,** no inline scripts without one, no
  `dangerouslySetInnerHTML`.
- **What a customer reads is in English and Amharic** (`messages/en.json`,
  `messages/am.json`, same keys; a test checks). The dashboard is English
  until the Amharic has been reviewed (the backend's ROADMAP). Words for
  codes (statuses, reasons, alert types) come with the API's data as
  `{ code, label }`, in the reader's language; don't keep a list of them
  here.
- **The look** (day and night) is number plates, road signs and the road:
  tokens in `packages/tokens` (`@kiflet/tokens`, for this app and the
  driver app); lucide icons; Barlow, Barlow Condensed and Noto Sans
  Ethiopic, self-hosted. The backend's Go pages have the same colours and
  lettering, copied by hand into their `app.css`: a changed token changes
  there too, until the last page has moved.
- **Metrics and traces** never carry a company, user or shipment ID as a
  label. Next.js puts the address in its spans, so a span leaves only
  through `lib/tracing/said.ts`, which writes it anew from what is safe.
- Commits and pull requests carry no AI co-author or "Generated with"
  lines.
- Every change gets a line in `CHANGELOG.md`.
