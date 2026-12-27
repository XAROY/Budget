(function (root, factory) {
  const calculator = factory();

  if (typeof module !== "undefined" && module.exports) {
    module.exports = calculator;
  } else {
    root.CarFinance = calculator;
  }
})(globalThis, function () {
  "use strict";

  const paymentIntervals = {
    monthly: {
      paymentsPerYear: 12,
      label: "par mois",
      paymentLabel: "Versement mensuel",
      periodLabel: "Mois",
    },
    biweekly: {
      paymentsPerYear: 26,
      label: "aux deux semaines",
      paymentLabel: "Versement aux deux semaines",
      periodLabel: "Période de deux semaines",
    },
  };

  function validateInput(input) {
    const requiredNumbers = [
      "vehiclePrice",
      "taxRate",
      "fees",
      "cashDown",
      "fixedApr",
      "termYears",
      "investmentRate",
      "investmentYears",
    ];

    for (const key of requiredNumbers) {
      if (!Number.isFinite(input[key])) {
        throw new RangeError("Tous les champs doivent contenir un nombre valide.");
      }
    }

    if (!Object.hasOwn(paymentIntervals, input.paymentFrequency)) {
      throw new RangeError("Choisissez un intervalle de paiement valide.");
    }
    if (input.vehiclePrice <= 0) {
      throw new RangeError("Le montant de l’achat doit être supérieur à zéro.");
    }
    if (input.taxRate < 0 || input.taxRate > 100) {
      throw new RangeError("Le taux de taxes doit être entre 0 % et 100 %.");
    }
    if (input.fees < 0 || input.cashDown < 0) {
      throw new RangeError("Les frais et la mise de fonds ne peuvent pas être négatifs.");
    }
    if (input.fixedApr < 0) {
      throw new RangeError("Le taux d’intérêt ne peut pas être négatif.");
    }
    if (!Number.isInteger(input.termYears) || input.termYears < 1 || input.termYears > 40) {
      throw new RangeError("La durée doit être un nombre entier d’années entre 1 et 40.");
    }
    if (input.investmentRate <= -100) {
      throw new RangeError("Le rendement du placement doit être supérieur à -100 %.");
    }
    if (!Number.isInteger(input.investmentYears) || input.investmentYears < 1 || input.investmentYears > 40) {
      throw new RangeError("La durée du placement doit être un nombre entier d’années entre 1 et 40.");
    }

    return paymentIntervals[input.paymentFrequency];
  }

  function computePresentValue(
    upfrontPayment,
    paymentAmount,
    paymentCount,
    annualInvestmentRate,
    paymentsPerYear = 12,
  ) {
    const periodDiscountRate = Math.pow(
      1 + annualInvestmentRate / 100,
      1 / paymentsPerYear,
    ) - 1;
    let presentValue = upfrontPayment;

    for (let period = 1; period <= paymentCount; period += 1) {
      presentValue += paymentAmount / Math.pow(1 + periodDiscountRate, period);
    }

    return presentValue;
  }

  function createSchedule(
    upfrontPayment,
    paymentAmount,
    paymentCount,
    annualInvestmentRate,
    paymentsPerYear,
  ) {
    const periodDiscountRate = Math.pow(
      1 + annualInvestmentRate / 100,
      1 / paymentsPerYear,
    ) - 1;
    const schedule = [
      {
        period: 0,
        payment: upfrontPayment,
        presentValue: upfrontPayment,
      },
    ];

    for (let period = 1; period <= paymentCount; period += 1) {
      schedule.push({
        period,
        payment: paymentAmount,
        presentValue: paymentAmount / Math.pow(1 + periodDiscountRate, period),
      });
    }

    return schedule;
  }

  function createInvestmentProjection({
    initialInvestment,
    contributionAmount,
    contributionPeriods,
    investmentYears,
    annualInvestmentRate,
    paymentsPerYear,
  }) {
    const periodCount = investmentYears * paymentsPerYear;
    const actualContributionPeriods = Math.min(contributionPeriods, periodCount);
    const periodicReturn =
      Math.pow(1 + annualInvestmentRate / 100, 1 / paymentsPerYear) - 1;
    let balance = initialInvestment;
    const schedule = [
      {
        period: 0,
        contribution: initialInvestment,
        balance,
      },
    ];

    for (let period = 1; period <= periodCount; period += 1) {
      balance *= 1 + periodicReturn;
      const contribution = period <= actualContributionPeriods ? contributionAmount : 0;
      balance += contribution;
      schedule.push({ period, contribution, balance });
    }

    const totalContributions =
      initialInvestment + contributionAmount * actualContributionPeriods;
    return {
      initialInvestment,
      contributionAmount,
      contributionPeriods: actualContributionPeriods,
      totalContributions,
      investmentGain: balance - totalContributions,
      futureValue: balance,
      schedule,
    };
  }

  function createOption({
    id,
    name,
    description,
    upfrontPayment,
    principal,
    paymentAmount,
    paymentCount,
    paymentsPerYear,
    paymentIntervalLabel,
    paymentLabel,
    interest,
    annualInvestmentRate,
    eligible = true,
  }) {
    const totalPayments = upfrontPayment + paymentAmount * paymentCount;

    return {
      id,
      name,
      description,
      upfrontPayment,
      principal,
      paymentAmount,
      paymentCount,
      paymentsPerYear,
      paymentIntervalLabel,
      paymentLabel,
      interest,
      totalPayments,
      presentValue: computePresentValue(
        upfrontPayment,
        paymentAmount,
        paymentCount,
        annualInvestmentRate,
        paymentsPerYear,
      ),
      schedule: createSchedule(
        upfrontPayment,
        paymentAmount,
        paymentCount,
        annualInvestmentRate,
        paymentsPerYear,
      ),
      eligible,
    };
  }

  function calculateScenario(input) {
    const interval = validateInput(input);
    const outTheDoor = input.vehiclePrice * (1 + input.taxRate / 100) + input.fees;
    const principalAfterDownPayment = outTheDoor - input.cashDown;
    if (principalAfterDownPayment < 0) {
      throw new RangeError("La mise de fonds ne peut pas dépasser le coût total de l’achat.");
    }

    const paymentCount = input.termYears * interval.paymentsPerYear;
    const periodicApr = input.fixedApr / 100 / interval.paymentsPerYear;
    const fixedRatePayment =
      principalAfterDownPayment === 0
        ? 0
        : periodicApr === 0
          ? principalAfterDownPayment / paymentCount
          : (principalAfterDownPayment * periodicApr) /
            (1 - Math.pow(1 + periodicApr, -paymentCount));
    const fixedRateTotalInterest =
      fixedRatePayment * paymentCount - principalAfterDownPayment;
    const sharedInterval = {
      paymentCount,
      paymentsPerYear: interval.paymentsPerYear,
      paymentIntervalLabel: interval.label,
      paymentLabel: interval.paymentLabel,
      annualInvestmentRate: input.investmentRate,
    };

    const options = [
      createOption({
        ...sharedInterval,
        id: "cash",
        name: "Achat comptant",
        description: "Le coût total est payé aujourd’hui, sans intérêts.",
        upfrontPayment: outTheDoor,
        principal: 0,
        paymentAmount: 0,
        paymentCount: 0,
        interest: 0,
        eligible: input.cashDown >= outTheDoor,
      }),
      createOption({
        ...sharedInterval,
        id: "fixed-rate",
        name: "Prêt à taux fixe",
        description: `Taux annuel appliqué au solde, avec des versements ${interval.label}.`,
        upfrontPayment: input.cashDown,
        principal: principalAfterDownPayment,
        paymentAmount: fixedRatePayment,
        interest: Math.max(0, fixedRateTotalInterest),
      }),
    ];
    const investmentProjection = createInvestmentProjection({
      initialInvestment: input.cashDown,
      contributionAmount: fixedRatePayment,
      contributionPeriods: paymentCount,
      investmentYears: input.investmentYears,
      annualInvestmentRate: input.investmentRate,
      paymentsPerYear: interval.paymentsPerYear,
    });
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
      termYears: input.termYears,
      investmentYears: input.investmentYears,
      investmentRate: input.investmentRate,
      paymentFrequency: input.paymentFrequency,
      paymentsPerYear: interval.paymentsPerYear,
      paymentCount,
      paymentIntervalLabel: interval.label,
      paymentLabel: interval.paymentLabel,
      lowestPresentValue,
      recommendedOptions: winners,
      options,
      investmentProjection,
    };
  }

  return { calculateScenario, computePresentValue };
});
