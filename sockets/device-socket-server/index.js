const http = require("http");
const { Server } = require("socket.io");
const { io: createClient } = require("socket.io-client");

const port = Number(process.env.DEVICE_SOCKET_PORT || 3008);
const mainSocketUrl = process.env.MAIN_SOCKET_URL || "http://127.0.0.1:3005";
const devices = new Map();

const mainSocket = createClient(mainSocketUrl, {
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 500,
  reconnectionDelayMax: 5000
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

io.on("connection", (socket) => {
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
    if (!payload || typeof payload.deviceId !== "string") {
      if (typeof acknowledge === "function") {
        acknowledge({ ok: false, error: "deviceId is required" });
      }
      return;
    }

    devices.set(payload.deviceId, {
      deviceId: payload.deviceId,
      socketId: socket.id,
      registeredAt: new Date().toISOString()
    });

    if (typeof acknowledge === "function") {
      acknowledge({ ok: true, deviceId: payload.deviceId });
    }
  });

  socket.on("device:location:update", (payload, acknowledge) => {
    if (!payload || typeof payload.deviceId !== "string") {
      if (typeof acknowledge === "function") {
        acknowledge({ ok: false, error: "deviceId is required" });
      }
      return;
    }

    const event = {
      deviceId: payload.deviceId,
      latitude: payload.latitude,
      longitude: payload.longitude,
      accuracyMeters: payload.accuracyMeters,
      recordedAt: new Date().toISOString()
    };

    mainSocket.emit("location:update", event);
    if (typeof acknowledge === "function") {
      acknowledge({ ok: true });
    }
  });

  socket.on("disconnect", () => {
    for (const [deviceId, device] of devices.entries()) {
      if (device.socketId === socket.id) {
        devices.delete(deviceId);
      }
    }
  });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`NILIQ device socket listening on http://127.0.0.1:${port}`);
});
