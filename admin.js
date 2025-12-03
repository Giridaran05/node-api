require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  const passwordHash = await bcrypt.hash("Admin123!", 10);

  const admin = await User.create({
    name: "Admin",
    email: "admin@example.com",
    passwordHash,
    role: "admin",
  });

  console.log("Admin created:", admin);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
