import { getMovements, getEmployeeById } from './storage';
import { numberToWords } from '../utils/numberToWords';

export function calcHoursOutside(departureTime, returnTime) {
  const [dh, dm] = departureTime.split(':').map(Number);
  const [rh, rm] = returnTime.split(':').map(Number);
  const dep = dh * 60 + dm;
  const ret = rh * 60 + rm;
  let diff = ret - dep;
  if (diff < 0) diff += 24 * 60; // crossed midnight
  return Math.round((diff / 60) * 100) / 100;
}

export function getDABracket(hours, fullDailyRate) {
  if (hours < 3) return { percent: 30, label: '< 3 hours', amount: Math.round(fullDailyRate * 0.30) };
  if (hours <= 12) return { percent: 70, label: '3 – 12 hours', amount: Math.round(fullDailyRate * 0.70) };
  return { percent: 100, label: '> 12 hours', amount: fullDailyRate };
}

const MOVEMENT_TYPE_MAP = {
  travel: 'travel', local_travel: 'local_travel', hq: 'hq',
  nh: 'nh', leave: 'leave', complementary_rest: 'complementary_rest',
};

function getDAPercent(movementType, daPercentages) {
  if (!daPercentages) return null;
  const key = MOVEMENT_TYPE_MAP[movementType] || movementType;
  const pct = daPercentages[key];
  if (pct !== undefined && pct !== null) return pct;
  return null;
}

export function getDAForMovement(hours, fullDailyRate, movementType, daPercentages) {
  const overridePct = getDAPercent(movementType, daPercentages);
  if (overridePct !== null) {
    return {
      percent: overridePct,
      label: `${overridePct}% (${movementType || 'default'})`,
      amount: Math.round(fullDailyRate * (overridePct / 100)),
    };
  }
  const bracket = getDABracket(hours, fullDailyRate);
  return { ...bracket, amount: Math.round(fullDailyRate * (bracket.percent / 100)) };
}

export function calculateDayTotals(movements, rateConfig) {
  return movements.map(m => {
    const hours = m.useCalculatedHours
      ? calcHoursOutside(m.departureTime, m.returnTime)
      : m.hoursOutsideHQ;
    const daBracket = getDAForMovement(hours, rateConfig.fullDailyDARate, m.movementType, rateConfig.daPercentages);
    const ta = calculateTravelAmount(m.travelMode, m.distanceKm, m.amountSpent, rateConfig);
    const conveyance = m.conveyanceClaimed ? rateConfig.conveyancePerTrip : 0;
    const hotel = m.hotelAmount || 0;
    const da = daBracket.amount;
    return { ...m, hoursOutside: hours, da, ta, conveyance, hotel };
  });
}

export function calculateTravelAmount(travelMode, distanceKm, amountSpent, rateConfig) {
  // All modes now use the amount actually spent
  return Math.round(amountSpent || 0);
}

export function calculateMonthTotals(employeeId, month, rateConfig) {
  const movements = getMovements(month).filter(m => m.employeeId === employeeId);
  const days = calculateDayTotals(movements, rateConfig);
  const nhphDays = movements.filter(m => m.holiday).length;
  const daTotal = days.reduce((s, d) => s + d.da, 0);
  const taTotal = days.reduce((s, d) => s + d.ta, 0);
  const conveyanceTotal = days.reduce((s, d) => s + d.conveyance, 0);
  const hotelTotal = days.reduce((s, d) => s + d.hotel, 0);
  const emp = getEmployeeById(employeeId);
  const mobileTotal = (emp && emp.mobile && Number(emp.mobile) > 0) ? Number(emp.mobile) : 0;
  const birthdayTotal = 0; // handled separately
  const nhphTotal = nhphDays * rateConfig.nhphPerDay;
  const grandTotal = daTotal + taTotal + conveyanceTotal + mobileTotal + hotelTotal + birthdayTotal + nhphTotal;

  return {
    daTotal, taTotal, conveyanceTotal, hotelTotal, mobileTotal, birthdayTotal, nhphTotal, grandTotal,
    days,
    amountInWords: numberToWords(grandTotal),
  };
}
