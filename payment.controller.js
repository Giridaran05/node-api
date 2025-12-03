const Stripe = require('stripe');
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const Payment = require('../models/Payment');
const Shipment = require('../models/Shipment');


exports.createCheckoutSession = async (req, res) => {
  try {
    const { shipmentId, amount, currency = 'usd' } = req.body || {};
    if (!shipmentId || !amount) return res.status(400).json({ error: 'shipmentId and amount required' });

    
    const shipment = await Shipment.findById(shipmentId);
    if (!shipment) return res.status(404).json({ error: 'Shipment not found' });

    
    const payment = await Payment.create({
      shipmentId,
      stripeSessionId: '', 
      amount,
      currency,
      status: 'created',
    });

    const successUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/payment/success?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/payment/cancel`;

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency,
            product_data: {
              name: `Shipment Payment - ${shipment.trackingNumber || shipment._id}`,
              description: `Payment for shipment ${shipment._id}`,
            },
            unit_amount: amount,
          },
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        paymentId: payment._id.toString(),
        shipmentId: shipmentId.toString(),
      },
    });

    
    payment.stripeSessionId = session.id;
    await payment.save();

    return res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error('createCheckoutSession error', err);
    return res.status(500).json({ error: 'Server error' });
  }
};


exports.webhookHandler = async (req, res) => {
  const payload = req.rawBody; 
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(payload, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.warn('Webhook signature verification failed.', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

 
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      
      const { paymentId, shipmentId } = session.metadata || {};

      try {
       
        if (paymentId) {
          await Payment.findByIdAndUpdate(paymentId, { status: 'succeeded' });
        }
        if (shipmentId) {
          await Shipment.findByIdAndUpdate(shipmentId, {
            'payment.paid': true,
            'payment.paymentId': paymentId || null,
            'payment.paymentMethod': session.payment_method_types ? session.payment_method_types.join(',') : 'card',
          });
        }
      } catch (e) {
        console.error('Webhook DB update failed', e);
      }
      break;
    }
    case 'checkout.session.async_payment_failed':
    case 'payment_intent.payment_failed': {
      
      break;
    }
    default:
     
  }

  res.json({ received: true });
};
