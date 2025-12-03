require('dotenv').config();
const mongoose = require('mongoose');

if (!process.env.MONGO_URI) {
  console.error('MONGO_URI missing in .env');
  process.exit(1);
}

mongoose.connect(process.env.MONGO_URI)
  .then(() => { console.log('✅ Mongo connected'); process.exit(0); })
  .catch(err => { console.error('❌ connect error', err); process.exit(1); });
