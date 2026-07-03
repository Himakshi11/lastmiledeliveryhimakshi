const mongoose = require('mongoose');

 
const rateCardSchema = new mongoose.Schema(
  {
    orderType: { type: String, enum: ['B2B', 'B2C'], required: true },
    zoneRelation: { type: String, enum: ['intra', 'inter'], required: true },
    baseCharge: { type: Number, required: true, default: 0 },
    ratePerKg: { type: Number, required: true },
  },
  { timestamps: true }
);

rateCardSchema.index({ orderType: 1, zoneRelation: 1 }, { unique: true });

module.exports = mongoose.model('RateCard', rateCardSchema);