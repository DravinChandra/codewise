import { RATE_CARD, SYSTEM } from "../config/rateCard.js";

const ceil = Math.ceil;
const safe = (n, fallback=0) => Number.isFinite(Number(n)) ? Math.max(0, Number(n)) : fallback;
const total = (compute, storage, transfer) => ({ compute, storage, transfer, total: compute + storage + transfer });

export function buildEstimate(input = {}) {
  const users = Math.max(1, safe(input.users, 1));
  const storageGb = safe(input.storageGb);
  const dataOutGb = safe(input.dataOutGb);
  const traffic = Array.isArray(input.traffic) && input.traffic.length === 24
    ? input.traffic.map(v => safe(v)) : Array(24).fill(0);

  const osControl = Boolean(input.osControl);
  const campusData = Boolean(input.campusData);
  let serviceModel = osControl ? "IaaS" : "PaaS";
  let deploymentModel = campusData ? (osControl ? "Hybrid" : "Private") : "Public";
  let reason = osControl
    ? "Your workload requires OS-level control, so IaaS provides virtual-machine and operating-system flexibility."
    : "Your workload does not require OS-level control, so PaaS reduces infrastructure administration.";
  if (campusData) reason += " The campus-only data constraint makes a private deployment preferable; with OS control, a hybrid design balances local control and cloud elasticity.";

  const avgInstances = (capacity) => traffic.reduce((sum, req) => sum + Math.max(SYSTEM.minimumInstances, ceil(req / (capacity * SYSTEM.targetUtilisation))), 0);
  const peakRequests = Math.max(...traffic);
  const peakHour = traffic.indexOf(peakRequests);
  const peakIaas = Math.max(SYSTEM.minimumInstances, ceil(peakRequests / (400 * SYSTEM.targetUtilisation)));
  const peakPaas = Math.max(SYSTEM.minimumInstances, ceil(peakRequests / (RATE_CARD.paas.capacity * SYSTEM.targetUtilisation)));

  const small = total(avgInstances(100) * RATE_CARD.iaas[0].hourly * 30, storageGb * RATE_CARD.storagePerGbMonth, dataOutGb * RATE_CARD.transferPerGb);
  const medium = total(avgInstances(200) * RATE_CARD.iaas[1].hourly * 30, storageGb * RATE_CARD.storagePerGbMonth, dataOutGb * RATE_CARD.transferPerGb);
  const large = total(avgInstances(400) * RATE_CARD.iaas[2].hourly * 30, storageGb * RATE_CARD.storagePerGbMonth, dataOutGb * RATE_CARD.transferPerGb);
  // Reserved capacity is committed for all 720 hours of the 30-day month.
  const reservedCompute = peakIaas * SYSTEM.monthHours * RATE_CARD.iaas[2].hourly * (1 - RATE_CARD.reservedDiscount);
  const reserved = total(reservedCompute, storageGb * RATE_CARD.storagePerGbMonth, dataOutGb * RATE_CARD.transferPerGb);
  const paas = total(avgInstances(RATE_CARD.paas.capacity) * RATE_CARD.paas.hourly * 30, storageGb * RATE_CARD.storagePerGbMonth, dataOutGb * RATE_CARD.transferPerGb);
  const saas = total(users * RATE_CARD.saasPerUser, storageGb * RATE_CARD.storagePerGbMonth, dataOutGb * RATE_CARD.transferPerGb);
  const onPrem = total(RATE_CARD.onPremise.capitalCost / RATE_CARD.onPremise.amortisationMonths + RATE_CARD.onPremise.monthlyUpkeep, storageGb * RATE_CARD.storagePerGbMonth, dataOutGb * RATE_CARD.transferPerGb);

  const options = {
    iaasSmall: { name: "IaaS Small", ...small },
    iaasMedium: { name: "IaaS Medium", ...medium },
    iaasLarge: { name: "IaaS Large", ...large },
    reservedIaas: { name: "Reserved IaaS", ...reserved },
    paas: { name: "PaaS", ...paas },
    saas: { name: "SaaS", ...saas },
    onPremise: { name: "On-premise", ...onPrem }
  };
  const lowest = Object.values(options).reduce((a,b)=>a.total<=b.total?a:b);

  // Elasticity model: desired capacity is calculated from current traffic; scale-up is delayed one hour.
  // The provisioned count is raised at the next hour. Scale-down is immediate when demand falls.
  const hours = [];
  let provisioned = SYSTEM.minimumInstances;
  let pending = null;
  let fixedPeakCost = 0;
  let scaledCompute = 0;
  let totalRequired = 0;
  let totalProvisioned = 0;
  const breachHours = [];
  traffic.forEach((requests, hour) => {
    if (pending !== null) { provisioned = Math.max(provisioned, pending); pending = null; }
    const requiredInstances = Math.max(SYSTEM.minimumInstances, ceil(requests / (RATE_CARD.paas.capacity * SYSTEM.targetUtilisation)));
    provisioned = Math.min(provisioned, Math.max(requiredInstances, SYSTEM.minimumInstances));
    if (requiredInstances > provisioned) {
      breachHours.push(hour);
      pending = requiredInstances;
    }
    const servingInstances = provisioned;
    if (hour < 23) {
      const nextRequired = Math.max(SYSTEM.minimumInstances, ceil(traffic[hour+1] / (RATE_CARD.paas.capacity * SYSTEM.targetUtilisation)));
      if (nextRequired > provisioned) pending = nextRequired;
    }
    hours.push({ hour, requests, requiredInstances, provisionedInstances: servingInstances });
    totalRequired += requiredInstances;
    totalProvisioned += servingInstances;
    scaledCompute += servingInstances * RATE_CARD.paas.hourly;
    fixedPeakCost += peakPaas * RATE_CARD.paas.hourly;
  });
  const fixedMonthly = fixedPeakCost * 30;
  const scaledMonthly = scaledCompute * 30;
  const savings = Math.max(0, fixedMonthly - scaledMonthly);
  const wastePercent = totalProvisioned ? Math.max(0, Math.round((totalProvisioned-totalRequired)/totalProvisioned*100)) : 0;

  return {
    system: SYSTEM,
    recommendation: { serviceModel, deploymentModel, reason },
    costs: {
      options,
      onDemandIaas: options.iaasLarge,
      reservedIaas: options.reservedIaas,
      paas: options.paas,
      saas: options.saas,
      onPremise: options.onPremise,
      lowest
    },
    scaling: {
      hours, peakRequests, peakHour, peakInstances: peakPaas,
      scaledCompute: scaledMonthly, savings,
      savingsPercent: fixedMonthly ? Math.round(savings/fixedMonthly*100) : 0,
      wastePercent, breachHours
    }
  };
}
