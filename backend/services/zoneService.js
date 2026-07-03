const Area = require('../models/Area');


async function resolveZoneByPincode(pincode) {
  const area = await Area.findOne({ pincode }).populate('zone');
  if (!area) {
    const err = new Error(`No zone mapping found for pincode "${pincode}". Ask admin to map this area to a zone.`);
    err.statusCode = 400;
    throw err;
  }
  return area.zone; 
}

module.exports = { resolveZoneByPincode };