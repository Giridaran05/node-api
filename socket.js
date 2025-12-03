let ioInstance = null;

module.exports = {
  init: function (server, opts = {}) {
    const { Server } = require("socket.io");

    ioInstance = new Server(server, {
      cors: {
        origin: process.env.CORS_ORIGIN || "http://localhost:3000",
        methods: ["GET", "POST"],
      },
      ...opts,
    });

    ioInstance.on("connection", (socket) => {
      console.log("🔌 Client connected:", socket.id);

      // Parse auth info from query
      const { userId, role } = socket.handshake.query || {};

      // Join user room (if logged in)
      if (userId) {
        socket.join(`user:${userId}`);
        console.log(`👤 Joined user room: user:${userId}`);
      }

      // Join driver room
      if (role === "driver" && userId) {
        socket.join(`driver:${userId}`);
        console.log(`🚚 Driver joined room: driver:${userId}`);
      }

      // Join pickup live tracking room
      socket.on("joinPickup", (pickupId) => {
        if (!pickupId) return;
        socket.join(`pickup:${pickupId}`);
        console.log(`📦 Joined pickup room: pickup:${pickupId}`);
      });

      socket.on("leavePickup", (pickupId) => {
        if (!pickupId) return;
        socket.leave(`pickup:${pickupId}`);
        console.log(`📦 Left pickup room: pickup:${pickupId}`);
      });

      socket.on("disconnect", () => {
        console.log("❌ Client disconnected:", socket.id);
      });
    });

    return ioInstance;
  },

  get: function () {
    if (!ioInstance) throw new Error("Socket not initialized!");
    return ioInstance;
  },
};
