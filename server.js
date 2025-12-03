require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const path = require('path');

const authRoutes = require('./routes/auth');
const shipmentRoutes = require('./routes/shipment.route');
const pickupRoutes = require('./routes/pickup.route');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
    methods: ['GET','POST','PUT','DELETE'],
  }
});

app.use(cors());
app.use(express.json());

const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/courier';
mongoose.connect(MONGO, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(()=> console.log('Mongo connected'))
  .catch(err => { console.error(err); process.exit(1); });


app.use('/api/auth', authRoutes);
app.use('/api/shipments', shipmentRoutes(io)); 
app.use('/api/pickups', pickupRoutes(io));

app.get('/', (req,res)=> res.json({ ok: true }));


io.on('connection', socket => {
  console.log('socket connected', socket.id);

  socket.on('joinShipment', ({ shipmentId }) => {
    if (!shipmentId) return;
    socket.join(`shipment_${shipmentId}`);
    console.log(`${socket.id} joined shipment_${shipmentId}`);
  });

  socket.on('leaveShipment', ({ shipmentId }) => {
    socket.leave(`shipment_${shipmentId}`);
  });


  socket.on('adminUpdate', data => {
   
    if (data?.shipmentId) {
      io.to(`shipment_${data.shipmentId}`).emit('shipmentUpdate', data);
    }
  });

  socket.on('disconnect', ()=> {
    console.log('socket disconnect', socket.id);
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, ()=> console.log(`Server running on ${PORT}`));
