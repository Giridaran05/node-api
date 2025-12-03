const Shipment = require("../models/Shipment");
const ShipmentUpdate = require("../models/ShipmentUpdate");
const generateTrackingId = require("../utils/generateTrackingId");

exports.createShipment = async (req, res) => {
  try {
    const { sender, recipient } = req.body;

    const trackingNumber = generateTrackingId();

    const shipment = await Shipment.create({
      trackingNumber,
      sender,
      recipient,
      status: "created",
    });

    res.status(201).json(shipment);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};

exports.addUpdate = async (req, res) => {
  try {
    const { tracking } = req.params;
    const { status, location, meta } = req.body;

    const shipment = await Shipment.findOne({ trackingNumber: tracking });
    if (!shipment) return res.status(404).json({ error: "Shipment not found" });

    const update = await ShipmentUpdate.create({
      shipment: shipment._id,
      status,
      location,
      meta,
      driverId: req.user.id,
    });

    shipment.status = status;
    shipment.updatedAt = new Date();
    await shipment.save();

    
    req.io.to(`shipment:${tracking}`).emit("shipment:update", {
      trackingNumber: tracking,
      update,
    });

    res.status(201).json(update);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
};
