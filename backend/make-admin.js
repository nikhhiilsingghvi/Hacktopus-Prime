// Usage: node make-admin.js you@example.com   (sign up in the app first)
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const result = await User.updateOne({ email: String(process.argv[2]).toLowerCase() }, { role: 'admin' });
  console.log(result.matchedCount ? 'Now an admin' : 'No user with that email');
  await mongoose.disconnect();
})();
