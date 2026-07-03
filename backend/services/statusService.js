const Order = require('../models/Order');
const OrderStatusHistory = require('../models/OrderStatusHistory');
const User = require('../models/User');
const { sendStatusEmail } = require('./notifyService');


async function updateOrderStatus({ orderId, newStatus, actorId, actorRole, note = '' }) {
  const order = await Order.findById(orderId).populate('customer', 'name email');
  if (!order) {
    const err = new Error('Order not found');
    err.statusCode = 404;
    throw err;
  }

  order.currentStatus = newStatus;
  if (newStatus === 'Failed') {
    order.failureReason = note || 'Delivery attempt failed';
  }
  await order.save();

  await OrderStatusHistory.create({
    order: order._id,
    status: newStatus,
    actor: actorId,
    actorRole,
    note,
  });

  sendStatusEmail({
    toEmail: order.customer.email,
    customerName: order.customer.name,
    orderId: order._id,
    status: newStatus,
    extra: note,
  });

  return order;
}

module.exports = { updateOrderStatus };