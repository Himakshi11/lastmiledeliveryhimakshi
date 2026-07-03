const express = require('express');
const router = express.Router();
const { protect, requireRole } = require('../middleware/authMiddleware');
const ctrl = require('../controllers/orderController');

router.use(protect);

router.post('/quote', ctrl.getQuote); // any logged-in role can preview a charge
router.post('/', ctrl.createOrder); // customer or admin
router.get('/', ctrl.listOrders); // role-scoped list
router.get('/:id', ctrl.getOrderById);

router.post('/:id/assign', requireRole('admin'), ctrl.manualAssign);
router.post('/:id/auto-assign', requireRole('admin'), ctrl.autoAssign);
router.patch('/:id/status', requireRole('agent', 'admin'), ctrl.changeStatus);
router.post('/:id/reschedule', requireRole('customer', 'admin'), ctrl.reschedule);

module.exports = router;