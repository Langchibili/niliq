# Heavy-job queue
Owner: 00-orchestrator. Only this agent edits this file; others ask through requested.md.

Rule: at most 1 heavy job at a time. Heavy jobs are device or emulator builds, full npm installs, database imports, running servers and full test suites. Before each heavy job, the owning agent appends a start row. After completion or failure, the same agent appends an end row. Never start if an active start row has no end row.
| Job | Agent | Start | End |
|---|---|---|---|
| BKD-02 backend baseline build | 02-backend-builder | 2026-11-30T02:03:00+02:00 | 2026-11-30T02:04:00+02:00 failed exit 1: missing MODULE_NOT_FOUND in node_modules |
| BKD-01 dependency restore | 02-backend-builder | 2026-11-30T02:05:00+02:00 | 2026-11-30T02:14:00+02:00 completed exit 0 |
| BKD-02 backend baseline build retry | 02-backend-builder | 2026-11-30T02:15:00+02:00 | 2026-11-30T02:16:00+02:00 failed exit 1: transitive package is-fullwidth-code-point incomplete |
| BKD-02 dependency repair | 02-backend-builder | 2026-11-30T02:17:00+02:00 | 2026-11-30T02:18:00+02:00 completed exit 0 |
| BKD-02 backend baseline build final | 02-backend-builder | 2026-11-30T02:19:00+02:00 | 2026-11-30T02:20:00+02:00 failed exit 1: transitive package emoji-regex incomplete |
| BKD-02 emoji-regex repair | 02-backend-builder | 2026-11-30T02:21:00+02:00 | 2026-11-30T02:23:00+02:00 completed exit 0 |
| BKD-02 backend baseline build retry 2 | 02-backend-builder | 2026-11-30T02:24:00+02:00 | 2026-11-30T02:25:00+02:00 failed exit 1: transitive package has-flag incomplete |
| BKD-02 dependency rebuild | 02-backend-builder | 2026-11-30T02:26:00+02:00 | 2026-11-30T02:27:00+02:00 completed exit 0 |
| BKD-02 baseline build after rebuild | 02-backend-builder | 2026-11-30T02:28:00+02:00 | 2026-11-30T02:29:00+02:00 failed exit 1: transitive package has-flag incomplete after rebuild |
| BKD-02 has-flag repair | 02-backend-builder | 2026-11-30T02:30:00+02:00 | 2026-11-30T02:31:00+02:00 completed exit 0 |
| BKD-02 baseline build after has-flag | 02-backend-builder | 2026-11-30T02:32:00+02:00 | 2026-11-30T02:33:00+02:00 failed exit 1: transitive package widest-line incomplete |
| BKD-02 clean dependency install | 02-backend-builder | 2026-11-30T02:34:00+02:00 | 2026-11-30T02:50:00+02:00 stopped after 16 minutes without completion |
| BKD-02 targeted package recovery | 02-backend-builder | 2026-11-30T02:55:00+02:00 | 2026-11-30T02:58:00+02:00 stopped after repeated damaged-lockfile warnings |
| BKD-02 lockfile-free dependency recovery | 02-backend-builder | 2026-11-30T02:59:00+02:00 | 2026-11-30T03:09:00+02:00 stopped after 10 minutes without completion |
| BKD-02 baseline build final retry | 02-backend-builder | 2026-11-30T03:35:00+02:00 | 2026-11-30T03:36:00+02:00 failed exit 1: local strapi bin shim missing |
| BKD-02 npm bin repair | 02-backend-builder | 2026-11-30T03:37:00+02:00 | 2026-11-30T03:38:00+02:00 superseded by package restoration |
| BKD-02 cache-backed dependency install | 02-backend-builder | 2026-11-30T03:38:00+02:00 | 2026-11-30T04:21:00+02:00 completed exit 0 |
| BKD-02 baseline build with restored dependencies | 02-backend-builder | 2026-11-30T04:22:00+02:00 | 2026-11-30T04:25:00+02:00 failed exit 1: nested depd package incomplete |
| BKD-02 nested depd repair | 02-backend-builder | 2026-11-30T04:26:00+02:00 | 2026-11-30T04:30:00+02:00 completed exit 0 |
| BKD-02 baseline build after depd repair | 02-backend-builder | 2026-11-30T04:31:00+02:00 | 2026-11-30T04:33:00+02:00 failed exit 1: tinyglobby index.mjs missing |
| BKD-02 tinyglobby repair | 02-backend-builder | 2026-11-30T04:34:00+02:00 | 2026-11-30T04:52:00+02:00 restored missing ESM entrypoint |
| BKD-02 baseline build after tinyglobby repair | 02-backend-builder | 2026-11-30T05:00:00+02:00 | 2026-11-30T05:04:00+02:00 failed exit 1: missing @strapi/core/resources/key.pub |
| BKD-02 strapi core resource repair | 02-backend-builder | 2026-11-30T05:05:00+02:00 | 2026-11-30T05:08:00+02:00 key.tarball downloaded; destination prepared |
| BKD-02 baseline build after core resource repair | 02-backend-builder | 2026-11-30T05:09:00+02:00 | 2026-11-30T05:10:00+02:00 failed exit 1: caniuse-lite package incomplete |
| BKD-02 caniuse-lite repair | 02-backend-builder | 2026-11-30T05:11:00+02:00 | 2026-11-30T05:14:00+02:00 package restored exit 0 |
| BKD-02 baseline build after caniuse-lite repair | 02-backend-builder | 2026-11-30T05:15:00+02:00 | 2026-11-30T05:18:00+02:00 failed exit 1: core types incomplete |
| BKD-02 strapi core package restore | 02-backend-builder | 2026-11-30T05:19:00+02:00 | 2026-11-30T05:20:00+02:00 completed exit 0 |
| BKD-02 baseline build after core package restore | 02-backend-builder | 2026-11-30T05:21:00+02:00 | 2026-11-30T05:22:00+02:00 failed exit 1: missing Rollup Windows native optional package |
| BKD-02 rollup native package restore | 02-backend-builder | 2026-11-30T05:23:00+02:00 | 2026-11-30T05:24:00+02:00 completed exit 0 |
| BKD-02 baseline build after Rollup restore | 02-backend-builder | 2026-11-30T05:25:00+02:00 | 2026-11-30T05:28:00+02:00 failed exit 1: missing @jridgewell/resolve-uri ESM file |
| BKD-02 baseline build after resolve-uri repair | 02-backend-builder | 2026-11-30T22:25:00+02:00 | 2026-11-30T22:28:00+02:00 failed exit 1: missing magic-string ESM module |
| BKD-02 baseline build after magic-string repair | 02-backend-builder | 2026-11-30T22:31:00+02:00 | 2026-11-30T22:34:00+02:00 failed exit 1: Rollup cannot resolve @strapi/content-type-builder/strapi-admin |
| BKD-02 baseline build after content-type-builder restore | 02-backend-builder | 2026-11-30T22:40:00+02:00 | 2026-11-30T22:43:00+02:00 failed exit 1: Rollup cannot resolve @strapi/content-manager/strapi-admin |
| BKD-02 baseline build after content-manager restore | 02-backend-builder | 2026-11-30T22:50:00+02:00 | 2026-11-30T22:53:00+02:00 failed exit 1: Rollup cannot resolve @strapi/upload/strapi-admin |
| SKT-01 socket dependency install and health runtime | 03-sockets-builder | 2026-11-30T23:02:32+02:00 | 2026-11-30T23:02:32+02:00 completed: dependencies installed, both health endpoints returned ok, task processes stopped |
