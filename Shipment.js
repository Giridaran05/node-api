const mongoose = require('mongoose');
const shipmentSchema = new mongoose.Schema({
  trackingId: { type: String, unique: true, required: true },
  from: String,
  to: String,
  weight: Number,
  status: { type: String, enum: ['created','picked_up','in_transit','out_for_delivery','delivered','cancelled'], default: 'created' },
  currentLocation: { lat: Number, lng: Number, text: String },
  history: [{
    status: String,
    timestamp: Date,
    note: String,
    location: { lat: Number, lng: Number, text: String }
  }],
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
module.exports = mongoose.model('Shipment', shipmentSchema);
