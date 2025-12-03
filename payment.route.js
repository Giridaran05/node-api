const express = require('express');
const router = express.Router();
const paymentsCtrl = require('../controllers/payments.controller');
const auth = require('../middleware/auth.middleware'); 

router.post('/create-checkout-session', auth, paymentsCtrl.createCheckoutSession);


router.post('/webhook', paymentsCtrl.webhookHandler);

module.exports = router;
