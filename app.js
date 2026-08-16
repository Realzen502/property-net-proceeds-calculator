(function () {
  const form = document.getElementById("calculator-form");
  const resetButton = document.getElementById("reset-button");
  const results = document.getElementById("results");
  const placeholder = document.getElementById("placeholder");
  const errorBox = document.getElementById("error-box");
  const resultHero = document.getElementById("result-hero");
  const mortgageWarning = document.getElementById("mortgage-warning");
  const mobileSummary = document.getElementById("mobile-summary");
  const mobileNet = document.getElementById("mobile-net");

  const fields = {
    salePrice: document.getElementById("sale-price"),
    mortgageBalance: document.getElementById("mortgage-balance"),
    mortgagePenalty: document.getElementById("mortgage-penalty"),
    firstRate: document.getElementById("first-rate"),
    balanceRate: document.getElementById("balance-rate"),
    gstRate: document.getElementById("gst-rate"),
    legalFees: document.getElementById("legal-fees"),
    propertyTaxAdjustment: document.getElementById("property-tax"),
    otherSellingExpenses: document.getElementById("other-expenses"),
  };

  const errorIds = {
    salePrice: "sale-price-error",
    mortgageBalance: "mortgage-balance-error",
    mortgagePenalty: "mortgage-penalty-error",
    firstRate: "first-rate-error",
    balanceRate: "balance-rate-error",
    gstRate: "gst-rate-error",
    legalFees: "legal-fees-error",
    propertyTaxAdjustment: "property-tax-error",
    otherSellingExpenses: "other-expenses-error",
  };

  function readFormValues() {
    return {
      salePrice: fields.salePrice.value,
      mortgageBalance: fields.mortgageBalance.value,
      mortgagePenalty: fields.mortgagePenalty.value,
      firstRate: fields.firstRate.value,
      balanceRate: fields.balanceRate.value,
      gstRate: fields.gstRate.value,
      legalFees: fields.legalFees.value,
      propertyTaxAdjustment: fields.propertyTaxAdjustment.value,
      otherSellingExpenses: fields.otherSellingExpenses.value,
    };
  }

  function applyFormState(state) {
    Object.keys(fields).forEach((key) => {
      fields[key].value = state[key];
    });
  }

  function clearFieldErrors() {
    Object.values(fields).forEach((input) => {
      input.removeAttribute("aria-invalid");
    });
    Object.values(errorIds).forEach((id) => {
      const message = document.getElementById(id);
      if (message) {
        message.textContent = "";
      }
    });
  }

  function showFieldError(key, message) {
    const input = fields[key];
    if (input) {
      input.setAttribute("aria-invalid", "true");
    }
    const errorEl = document.getElementById(errorIds[key]);
    if (errorEl) {
      errorEl.textContent = message;
    }
  }

  function hideResults() {
    results.hidden = true;
    placeholder.hidden = false;
    errorBox.hidden = true;
    errorBox.textContent = "";
    mobileSummary.hidden = true;
    document.body.classList.remove("has-summary");
  }

  function showErrors(messages) {
    results.hidden = true;
    placeholder.hidden = false;
    errorBox.hidden = false;
    errorBox.textContent = messages.join(" ");
    mobileSummary.hidden = true;
    document.body.classList.remove("has-summary");
  }

  function commissionDetail(result) {
    const first = `${formatCADFromCents(result.firstBaseCents)} × ${formatPercent(result.firstRatePercent)}`;
    const remaining =
      result.remainingCents === 0
        ? "No remaining balance above $100,000"
        : `${formatCADFromCents(result.remainingCents)} × ${formatPercent(result.balanceRatePercent)}`;
    return `${first}. ${remaining}.`;
  }

  function renderResults(result) {
    document.getElementById("result-net").textContent = formatCADFromCents(
      result.estimatedNetProceedsCents
    );
    document.getElementById("net-formula").textContent =
      "Equity Before Selling Costs − Total Selling Costs";
    document.getElementById("result-sale-price").textContent = formatCADFromCents(
      result.salePriceCents
    );
    document.getElementById("result-mortgage").textContent = formatCADFromCents(
      result.mortgageBalanceCents
    );
    document.getElementById("result-commission").textContent = formatCADFromCents(
      result.totalCommissionCents
    );
    document.getElementById("commission-detail").textContent = commissionDetail(result);
    document.getElementById("result-gst").textContent = formatCADFromCents(
      result.gstOnCommissionCents
    );
    document.getElementById("gst-detail").textContent = `${formatPercent(result.gstRatePercent)} of total commission`;
    document.getElementById("result-legal").textContent = formatCADFromCents(
      result.legalFeesCents
    );
    document.getElementById("result-penalty").textContent = formatCADFromCents(
      result.mortgagePenaltyCents
    );
    document.getElementById("result-tax").textContent = formatCADFromCents(
      result.propertyTaxAdjustmentCents
    );
    document.getElementById("result-other").textContent = formatCADFromCents(
      result.otherSellingExpensesCents
    );
    document.getElementById("result-equity").textContent = formatCADFromCents(
      result.equityBeforeSellingCostsCents
    );
    document.getElementById("result-selling-costs").textContent = formatCADFromCents(
      result.totalSellingCostsCents
    );
    mobileNet.textContent = formatCADFromCents(result.estimatedNetProceedsCents);

    resultHero.classList.toggle("is-negative", result.isNegativeProceeds);
    mobileSummary.classList.toggle("is-negative", result.isNegativeProceeds);
    mortgageWarning.hidden = !result.mortgageExceedsSale;

    errorBox.hidden = true;
    errorBox.textContent = "";
    results.hidden = false;
    placeholder.hidden = true;
    mobileSummary.hidden = false;
    document.body.classList.add("has-summary");
    results.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearFieldErrors();

    const parsed = parseCalculatorForm(readFormValues());
    if (!parsed.ok) {
      Object.entries(parsed.errors).forEach(([key, message]) => {
        showFieldError(key, message);
      });
      showErrors(Object.values(parsed.errors));
      return;
    }

    renderResults(parsed.result);
  });

  resetButton.addEventListener("click", () => {
    applyFormState(resetFormState());
    clearFieldErrors();
    hideResults();
    fields.salePrice.focus();
  });
})();
