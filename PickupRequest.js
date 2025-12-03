const mongoose = require('mongoose');
const pickupSchema = new mongoose.Schema({
  pickupId: { type: String, unique: true, required: true },
  address: String,
  scheduledAt: Date,
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['scheduled','collected','cancelled'], default: 'scheduled' },
}, { timestamps: true });
module.exports = mongoose.model('Pickup', pickupSchema);
