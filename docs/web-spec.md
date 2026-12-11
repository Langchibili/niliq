# Web spec
Owner: 07-web-builder. Only this agent edits this file; others ask through requested.md.

## Routes

- `/` — email OTP sign-in. Queue admins provide their full name and use the queue-admin sign-in route. A verified dual-role account chooses attendance or queue management.
- `/portal` — role-specific workspace choices.
- `/attendance` — lecturer/app-admin program → course → lecture roster. Present is green, absent with a reason is amber, and absent without a reason is red. Print uses `/api/records/print`.
- `/queues` — queue list, title/requirements create and edit form, student preview, live-line controls, no-show countdown, Next and Done actions.
- `/courses` — course code/title/year and enrollment counts; app-admin-only edit controls.
- `/settings` — five effective policy values and their supplying level. Only the four documented attendance strictness flags are editable; `allowQueueManagement` is read-only. School admins are fixed to their own server-provided scope.
- `/embed/attendance` and `/embed/queues` — authenticated pages for app webviews. They do not accept credentials in their URL.

## Webview session message

The page announces readiness with `{ type: "niliq:ready" }` (or its JSON string form for the React Native WebView bridge). After that handshake the host app posts `{ type: "niliq:session", token: "<JWT>" }` using `window.postMessage`. The page accepts a message only from its own window or parent and same-origin/opaque-origin webview delivery, then verifies the token with `GET /api/auth-flow/me` before storing it in tab-scoped session storage. The message's origin is not treated as authorization; server authentication and route policies remain authoritative. Never put the JWT in a URL or log it.

## API gaps

- Queue list and queue create/edit/next/Done use the documented routes. `GET /api/queues/:documentId/entries` is requested from the backend but is not yet in the route contract; until implemented, live-line data is explicitly unavailable in the UI.
- Print sheets can render roster/status rows, but captured signature bytes remain unavailable until the requested authorized signature-media route is implemented. The frontend does not fetch public upload URLs as a workaround.
