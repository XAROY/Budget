const assert = require("node:assert/strict");
const test = require("node:test");
const { calculateScenario, computePresentValue } = require("../calculator.js");

const defaults = {
  vehiclePrice: 35000,
  taxRate: 5,
  fees: 1200,
  cashDown: 5000,
  fixedApr: 7.49,
  termYears: 5,
  discountRate: 4,
  fixedInterestAmount: 5500,
  principalReduction: 2000,
};

test("calcule le coût total, les versements et la valeur actualisée", () => {
  const result = calculateScenario(defaults);
  const fixedRate = result.options.find((option) => option.id === "fixed-rate");
  const fixedInterest = result.options.find((option) => option.id === "fixed-interest");

  assert.equal(result.outTheDoor, 37950);
  assert.equal(fixedRate.principal, 32950);
  assert.equal(fixedRate.schedule.length, 61);
  assert.ok(fixedRate.monthlyPayment > 0);
  assert.ok(fixedRate.presentValue < fixedRate.totalPayments);
  assert.equal(fixedInterest.principal, 30950);
  assert.equal(fixedInterest.interest, 5500);
  assert.ok(Math.abs(fixedInterest.totalPayments - 41450) < 1e-8);
});

test("rend le paiement comptant non admissible si les liquidités sont insuffisantes", () => {
  const result = calculateScenario(defaults);
  const cash = result.options.find((option) => option.id === "cash");

  assert.equal(cash.eligible, false);
  assert.equal(cash.presentValue, 37950);
  assert.equal(result.recommendedOptions.some((option) => option.id === "cash"), false);
});

test("traite un prêt sans intérêt et un taux d’actualisation nul", () => {
  const result = calculateScenario({
    ...defaults,
    fixedApr: 0,
    discountRate: 0,
  });
  const fixedRate = result.options.find((option) => option.id === "fixed-rate");

  assert.equal(fixedRate.monthlyPayment, 32950 / 60);
  assert.ok(Math.abs(fixedRate.presentValue - fixedRate.totalPayments) < 1e-8);
});

test("inclut le paiement immédiat et actualise les versements à la fin du mois", () => {
  assert.equal(computePresentValue(100, 0, 1, 4), 100);
  assert.ok(Math.abs(computePresentValue(0, 100, 1, 12) - 99.06004) < 0.001);
});

test("rejette une mise de fonds supérieure au coût et plafonne la réduction au solde", () => {
  assert.throws(
    () => calculateScenario({ ...defaults, cashDown: 40000 }),
    /mise de fonds/i,
  );
  const result = calculateScenario({
    ...defaults,
    cashDown: 36950,
    principalReduction: 2000,
  });
  const fixedInterest = result.options.find((option) => option.id === "fixed-interest");

  assert.equal(fixedInterest.principal, 0);
  assert.equal(fixedInterest.principalReductionApplied, 1000);
  assert.equal(fixedInterest.interest, 0);
});
