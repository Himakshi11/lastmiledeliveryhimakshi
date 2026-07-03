const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String },
    pincode: { type: String, required: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdByAdmin: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // set if admin created on behalf of customer

    pickupAddress: { type: addressSchema, required: true },
    dropAddress: { type: addressSchema, required: true },
    pickupZone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
    dropZone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },

    dimensions: {
      l: { type: Number, required: true },
      b: { type: Number, required: true },
      h: { type: Number, required: true },
    },
    actualWeight: { type: Number, required: true },
    volumetricWeight: { type: Number, required: true },
    billableWeight: { type: Number, required: true },

    orderType: { type: String, enum: ['B2B', 'B2C'], required: true },
    paymentType: { type: String, enum: ['Prepaid', 'COD'], required: true },

    chargeBreakdown: {
      baseCharge: Number,
      weightCharge: Number,
      codSurcharge: Number,
      totalCharge: Number,
    },

    currentStatus: {
      type: String,
      enum: ['Created', 'Assigned', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed', 'Rescheduled'],
      default: 'Created',
    },

    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent', default: null },

    rescheduleDate: { type: Date, default: null },
    failureReason: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
