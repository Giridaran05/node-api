const express = require('express');
const asyncHandler = require('express-async-handler');
const Shipment = require('../models/Shipment');
const auth = require('../middleware/auth');
const shortid = require('shortid');

module.exports = function(io) {
  const router = express.Router();

 
  router.post('/', auth, asyncHandler(async (req,res) => {
    const { from, to, weight, customer } = req.body;
    const trackingId = `CJX-${Date.now().toString().slice(-6)}-${shortid.generate().slice(0,4).toUpperCase()}`;
    const shipment = await Shipment.create({ trackingId, from, to, weight, customer: req.user.id });
    
    io.emit('shipmentCreated', shipment);
    res.json(shipment);
  }));

  
  router.get('/', auth, asyncHandler(async (req,res) => {
    const q = req.query.q || {};
    
    if (req.user.role === 'customer') {
      q.customer = req.user.id;
    }
    const shipments = await Shipment.find(q).sort({ createdAt: -1 });
    res.json(shipments);
  }));

 
  router.get('/:id', asyncHandler(async (req,res)=>{
    const s = await Shipment.findOne({ $or: [{ _id: req.params.id }, { trackingId: req.params.id }]});
    if (!s) return res.status(404).json({ message: 'not found' });
    res.json(s);
  }));

  
  router.put('/:id/update', auth, asyncHandler(async (req,res)=>{
    const { status, note, location } = req.body;
    const s = await Shipment.findOne({ $or: [{ _id: req.params.id }, { trackingId: req.params.id }]});
    if (!s) return res.status(404).json({ message: 'not found' });

    
    s.status = status || s.status;
    if (location) s.currentLocation = location;
    s.history.push({ status: s.status, timestamp: new Date(), note, location });
    await s.save();

    
    io.to(`shipment_${s._id}`).emit('shipmentUpdate', {
      shipmentId: s._id,
      trackingId: s.trackingId,
      status: s.status,
      location: s.currentLocation,
      note,
      updatedAt: s.updatedAt
    });

   
    io.to(`shipment_${s.trackingId}`).emit('shipmentUpdate', {
      shipmentId: s._id,
      trackingId: s.trackingId,
      status: s.status,
      location: s.currentLocation,
      note,
      updatedAt: s.updatedAt
    });

    res.json(s);
  }));

  return router;
}
