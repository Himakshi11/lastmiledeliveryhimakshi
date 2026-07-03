const Order = require('../models/Order');
const OrderStatusHistory = require('../models/OrderStatusHistory');
const Agent = require('../models/Agent');
const { calculateCharge } = require('../services/rateEngine');
const { findNearestAgent } = require('../services/assignmentEngine');
const { updateOrderStatus } = require('../services/statusService');

async function getQuote(req, res, next) {
  try {
    const { pickupAddress, dropAddress, dimensions, actualWeight, orderType, paymentType } = req.body;
    const quote = await calculateCharge({
      pickupPincode: pickupAddress.pincode,
      dropPincode: dropAddress.pincode,
      dimensions,
      actualWeight,
      orderType,
      paymentType,
    });
    res.json(quote);
  } catch (err) {
    next(err);
  }
}

async function createOrder(req, res, next) {
  try {
    const { pickupAddress, dropAddress, dimensions, actualWeight, orderType, paymentType, customerId } = req.body;

    const customer = req.user.role === 'admin' && customerId ? customerId : req.user._id;

    const quote = await calculateCharge({
      pickupPincode: pickupAddress.pincode,
      dropPincode: dropAddress.pincode,
      dimensions,
      actualWeight,
      orderType,
      paymentType,
    });

    const order = await Order.create({
      customer,
      createdByAdmin: req.user.role === 'admin' ? req.user._id : undefined,
      pickupAddress,
      dropAddress,
      pickupZone: quote.pickupZone._id,
      dropZone: quote.dropZone._id,
      dimensions,
      actualWeight,
      volumetricWeight: quote.volumetricWeight,
      billableWeight: quote.billableWeight,
      orderType,
      paymentType,
      chargeBreakdown: quote.chargeBreakdown,
      currentStatus: 'Created',
    });

    await OrderStatusHistory.create({
      order: order._id,
      status: 'Created',
      actor: req.user._id,
      actorRole: req.user.role,
    });

    res.status(201).json(order);
  } catch (err) {
    next(err);
  }
}

async function listOrders(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === 'customer') filter.customer = req.user._id;
    if (req.user.role === 'agent') {
      const agent = await Agent.findOne({ user: req.user._id });
      filter.agent = agent ? agent._id : null;
    }
    if (req.query.status) filter.currentStatus = req.query.status;
    if (req.query.zone) filter.$or = [{ pickupZone: req.query.zone }, { dropZone: req.query.zone }];
    if (req.query.agent) filter.agent = req.query.agent;

    const orders = await Order.find(filter)
      .populate('customer', 'name email')
      .populate('pickupZone', 'name')
      .populate('dropZone', 'name')
      .populate({ path: 'agent', populate: { path: 'user', select: 'name email' } })
      .sort('-createdAt');

    res.json(orders);
  } catch (err) {
    next(err);
  }
}

async function getOrderById(req, res, next) {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email')
      .populate('pickupZone', 'name')
      .populate('dropZone', 'name')
      .populate({ path: 'agent', populate: { path: 'user', select: 'name email' } });

    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (req.user.role === 'customer' && String(order.customer._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const history = await OrderStatusHistory.find({ order: order._id }).populate('actor', 'name role').sort('timestamp');

    res.json({ order, history });
  } catch (err) {
    next(err);
  }
}

async function manualAssign(req, res, next) {
  try {
    const { agentId } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    order.agent = agentId;
    await order.save();

    await updateOrderStatus({
      orderId: order._id,
      newStatus: 'Assigned',
      actorId: req.user._id,
      actorRole: req.user.role,
      note: 'Manually assigned by admin',
    });

    res.json(order);
  } catch (err) {
    next(err);
  }
}

async function autoAssign(req, res, next) {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const agent = await findNearestAgent(order.pickupZone, req.body.pickupCoords || null);

    order.agent = agent._id;
    await order.save();

    await updateOrderStatus({
      orderId: order._id,
      newStatus: 'Assigned',
      actorId: req.user._id,
      actorRole: req.user.role,
      note: `Auto-assigned to agent ${agent.user.name}`,
    });

    res.json(order);
  } catch (err) {
    next(err);
  }
}

async function changeStatus(req, res, next) {
  try {
    const { status, note } = req.body;
    const order = await updateOrderStatus({
      orderId: req.params.id,
      newStatus: status,
      actorId: req.user._id,
      actorRole: req.user.role,
      note,
    });
    res.json(order);
  } catch (err) {
    next(err);
  }
}

async function reschedule(req, res, next) {
  try {
    const { newDate } = req.body;
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.currentStatus !== 'Failed') {
      return res.status(400).json({ message: 'Only failed deliveries can be rescheduled' });
    }
    if (String(order.customer) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden' });
    }

    order.rescheduleDate = newDate;
    await order.save();

    await updateOrderStatus({
      orderId: order._id,
      newStatus: 'Rescheduled',
      actorId: req.user._id,
      actorRole: req.user.role,
      note: `Rescheduled to ${new Date(newDate).toDateString()}`,
    });

    try {
      const agent = await findNearestAgent(order.pickupZone);
      order.agent = agent._id;
      await order.save();
      await updateOrderStatus({
        orderId: order._id,
        newStatus: 'Assigned',
        actorId: req.user._id,
        actorRole: 'system',
        note: `Reassigned to agent ${agent.user.name} for rescheduled attempt`,
      });
    } catch (e) {
      console.warn('Reassignment after reschedule failed:', e.message);
    }

    res.json(order);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getQuote,
  createOrder,
  listOrders,
  getOrderById,
  manualAssign,
  autoAssign,
  changeStatus,
  reschedule,
};