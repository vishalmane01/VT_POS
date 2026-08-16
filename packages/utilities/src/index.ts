/**
 * Formats a numeric value into Indian Rupee currency string (e.g. ₹1,50,000.00)
 */
export function formatCurrency(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return '₹0.00';
  }
  const num = Number(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Formats quantity respecting decimal permissions for units (e.g. 27.50 meters vs 5 pieces)
 */
export function formatQuantity(quantity: number, allowDecimals: boolean = true): string {
  if (!allowDecimals || Number.isInteger(quantity)) {
    return quantity.toLocaleString('en-IN', { maximumFractionDigits: 0 });
  }
  return quantity.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  });
}

/**
 * Calculates GST components (CGST, SGST, IGST) and taxable amount from price and tax rate.
 */
export function calculateTax({
  unitPrice,
  quantity,
  discountPercentage = 0,
  gstRate = 18,
  isInterstate = false,
  taxInclusive = false,
}: {
  unitPrice: number;
  quantity: number;
  discountPercentage?: number;
  gstRate?: number;
  isInterstate?: boolean;
  taxInclusive?: boolean;
}) {
  const grossAmount = unitPrice * quantity;
  const discountAmount = (grossAmount * discountPercentage) / 100;
  const netAmount = grossAmount - discountAmount;

  let taxableAmount = netAmount;
  let totalTax = 0;

  if (taxInclusive) {
    taxableAmount = netAmount / (1 + gstRate / 100);
    totalTax = netAmount - taxableAmount;
  } else {
    totalTax = (taxableAmount * gstRate) / 100;
  }

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (isInterstate) {
    igst = totalTax;
  } else {
    cgst = totalTax / 2;
    sgst = totalTax / 2;
  }

  const grandTotal = taxInclusive ? netAmount : taxableAmount + totalTax;

  return {
    grossAmount: Number(grossAmount.toFixed(2)),
    discountAmount: Number(discountAmount.toFixed(2)),
    taxableAmount: Number(taxableAmount.toFixed(2)),
    totalTax: Number(totalTax.toFixed(2)),
    cgst: Number(cgst.toFixed(2)),
    sgst: Number(sgst.toFixed(2)),
    igst: Number(igst.toFixed(2)),
    grandTotal: Number(grandTotal.toFixed(2)),
  };
}

/**
 * Converts quantity between base unit and purchase/sale conversion units.
 * Example: 5 boxes * 20 (conversionFactor) = 100 pieces
 */
export function convertUnitQuantity(
  quantity: number,
  conversionFactor: number,
  toBaseUnit: boolean = true
): number {
  if (toBaseUnit) {
    return quantity * conversionFactor;
  }
  return quantity / conversionFactor;
}
