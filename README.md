# Kiflet web

**The browser side of Kiflet**: shipment tracking and proof of delivery for
Ethiopian trucking companies. This repository holds the Next.js app
for the company dashboard, the operator's pages and the public pages
(tracking, delivery confirmation, sign-in and sign-up).

Kiflet is three repositories:

| Repository | What |
|---|---|
| [Kiflet/backend](https://github.com/Kiflet/backend) | The Go backend, its API, workers and infrastructure. Today it also renders the dashboard this repository will replace. |
| **Kiflet/web** (this one) | The Next.js web app |
| [Kiflet/mobile](https://github.com/Kiflet/mobile) | The driver app (React Native with Expo) |

## Status

The app is built, but no one is served by it yet: the pages people use are
still Kiflet/backend's Go app, and move here one at a time. Here so far are
the new look, its components, the first pages with sample data, and, on the
backend's data, tracking a shipment, confirming a delivery, signing in and up,
and the dashboard's frame.

- [`docs/design.md`](docs/design.md): what each page shows and does,
  for each role, and the words for each audience.
- [`docs/architecture.md`](docs/architecture.md): what this app is built
  from and how it works.
- [`docs/migration.md`](docs/migration.md): the plan, wave by wave, with
  every page, the API it needs and the checks before it moves.
- The whole system: [Kiflet/backend `docs/architecture.md`](https://github.com/Kiflet/backend/blob/main/docs/architecture.md)
  and [`docs/migration.md`](https://github.com/Kiflet/backend/blob/main/docs/migration.md).

## Running it

Node 22 or newer, pnpm (`corepack enable` picks the right version), and a
GitHub token that may read packages (`read:packages`), for `@kiflet/api`. In
your own `~/.npmrc`, never in this folder's:

```
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

```bash
export NODE_AUTH_TOKEN=...   # with the GitHub CLI: $(gh auth token)
pnpm install
pnpm dev
```

- <http://localhost:3000/dev> lists every page with sample data.
- <http://localhost:3000/dev/components> shows every colour and component,
  by day and by night.

`docker compose up --build` runs the production image, the sample pages
included. The checks are in [`AGENTS.md`](AGENTS.md).

### Against the backend

Tracking, confirming a delivery, signing in and up and the dashboard's frame
show the backend's data. Start one with its demo company, from a clone of Kiflet/backend (`make clients-up`, on
<http://localhost:8080>), then:

```bash
export API_INTERNAL_URL=http://localhost:8080
pnpm dev                          # http://localhost:3000/track
pnpm build && pnpm test:backend   # the browser tests on it
```

A tracking number and a confirmation link are in the texts its phones got, in
the provider sandbox (<http://localhost:8091/phones/0911223344>), and the links
to confirm an address or choose a new password are in the email it sent
(<http://localhost:8025>). `SANDBOX_URL` and `MAIL_URL` say where, if not
there. The tests
deliver two of the demo company's loads, so start the backend afresh
(`make clients-down clients-up`) when they run out.
