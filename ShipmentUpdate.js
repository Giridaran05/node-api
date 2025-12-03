const mongoose = require('mongoose');

const updateSchema = new mongoose.Schema({
  shipment: { type: mongoose.Schema.Types.ObjectId, ref: 'Shipment', required: true },
  status: { type: String },
  location: { type: mongoose.Schema.Types.Mixed },
  driverId: { type: String },
  meta: { type: mongoose.Schema.Types.Mixed },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ShipmentUpdate', updateSchema);
