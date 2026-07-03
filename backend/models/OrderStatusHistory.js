const mongoose = require('mongoose');


const orderStatusHistorySchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
    status: { type: String, required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    actorRole: { type: String, enum: ['customer', 'agent', 'admin', 'system'], required: true },
    note: { type: String },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

orderStatusHistorySchema.index({ order: 1, timestamp: 1 });

module.exports = mongoose.model('OrderStatusHistory', orderStatusHistorySchema);