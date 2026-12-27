# Kiflet web: design

What each person sees and does in the browser, page by page, and the
rules behind it. `docs/architecture.md` is how it is built;
`docs/migration.md` is how each page moves here from the Go app.

The Go app's pages (`internal/web/templates` in Kiflet/backend) are the
reference for behaviour. This design keeps what they do and changes it
only where section 19 says so. Requirement numbers (FR-…, AC-…) are those
of the backend's `docs/functional_requirements.md`, its Appendix D
departures are D1–D32, and "the walkthrough" is its
`docs/E2E_TEST_GUIDE.md`.

Contents:

1. [Who uses it](#1-who-uses-it)
2. [Principles](#2-principles)
3. [The map of the app](#3-the-map-of-the-app)
4. [The shell](#4-the-shell)
5. [Patterns](#5-patterns)
6. [Overview](#6-overview)
7. [Shipments](#7-shipments)
8. [A shipment](#8-a-shipment)
9. [Drivers and vehicles](#9-drivers-and-vehicles)
10. [Alerts](#10-alerts)
11. [Reports](#11-reports)
12. [Company pages](#12-company-pages)
13. [Operator pages](#13-operator-pages)
14. [Public pages](#14-public-pages)
15. [Words](#15-words)
16. [The look](#16-the-look)
17. [Phones and small screens](#17-phones-and-small-screens)
18. [Accessibility and keyboard](#18-accessibility-and-keyboard)
19. [Changes from today's pages](#19-changes-from-todays-pages)
20. [Open questions](#20-open-questions)
21. [The design canvas](#21-the-design-canvas)

---

## 1. Who uses it

| Who | Where and how | What they need most |
|---|---|---|
| Dispatcher | at a desk in the company's office, the dashboard open all day beside a phone; sometimes Chrome on an Android phone | where every load is, what needs attention now, booking and assigning fast |
| Fleet manager | the same, and managing drivers and vehicles | who is free, drivers' and trucks' papers |
| Company admin | often the owner; less often, sometimes from a phone | billing, the team, settings, reports |
| Kiflet's operator | Kiflet's staff | companies, billing, support, the system's health |
| Customer and receiver | a phone, from a link in an SMS, on a slow or shared connection | whether it is coming, when, and confirming it arrived |

- **The companies** run fleets of 6 to 20 trucks most often, up to 50
  drivers on a plan, so tens to a few hundred active loads.
- **The office** today runs on phone calls and paper. The product's goal is
  to halve the calls to drivers, so the dashboard must answer "where is
  it?" and "what's wrong?" before anyone picks up the phone.
- **Office connections** are good in Addis Ababa, but power cuts and drops
  happen: the dashboard must recover by itself and say when it is behind.
- **Customers** read Amharic or English, on cheap Android phones, often on
  a carrier address shared with a whole town. Data is expensive.

---

## 2. Principles

1. **What needs attention comes first:** the overview, Needs attention,
   the bell, the tabs with counts.
2. **Live, without disruption.** Changes appear within seconds (the
   walkthrough, section 8), never under the cursor: a field being typed
   in, an open menu or selected rows wait.
3. **The server decides** what a person may do (`actions`), why something
   is not allowed (`disabled_reason`), and the words for its codes, in the
   reader's language. This app shows what it is given and works out no
   rule (section 15).
4. **Every state is designed:** loading, empty, error, read-only, stale,
   disconnected.
5. **Dense but calm.** Dispatchers read hundreds of rows a day: tables,
   tabular numbers, few colours, and colour only with meaning.
6. **Every page has a stable URL** that includes its filters and tab, so
   back, reload and sharing work, and links sent by SMS and email keep
   working.
7. **Customers' pages are light** and work on any phone, in the reader's
   language, without JavaScript for what matters.
8. **Same as the Go pages** unless section 19 says otherwise.

---

## 3. The map of the app

The navigation by role, as `navSections(role)` builds it today. The new
shell gets it from `GET /api/v1/me`.

| Section | Pages | Who sees it |
|---|---|---|
| Dispatch | Overview, Shipments, Drivers, Vehicles, Alerts (count), Reports | dispatcher, fleet manager, admin |
| Company | Team, Billing, Settings | admin |
| (no heading) | Help | company staff |
| Operator | Companies, Billing, Support (waiting count), Audit log, System health | Kiflet's operator only |
| User menu | Account, Password, Theme, Public tracking, Sign out | everyone |

What each role can do, as the backend enforces it today (summarised from
the routes in `internal/web/server.go`; the API's `actions` carry it):

| | Dispatcher | Fleet manager | Admin | Operator |
|---|---|---|---|---|
| Shipments: all pages and actions, imports, exports | yes | yes | yes | no |
| Drivers and vehicles: view; message drivers | yes | yes | yes | no |
| Drivers and vehicles: add, edit, deactivate, reset a PIN, reminders | no | yes | yes | no |
| Remove a person's details | no | no | yes | no |
| Alerts: view, resolve | yes | yes | yes | no |
| Alert rules and who gets them | no (shown, disabled) | no (shown, disabled) | yes | no |
| Reports, Help | yes | yes | yes | no |
| Team, Settings, API keys, webhooks, SMS log, audit log, data export, Billing | no | no | yes | no |
| Account, password, sessions | yes | yes | yes | yes (no alert e-mails) |
| Companies, operator billing, support inbox, platform audit, health | no | no | no | yes |

The operator opening a company page is sent to Companies; a person signed
in with a temporary password sees only the password page until they
change it.

---

## 4. The shell

```
┌───────────────────────────────────────────────────────────────────────┐
│ [ቅ] Kiflet  Overview  Shipments  Drivers  Vehicles  Alerts 3  Reports │ 64 px,
│             Company               [/ Find]  [+ New shipment]  (DB)    │ green
├───────────────────────────────────────────────────────────────────────┤
│ ⚠ Your trial ends in 3 days.                         [Choose a plan]  │ banner
├───────────────────────────────────────────────────────────────────────┤
│                                                                       │
│  the page, up to its full width                                       │
│                                                                       │
└───────────────────────────────────────────────────────────────────────┘
```

- **One bar at the top,** 64 px, green in both themes: Kiflet, the
  navigation of section 3 with the alert count, the search box (`/`
  focuses it; Enter searches shipments, as today), **New shipment**, and
  the person's menu. There is no sidebar: the tables get its 256 px. The
  company's pages (Team, Billing, Settings) are behind **Company**.
- **The way back** is a link above the title of a page inside a section,
  in place of breadcrumbs.
- **Alerts** carries this person's unread count (D13); there is no bell
  beside it.
- **The live indicator** (section 5) is at the bottom left, only while
  updates don't arrive.
- **Banners,** under the top bar, at most two, the most urgent first:
  - the account's standing: trial, trial ended, invoice due, past due,
    read-only, ended, each with its one action (choose a plan, pay,
    resume renewal);
  - e-mail not confirmed, with **Send the link again**;
  - mock text messages, e-mail or payments (development and staging only).

  An invoice that is only due, and what is simulated, are said on the
  overview alone; the standing isn't repeated on Billing.
- **The person's menu:** who and where they are, their account, changing the
  password, Help, public tracking, the driver app, the colours, and signing
  out.
- **Toasts** for the results of actions, bottom right, read out by screen
  readers.
- **A temporary password** hides the navigation and shows only the
  password form (no way around it, as today).
- **Theme:** the system's, or day or night chosen in the person's menu and
  kept in this browser.
- **Phones (under 900 px):** the bar keeps Kiflet and the person; the
  navigation moves to a bar at the bottom, under the thumb: Overview,
  Shipments, Alerts, Drivers and More.

---

## 5. Patterns

Each page is built from these, so that a dispatcher learns them once.

### List pages

```
┌───────────────────────────────────────────────────────────────────────┐
│ Shipments  312                                     [ Book shipment ]  │
│ [Unassigned 4] [Active 38] [Needs attention 3] [Delivered] [Cancelled]│
│ [Search…                    ] [Filters] [Save this view] [Columns]    │
│ (Driver: Abebe Girma ✕) (Priority: Urgent ✕)  Clear them all          │
├───────────────────────────────────────────────────────────────────────┤
│ ☐ SHIPMENT ▾        ROUTE           CUSTOMER    DRIVER   STATUS   DUE │
│ ☐ ET-…-7K3M  ▲      Addis → Adama   <name>      <name>   ● In     16:00│
│                                                           transit      │
│ …                                                                     │
├───────────────────────────────────────────────────────────────────────┤
│ 26–50 of 312                           ‹ Previous   1 2 3 …   Next ›  │
└───────────────────────────────────────────────────────────────────────┘
```

- **Header:** the title, the total, the main action.
- **Tabs with counts** for the views the API defines; search; the filters in a
  dialog, with those that are on above the list, each with a way to stop it;
  saved views as chips (each person's own).
- **The URL holds everything** (`?tab=&q=&driver=&from=&to=&sort=&page=`).
- **Tables:** a sticky header; columns sort where the API sorts; a row
  opens on click; a ⋯ menu for the rest; checkboxes only where a bulk
  action exists; references, plates and numbers in Barlow Condensed with
  tabular figures; the status as a badge with its word.
- **Pages of 25,** numbered, with the total, as today (the API's lists
  are numbered pages with `total`).
- **Endless feeds** (the activity, the audit logs, a shipment's
  positions) end with **Older** instead of page numbers, since the API
  pages them by cursor.
- **Under 600 px,** each row becomes a card with its three or four most
  useful fields.
- **Empty:** why it is empty (nothing yet, or nothing matches the filters)
  and the one action that helps (**Book a shipment**, **Clear filters**).
- **Loading:** skeleton rows when moving between pages in the app; the
  first view arrives rendered.
- **CSV** follows the filters, where today's page has it.

### Detail pages

- **Header:** a title that says what it is (for a shipment, the route),
  its identifiers with a copy button, the status badge and flags, then the
  actions: the main one, the others in **More**, destructive ones last.
- **Tabs** for large objects, with the tab in the URL.
- **Two columns** from 1100 px (main and side), one below.
- **Live parts** update in place, with a short highlight of what changed.

### Forms

- One column, labels above fields, help under them.
- **Errors** under the field, with an icon, linked to it for screen
  readers; with more than one, a list at the top that links to each.
- **"Required"** written, not only an asterisk.
- **The submit button** says what is happening ("Saving…") and can't be
  pressed twice.
- **The server validates.** This app checks only what the browser can
  (a number is a number) for quick feedback.
- **Nothing typed is lost** when the server refuses: the form comes back
  as it was, with the errors.
- **Long forms** (booking, settings) ask before leaving with unsaved
  changes.
- **Edits conflict safely:** if someone else changed the record meanwhile,
  the save is refused with "Changed by <person> at 14:05. Review the
  changes." and the form shows the new values beside the ones typed.

### Confirmations

- **Hard-to-undo actions** open a dialog that names the object and the
  consequence: "Cancel ET-20261119-7K3M? The customer gets a text. You can
  reopen it later." The confirm button repeats the verb ("Cancel
  shipment"). A reason, when the API asks for one, is chosen in the
  dialog.
- **Deleting a company or a webhook** asks for its name to be typed, as
  today.
- **Small, reversible actions** (resolving an alert) need no dialog; a
  toast says what happened. The next one takes its place, so they never
  pile up over the page's buttons; alerts and refusals stay beside it.

### Disabled choices

A choice the API refuses comes with its reason, and the page shows the
reason beside it: a driver who can't take more ("3 active loads, the
limit is 3"), whose licence ran out ("Licence ran out on 2 Nov"), a plan
too small for the company's drivers. The reasons come from the API with
their words (`disabled_reason`, a code and its label) and their figures
from the data; this app never works them out.

### Feedback

| Kind | Looks like | Used for |
|---|---|---|
| Toast | bottom right (bottom on phones), 5 s, read out politely | the result of an action: "Driver assigned" |
| Field error | under the field | a value refused |
| Section message | inside the card that failed | "Couldn't load the activity. **Try again**" |
| Banner | under the top bar | the account's standing, e-mail not confirmed |
| Dialog | over the page | confirmations |
| Browser notification | the system's | critical alerts while Kiflet is in a background tab (FR-033) |

### Live updates

- **Within seconds,** as the walkthrough expects.
- **What is in use waits:** while a part of the page has a focused field,
  an open menu or dialog, or selected rows, its update waits, and comes
  5 s after it is free (today's rule in `static/app.js`).
- **What changed is highlighted** for 2 s (not with reduced motion).
- **The live indicator** says nothing while updates arrive. After a drop:
  **Reconnecting…**; after three failed tries, **Not live: checking every
  30 seconds** with **Reload**. On reconnecting, every part on screen is
  fetched again, since messages missed meanwhile are not replayed.
- **New alerts:** the count beside Alerts; a toast for warnings and critical
  ones; a browser notification for critical ones when the tab is hidden,
  if the person turned them on in Account (never asked on first visit).

### Read-only standing

When the trial has ended or an invoice is overdue (D32), the banner says
why and what to do. Actions the API leaves out are not shown; a page left
open from before that posts one gets the API's refusal as a toast with the
same explanation. Viewing, exporting and paying keep working.

---

## 6. Overview

`/app`, the dispatcher's home (FR-027).

```
┌───────────────────────────────────────────────────────┐
│ 14 loads on the road, 3 need you                      │
│ Thursday 24 December, 14:20             [Import a list]│
├──────────┬──────────┬──────────┬──────────┬───────────┤
│ 14       │ 17 of 20 │ 3        │ 4        │ 9         │
│ on the   │ drivers  │ late or  │ waiting  │ delivered │
│ road     │ on duty  │ trouble  │ driver   │ today     │
├──────────┴──────────┴──────────┴──┬───────┴───────────┤
│ THE ROAD              [Road][Map] │ NEEDS YOU         │
│ Addis Ababa ═▭═══▭═══▭═ Djibouti  │ Breakdown, Awash  │
│ Addis Ababa ══▭═══▬════ Mekelle   │ [Call Samuel]     │
│ …                                 │ …                 │
├───────────────────────────────────┴───────────────────┤
│ LOADS [Active][On the road][Need you][Waiting]…       │
│ …                                                     │
├───────────────────────────────────┬───────────────────┤
│ JUST NOW                          │ FREE FOR A LOAD   │
└───────────────────────────────────┴───────────────────┘
```

- **Five figures** (AC-027.1), each a link to the list it counts: active;
  drivers on duty out of all; late or with a problem; waiting for a
  driver; delivered today.
- **Getting set up** (AC-048.5) for a new company, from the API: add a
  vehicle, add a driver, book the first shipment. Gone once done.
- **The road:** a lane for each route with loads on it, both ways, its
  trucks where they were last heard from, each a link to its load. The roads
  with trouble come first, then the busiest: six, and a button for the rest.
  The map is its other view; the browser remembers which was open.
- **Free for a load:** drivers on duty with nothing to carry, and where
  they are.
- **The map** (FR-028): drivers at their last position, online, quiet or
  offline, each with an edge of its own and a legend in words; a ring and a
  badge for a truck carrying a load that is late (yellow) or has a problem
  (red); filters by status, driver and region, with a count; a driver's card
  with their loads, their routes and the road driven highlighted; dashed lines from origin to destination; map or satellite
  (AC-028.7, section 20); centred on the company's region (AC-028.8).
- **Needs attention** (AC-027.4): open alerts and loads needing action,
  newest first, each with its next action.
- **The board:** active, needs attention, waiting, delivered, as compact
  rows.
- **Recent activity:** the last 20 events (AC-027.3).
- **Live:** the figures, needs attention, the board, the activity and the
  map's positions.
- Below 1100 px the columns stack: figures, needs attention, map, board,
  activity.

---

## 7. Shipments

### The list

`/app/shipments` (FR-029, FR-009).

- **Tabs with counts:** All, Unassigned, Active, Needs attention, Delivered,
  Cancelled.
- **Search** by tracking number or its last four characters, customer name,
  any customer phone format, driver name (AC-009.1), with the matches
  highlighted (AC-009.5).
- **Filters:** driver, status, priority, origin, destination, booked
  between (AC-009.2), combined (AC-009.4); saved views (AC-009.6).
- **Columns:** shipment (tracking number, priority), route, customer (and
  receiver), driver (red when carrying a load and silent for 30 minutes:
  "synced 2 hours ago", AC-029.6), status and reason, progress along the
  route, due (on time or late). Columns can be hidden; the browser
  remembers (AC-029.7). Headers sort, where the API sorts.
- **Row menu:** open, the customer's view, call the customer, print the
  waybill.
- **Bulk assignment** on Unassigned (FR-007): select, choose a driver
  (the list shows each driver's active loads and, disabled, those who
  can't take more, with why), **Assign**. The result names any shipment
  refused and why (AC-007.3).
- **CSV** with the filters (AC-029.8).
- **Live:** rows and counts update; a new shipment appears, highlighted,
  when the list is sorted newest first. While shipments are ticked the list
  stays as it is.

### Booking

`/app/shipments/new`; editing at `/app/shipments/{id}/edit` (FR-006,
FR-011).

```
┌──────────────────────────────────────────┬──────────────────────────┐
│ Book a shipment                          │ SUMMARY                  │
│ CUSTOMER                                 │ Addis Ababa → Adama      │
│ [Name *        ] [Phone *       ]        │ 99 km by road · 2 h 10   │
│ ☐ Someone else receives it               │ Arrives Thu 16:10        │
│ ROUTE                                    │ (from 14 past trips)     │
│ [From: town ▾  ] [Address       ]        │ Truck ███████░░ 78% full │
│ [To:   town ▾  ] [Address       ]        │ The customer gets a text │
│ [ Pin the drop-off on a map ]            │ with the tracking link.  │
│ TIMES                                    │                          │
│ [Pickup  ] [Due by (estimated)]          │                          │
│ CARGO                                    │                          │
│ [What   ] [Weight kg] [Pieces: 152 bales]│                          │
│ [Value ETB] [Instructions            ]   │                          │
│ DRIVER AND TRUCK (optional)              │                          │
│ [Driver ▾ ] [Vehicle ▾]                  │                          │
│ PRIORITY  (Normal)(High)(Urgent)         │                          │
│                          [ Book shipment ]│                          │
└──────────────────────────────────────────┴──────────────────────────┘
```

- **Customer:** name and phone required (AC-006.1); **Someone else
  receives it** adds the receiver's name and phone (D5).
- **Route:** towns found by any of their names ("Nazret" finds Adama,
  AC-006.6), addresses, and an optional pin for the drop-off, which
  narrows the delivery check from 15 km (the town) to 500 m.
- **Times:** planned pickup; due by, estimated when left empty.
- **Cargo:** description, weight in kg, pieces as written with a number
  ("152 bales", AC-006.3), value in ETB, instructions.
- **Driver and vehicle,** optional (AC-006.4): the driver's list shows
  active loads and, disabled, those who can't take more, with why; the
  vehicle follows the driver's usual one; the capacity is checked.
- **Priority:** normal, high, urgent.
- **The summary** follows the form: distance by road, time on the road,
  arrival, whether it comes from past trips, how full the truck will be,
  and what the customer will receive.
- **Book again** (`?copy=`) fills everything but the dates.
- **Editing:** what can't change after delivery is disabled with the
  reason (AC-011.2); a new destination warns that the driver will be told
  (AC-011.4).
- Phones: the summary moves above the button.

### Import

`/app/shipments/import` (AC-013.1): the template, then the file (up to 200
rows). A preview lists the rows to correct first, each with what is wrong in
which column, then those that are fine;
nothing is booked until every row is clean; **Book 48 shipments** books
them all.

---

## 8. A shipment

`/app/shipments/{id}` (FR-010, FR-030).

```
┌─────────────────────────────────────────────────┬─────────────────────┐
│ Addis Ababa → Adama                             │ DRIVER AND TRUCK    │
│ ET-20261119-7K3M ⧉  ● In transit   On time  ▲   │ <name>  [Call]      │
│                [Message driver] [Edit] [More ▾] │ 3-A12345 AA         │
├─────────────────────────────────────────────────┤ battery 64% · 2 min │
│ [Overview] [Activity] [Documents] [Charges]     │ [Reassign]          │
├─────────────────────────────────────────────────┤ CUSTOMER            │
│ 42 km left · 1 h 05 on the road · near Mojo     │ <name> [Call][Text] │
│ Booked ─ Assigned ─ Left ─●─ Arrived ─ Delivered│ RECEIVER            │
│ ┌─────────────────────────────────────────────┐ │ <name> [Call]       │
│ │ map: pickup, trail (gaps dashed), truck,    │ │ Tracking link ⧉     │
│ │ drop-off with its circle                    │ │ THE LOAD            │
│ └─────────────────────────────────────────────┘ │ <cargo> · 9,000 kg  │
│ PROOF OF DELIVERY (when delivered)              │ 152 bales           │
│ CUSTOMER'S CONFIRMATION                         │ ! Instructions      │
└─────────────────────────────────────────────────┴─────────────────────┘
```

- **The road:** under the route's sign, a truck on a road with the five stages:
  at its own, and between leaving and arriving as far along as the load is; yellow
  when it is late, red with a problem.
- **Header:** the route as the title, the tracking number with copy, the
  status with its reason, on time or late, priority. Actions from
  `actions`: assign (when waiting), message the driver, edit; under
  **More**: the customer's view, print the waybill, book again, copy the
  tracking link, reopen, cancel (with the reasons the API offers,
  including those for loads on the road, D6).
- **Banners:** a delivery held for review (AC-040.5), with **Accept** and
  **Dismiss**; a shipment whose details were removed after the retention
  period (D20), saying what was removed.
- **The office's status bar:** the moves the API allows the office, such
  as **Mark delayed**, and **Confirm delivered** without proof, which is
  recorded and flagged (AC-030.5).
- **The trip** (the tab that opens): distance left, speed, last seen near a town and
  when; the stages with their times, in the header on every tab; the map (pickup, drop-off with its
  tolerance circle, the newest 2,000 positions with gaps dashed and their
  length written, the truck, where the delivery was recorded); the proof
  of delivery (who, when, signature, photos, "Location verified" or the
  distance and the driver's reason, notes, AC-022.4); the customer's
  confirmation or problem report.
- **Activity:** the timeline (statuses, notes, messages, assignments,
  edits with before and after, deliveries, the customer's answer) and the
  note form: to the driver or the office only, also by SMS, with quick
  messages (AC-030.6, FR-035). **Location history:** the newest 200
  positions with time, coordinates, accuracy, speed and battery, and the
  whole route as CSV (AC-030.7, D10).
- **Documents:** PDF, JPEG or PNG up to 10 MB, with a kind (waybill,
  customs, invoice, other); view, download, delete.
- **Charges:** lines in ETB, a discount as a negative amount, the total.
- **Side:** the driver and truck (call, battery, when the phone was last
  heard from, "Phone offline"), assign, reassign or unassign; the
  customer and receiver (call, text) and the tracking link; the load.
- **Live:** every part above, and the truck moving on the map.

---

## 9. Drivers and vehicles

### Drivers

`/app/drivers` (FR-031).

- **Header:** counts and the plan's driver places ("12 of 50").
- **Message drivers** for everyone; **Add driver** for fleet managers and
  admins.
- **Licences running out** within 30 days, each with **Send a reminder**
  (fleet managers and admins).
- **Tabs:** all, on a trip, available, off duty, inactive, with counts;
  search.
- **Columns:** driver and phone; on a trip, available or off duty (worked
  out from activity, D9); the current shipment or **Give a trip**; the
  vehicle; last seen (when, near which town, battery, location off); the
  licence's expiry.
- **Live:** the rows.

### A driver

`/app/drivers/{id}`.

- **Actions** (fleet managers and admins): edit, reset the PIN (the new
  one shown once), deactivate (not while they carry loads) or reactivate,
  and for admins, once inactive, remove their details (D22).
- **Figures:** active now, delivered today and this month, on time over 30
  days.
- **A map** of the last position, moving live.
- **Recent shipments,** linking to the list filtered to them.
- **Papers:** the licence, with the reminder.
- **The driver's app:** which app (the PWA or the new one), its version,
  last sync, battery, storage, and once the new app reports them, its
  permissions and whether it is recording: the device block of each
  sync, which the backend stores per device from the driver app's M6
  (Kiflet/mobile's `docs/architecture.md`, section 13), so the office can
  see why a trail has gaps.
- **The last 30 days:** deliveries, on time, problems.

**Adding or editing a driver:** name, phone (one account per number across
companies, and the error says why: audit W7), usual vehicle, licence
expiry. Once added, the PIN is shown once, with how the driver gets the
app and **Add another driver**.

**Message drivers** (`/app/drivers/message`, AC-035.4): the text (500
characters) with quick messages, the recipients with whether each will
also get it by SMS, and what was sent before.

### Vehicles

- **The list:** on the road, booked, available, out of service, and papers
  due; columns plate, vehicle, capacity, status, usual driver, insurance,
  inspection (ቦሎ).
- **A vehicle:** recent shipments, papers, usual drivers.
- **Adding or editing:** plate, type, capacity in kg, insurance expiry,
  inspection due, in service. There is no delete; a vehicle goes out of
  service.

---

## 10. Alerts

`/app/alerts` (FR-033).

- **Tabs:** open, resolved today, all, with counts; filters by type and
  severity; 30 a page.
- **Each alert:** its icon and severity, what happened, the shipment,
  driver or vehicle it is about, when; actions: call the driver, text the
  customer (for alerts about a customer), open the shipment, **Resolve**
  with an optional note (300 characters).
- **Seen:** opening the page marks this person's alerts as seen; each
  person has their own count (D13).
- **Resolved today,** in a side panel.
- **When we alert you** (D16): problems; late after N minutes; offline
  after N minutes; a long stop after N minutes; off the route after N km;
  each can be turned off. Admins change them; others see them disabled,
  with "Only admins can change these".
- **Who gets them:** the list; admins choose who gets e-mails and texts
  (all, problems only, none) (D14, D17).
- **Live:** the list; toasts and browser notifications (section 5).

---

## 11. Reports

`/app/reports` (FR-034).

- **Filters:** a period (this week, this month, last month, the last 90
  days, or from and to), driver, grouping by day, week or month, origin
  and destination (towns by any name).
- **Six figures,** a chart with a table view and its CSV, and the tables:
  drivers, routes, cancellations, top customers, each with a CSV that
  follows the filters.
- **Print / PDF** prints the page in light colours (there is no PDF from
  the server).
- **Charts** are drawn on the server, with tooltips, and each has a table that
  a screen reader or keyboard can use. The deliveries on time are green, the
  others grey: yellow says that a load is late now, and here some had no due
  time.

---

## 12. Company pages

**Team** (admins, `/app/team`): members with their role and last activity;
people waiting to join, with **Resend** and **Cancel**; former staff,
folded. Invite (name, phone, e-mail, role); edit (an admin changes roles;
nobody changes their own; one active admin always remains); issue a
temporary password (shown once); remove a former member's details. "What
each role can do" comes from the API.

**Settings** (admins, `/app/settings`), with tabs for its parts:

| Tab | What |
|---|---|
| Company | name, TIN, contact phone and e-mail, the main region; the plan; **Download all data** (a ZIP, recorded in the audit log, D21) |
| Messages | which texts customers get (six switches, AC-037.3); their language, with a live preview of each text and how many SMS parts it costs; texting drivers when assigned; the load limit per driver (1–50); an alert on each delivery |
| API keys | make a key (shown once, with copy), the keys with their prefix, when made and last used, revoke; the base URL and a link to the API's description |
| Webhooks | addresses with their events and last delivery, paused and failing marked; add (HTTPS, public addresses only); an address's page: send a test, pause, resume, the deliveries with details and resend, edit, the secret (reveal, copy, roll), remove after typing to confirm |
| SMS log | every text sent and received, phone numbers masked, codes hidden, 50 a page; the SMS codes drivers use |
| Audit log | who did what and when, with before and after, from which address; 50 at a time, with **Older** |

**Billing** (admins, `/app/billing`):

- **The standing** with its action: resume renewal, pay, choose a plan.
- **Use:** figures for the month, and the allowances (drivers, texts) as
  meters that warn at 80% (AC-045.3), in words and in black: yellow is only for
  what is late.
- **To pay,** and every invoice.
- **Plans:** monthly or yearly; a plan too small for the company's active
  drivers is disabled with the reason; Enterprise is asked for through
  Help.
- **Stop renewing,** asked first in a dialog that says what happens (D31).
- **How to pay** and what goes on the invoice (company, TIN, e-mail).
- **An invoice** (`/app/billing/invoices/{id}`) prints on one page. Paying
  needs a confirmed e-mail; if it isn't, the button to confirm it is
  there instead. The ways to pay offered by the API; the bank transfer
  details; the payments made.
- **A payment** (`/app/billing/payments/{id}`, where the payment provider
  sends the person back): waiting (checked again every 5 s), paid, failed
  or refunded, and the way back.

**Help** (`/app/help`): answers by topic, with search; the company's
questions to Kiflet, with ask, reply and close (writing again reopens);
how to reach support.

**Account** (`/app/account`): name, e-mail (confirmed or not) and phone;
the password; which alerts come by e-mail (D14) and browser notifications;
the browsers and phones signed in ("Chrome on Android", place, last
active), each with **Sign out**, and **Sign out everywhere else**
(AC-003.3).

---

## 13. Operator pages

Under `/platform/` (the backend's architecture, section 10; today's
`/app/platform/` addresses redirect there), for Kiflet's operator only
(FR-049).

- **Companies:** each with its plan, standing, drivers and last activity,
  searchable. **A company:** its figures, plan, invoices and questions;
  extend the trial (7, 14 or 30 days); offer Enterprise terms; suspend
  (which signs its people out at once) or reactivate; delete, after
  typing the company's name.
- **Billing:** monthly recurring revenue, collected, unpaid, overdue;
  refunds to send, each marked when done; unpaid invoices and recent
  payments. **An invoice** is the company's page with the operator's side:
  **Mark paid** with the bank's reference, **Cancel invoice** with a
  reason.
- **Support:** questions waiting first, then answered and closed; a
  question's thread, reply, close.
- **Audit log:** filters by company, action, address and dates.
- **System health:** the database's response time and schema version,
  each job's last run ("Not running" after three missed), the event
  outbox, the text and e-mail queues, live connections, free disk.

---

## 14. Public pages

### Tracking

`/track/{number}` on the public pages' address (`track.kiflet.et` or
`kiflet.et/track`, still to decide in the backend's plan), the most
visited page, opened from an SMS on a phone (FR-036). Links already sent
keep working.

```
┌──────────────────────────────┐
│ <carrier>      English|አማርኛ │
│ ET-20261119-7K3M             │
│ ● In transit · On time       │
│ Arrives Thu 21 Nov, 16:10    │
│ 42 km to go · near Mojo,     │
│ 10 minutes ago               │
├──────────────────────────────┤
│ ✓ Booked        Tue 08:10    │
│ ✓ Preparing     Tue 09:30    │
│ ● In transit    Wed 06:05    │
│ ○ Arrived                    │
│ ○ Delivered                  │
├──────────────────────────────┤
│ [ map, loaded after the page ]│
├──────────────────────────────┤
│ UPDATES …                    │
│ [ Call <carrier> ]           │
│ Track another [        ] [→] │
└──────────────────────────────┘
```

- **At the top:** the carrier, the status in words with on time or late,
  the expected arrival, the distance left by road, a rough position
  ("45 km from Adama") and when.
- **The stages** with their times; the towns on the route; what happens on
  arrival; **Call** the company; **Track another**.
- **The map** shows the rough position and the destination, never a
  trail. It loads after the page, when it scrolls into view, and only on
  a tap when the phone asks to save data.
- **Privacy:** no phone number but the company's, no driver's name, the
  position rounded (as today).
- **Language:** English or Amharic, switched at the top and remembered on
  the tracking and confirmation pages.
- **Without JavaScript,** everything but the map works.
- **A number not found** gets the same plain answer and the search box.

### Track by phone

`/track/phone`, then `/track/mine` (AC-036.2): the phone number, then the
6-digit code sent by SMS, then the list of shipments to that phone. The
answer is the same whether or not the number has shipments (audit S5).

### Confirming a delivery

`/c/{token}` (FR-038): who received it and when, the signature and
photos; **Yes, I received it** in one tap, or **Report a problem** with a
note (500 characters); a thank-you; a link to the tracking page.

### Signing in and signing up

- **Sign in** (`/login`): phone or e-mail, password, **Remember me** (30
  days), **Forgot your password?** A driver is told to use the driver app,
  with its link. Wrong details get one answer, whatever was wrong; five
  failures lock the account for 15 minutes, and the page says until when.
  On `app.kiflet.et`, with the rest of the dashboard. If the backend adds
  two-factor codes for staff (its architecture, section 12), a code step
  follows the password.
- **Sign up** (`/signup`, FR-048): company, city, name, e-mail, phone,
  password (8 characters at least) and the plan (trial, or paying from the
  start); then the 6-digit SMS code, with **Send it again** and **Change
  your details**; then the dashboard with its setup steps, or the first
  invoice.
- **Forgot and reset:** by an e-mailed link (once, within the hour) or an
  SMS code; resetting signs out every other session.
- **Confirming an e-mail:** the link in the e-mail (`/verify-email/…`)
  keeps working as it is.

### Landing and errors

- **Landing** (`/`): what Kiflet does, the plans as the API lists them,
  sign up, track a shipment. Its redesign is separate (wave 9).
- **Errors** in plain words with a way on: not found; "You don't have
  access to this page"; "This is a company page" (for the operator); "Too
  many requests, slow down" (429); something failed, with the request's
  reference to quote to support.

---

## 15. Words

### Languages

- **Customer pages** are in English and Amharic from their first release,
  as today. The language comes from, in order: `?lang=`, the `lang`
  cookie, the company's language, the browser's, English.
- **The dashboard** is in English until the Amharic has been reviewed by a
  native speaker (the backend's ROADMAP, "Toward the first paying
  customer", item 3; audit W1); then each person chooses.
- **The Amharic** was written without a native speaker; that note travels
  with the words until the review.

### Words for codes

Statuses, reasons, moves, alert types, roles, invoice and payment states
and the like reach this app with their words: each code comes as
`{ "code", "label" }`, the label in the reader's language and for the
reader's audience (the office on the dashboard, the customer on the
public pages), from the backend's one catalogue in
`internal/platform/text` (its migration, phase 1, step 9).

- This app keeps no list of them, so a code added in the backend reads
  right here without a release of this app.
- A code this build doesn't know shows by its label like any other; only
  what depends on the code itself, such as a badge's colour, falls back to
  the neutral look.
- The texts customers get use the same catalogue, so a page and a text
  never disagree, and one Amharic review covers the office's, the
  customers' and the drivers' words.

### One status, three audiences

The same code reads differently to the office, the customer and the
driver, on purpose:

| Code | Office | Customer (English / Amharic) | Driver (English / Amharic) |
|---|---|---|---|
| `pending` | Pending | Booked / ተመዝግቧል | (not shown) |
| `assigned` | Assigned | Preparing / በዝግጅት ላይ | Assigned / ተመድቧል |
| `in_transit` | In transit | In transit / በጉዞ ላይ | In transit / በጉዞ ላይ |
| `delayed` | Delayed | Delayed / ዘግይቷል | Delayed / ዘግይቷል |
| `issue` | Issue | Delayed / ዘግይቷል | Problem / ችግር አለ |
| `arrived` | Arrived | Arrived / መድረሻ ደርሷል | Arrived / መድረሻ ደርሷል |
| `delivered` | Delivered | Delivered / ተረክቧል | Delivered / ተረክቧል |
| `cancelled` | Cancelled | Cancelled / ተሰርዟል | Cancelled / ተሰርዟል |

All three come from the backend's catalogue (today the office's are its
`StatusLabel` and the driver's Amharic the PWA's `text.js`, both moving
into `internal/platform/text` in its phase 1). The driver app receives the
driver's in its config. A customer sees "Delayed" for a problem:
explaining it is the company's call.

### The office's vocabulary

| Term | Means |
|---|---|
| Shipment | one load, booked for a customer (the driver app says "load") |
| Customer | who booked it |
| Receiver | who takes delivery, when not the customer (D5) |
| Tracking number | `ET-YYYYMMDD-XXXX`; its last four characters are the SMS reference |
| Proof of delivery | the receiver's name, signature, photos and place |
| Held for review | a delivery recorded on a shipment that changed meanwhile, waiting for the office |
| Papers | licence, insurance, inspection (ቦሎ) |
| On duty | worked out: carrying a load that has left, or synced with location in the last 30 minutes (D9) |

### Numbers, money, dates

- **Money:** "ETB 1,250.00": the code first, comma thousands, two
  decimals. The API sends whole santim; this app only formats them.
- **Distances** in km; **weights** in kg with thousands separators.
- **Dates:** "Thu 21 Nov 2026"; **times** 24-hour ("14:05"), in the
  company's time zone (Ethiopia's).
- **Relative times** ("5 min ago") carry the exact time in a tooltip and
  for screen readers; they are rendered exact on the server and become
  relative in the browser, so the two never disagree.
- **Phone numbers** show as "0912 345 678"; search accepts every common
  way of writing them.
- **References** (tracking numbers, plates, invoice numbers) in Barlow
  Condensed.

---

## 16. The look

Chosen on 2026-12-24, in place of Desk and Night. It comes from what
everyone here already reads: the commercial number plate's green, asphalt,
and the green road sign with its white line. Every screen of the
dashboard, the operator's and public pages and the driver app is on the
design canvas (section 21).

- **Day and night** from `@kiflet/tokens` (`docs/architecture.md`,
  section 11). The Go pages have the same colours and lettering in their
  own layout, a sidebar in place of the top bar (Kiflet/backend #65), so a
  person who crosses between the two while pages move sees one product.
  A changed token changes in their `app.css` too.
- **The road** is the one picture this app draws: two lanes with a yellow
  line, trucks where they were last heard from, white on time, yellow
  late, red with a problem. It is on the overview (each route), a load (its
  way so far), a table's row (how far), and down the customer's page (what
  has happened and what comes next). Nothing else is asphalt.
- **The road sign** names a route or, on the customer's page, says where
  the load is. One to a page.
- **The number plate** is how a vehicle is always written, laid out as on
  the truck.
- **Green** is what can be done and what is going well. **Yellow** says
  late, and nothing else, but for the road's line. **Red** says trouble.
- **Type:** Barlow, drawn from highway signs and plates, at 16 px;
  Barlow Condensed for headings, times, plates, references and figures;
  Noto Sans Ethiopic for Ethiopic text, downloaded only when a page has
  some (names typed in Amharic appear on the dashboard too).
- **Density:** controls 44 px, larger on customers' pages; corners
  10 px on panels and 6 px on controls. Panels have no border or shadow:
  they are white on a grey-green ground.
- **Status badges:** an icon and the word, always, and a shape: pending
  dashed; assigned outlined; in transit solid green; delayed solid
  yellow; issue solid red; arrived outlined green; delivered soft green;
  cancelled grey and struck through.
- **Icons:** lucide, the names of the backend's `internal/web/icons.go`.
- **Charts:** one series colour and neutrals; status colours only when the
  series is a status.
- **Maps:** the platform's tiles in the day and night styles
  (`docs/architecture.md`, section 9); markers carry a shape and a word as
  well as a colour; a legend in words.
- **Print** (invoice, waybill, reports): light colours whatever the
  theme, no navigation, A4.
- **Contrast:** 4.5:1 for text and 3:1 for controls on every surface in
  both themes, checked by a test over the tokens.

---

## 17. Phones and small screens

- **Breakpoints as today:** 1100 px (side columns stack, figures wrap),
  900 px (the navigation moves to the bottom), 600 px (tables become cards,
  forms one column).
- **Public pages** are designed at 360–390 px first.
- **Tap targets** of 44 px on touch screens.
- **No sideways scrolling** of the page; a wide table scrolls inside its
  card on a tablet.

---

## 18. Accessibility and keyboard

WCAG 2.2 AA (the requirements name no standard; the Go pages already have
a skip link, labels, reduced motion and dark mode).

- A skip link, landmarks, one `h1` a page; moving to a page puts the focus
  on its title; the focus is always visible.
- New alerts are announced politely; a form's errors when it is sent.
- **Keys:** `/` search; `?` lists the keys; Esc closes; arrows in menus
  and tabs; nothing needs dragging.
- Charts have tables; the map's information is also in lists (the board,
  needs attention, the drivers).
- Reduced motion turns off the highlights and map animations.
- axe on every page in CI; a pass with a screen reader (NVDA with Chrome,
  TalkBack with Chrome on Android) for each wave.

---

## 19. Changes from today's pages

| Change | Why | When (`docs/migration.md`) |
|---|---|---|
| A new look, day and night, in place of Desk and Night (section 16) | the product owner asked for a redesign of the whole front end (2026-12-24) | the colours and lettering are on the Go pages already; the top bar, the road and each page's new layout come as it moves |
| One bar at the top in place of the sidebar; on phones, tabs at the bottom in place of a drawer (section 4) | room for the tables; one tap on a phone | W3 |
| The road above the fleet map on the overview | it says at a glance which routes have trouble, and needs no tiles | wave 6 |
| On the map, a truck says what it carries; a destination no longer opens a card | the loads are listed below it, and a truck may carry several | wave 6 |
| An alert is resolved in a dialog, and the alerts can be filtered by how bad they are | the note has room, and says who sees it | wave 7 |
| The dashboard at `app.kiflet.et` and the public pages at their own address; old links redirect | the backend's plan | W1 |
| The audit logs and the activity end with **Older** instead of page numbers | the API pages endless feeds by cursor (the backend's plan) | waves 3, 6 and 8 |
| What changed live is highlighted | a dispatcher notices without staring | W3 |
| The live indicator says when updates have stopped | today a dropped socket is silent | W3 |
| Theme chosen in the user menu, per browser | no preference is stored on the server | W3 |
| Edits refused if the record changed meanwhile, with both versions shown | two dispatchers editing one shipment; the backend's versions (its phase 1) | each form as it moves |
| Sortable column headers on the shipment list | AC-029.2; today a select | wave 5 |
| Settings in tabs, with API keys, webhooks, texts and the audit log | they are hard to find today | wave 7 |
| Billing and payment live updates only for admins | today every staff member's browser receives them; the backend's phase 1 changes it | W3 |
| The satellite view only from a source whose licence covers it | today's default imagery (section 20) | wave 5 |
| The operator's pages at `/platform/` | the backend's plan | wave 8 |
| Recording a refund or a transfer, cancelling an invoice and deleting a company ask in a dialog; the health page says first what needs someone | the lists stay readable, and each says what the company is told | wave 8 |
| The driver's page shows the app's health | why a trail has gaps; the Go page shows it first, for the driver app's pilot | wave 4 |
| A new driver's page links to the driver app on Google Play and its APK | the new app | with the driver app's release |
| Search from `/` shows shipments, drivers and vehicles grouped as you type | faster than the list | after wave 9 |

---

## 20. Open questions

| Question | Who answers | By |
|---|---|---|
| The public pages' address: `track.kiflet.et` or `kiflet.et/track` (shorter in an SMS) | the backend's plan ("Still to decide", 3) | W1 |
| The maps before the platform's tiles (`tiles.kiflet.et`, the backend's phase 5, before wave 5): the tracking page in wave 1 and a driver's page in wave 4 wait for them, or use today's tiles until then | the backend, with this app | W0 |
| Satellite imagery: which provider, under which licence; or none | the product owner | W0 |
| Sign-up with an e-mail or phone already used: the same answer either way (audit S5), or the field-level refusal of the walkthrough's section 1? | the product owner, with security in mind | wave 2 |
| How long sessions last: today 8 hours idle, or 30 days with "Remember me" | the product owner | W3 |
| The dashboard in Amharic: after the review, which pages first | the product owner | after wave 9 |
| The Ethiopian calendar or time of day on customer pages in Amharic | the Amharic review (the backend's ROADMAP, "Toward the first paying customer", item 3) | wave 1 |
| The landing page's words and prices, on the canvas's new page | the product owner | wave 9 |

---

## 21. The design canvas

[Kiflet redesign](https://claude.ai/artifact/96yLdNtfBkvqcDpYVq6AKi), a
claude.ai Design canvas (private to the product owner until shared), has
120 screens: the dashboard, the operator's and public pages, the driver
app, and the look by day and by night. It shows the look and the layout;
this document says what a page does, and wins where the two differ.

The first screens are built with sample data under `/dev` (README, Running
it).
