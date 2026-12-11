const http = require("http");

const port = Number(process.env.MOCK_BACKEND_PORT || 13900);

const server = http.createServer((request, response) => {
  response.setHeader("Content-Type", "application/json");
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  if (url.pathname === "/api/users/me") {
    const authorization = request.headers.authorization || "";
    const match = /^Bearer\s+(?:user-)?(\d+)$/i.exec(authorization.trim());
    if (!match) {
      response.writeHead(401);
      response.end(JSON.stringify({ error: "unauthorized" }));
      return;
    }
    response.writeHead(200);
    response.end(JSON.stringify({ id: Number(match[1]) }));
    return;
  }
  if (url.pathname === "/api/socket-rooms/authorize") {
    if (!/^Bearer\s+user-\d+$/i.test(request.headers.authorization || "")) {
      response.writeHead(401);
      response.end(JSON.stringify({ error: "unauthorized" }));
      return;
    }
    response.writeHead(200);
    response.end(JSON.stringify({ authorized: true }));
    return;
  }
  if (request.method === "POST" && url.pathname === "/api/devices/location") {
    response.writeHead(200);
    response.end(JSON.stringify({ accepted: true }));
    return;
  }
  response.writeHead(404);
  response.end(JSON.stringify({ error: "not found" }));
});

server.listen(port, "127.0.0.1", () => {
  console.log(`mock backend listening on http://127.0.0.1:${port}`);
});
