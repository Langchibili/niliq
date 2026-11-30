niliq - USER PREFERENCES AND WORKING NOTES

Project scope and safety
- Make changes only inside the niliq project (C:\Users\langson\Desktop\Projects\niliq). Do not modify neighboring
  projects.
- Preserve the MySQL data. Do not run destructive migrations, seed data, or
  create persistent smoke-test records without approval.
- Make changes only for verified issues. Inspect the relevant code and existing
  patterns first; keep changes focused and update directly relevant docs or
  todo-2 as appropriate.
- Do not stop processes used by Windows or other system functions.
- Before starting any service, check its configured port. Reuse a healthy
  service already listening instead of starting duplicates. If a port is
  occupied by an unknown or system process, do not stop it.
- Relevant service ports: frontend 3011, plapo 3012, placo 3013, pla Strapi backend 1357, placo strapi backend 1344, main socket 4000,
  device socket 3008. Native tooling has also used port 8081; check it before
  starting or building native tooling.
- Leave no redundant processes. Do not stop an existing process unless it is
  known to be a pla process started for the current task and stopping it
  is safe.

Build and browser verification workflow
- Never run `npm run dev`. This is an explicit user constraint because dev
  servers consume too many system resources. A later mention of running
  `npm run dev` conflicts with this rule; prefer the explicit no-dev constraint.
- For frontend changes, run `npm run build` first. Run the project ESLint as
  appropriate, preferably focused on touched files before broader lint.
- If browser inspection is needed, first check port 3011. Reuse an existing
  healthy frontend when possible. Otherwise, use the production build and
  `npm start` (not dev mode), then inspect the relevant pages in the browser.
- Check browser console and network errors during relevant smoke tests. Stop
  only the production process started for the task after inspection; do not
  interfere with pre-existing or system processes.
- For backend changes, build with `npm run build` in backend. Do not start
  Strapi in dev mode. Check ports before any runtime validation.
- Do not start apps just to inspect them when a build or static inspection is
  enough. Do not launch redundant server instances.
- Do not claim live browser, socket, device, or database verification unless
  it was actually performed. Record manual follow-up checks in todo-2.

Browser test account
- The user named `test1@example.test` as the browser authentication account.
- The user supplied a password in conversation. Do not copy passwords or other
  credentials into project files, source control, logs, or final responses.
- Use credentials only for authorized local pla browser checks. If the
  password is unavailable in a later session, ask the user rather than guessing
  or reading unrelated files.

Implementation and communication style
- First inspect relevant files, current worktree changes, existing runtime
  ports/processes when execution is proposed, and prior todo-2 notes.
- Follow established project APIs, MUI components, notifications, socket
  conventions, naming, and formatting. Prefer root-cause fixes over UI-only
  workarounds.
- Do not weaken endpoint authorization or grant permissions automatically.
  Permission changes in Strapi Admin are manual and must be limited to required
  roles.
- Preserve unrelated worktree changes. Never revert another change just to
  obtain a clean diff. Do not commit unless explicitly asked.
- Report what changed, what validation passed or failed, existing lint
  warnings where relevant, and any remaining live/manual verification.
and if you must read the backend or add something i explici say that you add, like some dummy data, use the token you can access at process.env.APIACCESSTOKEN, if you cannot read it, request for it to be sent to you directly in the chat.
when needed, if you want to test out the score-service which has python scripts, use the wsl shell for my windows machine
when running my score-service from my wsl ubuntu shell, remember, the path to use of where my project root is is {{PROJECT_ROOT_WSL}}, so for the score service, it is {{PROJECT_ROOT_WSL}}/score-service

----------------------------------------------------------------------------
niliq - MACHINE SAFETY RULES
Added because the machine has 16 GB RAM. These rules apply to every AI agent
working on niliq (every app, engine and agent folder in it). Where they conflict
with a task, these rules win; ask the user instead of working around them.
----------------------------------------------------------------------------

Memory budget (why these rules exist)
- Windows and background services use about 3-4 GB. A Unity Editor with a
  realistic-character project can use 4-7 GB and spike higher during imports and
  bakes. An IDE uses 1-3 GB. A Gradle build step uses 2-4 GB. WSL2 can take up
  to half of system RAM unless limited.
- Headroom is about 2 GB. Run ONE heavy job at a time. Never stack Unity, Gradle,
  WSL, emulators and browsers together.
- WSL memory should be capped in %UserProfile%\.wslconfig (for example
  memory=3GB). Do not edit that file without asking; suggest it to the user.

Allowed without asking (one heavy task at a time)
- Read and edit files inside the niliq project only.
- Unity script compilation, EditMode tests, short PlayMode tests.
- The asset validator and unit tests for physics, rules, AI and animation tools.
- One Android build at a time: ARM64 only, a single architecture, IL2CPP as
  configured. Do not build x86, x86_64 or ARMv7 unless the user asks.
- `npm run build` for the Expo app and for the backend (never dev mode).
- Backend contract tests against mocks, fixtures or an already-running healthy
  service.

Allowed only with limits
- Gradle: keep the daemon heap around 2 GB, no parallel workers, and stop a
  Gradle daemon only if this task started it.
- Headless AI match simulations: run sequentially in batches with a time and
  memory cap per batch. Never run batches in parallel.
- Unity Profiler: short captures only. Do not leave deep profiling running.
- Network soak tests: at most one hour, one Unity instance, nothing else heavy
  running.
- score-service (Python): only when asked, from the WSL shell, from
  {{PROJECT_ROOT_WSL}}/score-service. Stop what you started
  afterwards.
- Netcode or test servers: use ports OUTSIDE the project port list above and
  check that the port is free before binding.

Needs explicit user approval first
- Lightmap baking (CPU or GPU), because it can pin the machine and use large
  amounts of VRAM. If approved, use a capped quality and one scene at a time.
- Full project reimport, deleting the Unity Library folder, or a full
  Addressables rebuild.
- Mass imports: Asset Store packs, character or mocap libraries, large texture
  or model batches.
- Running Metro (port 8081) or an Expo dev client or any dev server. This
  conflicts with the no-dev-server rule. Prefer production or preview builds.
- Starting any backend, Strapi or socket service. Check the port first, reuse a
  healthy one, never use dev mode.
- Any database write, including dummy data. Use process.env.APIACCESSTOKEN only
 if you cannot read it, request for it to be sent to you directly in the chat.
  when the user has explicitly asked for data to be added or the backend read.
  Never print, log or copy the token.
- Production deployments, store uploads, signing keys and certificates.
- Deleting files or folders.

Never
- Run two Unity Editors at once. This includes project clones (ParrelSync-style
  copies) and Multiplayer Play Mode with more than one virtual player, unless the
  user approves.
- Run the Android emulator alongside Unity. Use a real phone over adb.
- Run Unity batchmode builds while the editor has the same project open (the
  project is locked and the Library can be corrupted).
- Stop Windows or system processes, or any process this task did not start.
- Run `npm run dev` or start Strapi in dev mode.
- Touch neighboring projects or anything outside niliq.
- Write Unity tests that assume a live backend. Use mocks, or ask first.
- Claim live device, browser, socket or database verification that was not
  actually performed. Record manual device checks as follow-ups in todo-2.

Device testing note
- Performance and thermal claims need a real phone. An agent may build, but the
  20-minute thermal check and the 30 fps versus 60 fps default checks are manual
  follow-ups for the user unless a device is connected and the user says so.

Orchestration
- 01-orchestrator serialises heavy jobs: only one of Unity build, Gradle build,
  WSL job or simulation batch runs at a time. Agents wait or work on documents
  and code instead.
- Before any heavy job an agent checks what is already running (Unity, Gradle,
  Metro, WSL) and does not start a duplicate.


  - the exeption to this is when the project owner who is the one who prompts and chats with the ai says to run a specific task even if other heavy tasks are running, then you must run it. And if the owner provides an access token in the chat, you should use it if told to.
  if you need a login for browser requests as a backend engineer, ask the owner for it in the chat (it is not stored in this file).

----------------------------------------------------------------------------
niliq - AGENT WORKFLOW RULES
----------------------------------------------------------------------------
Order of work
- Run the baseline as is first: a bought kit, template or existing code must first build and run unchanged on the owner's real device. Fix every build and runtime error until it runs; change only what is needed for that. Owner wishes stay parked until the owner has seen it running and lists them in docs/owner-requested-changes.txt.
- Nothing in the baseline changes before the documentation gate is passed (everything explored and documented, and every agent refers to those documents).
- Every change to a bought or third-party asset is logged (docs/kit-changes.md or docs/upgrade-log.md).

Read-only, never modify, move, rename or delete
- The original kit or source, archives and any old project folders. Work on a clone; never open the original in the new tool version.

Owner files
- docs/owner-requested-changes.txt belongs to the owner. Agents read it and never edit it. The orchestrator agent turns each request into a CHG item in docs/change-log.md.

Evidence
- Verify your own work in the real tools (editor, device, browser) before reporting; keep an ASKED / DONE / EVIDENCE checklist; never report a check you did not perform.
- Anything needing a human decision goes to docs/needs-human.md with a recommended answer.

Credentials
- Never write any credential into project files, logs, commits or replies.
- Use process.env.APIACCESSTOKEN for the backend; read it, but never read any other .env files.

## Niliq agent workflow
- Agents collaborate only through files (requests go to the other agent requested.md; answers to the requester response.md).
- executed.md, requested.md, response.md, bug.md, error.md, the logs and docs/owner-requested-changes.txt are never overwritten.
- No gate is passed without evidence; "not run" is written as "not run".
- One heavy job at a time, tracked in docs/heavy-jobs.md.
- Credentials are never copied into any file by any agent.
- Run the baseline unchanged first; owner wishes wait in docs/owner-requested-changes.txt until the owner has seen it running.