const { io } = require("../../../../sockets/device-socket-server/node_modules/socket.io-client");

const socket = io("http://127.0.0.1:3008", {
  auth: { token: "user-101" },
  transports: ["websocket"],
  reconnection: false,
  timeout: 3000
});

socket.once("connect", () => {
  socket.emit("device:register", { deviceId: "k3-reconnect-device" }, (response) => {
    console.log(JSON.stringify(response));
  });
});

setInterval(() => {}, 1000);
