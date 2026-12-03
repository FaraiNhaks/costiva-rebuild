
/* =========================================
   COSTIVA - RECIPE COSTING ENGINE
   ========================================= */

/*
  Monetary totals are rounded to two decimal
  places.

  Material unit costs retain their precision
  until the ingredient cost is calculated.

  Profit margin is calculated from selling price,
  not from production cost (markup).
*/

/* =========================================
   VALIDATION AND ROUNDING
   ========================================= */

function roundMoney(value) {
  if (!Number.isFinite(value)) {
    throw new Error("Invalid monetary calculation.");
  }

  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function requirePositiveNumber(value, fieldName) {
  const number = Number(value);

  if (!Number.isFinite(number) || number <= 0) {
    throw new Error(`${fieldName} must be greater than zero.`);
  }

  return number;
}

function requireNonNegativeNumber(value, fieldName) {
  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    throw new Error(`${fieldName} cannot be negative.`);
  }

  return number;
}

/* =========================================
   UNIT NORMALISATION
   ========================================= */

/*
  Normalise unit labels so existing Materials
  records using "L" remain compatible with
  calculations expecting "l".
*/

function normaliseUnit(unit) {
  if (typeof unit !== "string" || !unit.trim()) {
    throw new Error("A valid measurement unit is required.");
  }

  const value = unit.trim();

 
const aliases = {
  l: "l",
  litre: "l",
  litres: "l",
  liter: "l",
  liters: "l",
  g: "g",
  gram: "g",
  grams: "g",
  kg: "kg",
  kilogram: "kg",
  kilograms: "kg",
  ml: "ml",
  millilitre: "ml",
  millilitres: "ml",
  milliliter: "ml",
  milliliters: "ml",
  piece: "piece",
  pieces: "piece",
  unit: "unit",
  units: "unit",
  packet: "packet",
  packets: "packet"
};

return aliases[value.toLowerCase()] || value.toLowerCase();
   }

/* =========================================
   UNIT CONVERSION GROUPS
   ========================================= */

/*
  Weight:
    kg and g

  Volume:
    l and ml

  Count:
    piece and unit

  Packaging:
    packet

  Packets are kept separate from pieces.
  Weight, volume and count are not interchangeable
  without a specific conversion factor.
*/

const UNIT_GROUPS = {
  weight: {
    g: 1,
    kg: 1000
  },

  volume: {
    ml: 1,
    l: 1000
  },

  count: {
    unit: 1,
    piece: 1
  },

  packaging: {
    packet: 1
  }
};

function findUnitGroup(unit) {
  const normalised = normaliseUnit(unit);

  for (const [groupName, units] of Object.entries(UNIT_GROUPS)) {
    if (Object.hasOwn(units, normalised)) {
      return {
        groupName,
        unit: normalised,
        units
      };
    }
  }

  throw new Error(`Unsupported measurement unit: ${unit}`);
}

/* =========================================
   UNIT CONVERSIONS
   ========================================= */

export function convertQuantity(quantity, fromUnit, toUnit) {
  const amount = requirePositiveNumber(quantity, "Quantity");

  const from = findUnitGroup(fromUnit);
  const to = findUnitGroup(toUnit);

  if (from.groupName !== to.groupName) {
    throw new Error(
      `Cannot convert ${fromUnit} to ${toUnit}. ` +
      "A compatible measurement or conversion factor is required."
    );
  }

  const baseQuantity = amount * from.units[from.unit];

  return baseQuantity / to.units[to.unit];
}

/* =========================================
   MATERIAL COST CALCULATIONS
   ========================================= */

/*
  Example:

  Purchase 1 kg flour for $65.

  Cost per gram:
  65 / 1000 = $0.065

  Recipe uses 100 g:

  Ingredient cost:
  100 x 0.065 = $6.50

  IMPORTANT:
  Unit cost is NOT rounded to two decimals.
  Rounding happens when calculating the actual
  ingredient cost.
*/

function calculateMaterialUnitCost(
  purchasePrice,
  purchaseQuantity,
  purchaseUnit
) {
  const price = requireNonNegativeNumber(
    purchasePrice,
    "Purchase price"
  );

  const quantity = requirePositiveNumber(
    purchaseQuantity,
    "Purchase quantity"
  );

  const purchase = findUnitGroup(purchaseUnit);

  const baseQuantity =
    quantity * purchase.units[purchase.unit];

  return price / baseQuantity;
}   

export function calculateIngredientCost({
  purchasePrice,
  purchaseQuantity,
  purchaseUnit,
  recipeQuantity,
  recipeUnit
}) {
  const price = requireNonNegativeNumber(
    purchasePrice,
    "Purchase price"
  );

  const purchasedQuantity = requirePositiveNumber(
    purchaseQuantity,
    "Purchase quantity"
  );

  const usedQuantity = requirePositiveNumber(
    recipeQuantity,
    "Recipe quantity"
  );

  // Calculate the cost per smallest compatible unit.
  const unitCost = calculateMaterialUnitCost(
    price,
    purchasedQuantity,
    purchaseUnit
  );

  // Identify the base unit (g, ml, unit or packet).
  const purchaseUnitInfo = findUnitGroup(purchaseUnit);

  const baseUnit = Object.keys(purchaseUnitInfo.units)
    .find(unit => purchaseUnitInfo.units[unit] === 1);

  // Convert the recipe quantity into that base unit.
  const convertedQuantity = convertQuantity(
    usedQuantity,
    recipeUnit,
    baseUnit
  );

  return roundMoney(unitCost * convertedQuantity);
}


/* =========================================
   RECIPE INGREDIENT COST
   ========================================= */

/*
  Each ingredient must provide:

  {
    purchasePrice: 65,
    purchaseQuantity: 1,
    purchaseUnit: "kg",
    recipeQuantity: 100,
    recipeUnit: "g"
  }
*/

export function calculateIngredientsTotal(ingredients) {
  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    throw new Error("A recipe must contain at least one ingredient.");
  }

  const breakdown = ingredients.map((ingredient) => {
    const cost = calculateIngredientCost(ingredient);

    return {
      ...ingredient,
      cost
    };
  });

  const total = roundMoney(
    breakdown.reduce((sum, item) => sum + item.cost, 0)
  );

  return {
    total,
    breakdown
  };
}

/* =========================================
   OVERHEAD CALCULATIONS
   ========================================= */

/*
  Supported methods:

  fixed:
    A fixed monetary amount per batch.

  percentage:
    A percentage of total ingredient cost.
*/

export function calculateOverhead(
  ingredientCost,
  overhead
) {
  const baseCost = requireNonNegativeNumber(
    ingredientCost,
    "Ingredient cost"
  );

  if (!overhead || typeof overhead !== "object") {
    throw new Error("Valid overhead information is required.");
  }

  if (overhead.type === "fixed") {
    const amount = requireNonNegativeNumber(
      overhead.amount,
      "Fixed overhead"
    );

    return roundMoney(amount);
  }

  if (overhead.type === "percentage") {
    const percentage = requireNonNegativeNumber(
      overhead.percentage,
      "Overhead percentage"
    );

    if (percentage > 100) {
      throw new Error("Overhead percentage cannot exceed 100%.");
    }

    return roundMoney(baseCost * percentage / 100);
  }

  throw new Error("Unsupported overhead calculation method.");
}

/* =========================================
   COMPLETE RECIPE COSTING
   ========================================= */

/*
  Calculate the total production cost of a batch.

  Overheads may be:
  - fixed amount per batch
  - percentage of ingredient cost
  - a combination of both
*/

export function calculateRecipeCost({
  ingredients,
  yieldQuantity,
  overheads = []
}) {
  const yieldAmount = requirePositiveNumber(
    yieldQuantity,
    "Recipe yield"
  );

  const ingredientResults =
    calculateIngredientsTotal(ingredients);

  if (!Array.isArray(overheads)) {
    throw new Error("Overheads must be provided as a list.");
  }

  const overheadBreakdown = overheads.map((overhead) => ({
    ...overhead,
    cost: calculateOverhead(
      ingredientResults.total,
      overhead
    )
  }));

  const overheadTotal = roundMoney(
    overheadBreakdown.reduce(
      (sum, item) => sum + item.cost,
      0
    )
  );

  const totalBatchCost = roundMoney(
    ingredientResults.total + overheadTotal
  );

  const unitCost = roundMoney(
    totalBatchCost / yieldAmount
  );

  return {
    ingredientCost: ingredientResults.total,
    ingredientBreakdown: ingredientResults.breakdown,
    overheadCost: overheadTotal,
    overheadBreakdown,
    totalBatchCost,
    yieldQuantity: yieldAmount,
    unitCost
  };
}

/* =========================================
   SELLING PRICE AND PROFIT
   ========================================= */

/*
  Profit margin is based on selling price.

  Selling price = Unit cost / (1 - margin)

  Example:
  Unit cost = $0.70
  Target margin = 30%

  Selling price = $1.00
  Profit = $0.30
*/

export function calculateSellingPrice(unitCost, targetMargin) {
  const cost = requireNonNegativeNumber(
    unitCost,
    "Unit production cost"
  );

  const margin = Number(targetMargin);

  if (
    !Number.isFinite(margin) ||
    margin < 0 ||
    margin >= 100
  ) {
    throw new Error(
      "Target profit margin must be at least 0% and less than 100%."
    );
  }

  if (cost === 0) {
    return 0;
  }

  return roundMoney(cost / (1 - margin / 100));
}

export function calculateUnitProfit(sellingPrice, unitCost) {
  const price = requireNonNegativeNumber(
    sellingPrice,
    "Selling price"
  );

  const cost = requireNonNegativeNumber(
    unitCost,
    "Unit cost"
  );

  return roundMoney(price - cost);
}

export function calculateProfitMargin(sellingPrice, unitCost) {
  const price = requirePositiveNumber(
    sellingPrice,
    "Selling price"
  );

  const cost = requireNonNegativeNumber(
    unitCost,
    "Unit cost"
  );

  return roundMoney(
    ((price - cost) / price) * 100
  );
}

/* =========================================
   COMPLETE SELLING PRICE SUMMARY
   ========================================= */

export function calculateProfitability({
  unitCost,
  targetMargin,
  yieldQuantity
}) {
  const cost = requireNonNegativeNumber(
    unitCost,
    "Unit cost"
  );

  const yieldAmount = requirePositiveNumber(
    yieldQuantity,
    "Recipe yield"
  );

  const sellingPrice = calculateSellingPrice(
    cost,
    targetMargin
  );

  const unitProfit = calculateUnitProfit(
    sellingPrice,
    cost
  );

  const batchRevenue = roundMoney(
    sellingPrice * yieldAmount
  );

  const batchCost = roundMoney(
    cost * yieldAmount
  );

  const batchProfit = roundMoney(
    batchRevenue - batchCost
  );

  return {
    unitCost: cost,
    targetMargin: Number(targetMargin),
    sellingPrice,
    unitProfit,
    actualMargin: sellingPrice === 0
      ? 0
      : calculateProfitMargin(sellingPrice, cost),
    yieldQuantity: yieldAmount,
    batchRevenue,
    batchCost,
    batchProfit
  };
}

/* =========================================
   CURRENCY FORMATTING
   ========================================= */

export function formatCurrency(amount, currency = "USD") {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    throw new Error("Invalid currency amount.");
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency
  }).format(value);
}
