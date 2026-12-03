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
| BKD-02 upload-package restoration build retry | 02-backend-builder | 2026-12-01T00:25:50+02:00 | 2026-12-01T01:08:17+02:00 failed exit 1: Rollup could not resolve review-workflows translation module |
| BKD-02 review-workflows package recovery | 02-backend-builder | 2026-12-01T01:08:30+02:00 | 2026-12-01T01:09:08+02:00 completed exit 0: restored locked @strapi/review-workflows 5.64.0 |
| BKD-02 backend build after review-workflows restore | 02-backend-builder | 2026-12-01T01:09:15+02:00 | 2026-12-01T01:10:30+02:00 failed exit 1: Vite could not resolve deepmerge package entry |
| BKD-02 nested deepmerge 2.2.1 recovery | 02-backend-builder | 2026-12-01T01:11:30+02:00 | 2026-12-01T01:12:00+02:00 completed exit 0: restored lock-pinned package and verified Formik resolution |
| BKD-02 backend build after nested deepmerge restore | 02-backend-builder | 2026-12-01T01:12:15+02:00 | 2026-12-01T01:15:11+02:00 failed exit 1: Rollup could not resolve motion-dom visual-element module |
| BKD-02 motion-dom 12.43.0 recovery | 02-backend-builder | 2026-12-01T02:22:05+02:00 | 2026-12-01T02:22:37+02:00 completed exit 0: restored lock-pinned package and verified missing ESM entry |
| BKD-02 backend build after motion-dom restore | 02-backend-builder | 2026-12-01T02:22:45+02:00 | 2026-12-01T02:25:11+02:00 completed exit 0: Strapi TypeScript, build context and admin panel built successfully |
| BKD-01 production-mode Strapi baseline endpoint check | 02-backend-builder | 2026-12-01T02:26:00+02:00 | 2026-12-01T02:32:48+02:00 failed: startup completed internal database migrations but did not listen on 1343; endpoint probes timed out; owned PID stopped |
| ADM-01 expo-dev-client dependency install | 05-admin-app-builder | 2026-12-01T03:15:23+02:00 | 2026-12-01T03:18:00+02:00 completed exit 0: package manifest updated and npm install restored 7 packages |
| ADM-01 ESLint dependency setup | 05-admin-app-builder | 2026-12-01T03:20:00+02:00 | 2026-12-01T03:26:00+02:00 stopped/follow-up failed: manual npm install stalled; Expo lint configuration also tried the damaged local npm resolution and did not run |
| WEB-01 Next.js baseline build attempt 1 | 07-web-builder | 2026-12-01T03:20:43+02:00 | 2026-12-01T03:25:00+02:00 failed exit 1: remote Geist Google Font fetch unavailable |
| WEB-01 Next.js baseline build retry | 07-web-builder | 2026-12-01T03:25:00+02:00 | 2026-12-01T03:28:00+02:00 completed exit 0: scaffold builds after removing remote Google Font dependency |
| WEB-01 Next.js production smoke | 07-web-builder | 2026-12-01T03:28:00+02:00 | 2026-12-01T03:35:00+02:00 completed exit 0: HTTP 200 on port 3011, screenshot saved, owned server stopped |
| ADM-01 physical-phone pause closure | 05-admin-app-builder | 2026-12-01T04:06:32+02:00 | paused at the phone step, no process running: confirmed ports 1343, 3005, 3008, 3011 and 8081 are free; no niliq process or owned server remains |
| ADM-01 G3 Android development build and install | 05-admin-app-builder | queued first under DEC-021; G2 prerequisite waived for build/install only | standing owner approval; obtain a separate reservation row for each attempt; one at a time |
| STU-01 G3 Android development build and install | 06-student-app-builder | queued after ADM-01 build/install completes and its row closes | standing owner approval under DEC-021; obtain separate reservation row(s) after ADM-01; no overlap |
| ADM-01 Android development build/install on Infinix X6819 | 05-admin-app-builder | 2026-12-01T04:46:00+02:00 | 2026-12-01T06:28:57+02:00 failed; no APK/install/screenshot: Android SDK path fixed for retry, then CMake/Ninja failed creating 267-character Worklets object path; shortened-drive retry still generated C:/ source paths and failed the same way. Task-owned Gradle/Kotlin processes stopped; no Metro listener remains |
| ADM-01 Android development build/install retry | 05-admin-app-builder | 2026-12-01T07:37:40+02:00 | 2026-12-01T17:53:45+02:00 failed exit 1 per REQ-05-admin-app-builder-002: Reanimated CMake/Ninja long source object path failure; no APK/install/launch/screenshot |
| ADM-01 Android development build/install attempt | 05-admin-app-builder | 2026-12-01T17:53:46+02:00 | 2026-12-02T03:23:45+02:00 completed exit 0 for Android Gradle build/install and phone launch; G3 screenshot captured at docs/evidence/G3/admin-front-screen.png; owned Metro stopped and port 8081 confirmed free |
| BKD-22 backend build after port and CORS fixes | 02-backend-builder | 2026-12-02T00:53:05+02:00 | 2026-12-02T01:06:37+02:00 completed exit 0: TypeScript, build context and admin panel passed |
| STU-01 student dependency sync and Android ARM64 build/install | 06-student-app-builder | 2026-12-02T03:46:00+02:00 | 2026-12-02T04:08:25+02:00 failed exit 1: Worklets CMake/Ninja could not create the long source-derived object path; no APK. Exact error in docs/evidence/G2/student-android-build.log |
| STU-01 Android ARM64 retry after student Worklets path fix | 06-student-app-builder | 2026-12-02T04:11:58+02:00 owner-authorized retry | 2026-12-02T04:22:04+02:00 failed exit 1: Worklets CMake succeeded; Reanimated CMake/Ninja failed creating its long source-derived object path; no APK. Exact error in docs/evidence/G2/student-android-build-retry.log |
| STU-01 Android ARM64 retry with Worklets and Reanimated path fixes | 06-student-app-builder | 2026-12-02T04:24:19+02:00 owner-authorized retry | 2026-12-02T04:48:02+02:00 failed exit 1: Worklets and Reanimated library builds passed; app CMake exceeded Windows path limit for Reanimated ComponentDescriptors.cpp.o; no APK. Exact error in docs/evidence/G2/student-android-build-retry2.log |
| STU-01 Android ARM64 retry with short Reanimated codegen and app CMake paths | 06-student-app-builder | 2026-12-02T04:50:05+02:00 owner-authorized retry | 2026-12-02T05:00:09+02:00 failed exit 1: Worklets and Reanimated codegen passed; app CMake hit the 260-character limit compiling Gesture Handler shadow-node source; no APK. Exact error in docs/evidence/G2/student-android-build-retry3.log |
| STU-01 Android ARM64 retry with staged Gesture Handler shadow nodes | 06-student-app-builder | 2026-12-02T05:01:59+02:00 owner-authorized retry | 2026-12-02T05:15:36+02:00 failed exit 1: app CMake/Ninja still failed on the student-local .b/ghs source-derived path; no APK. Exact error in docs/evidence/G2/student-android-build-retry4.log |
| STU-01 Android ARM64 retry with isolated root-level native paths | 06-student-app-builder | 2026-12-02T05:22:16+02:00 owner-authorized retry | 2026-12-02T05:39:34+02:00 failed exit 1: app CMake plugin stopped on previously rewritten student-local Reanimated path; no APK. Exact error in docs/evidence/G2/student-android-build-retry5.log |
| STU-01 Android ARM64 CMake configuration and APK build after stale-path handling | 06-student-app-builder | 2026-12-02T05:40:57+02:00 owner-authorized retry | 2026-12-02T12:29:30+02:00 failed exit 1: Gesture Handler shared/runtime CMake glob retained a long node_modules path; no APK. Exact error in docs/evidence/G2/student-android-build-retry6.log |
| STU-01 Android ARM64 build retry with staged Gesture Handler runtime sources | 06-student-app-builder | 2026-12-02T12:30:00+02:00 owner-authorized retry | |
