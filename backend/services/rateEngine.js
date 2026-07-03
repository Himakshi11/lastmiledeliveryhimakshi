const RateCard = require('../models/RateCard');
const CODConfig = require('../models/CODConfig');
const { resolveZoneByPincode } = require('./zoneService');

const VOLUMETRIC_DIVISOR = 5000; 

function calculateVolumetricWeight({ l, b, h }) {
  return (l * b * h) / VOLUMETRIC_DIVISOR;
}


async function calculateCharge({ pickupPincode, dropPincode, dimensions, actualWeight, orderType, paymentType }) {
  const pickupZone = await resolveZoneByPincode(pickupPincode);
  const dropZone = await resolveZoneByPincode(dropPincode);

  const volumetricWeight = calculateVolumetricWeight(dimensions);
  const billableWeight = Math.max(actualWeight, volumetricWeight);

  const zoneRelation = String(pickupZone._id) === String(dropZone._id) ? 'intra' : 'inter';

  const rateCard = await RateCard.findOne({ orderType, zoneRelation });
  if (!rateCard) {
    const err = new Error(
      `No rate card configured for orderType="${orderType}", zoneRelation="${zoneRelation}". Ask admin to configure it.`
    );
    err.statusCode = 400;
    throw err;
  }

  const weightCharge = billableWeight * rateCard.ratePerKg;
  const baseCharge = rateCard.baseCharge;

  let codSurcharge = 0;
  if (paymentType === 'COD') {
    const codConfig = await CODConfig.findOne({ orderType });
    if (codConfig) {
      codSurcharge =
        codConfig.surchargeType === 'percent'
          ? ((baseCharge + weightCharge) * codConfig.surchargeValue) / 100
          : codConfig.surchargeValue;
    }
  }

  const totalCharge = Math.round((baseCharge + weightCharge + codSurcharge) * 100) / 100;

  return {
    pickupZone,
    dropZone,
    zoneRelation,
    volumetricWeight: Math.round(volumetricWeight * 100) / 100,
    billableWeight: Math.round(billableWeight * 100) / 100,
    rateCardUsed: { ratePerKg: rateCard.ratePerKg, baseCharge: rateCard.baseCharge },
    chargeBreakdown: {
      baseCharge,
      weightCharge: Math.round(weightCharge * 100) / 100,
      codSurcharge: Math.round(codSurcharge * 100) / 100,
      totalCharge,
    },
  };
}

module.exports = { calculateCharge, calculateVolumetricWeight };