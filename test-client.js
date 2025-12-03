const { io } = require("socket.io-client");

const TRACKING = "CJX-2025-TEST1";
const socket = io("http://localhost:4000");

socket.on("connect", () => {
  console.log("Connected:", socket.id);
  socket.emit("join", `shipment:${TRACKING}`);
  console.log("Joined room:", `shipment:${TRACKING}`);
});

socket.on("shipment:update", (payload) => {
  console.log("🔥 LIVE UPDATE RECEIVED:");
  console.dir(payload, { depth: null });
});

socket.on("connect_error", (err) => console.error("connect_error:", err));

