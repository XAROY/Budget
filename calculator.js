(function (root, factory) {
  const calculator = factory();

  if (typeof module !== "undefined" && module.exports) {
    module.exports = calculator;
  } else {
    root.CarFinance = calculator;
  }
})(globalThis, function () {
  "use strict";

  function validateInput(input) {
    const requiredNumbers = [
      "vehiclePrice",
      "taxRate",
      "fees",
      "cashDown",
      "fixedApr",
      "termYears",
      "discountRate",
      "fixedInterestAmount",
      "principalReduction",
    ];

    for (const key of requiredNumbers) {
      if (!Number.isFinite(input[key])) {
        throw new RangeError("Tous les champs doivent contenir un nombre valide.");
      }
    }

    if (input.vehiclePrice <= 0) {
      throw new RangeError("Le prix du véhicule doit être supérieur à zéro.");
    }
    if (input.taxRate < 0 || input.taxRate > 100) {
      throw new RangeError("Le taux de taxes doit être entre 0 % et 100 %.");
    }
    if (input.fees < 0 || input.cashDown < 0) {
      throw new RangeError("Les frais et la mise de fonds ne peuvent pas être négatifs.");
    }
    if (input.fixedApr < 0) {
      throw new RangeError("Le taux du prêt ne peut pas être négatif.");
    }
    if (!Number.isInteger(input.termYears) || input.termYears < 1 || input.termYears > 40) {
      throw new RangeError("La durée doit être un nombre entier d’années entre 1 et 40.");
    }
    if (input.discountRate <= -100) {
      throw new RangeError("Le taux d’actualisation doit être supérieur à -100 %.");
    }
    if (input.fixedInterestAmount < 0 || input.principalReduction < 0) {
      throw new RangeError("Les intérêts et la réduction du capital ne peuvent pas être négatifs.");
    }
  }

  function computePresentValue(upfrontPayment, monthlyPayment, months, annualDiscountRate) {
    const monthlyDiscountRate = Math.pow(1 + annualDiscountRate / 100, 1 / 12) - 1;
    let presentValue = upfrontPayment;

    for (let month = 1; month <= months; month += 1) {
      presentValue += monthlyPayment / Math.pow(1 + monthlyDiscountRate, month);
    }

    return presentValue;
  }

  function createSchedule(upfrontPayment, monthlyPayment, months, annualDiscountRate) {
    const monthlyDiscountRate = Math.pow(1 + annualDiscountRate / 100, 1 / 12) - 1;
    const schedule = [
      {
        month: 0,
        payment: upfrontPayment,
        presentValue: upfrontPayment,
      },
    ];

    for (let month = 1; month <= months; month += 1) {
      schedule.push({
        month,
        payment: monthlyPayment,
        presentValue: monthlyPayment / Math.pow(1 + monthlyDiscountRate, month),
      });
    }

    return schedule;
  }

  function createOption({
    id,
    name,
    description,
    upfrontPayment,
    principal,
    principalReductionApplied = 0,
    monthlyPayment,
    months,
    interest,
    annualDiscountRate,
    eligible = true,
  }) {
    const totalPayments = upfrontPayment + monthlyPayment * months;

    return {
      id,
      name,
      description,
      upfrontPayment,
      principal,
      principalReductionApplied,
      monthlyPayment,
      months,
      interest,
      totalPayments,
      presentValue: computePresentValue(
        upfrontPayment,
        monthlyPayment,
        months,
        annualDiscountRate,
      ),
      schedule: createSchedule(
        upfrontPayment,
        monthlyPayment,
        months,
        annualDiscountRate,
      ),
      eligible,
    };
  }

  function calculateScenario(input) {
    validateInput(input);

    const outTheDoor = input.vehiclePrice * (1 + input.taxRate / 100) + input.fees;
    const principalAfterDownPayment = outTheDoor - input.cashDown;
    if (principalAfterDownPayment < 0) {
      throw new RangeError("La mise de fonds ne peut pas dépasser le coût total du véhicule.");
    }

    const months = input.termYears * 12;
    const monthlyApr = input.fixedApr / 100 / 12;
    const fixedRatePayment =
      principalAfterDownPayment === 0
        ? 0
        : monthlyApr === 0
          ? principalAfterDownPayment / months
          : (principalAfterDownPayment * monthlyApr) /
            (1 - Math.pow(1 + monthlyApr, -months));
    const fixedRateTotalInterest =
      fixedRatePayment * months - principalAfterDownPayment;
    const principalReductionApplied = Math.min(
      input.principalReduction,
      principalAfterDownPayment,
    );
    const reducedPrincipal = principalAfterDownPayment - principalReductionApplied;
    const fixedInterest = reducedPrincipal === 0 ? 0 : input.fixedInterestAmount;
    const fixedInterestPayment = (reducedPrincipal + fixedInterest) / months;

    const options = [
      createOption({
        id: "cash",
        name: "Achat comptant",
        description: "Le coût total est payé aujourd’hui, sans intérêts.",
        upfrontPayment: outTheDoor,
        principal: 0,
        monthlyPayment: 0,
        months: 0,
        interest: 0,
        annualDiscountRate: input.discountRate,
        eligible: input.cashDown >= outTheDoor,
      }),
      createOption({
        id: "fixed-rate",
        name: "Prêt à taux fixe",
        description: "Versements mensuels amortis au taux annuel indiqué.",
        upfrontPayment: input.cashDown,
        principal: principalAfterDownPayment,
        monthlyPayment: fixedRatePayment,
        months,
        interest: Math.max(0, fixedRateTotalInterest),
        annualDiscountRate: input.discountRate,
      }),
      createOption({
        id: "fixed-interest",
        name: "Intérêts fixes et capital réduit",
        description: "Intérêts totaux répartis sur les versements; réduction appliquée au capital.",
        upfrontPayment: input.cashDown,
        principal: reducedPrincipal,
        principalReductionApplied,
        monthlyPayment: fixedInterestPayment,
        months,
        interest: fixedInterest,
        annualDiscountRate: input.discountRate,
      }),
    ];
    const eligibleOptions = options.filter((option) => option.eligible);
    const lowestPresentValue = Math.min(
      ...eligibleOptions.map((option) => option.presentValue),
    );
    const winners = eligibleOptions.filter(
      (option) => Math.abs(option.presentValue - lowestPresentValue) < 0.005,
    );

    return {
      outTheDoor,
      cashDown: input.cashDown,
      months,
      lowestPresentValue,
      recommendedOptions: winners,
      options,
    };
  }

  return { calculateScenario, computePresentValue };
});
