const mongoose = require('mongoose');

    const areaSchema = new mongoose.Schema(
  {
    pincode: { type: String, required: true, unique: true, trim: true },
    areaName: { type: String, trim: true },
    zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Area', areaSchema);
