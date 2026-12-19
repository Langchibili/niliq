# Student Expo Router route diagnosis

Date: 2026-12-18

## Findings

- `niliqstudent/package.json` uses `expo-router/entry`; `app.json` registers the `expo-router` plugin. Existing Metro evidence identifies `src/app` as the Expo Router root.
- The current route tree includes `src/app/index.tsx`, `src/app/(tabs)/index.tsx`, `src/app/(tabs)/_layout.tsx`, and the attendance, enrollment, missed, peer, queues, and sign-in screens.
- The root route redirects to the `(tabs)` index. Generated `.expo/types/router.d.ts` accepts `/(tabs)` (and `/`) but does not accept `/(tabs)/index`. The same invalid path was used by the web tab trigger. Both destinations now use `/(tabs)`.
- Before the fix, `npx tsc --noEmit` failed with TS2322 in `src/app/index.tsx` and `src/components/app-tabs.web.tsx` for `"/(tabs)/index"`. After the fix, the same command exited 0 (`TSC_EXIT=0`).

## Existing runtime evidence

- `docs/evidence/superagent/S1/student-metro-retry-20261218.log` records Expo Router root `src/app`, successful compilation of `node_modules/expo-router/entry.js` (1,432 modules), and HTTP 200 for the Expo Router entry bundle.
- `docs/evidence/superagent/S1/student-devlauncher-reconnect-20261218.log` records HTTP 404 only for the direct `/index.bundle` request; the Expo Router entry bundle URL returned HTTP 200. It also records Metro WebSocket resets and the emulator remaining on “Reloading...”.
- Therefore the `/index.bundle` 404 is an incorrect bundle URL for this Expo Router entry, not proof of an unmatched screen route. The historical emulator loading failure remains unexplained by the route evidence and was not re-tested here.

## Scope and validation

Changed only the two invalid route destinations in `src/app/index.tsx` and `src/components/app-tabs.web.tsx`. No Metro, Gradle, emulator, service, process, or database action was performed. No runtime navigation/UI pass is claimed.

`git diff --check` also reported pre-existing trailing whitespace in `agents/05-admin-app-builder/executed.md`; that unrelated file was not changed.
