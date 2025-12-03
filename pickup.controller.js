const mongoose = require("mongoose");
const PickupRequest = require("../models/PickupRequest");
const User = require("../models/User");

function getIO(req) {
  try {
    if (req && req.io) return req.io;
    if (req && req.app && req.app.get("io")) return req.app.get("io");

    const socket = require("../socket");
    if (socket && typeof socket.get === "function") return socket.get();
  } catch (e) {}

  return null;
}

function safeEmit(req, room, event, payload) {
  try {
    const io = getIO(req);
    if (!io) return;

    if (room) io.to(room).emit(event, payload);
    else io.emit(event, payload);
  } catch (e) {
    console.log("safeEmit error:", e.message);
  }
}

exports.createPickup = async (req, res) => {
  try {
    const data = req.body;

    const p = new PickupRequest({
      ...data,
      status: "requested",
      createdAt: new Date(),
    });

    await p.save();

    // global event
    safeEmit(req, null, "pickup:created", p.toObject());

    return res.status(201).json(p);
  } catch (err) {
    console.error("createPickup error:", err);
    return res.status(500).json({ error: err.message || "Server error" });
  }
};

exports.assignPickup = async (req, res) => {
  try {
    const pickupId = req.params.id;
    const { driverId } = req.body;

    if (!mongoose.isValidObjectId(pickupId))
      return res.status(400).json({ error: "Invalid pickup id" });

    if (!mongoose.isValidObjectId(driverId))
      return res.status(400).json({ error: "Invalid driver id" });

    const driver = await User.findById(driverId).lean();
    if (!driver) return res.status(404).json({ error: "Driver not found" });
    if (driver.role !== "driver")
      return res.status(400).json({ error: "User is not a driver" });

    const p = await PickupRequest.findById(pickupId);
    if (!p) return res.status(404).json({ error: "Pickup not found" });

    p.driverId = driverId;
    p.status = "assigned";
    p.assignedAt = new Date();
    await p.save();

    const obj = p.toObject();

    safeEmit(req, `driver:${driverId}`, "pickup:assigned", obj);
    safeEmit(req, `pickup:${pickupId}`, "pickup:update", obj);
    safeEmit(req, null, "pickup:updated", { pickupId, pickup: obj });

    return res.json(obj);
  } catch (err) {
    console.error("assignPickup error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const pickupId = req.params.id;
    const { status, location, note } = req.body;

    if (!mongoose.isValidObjectId(pickupId))
      return res.status(400).json({ error: "Invalid pickup id" });

    const p = await PickupRequest.findById(pickupId);
    if (!p) return res.status(404).json({ error: "Pickup not found" });

    if (status) p.status = status;
    if (location) p.location = location;
    if (note) p.note = note;

    // timeline entry
    if (!Array.isArray(p.timeline)) p.timeline = [];
    p.timeline.push({
      status: status || p.status,
      location: location || null,
      note: note || "",
      at: new Date(),
    });

    await p.save();

    const obj = p.toObject();

    safeEmit(req, `pickup:${pickupId}`, "pickup:update", obj);

    if (p.driverId)
      safeEmit(req, `driver:${p.driverId}`, "pickup:update", obj);

    safeEmit(req, null, "pickup:updated", { pickupId, pickup: obj });

    return res.json(obj);
  } catch (err) {
    console.error("updateStatus error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};

exports.getPickup = async (req, res) => {
  try {
    const pickupId = req.params.id;

    if (!mongoose.isValidObjectId(pickupId))
      return res.status(400).json({ error: "Invalid pickup id" });

    const p = await PickupRequest.findById(pickupId).lean();
    if (!p) return res.status(404).json({ error: "Pickup not found" });

    return res.json(p);
  } catch (err) {
    console.error("getPickup error:", err);
    return res.status(500).json({ error: "Server error" });
  }
};
