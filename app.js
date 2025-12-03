require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const bodyParser = require('body-parser'); 

const authRoutes = require('./routes/auth.routes');
const shipmentRoutes = require('./routes/shipment.route');
const pickupRoutes = require('./routes/pickup.routes');
const paymentsRoutes = require('./routes/payments.routes'); 

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || true,
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
}));


app.post(
  '/api/payments/webhook',
  bodyParser.raw({ type: 'application/json' }),
  
  (req, res, next) => {
    try {
     
      const paymentsCtrl = require('./controllers/payments.controller');
      return paymentsCtrl.webhookHandler(req, res);
    } catch (err) {
      return next(err);
    }
  }
);


app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(globalLimiter);


app.use('/api/auth', authRoutes);
app.use('/api/shipments', shipmentRoutes);
app.use('/api/pickup', pickupRoutes);
app.use('/api/payments', paymentsRoutes); 

app.get('/', (req, res) => res.send('OK'));

app.use((req, res, next) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err, req, res, next) => {
  console.error(err && (err.stack || err));
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error'
  });
});

module.exports = app;
