const http = require("http");
const { Server } = require("socket.io");
const { io: createClient } = require("socket.io-client");

const host = process.env.HOST || "0.0.0.0";
const port = Number(process.env.DEVICE_SOCKET_PORT || 3008);
const mainSocketUrl = process.env.MAIN_SOCKET_URL || "http://127.0.0.1:3005";
const backendUrl = (process.env.BACKEND_URL || "http://127.0.0.1:1387").replace(/\/$/, "");
const socketBackendSecret = process.env.SOCKET_BACKEND_SECRET || "";
const devices = new Map();

const mainSocket = createClient(mainSocketUrl, {
  auth: {
    service: "device-socket",
    secret: socketBackendSecret
  },
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 500,
  reconnectionDelayMax: 5000
});

mainSocket.on("connect", () => {
  console.info("[device-socket] connected to main socket");
});
mainSocket.on("disconnect", (reason) => {
  console.warn(`[device-socket] disconnected from main socket reason=${reason}`);
});

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);

  if (url.pathname === "/health") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({
      status: "ok",
      service: "device-socket-server",
      mainSocketConnected: mainSocket.connected
    }));
    return;
  }

  if (url.pathname === "/stats") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({
      service: "device-socket-server",
      connectedSockets: io.engine.clientsCount,
      registeredDevices: devices.size,
      mainSocketConnected: mainSocket.connected
    }));
    return;
  }

  response.writeHead(404, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ error: "not found" }));
});

const io = new Server(server, {
  cors: {
    origin: false
  }
});

function extractBearer(header) {
  if (typeof header !== "string") return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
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

io.on("connection", (socket) => {
  console.info(`[device-socket] client connected id=${socket.id}`);
  const authentication = (async () => {
    const token = socket.handshake.auth?.token ||
      extractBearer(socket.handshake.headers.authorization);
    const verified = await verifyJwt(token);
    if (!verified) {
      socket.emit("auth:error", { message: "Valid authentication token required" });
      socket.disconnect(true);
      return null;
    }
    socket.data.userId = verified.id;
    console.info(`[device-socket] authenticated client connected userId=${verified.id}`);
    return verified;
  })();
  socket.data.authentication = authentication;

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

  socket.on("device:register", (payload, acknowledge) => {
    void (async () => {
      const verified = await socket.data.authentication;
      const userId = verified ? verified.id : null;
      if (!userId) {
        if (typeof acknowledge === "function") acknowledge({ ok: false, error: "authentication required" });
        return;
      }
      if (!payload || typeof payload.deviceId !== "string" || payload.deviceId.trim().length === 0) {
        if (typeof acknowledge === "function") acknowledge({ ok: false, error: "deviceId is required" });
        return;
      }
      const deviceId = payload.deviceId.trim();
      const existing = devices.get(deviceId);
      if (existing && existing.userId !== userId) {
        if (typeof acknowledge === "function") {
          acknowledge({ ok: false, error: "deviceId is registered to another account" });
        }
        return;
      }
      devices.set(deviceId, {
        deviceId,
        userId,
        socketId: socket.id,
        registeredAt: new Date().toISOString()
      });
      if (typeof acknowledge === "function") acknowledge({ ok: true, deviceId, userId });
    })();
  });

  socket.on("device:location:update", (payload, acknowledge) => {
    void (async () => {
      const verified = await socket.data.authentication;
      const userId = verified ? verified.id : null;
      if (!userId) {
        if (typeof acknowledge === "function") acknowledge({ ok: false, error: "authentication required" });
        return;
      }
      if (!payload || typeof payload.deviceId !== "string" || payload.deviceId.trim().length === 0) {
        if (typeof acknowledge === "function") acknowledge({ ok: false, error: "deviceId is required" });
        return;
      }
      const deviceId = payload.deviceId.trim();
      const registered = devices.get(deviceId);
      if (!registered || registered.userId !== userId || registered.socketId !== socket.id) {
        if (typeof acknowledge === "function") acknowledge({ ok: false, error: "device is not registered to this account" });
        return;
      }
      const event = {
        deviceId,
        userId,
        latitude: payload.latitude,
        longitude: payload.longitude,
        accuracyMeters: payload.accuracyMeters,
        recordedAt: new Date().toISOString()
      };
      const token = socket.handshake.auth?.token ||
        extractBearer(socket.handshake.headers.authorization);
      try {
        const response = await fetch(`${backendUrl}/api/devices/location`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(event)
        });
        if (!response.ok) {
          if (typeof acknowledge === "function") {
            acknowledge({ ok: false, error: "backend location update rejected" });
          }
          return;
        }
      } catch {
        if (typeof acknowledge === "function") {
          acknowledge({ ok: false, error: "backend location update unavailable" });
        }
        return;
      }

      mainSocket.emit("location:update", event);
      if (typeof acknowledge === "function") {
        acknowledge({ ok: true });
      }
    })();
  });

  socket.on("disconnect", () => {
    console.info(`[device-socket] client disconnected id=${socket.id}`);
    for (const [deviceId, device] of devices.entries()) {
      if (device.socketId === socket.id) {
        devices.delete(deviceId);
      }
    }
  });
});

server.listen(port, host, () => {
  console.log(`NILIQ device socket listening on http://${host}:${port}`);
});
