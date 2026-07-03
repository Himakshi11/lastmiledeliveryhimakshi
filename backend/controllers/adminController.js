const Zone = require('../models/Zone');
const Area = require('../models/Area');
const RateCard = require('../models/RateCard');
const CODConfig = require('../models/CODConfig');
const Agent = require('../models/Agent');
const User = require('../models/User');

async function createZone(req, res, next) {
  try {
    const zone = await Zone.create(req.body);
    res.status(201).json(zone);
  } catch (err) {
    next(err);
  }
}

async function listZones(req, res, next) {
  try {
    res.json(await Zone.find().sort('name'));
  } catch (err) {
    next(err);
  }
}

// ---- Areas (pincode -> zone mapping) ----
async function createArea(req, res, next) {
  try {
    const area = await Area.create(req.body);
    res.status(201).json(area);
  } catch (err) {
    next(err);
  }
}

async function listAreas(req, res, next) {
  try {
    res.json(await Area.find().populate('zone', 'name'));
  } catch (err) {
    next(err);
  }
}

// ---- Rate Cards ----
async function upsertRateCard(req, res, next) {
  try {
    const { orderType, zoneRelation, baseCharge, ratePerKg } = req.body;
    const rateCard = await RateCard.findOneAndUpdate(
      { orderType, zoneRelation },
      { baseCharge, ratePerKg },
      { upsert: true, new: true, runValidators: true }
    );
    res.status(200).json(rateCard);
  } catch (err) {
    next(err);
  }
}

async function listRateCards(req, res, next) {
  try {
    res.json(await RateCard.find());
  } catch (err) {
    next(err);
  }
}

// ---- COD Config ----
async function upsertCODConfig(req, res, next) {
  try {
    const { orderType, surchargeType, surchargeValue } = req.body;
    const config = await CODConfig.findOneAndUpdate(
      { orderType },
      { surchargeType, surchargeValue },
      { upsert: true, new: true, runValidators: true }
    );
    res.status(200).json(config);
  } catch (err) {
    next(err);
  }
}

async function listCODConfig(req, res, next) {
  try {
    res.json(await CODConfig.find());
  } catch (err) {
    next(err);
  }
}

// ---- Agents ----
async function listAgents(req, res, next) {
  try {
    res.json(await Agent.find().populate('user', 'name email').populate('assignedZone', 'name'));
  } catch (err) {
    next(err);
  }
}

async function updateAgent(req, res, next) {
  try {
    const { assignedZone, isAvailable, currentLocation } = req.body;
    const agent = await Agent.findByIdAndUpdate(
      req.params.id,
      { assignedZone, isAvailable, currentLocation },
      { new: true }
    );
    res.json(agent);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createZone,
  listZones,
  createArea,
  listAreas,
  upsertRateCard,
  listRateCards,
  upsertCODConfig,
  listCODConfig,
  listAgents,
  updateAgent,
};