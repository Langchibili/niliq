const http = require("http");
const crypto = require("crypto");
const { Server } = require("socket.io");

const port = Number(process.env.MAIN_SOCKET_PORT || 3005);
const backendUrl = (process.env.BACKEND_URL || "http://127.0.0.1:1387").replace(/\/$/, "");
const backendIngressSecret = process.env.SOCKET_BACKEND_SECRET || "";
const originAllowList = (process.env.SOCKET_ALLOWED_ORIGINS || "http://localhost:3014,http://127.0.0.1:3014")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const lanOriginPattern = /^https?:\/\/(?:10(?:\.\d{1,3}){3}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}|192\.168(?:\.\d{1,3}){2}):3014$/;

function isAllowedOrigin(origin) {
  return !origin || originAllowList.includes(origin) || lanOriginPattern.test(origin);
}

async function verifyJwt(token) {
  if (!token) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(`${backendUrl}/api/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal
    });
    if (!response.ok) return null;
    const user = await response.json();
    const userId = Number(user && user.id);
    return Number.isSafeInteger(userId) && userId > 0 ? { id: userId, user } : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function extractBearer(header) {
  if (typeof header !== "string") return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

function secretMatches(header) {
  if (!backendIngressSecret || typeof header !== "string") return false;
  const supplied = Buffer.from(header);
  const expected = Buffer.from(backendIngressSecret);
  return supplied.length === expected.length &&
    crypto.timingSafeEqual(supplied, expected);
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 64 * 1024) {
        reject(new Error("payload too large"));
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("invalid json"));
      }
    });
  });
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);

  if (url.pathname === "/health") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ status: "ok", service: "main-socket" }));
    return;
  }

  if (request.method === "POST" && url.pathname === "/internal/events") {
    Promise.resolve(readJson(request))
      .then((payload) => {
        if (!secretMatches(request.headers["x-niliq-socket-secret"])) {
          response.writeHead(401, { "Content-Type": "application/json" });
          response.end(JSON.stringify({ error: "unauthorized" }));
          return;
        }
        if (!payload || typeof payload.event !== "string" || !payload.payload || typeof payload.payload !== "object") {
          response.writeHead(400, { "Content-Type": "application/json" });
          response.end(JSON.stringify({ error: "invalid event" }));
          return;
        }

        const eventPayload = payload.payload;
        const eventName = payload.event;
        const allowedEvents = new Set([
          "attendance:session:started",
          "attendance:checkin:accepted",
          "queue:updated",
          "queue:up-next"
        ]);
        if (!allowedEvents.has(eventName)) {
          response.writeHead(400, { "Content-Type": "application/json" });
          response.end(JSON.stringify({ error: "unsupported event" }));
          return;
        }

        if (eventName === "attendance:session:started") {
          const sessionId = eventPayload.sessionDocumentId;
          const courseId = eventPayload.courseId;
          const safePayload = {
            sessionDocumentId: sessionId,
            lectureDocumentId: eventPayload.lectureDocumentId,
            courseId
          };
          if (typeof sessionId === "string") io.to(`session:${sessionId}`).emit(eventName, safePayload);
          if (courseId !== undefined && courseId !== null) io.to(`course:${courseId}`).emit(eventName, safePayload);
          if (Array.isArray(eventPayload.studentUserIds)) {
            for (const id of eventPayload.studentUserIds) {
              const userId = Number(id);
              if (Number.isSafeInteger(userId) && userId > 0) {
                io.to(`user:${userId}`).emit(eventName, safePayload);
              }
            }
          }
        } else if (eventName === "attendance:checkin:accepted") {
          const safePayload = {
            sessionDocumentId: eventPayload.sessionDocumentId,
            lectureDocumentId: eventPayload.lectureDocumentId,
            studentUserId: eventPayload.studentUserId
          };
          const sessionId = eventPayload.sessionDocumentId;
          const userId = Number(eventPayload.studentUserId);
          if (typeof sessionId === "string") io.to(`session:${sessionId}`).emit(eventName, safePayload);
          if (Number.isSafeInteger(userId) && userId > 0) io.to(`user:${userId}`).emit(eventName, safePayload);
        } else {
          const queueId = eventPayload.queueDocumentId;
          const safePayload = {
            queueDocumentId: queueId,
            queueTitle: eventPayload.queueTitle,
            queueRequirements: Array.isArray(eventPayload.queueRequirements)
              ? eventPayload.queueRequirements
              : [],
            ...(eventPayload.entry ? { entry: eventPayload.entry } : {})
          };
          if (typeof queueId === "string") io.to(`queue:${queueId}`).emit(eventName, safePayload);
        }

        response.writeHead(202, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ accepted: true }));
      })
      .catch((error) => {
        response.writeHead(error.message === "payload too large" ? 413 : 400, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ error: error.message }));
      });
    return;
  }

  if (url.pathname === "/stats") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({
      service: "main-socket",
      connectedSockets: io.engine.clientsCount,
      rooms: io.sockets.adapter.rooms.size
    }));
    return;
  }

  response.writeHead(404, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ error: "not found" }));
});

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      callback(isAllowedOrigin(origin) ? null : new Error("origin not allowed"), isAllowedOrigin(origin));
    }
  }
});

io.on("connection", (socket) => {
  void (async () => {
    if (
      socket.handshake.auth?.service === "device-socket" &&
      typeof socket.handshake.auth.secret === "string" &&
      secretMatches(socket.handshake.auth.secret)
    ) {
      socket.data.deviceBridge = true;
      socket.on("location:update", (payload) => {
        const userId = Number(payload && payload.userId);
        if (!Number.isSafeInteger(userId) || userId <= 0) return;
        io.to(`user:${userId}`).emit("location:update", {
          deviceId: payload.deviceId,
          userId,
          latitude: payload.latitude,
          longitude: payload.longitude,
          accuracyMeters: payload.accuracyMeters,
          recordedAt: payload.recordedAt
        });
      });
      return;
    }
    const token = socket.handshake.auth?.token ||
      extractBearer(socket.handshake.headers.authorization);
    const verified = await verifyJwt(token);
    if (!verified) {
      socket.emit("auth:error", { message: "Valid authentication token required" });
      socket.disconnect(true);
      return;
    }
    socket.data.userId = verified.id;
    socket.join(`user:${verified.id}`);
  })();

  socket.on("room:join", (payload, acknowledge) => {
    const userId = socket.data.userId;
    if (!userId) {
      if (typeof acknowledge === "function") acknowledge({ ok: false, error: "authentication required" });
      return;
    }
    const roomType = payload && typeof payload.roomType === "string"
      ? payload.roomType
      : null;
    const roomId = payload && typeof payload.roomId === "string"
      ? payload.roomId
      : null;
    if (!roomType || !roomId || !["course", "session", "queue"].includes(roomType)) {
      if (typeof acknowledge === "function") acknowledge({ ok: false, error: "invalid room" });
      return;
    }
    void (async () => {
      const authorizationUrl = `${backendUrl}/api/socket-rooms/authorize?roomType=${encodeURIComponent(roomType)}&roomId=${encodeURIComponent(roomId)}`;
      try {
        const token = socket.handshake.auth?.token ||
          extractBearer(socket.handshake.headers.authorization);
        const response = await fetch(authorizationUrl, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!response.ok) {
          if (typeof acknowledge === "function") acknowledge({ ok: false, error: "room access denied" });
          return;
        }
        await socket.join(`${roomType}:${roomId}`);
        if (typeof acknowledge === "function") acknowledge({ ok: true, room: `${roomType}:${roomId}` });
      } catch {
        if (typeof acknowledge === "function") acknowledge({ ok: false, error: "room authorization unavailable" });
      }
    })();
  });

  socket.on("ping", (payload, acknowledge) => {
    if (typeof acknowledge === "function") {
      acknowledge({ ok: true, payload });
    }
  });

  socket.on("pong", (payload, acknowledge) => {
    if (typeof acknowledge === "function") {
      acknowledge({ ok: true, payload });
    }
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`NILIQ main socket listening on http://127.0.0.1:${port}`);
});
