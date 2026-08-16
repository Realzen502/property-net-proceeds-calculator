const FIRST_TIER_DOLLARS = 100000;
const FIRST_TIER_CENTS = FIRST_TIER_DOLLARS * 100;

const CAD_FORMATTER = new Intl.NumberFormat("en-CA", {
  style: "currency",
  currency: "CAD",
});

const PERCENT_FORMATTER = new Intl.NumberFormat("en-CA", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 4,
});

function getDefaultFormState() {
  return {
    salePrice: "",
    mortgageBalance: "",
    mortgagePenalty: "",
    firstRate: "7",
    balanceRate: "2.5",
    gstRate: "5",
    legalFees: "",
    propertyTaxAdjustment: "",
    otherSellingExpenses: "",
  };
}

function dollarsToCents(dollars) {
  return Math.round(Number(dollars) * 100);
}

function centsToDollars(cents) {
  return cents / 100;
}

function normalizeMoneyString(raw) {
  return String(raw)
    .trim()
    .replace(/CAD/gi, "")
    .replace(/CA\$/gi, "")
    .replace(/\$/g, "")
    .replace(/,/g, "")
    .replace(/\s/g, "");
}

function parseMoneyInput(raw, options) {
  const fieldLabel = options.fieldLabel;
  const allowBlankAsZero = Boolean(options.allowBlankAsZero);
  const allowZero = options.allowZero !== false;
  const requiredMessage = options.requiredMessage || `Enter the ${fieldLabel}.`;

  if (raw == null) {
    if (allowBlankAsZero) {
      return { ok: true, cents: 0 };
    }
    return { ok: false, error: requiredMessage };
  }

  const trimmed = String(raw).trim();
  if (!trimmed) {
    if (allowBlankAsZero) {
      return { ok: true, cents: 0 };
    }
    return { ok: false, error: requiredMessage };
  }

  const normalized = normalizeMoneyString(trimmed);
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return {
      ok: false,
      error: `${capitalize(fieldLabel)} must be a valid dollar amount.`,
    };
  }

  const dollars = Number(normalized);
  if (!Number.isFinite(dollars)) {
    return {
      ok: false,
      error: `${capitalize(fieldLabel)} must be a valid dollar amount.`,
    };
  }
  if (dollars < 0) {
    return {
      ok: false,
      error: `${capitalize(fieldLabel)} cannot be negative.`,
    };
  }
  if (!allowZero && dollars === 0) {
    return {
      ok: false,
      error: `${capitalize(fieldLabel)} must be greater than zero.`,
    };
  }

  return { ok: true, cents: dollarsToCents(dollars) };
}

function parsePercentInput(raw, fieldLabel) {
  if (raw == null) {
    return { ok: false, error: `Enter the ${fieldLabel}.` };
  }

  const trimmed = String(raw).trim();
  if (!trimmed) {
    return { ok: false, error: `Enter the ${fieldLabel}.` };
  }

  const normalized = trimmed.replace(/%/g, "").replace(/\s/g, "");
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return { ok: false, error: `${capitalize(fieldLabel)} must be a valid number.` };
  }

  const percent = Number(normalized);
  if (!Number.isFinite(percent)) {
    return { ok: false, error: `${capitalize(fieldLabel)} must be a valid number.` };
  }
  if (percent < 0) {
    return { ok: false, error: `${capitalize(fieldLabel)} cannot be negative.` };
  }
  if (percent > 100) {
    return { ok: false, error: `${capitalize(fieldLabel)} cannot exceed 100%.` };
  }

  return { ok: true, percent };
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function calculateCommission(salePriceCents, firstRatePercent, balanceRatePercent) {
  const firstBaseCents = Math.min(Math.max(salePriceCents, 0), FIRST_TIER_CENTS);
  const remainingCents = Math.max(0, salePriceCents - FIRST_TIER_CENTS);

  const firstCommissionCents = Math.round(firstBaseCents * (firstRatePercent / 100));
  const remainingCommissionCents = Math.round(remainingCents * (balanceRatePercent / 100));

  return {
    salePriceCents,
    firstBaseCents,
    remainingCents,
    firstCommissionCents,
    remainingCommissionCents,
    totalCommissionCents: firstCommissionCents + remainingCommissionCents,
  };
}

function calculateNetProceeds(input) {
  const commission = calculateCommission(
    input.salePriceCents,
    input.firstRatePercent,
    input.balanceRatePercent
  );
  const gstOnCommissionCents = Math.round(
    commission.totalCommissionCents * (input.gstRatePercent / 100)
  );
  const legalFeesCents = input.legalFeesCents;
  const mortgagePenaltyCents = input.mortgagePenaltyCents;
  const propertyTaxAdjustmentCents = input.propertyTaxAdjustmentCents;
  const otherSellingExpensesCents = input.otherSellingExpensesCents;
  const mortgageBalanceCents = input.mortgageBalanceCents;

  const totalSellingCostsCents =
    commission.totalCommissionCents +
    gstOnCommissionCents +
    legalFeesCents +
    mortgagePenaltyCents +
    propertyTaxAdjustmentCents +
    otherSellingExpensesCents;

  const equityBeforeSellingCostsCents = input.salePriceCents - mortgageBalanceCents;
  const estimatedNetProceedsCents = equityBeforeSellingCostsCents - totalSellingCostsCents;

  return {
    ...commission,
    gstRatePercent: input.gstRatePercent,
    firstRatePercent: input.firstRatePercent,
    balanceRatePercent: input.balanceRatePercent,
    gstOnCommissionCents,
    legalFeesCents,
    mortgagePenaltyCents,
    propertyTaxAdjustmentCents,
    otherSellingExpensesCents,
    mortgageBalanceCents,
    totalSellingCostsCents,
    equityBeforeSellingCostsCents,
    estimatedNetProceedsCents,
    mortgageExceedsSale: mortgageBalanceCents > input.salePriceCents,
    isNegativeProceeds: estimatedNetProceedsCents < 0,
  };
}

function formatCADFromCents(cents) {
  return CAD_FORMATTER.format(centsToDollars(cents));
}

function formatPercent(value) {
  return `${PERCENT_FORMATTER.format(Number(value))}%`;
}

function parseCalculatorForm(values) {
  const salePrice = parseMoneyInput(values.salePrice, {
    fieldLabel: "property sale price",
    allowZero: true,
    allowBlankAsZero: false,
  });
  const mortgageBalance = parseMoneyInput(values.mortgageBalance, {
    fieldLabel: "outstanding mortgage balance",
    allowZero: true,
    allowBlankAsZero: true,
  });
  const mortgagePenalty = parseMoneyInput(values.mortgagePenalty, {
    fieldLabel: "mortgage penalty",
    allowZero: true,
    allowBlankAsZero: true,
  });
  const firstRate = parsePercentInput(
    values.firstRate,
    "commission % on first $100,000"
  );
  const balanceRate = parsePercentInput(
    values.balanceRate,
    "commission % on balance"
  );
  const gstRate = parsePercentInput(values.gstRate, "GST % on commission");
  const legalFees = parseMoneyInput(values.legalFees, {
    fieldLabel: "legal / notary fees",
    allowZero: true,
    allowBlankAsZero: true,
  });
  const propertyTaxAdjustment = parseMoneyInput(values.propertyTaxAdjustment, {
    fieldLabel: "property tax adjustment",
    allowZero: true,
    allowBlankAsZero: true,
  });
  const otherSellingExpenses = parseMoneyInput(values.otherSellingExpenses, {
    fieldLabel: "other selling expenses",
    allowZero: true,
    allowBlankAsZero: true,
  });

  const fields = {
    salePrice,
    mortgageBalance,
    mortgagePenalty,
    firstRate,
    balanceRate,
    gstRate,
    legalFees,
    propertyTaxAdjustment,
    otherSellingExpenses,
  };

  const errors = {};
  Object.entries(fields).forEach(([key, result]) => {
    if (!result.ok) {
      errors[key] = result.error;
    }
  });

  if (Object.keys(errors).length) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    result: calculateNetProceeds({
      salePriceCents: salePrice.cents,
      mortgageBalanceCents: mortgageBalance.cents,
      mortgagePenaltyCents: mortgagePenalty.cents,
      firstRatePercent: firstRate.percent,
      balanceRatePercent: balanceRate.percent,
      gstRatePercent: gstRate.percent,
      legalFeesCents: legalFees.cents,
      propertyTaxAdjustmentCents: propertyTaxAdjustment.cents,
      otherSellingExpensesCents: otherSellingExpenses.cents,
    }),
  };
}

function resetFormState() {
  return getDefaultFormState();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    FIRST_TIER_DOLLARS,
    FIRST_TIER_CENTS,
    getDefaultFormState,
    resetFormState,
    parseMoneyInput,
    parsePercentInput,
    parseCalculatorForm,
    calculateCommission,
    calculateNetProceeds,
    formatCADFromCents,
    formatPercent,
    dollarsToCents,
    centsToDollars,
  };
}
