# Update 2026-12-02 - ports and backend priority

Decisions: DEC-010 (ports) and DEC-027 (backend decoupled from the device gates). Where this differs from earlier text, this file wins.

| Service | Port |
|---|---|
| backend (Strapi) | 1387 |
| frontend (Next.js) | 3014 |
| main-socket | 3005 |
| device-socket-server | 3008 |

The owner sets PORT=1387 in backend/.env himself. Agents never read .env.

Backend tasks BKD-03 to BKD-21 need only G1. New tasks BKD-22 to BKD-29 cover ports and CORS, the Strapi listen failure, user lifecycle methods, OTP and auth controllers, domain controllers, content-type lifecycle methods, bootstrap and cron, policies and middlewares, and an end-to-end API flow test. Work order is in the backend builder context.
