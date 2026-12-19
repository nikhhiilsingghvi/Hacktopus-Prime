const mongoose = require('mongoose');

module.exports = mongoose.model('Report', new mongoose.Schema({
  reportNumber: { type: String, required: true },
  incidentType: { type: String, required: true, maxlength: 50 },
  description: { type: String, required: true, maxlength: 2000 },
  financialLoss: { type: Number, min: 0, default: 0 },
  // the rest of the form: date, place, reporter details and evidence notes
  details: { type: Map, of: String },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true }));
