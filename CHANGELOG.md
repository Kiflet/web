# Changelog

What changed in each release, newest first.

## Unreleased

### Added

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
