(() => {
  const form = document.getElementById("calculator-form");
  const fields = [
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
  const optionNames = {
    cash: "Achat comptant",
    "fixed-rate": "Prêt à taux fixe",
    "fixed-interest": "Intérêts fixes et capital réduit",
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
      const reductionFact =
        option.id === "fixed-interest"
          ? `<div><dt>Réduction appliquée</dt><dd>${formatMoney(option.principalReductionApplied)}</dd></div>`
          : "";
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
          ${reductionFact}
          <div><dt>Total payé</dt><dd>${formatMoney(option.totalPayments)}</dd></div>
        </dl>`;
      container.append(article);
    }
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
        <span class="recommendation-mark" aria-hidden="true">✓</span>
        <div><p class="recommendation-label">Option la plus avantageuse</p>
        <p class="recommendation-main">${names}</p>
        <p class="recommendation-copy">Valeur actualisée : ${formatMoney(scenario.lowestPresentValue)} · Paiements ${scenario.paymentIntervalLabel}.</p></div>`;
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
