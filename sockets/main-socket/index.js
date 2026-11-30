const http = require("http");
const { Server } = require("socket.io");

const port = Number(process.env.MAIN_SOCKET_PORT || 3005);
const originAllowList = (process.env.SOCKET_ALLOWED_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const server = http.createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);

  if (url.pathname === "/health") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ status: "ok", service: "main-socket" }));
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
    origin: originAllowList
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
});

server.listen(port, "127.0.0.1", () => {
  console.log(`NILIQ main socket listening on http://127.0.0.1:${port}`);
});
