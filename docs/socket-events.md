# Socket events
Owner: 03-sockets-builder. Only this agent edits this file; others ask through requested.md.

All events are sent only to explicitly authorized rooms. Client-supplied `userId` and `deviceId` are never identity. Identity comes from a verified Strapi JWT.

## attendance:session:started
- **Payload:** `{ sessionDocumentId, lectureDocumentId, courseId }`
- **Sender:** backend/Strapi via authenticated `/internal/events` ingress
- **Receivers:** session room, course room, and enrolled student rooms
- **Rooms:** `session:<sessionDocumentId>`, `course:<courseId>`, `user:<studentUserId>`
- **Example:**
  ```json
  {"event":"attendance:session:started","payload":{"sessionDocumentId":"session-1","lectureDocumentId":"lecture-1","courseId":42}}
  ```

## attendance:checkin:accepted
- **Payload:** `{ sessionDocumentId, lectureDocumentId, studentUserId }`
- **Sender:** backend/Strapi via authenticated `/internal/events` ingress
- **Receivers:** accepted student's user room and lecture session room
- **Rooms:** `user:<studentUserId>`, `session:<sessionDocumentId>`
- **Example:**
  ```json
  {"event":"attendance:checkin:accepted","payload":{"sessionDocumentId":"session-1","lectureDocumentId":"lecture-1","studentUserId":123}}
  ```

## queue:updated
- **Payload:** `{ queueDocumentId, queueTitle, queueRequirements, entry? }`
- **Sender:** backend/Strapi via authenticated `/internal/events` ingress
- **Receivers:** authorized queue room
- **Room:** `queue:<queueDocumentId>`
- **Requirements:** ordered items only: `{ "text": "...", "order": 1 }`; empty array is `[]`.
- **Example:**
  ```json
  {"event":"queue:updated","payload":{"queueDocumentId":"queue-1","queueTitle":"Registration","queueRequirements":[{"text":"NRC","order":1}]}}
  ```

## queue:up-next
- **Payload:** `{ queueDocumentId, queueTitle, queueRequirements, entry }`
- **Sender:** backend/Strapi via authenticated `/internal/events` ingress
- **Receivers:** authorized queue room
- **Room:** `queue:<queueDocumentId>`
- **Example:**
  ```json
  {"event":"queue:up-next","payload":{"queueDocumentId":"queue-1","queueTitle":"Registration","queueRequirements":[],"entry":{"documentId":"entry-1","position":1,"state":"called"}}}
  ```

## location:update
- **Payload:** `{ deviceId, userId, latitude, longitude, accuracyMeters, recordedAt }`
- **Sender:** authenticated device-socket-server
- **Receivers:** the verified user's room
- **Room:** `user:<userId>`
- **Example:**
  ```json
  {"deviceId":"phone-1","userId":123,"latitude":-15.4,"longitude":28.3,"accuracyMeters":12,"recordedAt":"2026-12-07T12:00:00.000Z"}
  ```

## Backend ingress
- **Endpoint:** `POST http://127.0.0.1:3005/internal/events`
- **Authentication:** `x-niliq-socket-secret`
- **Configuration:** `SOCKET_BACKEND_SECRET` on main socket and the Strapi bridge
- **Privacy:** no OTP, face vector, selfie, credential, private key, session secret or Bluetooth token
