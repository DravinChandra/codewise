export const SYSTEM = Object.freeze({
  targetUtilisation: 0.70,
  minimumInstances: 1,
  scaleUpDelayHours: 1,
  monthHours: 720,
  daysPerMonth: 30
});

export const RATE_CARD = Object.freeze({
  iaas: [
    { name: "IaaS VM Small", hourly: 4, capacity: 100 },
    { name: "IaaS VM Medium", hourly: 8, capacity: 200 },
    { name: "IaaS VM Large", hourly: 16, capacity: 400 }
  ],
  reservedDiscount: 0.40,
  paas: { name: "PaaS app instance", hourly: 6, capacity: 150 },
  saasPerUser: 150,
  storagePerGbMonth: 2,
  transferPerGb: 5,
  onPremise: { capitalCost: 240000, amortisationMonths: 36, monthlyUpkeep: 3000, capacity: 400 }
});
