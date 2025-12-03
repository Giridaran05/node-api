const express = require('express');
const asyncHandler = require('express-async-handler');
const Pickup = require('../models/Pickup');
const auth = require('../middleware/auth');
const shortid = require('shortid');

module.exports = function(io) {
  const router = express.Router();

  router.post('/', auth, asyncHandler(async (req,res)=>{
    const { address, scheduledAt } = req.body;
    const pickupId = `PU-${Date.now().toString().slice(-5)}-${shortid.generate().slice(0,3).toUpperCase()}`;
    const p = await Pickup.create({ pickupId, address, scheduledAt, customer: req.user.id });
    io.emit('pickupCreated', p); 
    res.json(p);
  }));

  router.get('/', auth, asyncHandler(async (req,res)=>{
    let filter = {};
    if (req.user.role === 'customer') filter.customer = req.user.id;
    const pickups = await Pickup.find(filter).sort({ createdAt: -1 });
    res.json(pickups);
  }));


router.get('/me', auth, async (req, res) => {
  try {
    const PickupRequest = require('../models/PickupRequest');
    
    const userId = req.user?.id || req.user?._id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    const pickups = await PickupRequest.find({ driverId: userId }).sort({ updatedAt: -1 }).lean();
    return res.json(pickups);
  } catch (err) {
    console.error('pickup.me error', err);
    return res.status(500).json({ error: 'Server error' });
  }
});


  return router;
}
