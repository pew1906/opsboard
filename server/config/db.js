const mongoose = require('mongoose');

// Connects once at start-up. If this fails the process exits, because the API is useless without data.
const connectDB = async (uri) => {
  try {
    await mongoose.connect(uri);
    console.log(`MongoDB connected: ${mongoose.connection.host}`);
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
