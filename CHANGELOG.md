# Changelog

What changed in each release, newest first.

## Unreleased

### Added

- **Traces** (`docs/architecture.md`, section 14): with `OTEL_EXPORTER_OTLP_ENDPOINT`
  set, a page's request can be followed from this server through the API to its queries,
  in Kiflet/backend's Grafana. A span has the route's pattern, never the address: no
  tracking number, no link's secret, no error's words.
- **The platform's own map** (`docs/architecture.md`, section 9): with `MAP_TILES=on`,
  every map is drawn from `/tiles/` on this app's address, in our colours by day and by
  night, with a town's name in English and its own. Nothing is asked of OpenStreetMap's
  servers any more. `@kiflet/tokens` has four colours for it.
- **The front page** (wave 9), the last of the pages: what Kiflet does, the plans as the
  API has them, a way to follow a shipment by its number or by phone, and the way in, or
  to the dashboard for someone signed in. It opens without the prices when the API can't
  be reached. Its words wait for the product owner's review. Not served yet.
- Kiflet's support address stands on an invoice, as it does on the Go app's.
- **The operator's pages** (wave 8), at `/platform`; links to `/app/platform` lead
  there. Every company with its plan, how it stands with paying and what it does; a
  company's own page, to give its trial more days, agree Enterprise terms, keep it out
  for a while or delete it. The money that comes in, is owed and has to be sent back;
  an invoice, to record a transfer for it or cancel it. The questions companies ask,
  with how many wait beside the menu, asked for each minute. The audit log of all of
  them, by company, action, day and internet address. The system's health, asked for
  every fifteen seconds, with what needs someone said first. Not served yet.
- **Billing** (wave 7), the last of the wave: the plan, until when it is paid for and
  what changes after that; how much of it is used; what is to pay; the plans, by the
  month or by the year, with what each would do; and every invoice, printed on one
  sheet. An invoice is paid at the provider's page or from a phone, and its page and
  the payment's change as the money arrives. Not served yet.
- **Settings** (wave 7), in tabs, the audit log among them. The company's details, and
  everything Kiflet holds for it in one file. The texts to customers, each shown as it
  is sent, in English or Amharic, with what it costs. API keys, shown once when they are
  made. Webhooks, each with what it was sent and how that was answered, a test, and its
  secret, which is asked for only when someone wants to see it. Every text sent and
  received. Not served yet.
- **Alerts** (wave 7): what needs someone, with the driver and the customer a tap away,
  resolved with a note on what was done; those resolved today beside them; filters by
  kind and by how bad it is. The list changes while it is open, and whoever looks at it
  has seen what is new. Admins say when the company is told, within the API's limits,
  and choose who also gets a copy by email or SMS; someone who changes a rule that
  another just changed sees both. Not served yet.
- **The overview** (wave 6): how things stand in five figures, what needs someone with
  the next thing to do about it, a board of loads, what just happened, and who is free
  for a load. Where the loads are is shown in two ways, and the browser remembers which:
  as roads, a lane for each route with its trucks as far along as they are, those with
  trouble first; or on a map, on which the trucks move, with filters by load, driver and
  region. A truck chosen there says what it carries, and its roads stand out. A new
  company sees what to set up first. Not served yet.
- **Importing shipments and the waybill** (wave 5), the last of the shipments' pages. A
  spreadsheet is checked row by row: those to correct come first, each with what is
  wrong in which column, and nothing is booked until every row is right. The waybill is
  one sheet of A4 in English and Amharic, dark on white whatever the theme. Not served
  yet.
- **A shipment's page** (wave 5). The truck stands on a road between the stages, by how
  far along the load is; the map draws the road driven, dashed where the phone had no
  signal and for how long, the circle in which a delivery counts, and the truck as it
  moves. From the page the office assigns, reassigns and takes a driver off, says where
  a load stands when its driver can't, cancels with a reason, reopens, and decides on a
  delivery that came in after the load had changed. Its tabs hold everything that
  happened with the messages and notes, the documents, and the charges. All of it
  follows what happens while it is open. Someone who assigns a shipment that another has
  just changed is told first. Not served yet.
- **Booking a shipment** (wave 5), booking an earlier one again, and editing one. A
  summary beside the form follows it: the route with its distance and time from the
  API, when it arrives, and how full the truck will be. The drop-off can have a pin
  on a map, also with the keyboard, which goes when another town is chosen. Leaving
  with something filled in is asked about first, and someone who edits what another
  changed meanwhile sees both. Not served yet.
- **The list of shipments** (wave 5): tabs with counts, a search that marks what
  matches, every filter in a dialog, views saved under a name, columns to sort by
  and to hide, and the list as a CSV file. Several that wait for a driver are given
  to one together, and what can't be says why. The list changes while it is open,
  but not under someone who is ticking rows. Needs `@kiflet/api` 1.0.24. Not served
  yet.
- **Drivers** (wave 4): the list by what they are doing, with a search, the licences
  running out and a reminder by SMS; a driver with their figures, licence, recent
  shipments and what their phone last said of itself; adding and editing one, giving
  them a new PIN, deactivating and reactivating them, and removing a former driver's
  details; and a message to everyone on the road. The list and a driver's page change
  while they are open, and the page has a map on which the truck moves. Not served
  yet.
- **Vehicles** (wave 4): the list by what they are doing, with a search and the
  papers running out; a vehicle with its papers, usual drivers and recent
  shipments; adding and editing one. Number plates written `3-A12345 AA` are drawn
  as plates. Not served yet.
- **The team** (wave 4): members, who waits to join and who left, with a search;
  inviting someone and editing them, giving them a new password, deactivating and
  reactivating them, and removing a former member's details, each asked first. A
  password is shown once, with **Copy**. Someone who edits what another changed
  meanwhile sees both before saving. On a phone, each row of a list is a card.
  Not served yet.
- **Reports** (wave 3): the presets and filters, six figures, the deliveries as a
  chart with what each bar covers and the same as a table, the drivers, routes,
  customers and cancellations, each with its CSV, and printing, by day whatever is
  on the screen. Not served yet.
- **The audit log** (wave 3): who did what, to whom, what changed and from where,
  50 at a time. Not served yet.
- **Help** (wave 3): the answers by topic with a search that opens those that
  match, the company's questions to Kiflet with asking, replying and closing, and
  how to reach us. A question sent twice is asked once. Not served yet.
- **Your account** (wave 3): changing one's name, email and phone; which alerts
  come by email; notifications of critical alerts from the browser while the tab
  is in the background; and the browsers one is signed in with, each with
  **Sign out**. Not served yet.
- **The dashboard's frame** (W3): the bar with each role's pages, search and
  **New shipment**, the tabs on a phone, the person's menu with the colours
  (the system's, day or night), and the banners for the company's standing and
  an email to confirm. The alert count and the banners stay current while a
  page is open, a warning or critical alert is said in a message, and the page
  says when updates have stopped. Signing out works from here and from the Go
  app, and `/app/account/password` changes a password, or holds someone who
  was given one until they choose their own. Not served yet.
- **Signing in and up on real data** (wave 2): signing in, with the page they
  came for next; a company's sign-up with its code by text; a new password by a
  link in an email or a code by text; and confirming an email address. The
  session is the backend's cookie, so it is the Go app's too: signing in here
  opens its dashboard. All of it works without JavaScript too. Not served yet.
- **What every form shares** (`components/ui/form.tsx`, `lib/form.ts`): what is
  wrong beside its field, a list of it above the form, the keyboard in the
  first field to correct, what was typed kept but passwords, and a button that
  says what it is doing.
- **The first pages on real data** (wave 1): tracking a shipment, finding
  one's shipments by phone, and confirming a delivery or saying what is wrong
  with it, in English and Amharic, without JavaScript too; and the pages for a
  number or a link nobody knows, too many requests and a failure, with the
  number to quote. The map is a sketch of the route for now. No one is served
  by them yet.
- **The API client** (`lib/api`) on `@kiflet/api`, which needs a GitHub token
  to install (README.md), and browser tests on a real backend with its demo
  company (`pnpm test:backend`), in CI on the backend's published images.
- **The docs say what the API of waves 1 to 4 settled:** the `locations`
  message, the `signup` and `lookup` cookies, the codes of a refused
  sign-in, that tracking doesn't say what the load is, and the operations
  of the drivers, vehicles and team pages.
- **The app** (milestone W1, but for its deployment): Next.js 16 with
  strict TypeScript, a pnpm workspace, a content security policy with a
  nonce for each request and the Go app's other headers, English and
  Amharic with the language in the address, the cookie or the browser,
  `/healthz`, the container, CI and Dependabot.
- **A new look** (W2), in place of Desk and Night: number plates, road
  signs and the road itself, by day and by night. `@kiflet/tokens` with a
  test of every contrast, the components at `/dev/components`, and the
  first pages with sample data under `/dev`: the overview, shipments, a
  shipment, booking, drivers, alerts, tracking, confirming a delivery,
  signing in, the landing page and the error pages. All 120 screens are on
  a design canvas (`docs/design.md`, section 21). The Go pages have the
  same colours and lettering until each has moved.
- **The plan.** `docs/architecture.md` (the Next.js app: routes,
  rendering, sessions, the API client, live updates, maps, languages, the
  Desk and Night design tokens, security, performance, testing,
  deployment) and `docs/migration.md` (how each of the Go app's pages
  moves here, in waves, with the API each needs and the checks before it
  moves). Kiflet/backend's `docs/architecture.md` and `docs/migration.md`
  cover the whole platform.
- **The design.** `docs/design.md`: who uses each page, the shell and the
  patterns every page shares (lists, forms, conflicts, confirmations,
  live updates, read-only standing), each page's content and states for
  each role, the public pages, one status in the words of three
  audiences, the look, phones, keyboard and accessibility, the changes
  from today's pages and the open questions.

### Changed

- **The public pages' limit is 150 KB of JavaScript,** checked by a test. The
  130 of the plan took React and Next.js's part for 100 KB; it is 137.
- **The docs name the API's operations as they were built,** for every page.
- **The design:** one bar at the top in place of the sidebar, tabs at the
  bottom on phones, and the road on the overview, a shipment and the
  customer's page (`docs/design.md`, sections 4, 6, 16 and 19).
- **The plan, in line with the backend's revised plan of 2026-11-19**
  (backend first, after its audit). One API, `/api/v1`, specified in
  `api/openapi/v1.yaml`, with its conventions: errors with the request ID,
  codes with their words, `actions` and `disabled_reason`, numbered pages
  with a cursor only for endless feeds, idempotency keys and versions.
  The backend's cross-origin check and no CSRF tokens; the words for
  codes from the API alone; the operator's pages under `/platform`; the
  dashboard and the public pages on their own hosts; the platform's map
  tiles at `tiles.kiflet.et`, due before wave 5. The waves follow the
  backend's phase 4, a wave behind it, each moved in one pull request to
  its Caddyfile; the Go pages frozen since 2026-11-19; Playwright running
  against the backend's published images.
- **The plan, revised against the Go app and the requirements.**
  `docs/architecture.md`: the socket, the operator's paths, the session
  cookie and the error shape as the backend has them; CSRF without
  tokens, with the backend's exemption narrowed; the backend's
  `Set-Cookie` passed through and the client's address forwarded; three
  ways a page gets its data; words for codes from the API; the shared
  `@kiflet/tokens` package; the platform's own map tiles; budgets and
  release skew. `docs/migration.md`: milestones W0 to W3 before and
  beside the waves, gates for performance and sessions, Caddy keeping
  the Go routes Go pages still call, and a page inventory checked
  against `server.go`, with each page's pattern and endpoints.

### Fixed

- A message ("The offer is withdrawn.") no longer keeps anyone from the buttons near it
  for the seconds it shows: a click beside it reaches the page, and every page of the
  dashboard scrolls far enough to bring its last buttons out from under it. What was
  just done takes the place of what was done before it, instead of piling up; warnings
  and refusals stay.
- A page of the dashboard asks for its data again once its live socket opens: what
  changed after it was drawn and before that was missed, for longer the slower the
  connection.
- A form that is sent back keeps what was chosen in a list, as it does what was
  typed.
