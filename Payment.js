const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema({
  shipmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shipment', required: true },
  stripeSessionId: { type: String, required: true, index: true },
  amount: { type: Number, required: true }, 
  currency: { type: String, default: 'usd' },
  status: { type: String, default: 'created' }, 
  metadata: { type: Object, default: {} },
}, { timestamps: true });

module.exports = mongoose.model('Payment', PaymentSchema);
