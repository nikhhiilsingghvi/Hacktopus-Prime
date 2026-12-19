const express = require('express');
const User = require('../models/User');
const Report = require('../models/Report');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();
router.use(protect, admin);

const handle = fn => (req, res, next) => fn(req, res).catch(next);

router.get('/overview', handle(async (req, res) => {
  const [users, reports, byType] = await Promise.all([
    User.find().select('username email role isActive lastLogin').sort({ createdAt: -1 }).limit(100),
    Report.find().sort({ createdAt: -1 }).limit(50),
    Report.aggregate([{ $group: { _id: '$incidentType', count: { $sum: 1 } } }, { $sort: { count: -1 } }])
  ]);
  res.json({ success: true, users, reports, byType });
}));

router.patch('/users/:id', handle(async (req, res) => {
  if (req.params.id === String(req.user._id)) {
    return res.status(400).json({ success: false, message: 'You cannot change your own account here' });
  }
  const changes = {};
  if (['user', 'moderator', 'admin'].includes(req.body.role)) changes.role = req.body.role;
  if (typeof req.body.isActive === 'boolean') changes.isActive = req.body.isActive;
  const user = await User.findByIdAndUpdate(req.params.id, changes, { new: true }).select('username email role isActive');
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, user });
}));

module.exports = router;
