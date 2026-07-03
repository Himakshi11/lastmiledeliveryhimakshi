const mongoose = require('mongoose');

const codConfigSchema = new mongoose.Schema(
  {
    orderType: { type: String, enum: ['B2B', 'B2C'], required: true, unique: true },
    surchargeType: { type: String, enum: ['flat', 'percent'], default: 'flat' },
    surchargeValue: { type: Number, required: true, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CODConfig', codConfigSchema);