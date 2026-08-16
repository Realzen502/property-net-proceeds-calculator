const assert = require("assert");
const {
  parseMoneyInput,
  parsePercentInput,
  parseCalculatorForm,
  calculateCommission,
  calculateNetProceeds,
  getDefaultFormState,
  resetFormState,
  formatCADFromCents,
  formatPercent,
  dollarsToCents,
} = require("../calculator.js");

function expectEqual(actual, expected, message) {
  assert.strictEqual(actual, expected, message);
}

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`PASS  ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL  ${name}`);
    console.error(`      ${error.message}`);
  }
}

function exampleInputs() {
  return {
    salePrice: "1000000",
    mortgageBalance: "500000",
    mortgagePenalty: "5000",
    firstRate: "7",
    balanceRate: "2.5",
    gstRate: "5",
    legalFees: "2000",
    propertyTaxAdjustment: "1000",
    otherSellingExpenses: "500",
  };
}

test("1. sale price below $100,000 uses only the first-tier rate", () => {
  const result = calculateCommission(dollarsToCents(80000), 7, 2.5);
  expectEqual(result.firstBaseCents, dollarsToCents(80000));
  expectEqual(result.remainingCents, 0);
  expectEqual(result.firstCommissionCents, 560000);
  expectEqual(result.remainingCommissionCents, 0);
  expectEqual(result.totalCommissionCents, 560000);
});

test("2. sale price exactly $100,000 has no remaining balance", () => {
  const result = calculateCommission(dollarsToCents(100000), 7, 2.5);
  expectEqual(result.firstBaseCents, dollarsToCents(100000));
  expectEqual(result.remainingCents, 0);
  expectEqual(result.firstCommissionCents, 700000);
  expectEqual(result.remainingCommissionCents, 0);
  expectEqual(result.totalCommissionCents, 700000);
});

test("3. sale price above $100,000 splits both portions", () => {
  const result = calculateCommission(dollarsToCents(250000), 5, 2);
  expectEqual(result.firstCommissionCents, 500000);
  expectEqual(result.remainingCommissionCents, 300000);
  expectEqual(result.totalCommissionCents, 800000);
});

test("4. $1,000,000 at 7% / 2.5% returns $29,500 total commission", () => {
  const result = calculateCommission(dollarsToCents(1000000), 7, 2.5);
  expectEqual(result.firstCommissionCents, 700000);
  expectEqual(result.remainingCommissionCents, 2250000);
  expectEqual(result.totalCommissionCents, 2950000);
  expectEqual(formatCADFromCents(result.totalCommissionCents), "$29,500.00");
});

test("5. GST is 5% of total commission", () => {
  const result = calculateNetProceeds({
    salePriceCents: dollarsToCents(1000000),
    mortgageBalanceCents: 0,
    mortgagePenaltyCents: 0,
    firstRatePercent: 7,
    balanceRatePercent: 2.5,
    gstRatePercent: 5,
    legalFeesCents: 0,
    propertyTaxAdjustmentCents: 0,
    otherSellingExpensesCents: 0,
  });
  expectEqual(result.totalCommissionCents, 2950000);
  expectEqual(result.gstOnCommissionCents, 147500);
  expectEqual(formatCADFromCents(result.gstOnCommissionCents), "$1,475.00");
});

test("6. complete $460,525 net proceeds example", () => {
  const parsed = parseCalculatorForm(exampleInputs());
  expectEqual(parsed.ok, true);
  const result = parsed.result;
  expectEqual(result.totalCommissionCents, 2950000);
  expectEqual(result.gstOnCommissionCents, 147500);
  expectEqual(result.legalFeesCents, 200000);
  expectEqual(result.mortgagePenaltyCents, 500000);
  expectEqual(result.propertyTaxAdjustmentCents, 100000);
  expectEqual(result.otherSellingExpensesCents, 50000);
  expectEqual(result.equityBeforeSellingCostsCents, 50000000);
  expectEqual(result.totalSellingCostsCents, 3947500);
  expectEqual(result.estimatedNetProceedsCents, 46052500);
  expectEqual(formatCADFromCents(result.equityBeforeSellingCostsCents), "$500,000.00");
  expectEqual(formatCADFromCents(result.totalSellingCostsCents), "$39,475.00");
  expectEqual(formatCADFromCents(result.estimatedNetProceedsCents), "$460,525.00");
});

test("7. zero expenses leave only commission and GST", () => {
  const result = calculateNetProceeds({
    salePriceCents: dollarsToCents(1000000),
    mortgageBalanceCents: dollarsToCents(500000),
    mortgagePenaltyCents: 0,
    firstRatePercent: 7,
    balanceRatePercent: 2.5,
    gstRatePercent: 5,
    legalFeesCents: 0,
    propertyTaxAdjustmentCents: 0,
    otherSellingExpensesCents: 0,
  });
  expectEqual(result.totalSellingCostsCents, 2950000 + 147500);
  expectEqual(result.estimatedNetProceedsCents, 50000000 - 3097500);
  expectEqual(formatCADFromCents(result.estimatedNetProceedsCents), "$469,025.00");
});

test("8. decimal values are supported for rates and expenses", () => {
  const parsed = parseCalculatorForm({
    salePrice: "$200,000.50",
    mortgageBalance: "50,000.25",
    mortgagePenalty: "100.75",
    firstRate: "6.25%",
    balanceRate: "2.75",
    gstRate: "5",
    legalFees: "1500.50",
    propertyTaxAdjustment: "250.25",
    otherSellingExpenses: "99.99",
  });
  expectEqual(parsed.ok, true);
  const result = parsed.result;
  expectEqual(result.salePriceCents, 20000050);
  expectEqual(result.firstCommissionCents, 625000);
  expectEqual(result.remainingCommissionCents, 275001);
  expectEqual(result.totalCommissionCents, 900001);
  expectEqual(result.gstOnCommissionCents, 45000);
  expectEqual(result.legalFeesCents, 150050);
  expectEqual(result.mortgagePenaltyCents, 10075);
  expectEqual(result.propertyTaxAdjustmentCents, 25025);
  expectEqual(result.otherSellingExpensesCents, 9999);
});

test("9. negative proceeds are displayed as a negative amount", () => {
  const result = calculateNetProceeds({
    salePriceCents: dollarsToCents(100000),
    mortgageBalanceCents: dollarsToCents(150000),
    mortgagePenaltyCents: dollarsToCents(5000),
    firstRatePercent: 7,
    balanceRatePercent: 2.5,
    gstRatePercent: 5,
    legalFeesCents: dollarsToCents(2000),
    propertyTaxAdjustmentCents: dollarsToCents(1000),
    otherSellingExpensesCents: dollarsToCents(500),
  });
  expectEqual(result.isNegativeProceeds, true);
  expectEqual(result.equityBeforeSellingCostsCents, -5000000);
  assert.ok(result.estimatedNetProceedsCents < 0);
  assert.ok(formatCADFromCents(result.estimatedNetProceedsCents).includes("-"));
});

test("10. invalid inputs are rejected", () => {
  expectEqual(parseMoneyInput("", { fieldLabel: "property sale price" }).ok, false);
  expectEqual(parseMoneyInput("abc", { fieldLabel: "property sale price" }).ok, false);
  expectEqual(parseMoneyInput("-50000", { fieldLabel: "property sale price" }).ok, false);
  expectEqual(parseMoneyInput("12.34.56", { fieldLabel: "legal / notary fees" }).ok, false);
  expectEqual(parsePercentInput("", "GST % on commission").ok, false);
  expectEqual(parsePercentInput("seven", "commission % on first $100,000").ok, false);
  expectEqual(parsePercentInput("-1", "commission % on first $100,000").ok, false);
  expectEqual(parsePercentInput("101", "commission % on balance").ok, false);

  const parsed = parseCalculatorForm({
    salePrice: "not-a-price",
    mortgageBalance: "-1",
    mortgagePenalty: "penalty",
    firstRate: "",
    balanceRate: "2.5",
    gstRate: "5",
    legalFees: "",
    propertyTaxAdjustment: "",
    otherSellingExpenses: "",
  });
  expectEqual(parsed.ok, false);
  assert.ok(parsed.errors.salePrice);
  assert.ok(parsed.errors.mortgageBalance);
  assert.ok(parsed.errors.mortgagePenalty);
  assert.ok(parsed.errors.firstRate);
});

test("11. reset restores default form values", () => {
  const defaults = getDefaultFormState();
  expectEqual(defaults.firstRate, "7");
  expectEqual(defaults.balanceRate, "2.5");
  expectEqual(defaults.gstRate, "5");
  expectEqual(defaults.salePrice, "");
  expectEqual(defaults.mortgageBalance, "");
  expectEqual(defaults.legalFees, "");

  const reset = resetFormState();
  expectEqual(reset.firstRate, defaults.firstRate);
  expectEqual(reset.balanceRate, defaults.balanceRate);
  expectEqual(reset.gstRate, defaults.gstRate);
  expectEqual(reset.salePrice, "");
  expectEqual(reset.mortgagePenalty, "");
  expectEqual(reset.propertyTaxAdjustment, "");
  expectEqual(reset.otherSellingExpenses, "");
});

test("blank optional expense fields are treated as zero", () => {
  const parsed = parseCalculatorForm({
    salePrice: "100000",
    mortgageBalance: "",
    mortgagePenalty: "",
    firstRate: "7",
    balanceRate: "2.5",
    gstRate: "5",
    legalFees: "",
    propertyTaxAdjustment: "",
    otherSellingExpenses: "",
  });
  expectEqual(parsed.ok, true);
  expectEqual(parsed.result.mortgageBalanceCents, 0);
  expectEqual(parsed.result.legalFeesCents, 0);
  expectEqual(parsed.result.totalCommissionCents, 700000);
  expectEqual(parsed.result.gstOnCommissionCents, 35000);
});

test("sale price of $0 is allowed and can produce negative proceeds", () => {
  const parsed = parseCalculatorForm({
    salePrice: "0",
    mortgageBalance: "0",
    mortgagePenalty: "0",
    firstRate: "7",
    balanceRate: "2.5",
    gstRate: "5",
    legalFees: "2000",
    propertyTaxAdjustment: "0",
    otherSellingExpenses: "0",
  });
  expectEqual(parsed.ok, true);
  expectEqual(parsed.result.totalCommissionCents, 0);
  expectEqual(parsed.result.gstOnCommissionCents, 0);
  expectEqual(parsed.result.estimatedNetProceedsCents, -200000);
  expectEqual(parsed.result.isNegativeProceeds, true);
});

test("formatted Canadian money input is accepted", () => {
  const result = parseMoneyInput("$1,000,000.00", {
    fieldLabel: "property sale price",
  });
  expectEqual(result.ok, true);
  expectEqual(result.cents, dollarsToCents(1000000));
});

test("mortgage balance greater than sale price is allowed", () => {
  const result = calculateNetProceeds({
    salePriceCents: dollarsToCents(400000),
    mortgageBalanceCents: dollarsToCents(500000),
    mortgagePenaltyCents: 0,
    firstRatePercent: 7,
    balanceRatePercent: 2.5,
    gstRatePercent: 5,
    legalFeesCents: 0,
    propertyTaxAdjustmentCents: 0,
    otherSellingExpensesCents: 0,
  });
  expectEqual(result.mortgageExceedsSale, true);
  expectEqual(result.equityBeforeSellingCostsCents, -10000000);
  assert.ok(result.estimatedNetProceedsCents < 0);
});

test("percentage formatting keeps decimal commission rates", () => {
  expectEqual(formatPercent(7), "7%");
  expectEqual(formatPercent(2.5), "2.5%");
  expectEqual(formatPercent(3.255), "3.255%");
});

console.log("");
console.log(`${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
