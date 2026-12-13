const mongoose = require("mongoose");
const runMigrations = require("./migrate");

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB Connected");
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
  await runMigrations();
};

module.exports = connectDB;
