# Snippet Pattern Digest

Source: `niliq/project-snippets.md`. The snippets are adaptation inspiration from the owner's other products and must not be copied as ride-hailing or unrelated features.

## 1. Settings resolver

**Purpose:** Resolve effective settings by falling back through hierarchy levels.

- **ADOPT:** Preserve 0/false values and use null/undefined only for fallback.
- **ADAPT:** Resolve branch -> university -> country -> platform (`admn settings`) rather than the snippet's country -> admn-settings pair.
- **AVOID:** A single country mapping or truthy checks that discard valid false and zero values.

## 2. Account-exist check

**Purpose:** Check whether an identifier belongs to an existing account.

- **ADOPT:** Return an explicit existence result and validate required input.
- **ADAPT:** Separate public account lookup from authenticated profile lookup and use identifiers that match student/staff identity rules.
- **AVOID:** Public enumeration that reveals whether an email or student ID is registered.

## 3. Messages service

**Purpose:** Send SMS and email notifications.

- **ADOPT:** Normalize phone numbers and isolate provider configuration behind a service.
- **ADAPT:** Use environment-backed provider credentials, await delivery, and retry/log failures for OTP and queue notifications.
- **AVOID:** Fire-and-forget sends, credentials in database records, and no delivery status.

## 4. Verify OTP

**Purpose:** Compare an OTP supplied by a user with the stored verification record.

- **ADOPT:** Hash or otherwise protect the OTP and delete it after successful consumption.
- **ADAPT:** Check expiry, attempt count, purpose, channel, target, and a consumed-state before success.
- **AVOID:** Clear-text OTP storage, `parseInt` comparison, expiration ignored, unlimited attempts, or deleting another identifier's code.

## 5. SocketService

**Purpose:** Centralize Socket.IO connection, emission, listener lifecycle, and reconnection.

- **ADOPT:** Singleton connection management, explicit connect/disconnect, one-time listeners, and reconnection limits.
- **ADAPT:** Replace ride-specific events with attendance and queue events plus typed payloads.
- **AVOID:** Ride, delivery, bus, affiliate, or payment domain coupling.

## 6. Device socket server

**Purpose:** Bridge native devices to the main socket and route device events.

- **ADOPT:** Device registration, room/jurisdiction targeting, health endpoints, and reconnection.
- **ADAPT:** Authenticate every device and authorize account/role/branch bindings server-side.
- **AVOID:** Trusting client-supplied `userId` or `deviceId`, wildcard CORS, and unrestricted room membership.

## 7. Main socket server

**Purpose:** Relay backend and device events to authorized web/native clients.

- **ADOPT:** Targeted rooms and explicit event registration.
- **ADAPT:** Attendance, lecturer notification, queue, and record events with server-side authorization.
- **AVOID:** `emitToUser` broadcasting via `io.emit`, unbounded environment CORS lists, and sending private face or credential data.

## 8. User lifecycle

**Purpose:** Create profile and related account data after user creation.

- **ADOPT:** A lifecycle hook for enrolling fields that are safe to generate automatically.
- **ADAPT:** Create student/staff profile and required relationships atomically or with resumable rollback.
- **AVOID:** Creating a user first and then leaving a half-built profile after relation failure.

## 9. OTP lifecycle and schema

**Purpose:** Create, expire, deliver, and consume verification codes.

- **ADOPT:** A purpose-specific OTP record with channel, target, expiration, and attempts.
- **ADAPT:** Generate 6-digit cryptographically random codes, hash storage, 10-minute expiry, 3 attempts, and no unique-target block on a second request.
- **AVOID:** `Math.random`, clear-text OTP values, no expiry, fire-and-forget delivery, or reused unique targets that prevent legitimate new requests.

## 10. Device controller

**Purpose:** Register or update a device and process location/device information.

- **ADOPT:** A controller with explicit registration and location endpoints.
- **ADAPT:** Bind devices to authenticated accounts, verify location/role, and keep only approved device metadata.
- **AVOID:** Treating a client-supplied device ID as authentication or authorization.

## 11. Expo app structure

**Purpose:** Organize an Expo app around app shell, native services, webviews, and notifications.

- **ADOPT:** Separate screens/components/services/native modules and a startup task for permissions/services.
- **ADAPT:** Keep student/admin utility flows thin, with no ride/delivery/bus UI or foreground tracking patterns.
- **AVOID:** Draw-over ride bubbles, continuous 10-second tracking, or broad background-location behavior.

## 12. Expo constants and services

**Purpose:** Centralize URLs, event names, device identity, push notifications, location, sockets, and permissions.

- **ADOPT:** Typed constants and singleton services with explicit cleanup.
- **ADAPT:** Environment URLs, course/lecture/queue/attendance events, local face-vector handling, and cancellable permission prompts.
- **AVOID:** Hard-coded personal credentials/project IDs, always-location permission, or permission loops that cannot be cancelled.

## Known defects to avoid

1. `emitToUser` calls `io.emit`, leaking events to every connected socket.
2. Socket servers trust client-supplied `userId` or `deviceId` without authentication.
3. Device-socket CORS uses `"*"`; main-socket environment CORS configuration is redeclared and masks non-local lists.
4. OTP verification does not check expiry or attempts; `updateClientNumbers` appends even for existing numbers and fails when the list is null.
5. OTP generation uses `Math.random`, storage is clear text, and unique email/phone constraints prevent valid repeated requests.
6. Public account-existence checks enable enumeration; device location and pending-ride endpoints trust device IDs.
7. SMS and email delivery is fire-and-forget, and email credentials are read from a database table.
8. User lifecycle creates related profiles non-atomically, leaving partial accounts after failure.
9. Ride-hailing elements (draw-over bubble, tracking every 10 seconds, rides, delivery, bus, affiliate events) do not belong in NILIQ.
10. Permission manager loops until granted with no cancellation path.
