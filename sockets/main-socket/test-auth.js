const http = require("http");
const { io } = require("socket.io-client");

const base = process.env.MAIN_SOCKET_TEST_URL || "http://127.0.0.1:3005";

function connect(token) {
  return new Promise((resolve, reject) => {
    const socket = io(base, {
      auth: token ? { token } : {},
      transports: ["websocket"],
      reconnection: false,
      timeout: 3000
    });
    socket.once("connect", () => resolve(socket));
    socket.once("auth:error", () => resolve(socket));
    socket.once("connect_error", (error) => resolve(socket));
  });
}

async function main() {
  const anonymous = await connect(null);
  await new Promise((resolve) => setTimeout(resolve, 100));
  if (anonymous.connected) throw new Error("anonymous client was accepted");

  const first = await connect("user-101");
  const second = await connect("user-202");
  if (!first.connected || !second.connected) throw new Error("authenticated client was refused");

  await Promise.all([
    new Promise((resolve) => first.emit("ping", { n: 1 }, resolve)),
    new Promise((resolve) => second.emit("ping", { n: 2 }, resolve))
  ]);

  await Promise.all([
    new Promise((resolve) => first.emit("room:join", { roomType: "queue", roomId: "q-1" }, resolve)),
    new Promise((resolve) => second.emit("room:join", { roomType: "queue", roomId: "q-1" }, resolve))
  ]);

  let firstCheckin = 0;
  let secondCheckin = 0;
  first.on("attendance:checkin:accepted", () => { firstCheckin += 1; });
  second.on("attendance:checkin:accepted", () => { secondCheckin += 1; });

  const ingress = await fetch("http://127.0.0.1:3005/internal/events", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-niliq-socket-secret": "test-backend-secret"
    },
    body: JSON.stringify({
      event: "attendance:checkin:accepted",
      payload: {
        sessionDocumentId: "session-1",
        lectureDocumentId: "lecture-1",
        studentUserId: 101
      }
    })
  });
  if (ingress.status !== 202) throw new Error(`valid backend ingress returned ${ingress.status}`);

  await new Promise((resolve) => setTimeout(resolve, 100));
  if (firstCheckin !== 1 || secondCheckin !== 0) {
    throw new Error(`user room isolation failed first=${firstCheckin} second=${secondCheckin}`);
  }

  let noSecretStatus = 0;
  try {
    const response = await fetch("http://127.0.0.1:3005/internal/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "queue:updated", payload: { queueDocumentId: "q-1" } })
    });
    noSecretStatus = response.status;
  } catch {}
  if (noSecretStatus !== 401) throw new Error(`ingress without secret returned ${noSecretStatus}`);

  first.disconnect();
  second.disconnect();
  console.log("PASS: anonymous client refused");
  console.log("PASS: user-101 and user-202 connected in separate user rooms");
  console.log("PASS: backend ingress accepted valid secret and rejected missing secret");
}

main().catch((error) => {
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
