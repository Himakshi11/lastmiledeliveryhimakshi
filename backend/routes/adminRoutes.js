const express = require('express');
const router = express.Router();
const { protect, requireRole } = require('../middleware/authMiddleware');
const ctrl = require('../controllers/adminController');

router.use(protect, requireRole('admin'));

router.post('/zones', ctrl.createZone);
router.get('/zones', ctrl.listZones);

router.post('/areas', ctrl.createArea);
router.get('/areas', ctrl.listAreas);

router.post('/rate-cards', ctrl.upsertRateCard);
router.get('/rate-cards', ctrl.listRateCards);

router.post('/cod-config', ctrl.upsertCODConfig);
router.get('/cod-config', ctrl.listCODConfig);

router.get('/agents', ctrl.listAgents);
router.patch('/agents/:id', ctrl.updateAgent);

module.exports = router;