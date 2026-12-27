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
  investmentRate: 4,
  investmentYears: 5,
  paymentFrequency: "monthly",
};

test("compare l’achat comptant et le prêt à taux fixe", () => {
  const result = calculateScenario(defaults);
  const fixedRate = result.options.find((option) => option.id === "fixed-rate");

  assert.equal(result.outTheDoor, 37950);
  assert.deepEqual(
    result.options.map((option) => option.id),
    ["cash", "fixed-rate"],
  );
  assert.equal(fixedRate.principal, 32950);
  assert.equal(fixedRate.schedule.length, 61);
  assert.equal(fixedRate.paymentCount, 60);
  assert.ok(fixedRate.paymentAmount > 0);
  assert.ok(fixedRate.presentValue < fixedRate.totalPayments);
});

test("calcule 26 versements par année pour une fréquence aux deux semaines", () => {
  const monthly = calculateScenario(defaults).options.find(
    (option) => option.id === "fixed-rate",
  );
  const biweekly = calculateScenario({
    ...defaults,
    paymentFrequency: "biweekly",
  }).options.find((option) => option.id === "fixed-rate");

  assert.equal(biweekly.paymentsPerYear, 26);
  assert.equal(biweekly.paymentCount, 130);
  assert.equal(biweekly.schedule.length, 131);
  assert.ok(biweekly.paymentAmount < monthly.paymentAmount);
  const biweeklyProjection = calculateScenario({
    ...defaults,
    paymentFrequency: "biweekly",
  }).investmentProjection;
  assert.equal(biweeklyProjection.contributionPeriods, 130);
  assert.ok(Math.abs(
    biweekly.schedule.reduce((sum, payment) => sum + payment.presentValue, 0) -
      biweekly.presentValue,
  ) < 1e-8);
});

test("rend le paiement comptant non admissible si les liquidités sont insuffisantes", () => {
  const result = calculateScenario(defaults);
  const cash = result.options.find((option) => option.id === "cash");

  assert.equal(cash.eligible, false);
  assert.equal(cash.presentValue, 37950);
  assert.equal(result.recommendedOptions.some((option) => option.id === "cash"), false);
});

test("traite un prêt sans intérêt et un rendement de placement nul", () => {
  const result = calculateScenario({
    ...defaults,
    fixedApr: 0,
    investmentRate: 0,
  });
  const fixedRate = result.options.find((option) => option.id === "fixed-rate");

  assert.equal(fixedRate.paymentAmount, 32950 / 60);
  assert.ok(Math.abs(fixedRate.presentValue - fixedRate.totalPayments) < 1e-8);
  assert.ok(Math.abs(result.investmentProjection.futureValue - 37950) < 1e-8);
  assert.ok(Math.abs(result.investmentProjection.investmentGain) < 1e-8);
});

test("projette les versements investis jusqu’au terme du prêt puis laisse croître le solde", () => {
  const result = calculateScenario({
    ...defaults,
    termYears: 1,
    investmentYears: 2,
  });
  const projection = result.investmentProjection;

  assert.equal(projection.contributionPeriods, 12);
  assert.equal(projection.schedule.length, 25);
  assert.ok(projection.schedule[12].contribution > 0);
  assert.equal(projection.schedule[13].contribution, 0);
  assert.ok(projection.futureValue > projection.schedule[12].balance);

  const shortPlacement = calculateScenario({
    ...defaults,
    investmentYears: 1,
  }).investmentProjection;
  assert.equal(shortPlacement.contributionPeriods, 12);
});

test("inclut le paiement immédiat et actualise les versements à la fin du mois", () => {
  assert.equal(computePresentValue(100, 0, 1, 4), 100);
  assert.ok(Math.abs(computePresentValue(0, 100, 1, 12) - 99.06004) < 0.001);
  assert.ok(Math.abs(
    computePresentValue(0, 100, 1, 12, 26) - 100 / Math.pow(1.12, 1 / 26),
  ) < 1e-8);
});

test("rejette un intervalle de paiement non reconnu", () => {
  assert.throws(
    () => calculateScenario({ ...defaults, paymentFrequency: "weekly" }),
    /intervalle de paiement/i,
  );
});

test("rejette une mise de fonds supérieure au coût", () => {
  assert.throws(
    () => calculateScenario({ ...defaults, cashDown: 40000 }),
    /mise de fonds/i,
  );
});

test("rejette un rendement et une durée de placement invalides", () => {
  assert.throws(
    () => calculateScenario({ ...defaults, investmentRate: -100 }),
    /rendement du placement/i,
  );
  assert.throws(
    () => calculateScenario({ ...defaults, investmentYears: 0 }),
    /durée du placement/i,
  );
});
