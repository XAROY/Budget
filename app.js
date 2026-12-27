(() => {
  const form = document.getElementById("calculator-form");
  const fields = [
    "vehiclePrice",
    "taxRate",
    "fees",
    "cashDown",
    "fixedApr",
    "termYears",
    "investmentRate",
    "investmentYears",
  ];
  const inputByName = Object.fromEntries(
    fields.map((name) => [name, form.elements.namedItem(name)]),
  );
  const money = new Intl.NumberFormat("fr-CA", {
    style: "currency",
    currency: "CAD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const number = new Intl.NumberFormat("fr-CA", {
    maximumFractionDigits: 0,
  });
  const percent = new Intl.NumberFormat("fr-CA", {
    maximumFractionDigits: 2,
  });
  const optionNames = {
    cash: "Achat comptant",
    "fixed-rate": "Prêt à taux fixe",
  };
  const cashDownInput = document.getElementById("cash-down");
  const cashDownRange = document.getElementById("cash-down-range");
  const formError = document.getElementById("form-error");

  function formatMoney(value) {
    return money.format(value);
  }

  function updateRangeMaximum() {
    if (
      inputByName.vehiclePrice.value.trim() === "" ||
      inputByName.taxRate.value.trim() === "" ||
      inputByName.fees.value.trim() === ""
    ) {
      return;
    }
    const price = Number(inputByName.vehiclePrice.value);
    const taxRate = Number(inputByName.taxRate.value);
    const fees = Number(inputByName.fees.value);
    if (
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isFinite(taxRate) ||
      taxRate < 0 ||
      taxRate > 100 ||
      !Number.isFinite(fees) ||
      fees < 0
    ) {
      return;
    }

    const maximum = Math.max(0, price * (1 + taxRate / 100) + fees);
    cashDownRange.max = String(maximum);
    document.getElementById("range-maximum").textContent = formatMoney(maximum);
    if (cashDownInput.value.trim() === "") {
      return;
    }
    const cashDown = Number(cashDownInput.value);
    if (Number.isFinite(cashDown)) {
      cashDownInput.value = String(Math.min(cashDown, maximum));
      cashDownRange.value = cashDownInput.value;
    }
  }

  function getInput() {
    const values = Object.fromEntries(
      fields.map((name) => {
        const value = inputByName[name].value.trim();
        return [name, value === "" ? Number.NaN : Number(value)];
      }),
    );

    return {
      ...values,
      paymentFrequency: form.elements.namedItem("paymentFrequency").value,
    };
  }

  function renderOptions(scenario) {
    const container = document.getElementById("option-results");
    container.replaceChildren();
    for (const option of scenario.options) {
      const article = document.createElement("article");
      article.className = `option-card${option.eligible ? "" : " option-unavailable"}`;
      const eligibility = option.eligible
        ? '<span class="status-badge">Possible</span>'
        : '<span class="status-badge status-muted">Liquidités insuffisantes</span>';
      const paymentLabel = option.id === "cash" ? "Versements" : option.paymentLabel;
      article.innerHTML = `
        <div class="option-card-heading">
          <span class="option-dot dot-${option.id}" aria-hidden="true"></span>
          <h3>${optionNames[option.id]}</h3>
          ${eligibility}
        </div>
        <p class="option-description">${option.description}</p>
        <p class="option-main-value">${formatMoney(option.presentValue)}</p>
        <p class="option-value-caption">en dollars d’aujourd’hui</p>
        <dl class="option-facts">
          <div><dt>Aujourd’hui</dt><dd>${formatMoney(option.upfrontPayment)}</dd></div>
          <div><dt>${paymentLabel}</dt><dd>${formatMoney(option.paymentAmount)}</dd></div>
          <div><dt>Capital emprunté</dt><dd>${formatMoney(option.principal)}</dd></div>
          <div><dt>Intérêts totaux</dt><dd>${formatMoney(option.interest)}</dd></div>
          <div><dt>Total payé</dt><dd>${formatMoney(option.totalPayments)}</dd></div>
        </dl>`;
      container.append(article);
    }

    const projection = scenario.investmentProjection;
    const investmentCard = document.createElement("article");
    investmentCard.className = "option-card investment-card";
    investmentCard.innerHTML = `
      <div class="option-card-heading">
        <span class="option-dot dot-investment" aria-hidden="true"></span>
        <h3>Ne pas acheter et investir</h3>
        <span class="status-badge">Projection</span>
      </div>
      <p class="option-description">Investir la mise de fonds aujourd’hui, puis l’équivalent des versements du prêt à taux fixe.</p>
      <p class="option-main-value">${formatMoney(projection.futureValue)}</p>
      <p class="option-value-caption">solde estimé après ${number.format(scenario.investmentYears)} ans</p>
      <dl class="option-facts">
        <div><dt>Mise de fonds investie aujourd’hui</dt><dd>${formatMoney(projection.initialInvestment)}</dd></div>
        <div><dt>Épargne par période</dt><dd>${formatMoney(projection.contributionAmount)}</dd></div>
        <div><dt>Capital investi</dt><dd>${formatMoney(projection.totalContributions)}</dd></div>
        <div><dt>Rendement estimé</dt><dd>${formatMoney(projection.investmentGain)}</dd></div>
      </dl>`;
    container.append(investmentCard);
  }

  function renderComparison(scenario) {
    const best = scenario.lowestPresentValue;
    const winners = new Set(scenario.recommendedOptions.map((option) => option.id));
    const comparison = document.getElementById("comparison-table");
    const bars = document.getElementById("comparison-bars");
    comparison.replaceChildren();
    bars.replaceChildren();
    document.getElementById("payment-column").textContent = scenario.paymentLabel;

    for (const option of scenario.options) {
      const row = document.createElement("tr");
      if (winners.has(option.id)) {
        row.className = "best-row";
      }
      const cells = [
        optionNames[option.id],
        formatMoney(option.upfrontPayment),
        formatMoney(option.paymentAmount),
        formatMoney(option.interest),
        formatMoney(option.totalPayments),
        formatMoney(option.presentValue),
      ];
      for (const [index, value] of cells.entries()) {
        const cell = document.createElement(index === 0 ? "th" : "td");
        if (index === 0) {
          cell.scope = "row";
        }
        cell.textContent = value;
        row.append(cell);
      }
      const eligibilityCell = document.createElement("td");
      eligibilityCell.textContent = option.eligible
        ? winners.has(option.id)
          ? "Meilleure valeur"
          : "Possible"
        : "Non abordable avec les liquidités indiquées";
      eligibilityCell.className = "eligibility-cell";
      row.append(eligibilityCell);
      comparison.append(row);

      if (option.eligible) {
        const bar = document.createElement("div");
        bar.className = "bar-row";
        const width = best === 0 ? 100 : (best / option.presentValue) * 100;
        bar.innerHTML = `
          <div class="bar-label"><span>${optionNames[option.id]}</span><strong>${formatMoney(option.presentValue)}</strong></div>
          <div class="bar-track" role="img" aria-label="${optionNames[option.id]} : ${formatMoney(option.presentValue)}">
            <span class="bar-fill fill-${option.id}${winners.has(option.id) ? " fill-best" : ""}" style="width: ${width}%"></span>
          </div>`;
        bars.append(bar);
      }
    }
  }

  function renderSchedules(scenario) {
    const container = document.getElementById("schedules");
    container.replaceChildren();
    for (const option of scenario.options) {
      const details = document.createElement("details");
      details.className = "schedule-option";
      const summary = document.createElement("summary");
      summary.textContent =
        option.id === "cash"
          ? `${optionNames.cash} — 1 paiement`
          : `${optionNames[option.id]} — ${number.format(option.paymentCount)} versements ${scenario.paymentIntervalLabel}`;
      details.append(summary);
      const wrapper = document.createElement("div");
      wrapper.className = "table-wrap schedule-table-wrap";
      const table = document.createElement("table");
      table.innerHTML = `
        <thead><tr><th scope="col">Échéance</th><th scope="col">Paiement</th><th scope="col">Valeur actualisée</th></tr></thead>
        <tbody></tbody>`;
      const body = table.querySelector("tbody");
      for (const payment of option.schedule) {
        const row = document.createElement("tr");
        const due =
          payment.period === 0
            ? "Aujourd’hui"
            : `${scenario.paymentIntervalLabel} · ${number.format(payment.period)}`;
        for (const value of [due, formatMoney(payment.payment), formatMoney(payment.presentValue)]) {
          const cell = document.createElement("td");
          cell.textContent = value;
          row.append(cell);
        }
        body.append(row);
      }
      wrapper.append(table);
      details.append(wrapper);
      container.append(details);
    }

    const projection = scenario.investmentProjection;
    const investmentDetails = document.createElement("details");
    investmentDetails.className = "schedule-option";
    const investmentSummary = document.createElement("summary");
    investmentSummary.textContent =
      `Ne pas acheter — placement sur ${number.format(scenario.investmentYears)} ans`;
    investmentDetails.append(investmentSummary);
    const investmentTable = document.createElement("table");
    investmentTable.innerHTML = `
      <thead><tr><th scope="col">Période</th><th scope="col">Somme investie</th><th scope="col">Solde estimé</th></tr></thead>
      <tbody></tbody>`;
    const investmentBody = investmentTable.querySelector("tbody");
    for (const entry of projection.schedule) {
      const row = document.createElement("tr");
      const due =
        entry.period === 0
          ? "Aujourd’hui"
          : `${scenario.paymentIntervalLabel} · ${number.format(entry.period)}`;
      for (const value of [due, formatMoney(entry.contribution), formatMoney(entry.balance)]) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      }
      investmentBody.append(row);
    }
    const investmentWrapper = document.createElement("div");
    investmentWrapper.className = "table-wrap schedule-table-wrap";
    investmentWrapper.append(investmentTable);
    investmentDetails.append(investmentWrapper);
    container.append(investmentDetails);
  }

  function update() {
    updateRangeMaximum();
    try {
      const scenario = CarFinance.calculateScenario(getInput());
      formError.hidden = true;
      formError.textContent = "";
      document.getElementById("vehicle-total").textContent =
        `Coût total : ${formatMoney(scenario.outTheDoor)}`;

      const recommendation = document.getElementById("recommendation");
      const names = scenario.recommendedOptions
        .map((option) => optionNames[option.id])
        .join(" et ");
      recommendation.innerHTML = `
        <p class="recommendation-label">Résumé final</p>
        <p class="recommendation-main">Meilleure valeur actualisée à l’achat : ${names} (${formatMoney(scenario.lowestPresentValue)}).</p>
        <p class="recommendation-copy">Sans achat : en investissant ${formatMoney(scenario.investmentProjection.initialInvestment)} aujourd’hui et ${formatMoney(scenario.investmentProjection.contributionAmount)} ${scenario.paymentIntervalLabel} pendant ${number.format(scenario.investmentProjection.contributionPeriods / scenario.paymentsPerYear)} ans, vous pourriez accumuler ${formatMoney(scenario.investmentProjection.futureValue)} après ${number.format(scenario.investmentYears)} ans, au rendement estimé de ${percent.format(scenario.investmentRate)} %.</p>
        <p class="recommendation-copy">La projection suppose que vous épargnez les versements évités; elle ne tient pas compte de la valeur de revente ni du besoin d’un véhicule.</p>`;
      renderOptions(scenario);
      renderComparison(scenario);
      renderSchedules(scenario);
    } catch (error) {
      if (!(error instanceof RangeError)) {
        throw error;
      }
      formError.textContent = error.message;
      formError.hidden = false;
      document.getElementById("vehicle-total").textContent = "";
      document.getElementById("recommendation").replaceChildren();
      document.getElementById("option-results").replaceChildren();
      document.getElementById("comparison-table").replaceChildren();
      document.getElementById("comparison-bars").replaceChildren();
      document.getElementById("schedules").replaceChildren();
    }
  }

  form.addEventListener("input", update);
  form.addEventListener("change", update);
  cashDownRange.addEventListener("input", () => {
    cashDownInput.value = cashDownRange.value;
    update();
  });
  cashDownInput.addEventListener("input", () => {
    cashDownRange.value = cashDownInput.value;
    update();
  });

  update();
})();
