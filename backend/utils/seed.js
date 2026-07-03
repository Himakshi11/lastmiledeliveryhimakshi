require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');

const User = require('../models/User');
const Zone = require('../models/Zone');
const Area = require('../models/Area');
const RateCard = require('../models/RateCard');
const CODConfig = require('../models/CODConfig');
const Agent = require('../models/Agent');

async function seed() {
  await connectDB();

  const adminEmail = 'admin@example.com';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Admin',
      email: adminEmail,
      password: await bcrypt.hash('admin123', 10),
      role: 'admin',
    });
    console.log('Created admin user: admin@example.com / admin123');
  }

  // --- Zones ---
  const zoneNames = ['Zone A', 'Zone B', 'Zone C'];
  const zones = {};
  for (const name of zoneNames) {
    let zone = await Zone.findOne({ name });
    if (!zone) zone = await Zone.create({ name });
    zones[name] = zone;
  }

  // --- Area -> Zone mapping (sample pincodes) ---
  const areaMap = [
    { pincode: '110001', areaName: 'Connaught Place', zone: 'Zone A' },
    { pincode: '110002', areaName: 'Daryaganj', zone: 'Zone A' },
    { pincode: '400001', areaName: 'Fort', zone: 'Zone B' },
    { pincode: '400002', areaName: 'Kalbadevi', zone: 'Zone B' },
    { pincode: '560001', areaName: 'Bangalore GPO', zone: 'Zone C' },
    { pincode: '560002', areaName: 'Chickpet', zone: 'Zone C' },
  ];
  for (const a of areaMap) {
    const exists = await Area.findOne({ pincode: a.pincode });
    if (!exists) {
      await Area.create({ pincode: a.pincode, areaName: a.areaName, zone: zones[a.zone]._id });
    }
  }

  const rateCards = [
    { orderType: 'B2C', zoneRelation: 'intra', baseCharge: 30, ratePerKg: 10 },
    { orderType: 'B2C', zoneRelation: 'inter', baseCharge: 50, ratePerKg: 18 },
    { orderType: 'B2B', zoneRelation: 'intra', baseCharge: 40, ratePerKg: 8 },
    { orderType: 'B2B', zoneRelation: 'inter', baseCharge: 70, ratePerKg: 14 },
  ];
  for (const rc of rateCards) {
    await RateCard.findOneAndUpdate(
      { orderType: rc.orderType, zoneRelation: rc.zoneRelation },
      rc,
      { upsert: true }
    );
  }

  await CODConfig.findOneAndUpdate(
    { orderType: 'B2C' },
    { orderType: 'B2C', surchargeType: 'flat', surchargeValue: 25 },
    { upsert: true }
  );
  await CODConfig.findOneAndUpdate(
    { orderType: 'B2B' },
    { orderType: 'B2B', surchargeType: 'flat', surchargeValue: 40 },
    { upsert: true }
  );

  // --- Sample agent ---
  const agentEmail = 'agent1@example.com';
  let agentUser = await User.findOne({ email: agentEmail });
  if (!agentUser) {
    agentUser = await User.create({
      name: 'Agent One',
      email: agentEmail,
      password: await bcrypt.hash('agent123', 10),
      role: 'agent',
    });
    await Agent.create({
      user: agentUser._id,
      assignedZone: zones['Zone A']._id,
      currentLocation: { lat: 28.6315, lng: 77.2167 },
      isAvailable: true,
    });
    console.log('Created agent user: agent1@example.com / agent123 (Zone A)');
  }

  console.log('Seed complete.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
