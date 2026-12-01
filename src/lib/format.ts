// Formatting utilities for INR currency and IST date/time

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrNumberFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return '₹0.00';
  }
  return inrFormatter.format(amount);
}

export function formatNumber(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) {
    return '0.00';
  }
  return inrNumberFormatter.format(amount);
}

export function formatISTDate(dateInput: string | Date | number): string {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '-';

  // Format in IST timezone
  const options: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  };

  // e.g. "11 Oct 2026, 03:32 PM"
  const formatter = new Intl.DateTimeFormat('en-GB', options);
  const parts = formatter.formatToParts(d);

  let day = '';
  let month = '';
  let year = '';
  let hour = '';
  let minute = '';
  let dayPeriod = '';

  for (const part of parts) {
    if (part.type === 'day') day = part.value;
    if (part.type === 'month') month = part.value;
    if (part.type === 'year') year = part.value;
    if (part.type === 'hour') hour = part.value;
    if (part.type === 'minute') minute = part.value;
    if (part.type === 'dayPeriod') dayPeriod = part.value.toUpperCase();
  }

  return `${day} ${month} ${year}, ${hour}:${minute} ${dayPeriod}`;
}

export function formatISTDateOnly(dateInput: string | Date | number): string {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '-';

  const options: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  };

  const formatter = new Intl.DateTimeFormat('en-GB', options);
  const parts = formatter.formatToParts(d);

  let day = '';
  let month = '';
  let year = '';

  for (const part of parts) {
    if (part.type === 'day') day = part.value;
    if (part.type === 'month') month = part.value;
    if (part.type === 'year') year = part.value;
  }

  return `${day} ${month} ${year}`;
}

/**
 * Generate YYMMDD date code in IST timezone
 */
export function getISTYYMMDD(date: Date = new Date()): string {
  const options: Intl.DateTimeFormatOptions = {
    timeZone: 'Asia/Kolkata',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  };

  const formatter = new Intl.DateTimeFormat('en-GB', options);
  const parts = formatter.formatToParts(date);

  let year = '';
  let month = '';
  let day = '';

  for (const part of parts) {
    if (part.type === 'year') year = part.value;
    if (part.type === 'month') month = part.value;
    if (part.type === 'day') day = part.value;
  }

  return `${year}${month}${day}`;
}

/**
 * Format bill number: YYMMDD-<DEVICE>-<SEQ> (e.g., 261011-A-0007)
 */
export function formatBillNo(dateStr: string, deviceCode: string, sequence: number): string {
  const cleanDevice = (deviceCode || 'A').toUpperCase().trim().slice(0, 2);
  const seqPadded = String(sequence).padStart(4, '0');
  return `${dateStr}-${cleanDevice}-${seqPadded}`;
}

/**
 * Format Purchase Order number: PO-YYMMDD-XXXX (e.g., PO-261117-0001)
 */
export function formatPoNo(dateStr: string, sequence: number): string {
  const seqPadded = String(sequence).padStart(4, '0');
  return `PO-${dateStr}-${seqPadded}`;
}

/**
 * Format Sale Order number: SO-YYMMDD-XXXX (e.g., SO-261117-0001)
 */
export function formatSoNo(dateStr: string, sequence: number): string {
  const seqPadded = String(sequence).padStart(4, '0');
  return `SO-${dateStr}-${seqPadded}`;
}

/**
 * Format Tax Invoice number: INV-YYMM-XXXX (e.g., INV-2611-0001)
 */
export function formatInvoiceNo(dateStrYYMM: string, sequence: number): string {
  const seqPadded = String(sequence).padStart(4, '0');
  return `INV-${dateStrYYMM}-${seqPadded}`;
}

/**
 * Format Quotation / Estimate number: QT-YYMMDD-XXXX (e.g., QT-261117-0001)
 */
export function formatQuotationNo(dateStr: string, sequence: number): string {
  const seqPadded = String(sequence).padStart(4, '0');
  return `QT-${dateStr}-${seqPadded}`;
}

export interface BrandTotalBreakdown {
  subtotal: number;
  discountPercent: number;
  discount: number;
  net: number;
}

export interface CategoryExtraTotalBreakdown {
  subtotal: number;
  extraPercent: number;
  extraAmount: number;
  grossWithExtra: number;
}

export interface BillTotalsResult {
  subtotal: number;
  discountPercent: number;
  discount: number;
  extraCharges: number;
  extraChargePercent: number;
  total: number;
  brandTotals: Record<string, BrandTotalBreakdown>;
  categoryExtraTotals: Record<string, CategoryExtraTotalBreakdown>;
}

/**
 * Compute bill totals with percentage discount (brand-wise or flat) and category-wise extra charges (+% markup)
 */
export function calculateBillTotals(
  items: Array<{ qty: number; unit_price: number; brand?: string; category?: string }>,
  discountPercent: number = 0,
  brandDiscounts?: Record<string, number>,
  categoryExtraCharges?: Record<string, number>
): BillTotalsResult {
  const brandSubtotals: Record<string, number> = {};
  const categorySubtotals: Record<string, number> = {};

  items.forEach((item) => {
    const qty = Math.max(0, item.qty || 0);
    const price = Math.max(0, item.unit_price || 0);
    const lineTotal = Math.round(qty * price * 100) / 100;
    const rawBrand = (item.brand || 'Standard').trim();
    const brand = rawBrand || 'Standard';
    brandSubtotals[brand] = (brandSubtotals[brand] || 0) + lineTotal;

    const rawCat = (item.category || 'General').trim();
    const category = rawCat || 'General';
    categorySubtotals[category] = (categorySubtotals[category] || 0) + lineTotal;
  });

  const rawSubtotal = Object.values(brandSubtotals).reduce((sum, v) => sum + v, 0);
  const subtotal = Math.round(rawSubtotal * 100) / 100;

  // Build case-insensitive lookup map for brand discounts
  const normalizedDiscounts = new Map<string, number>();
  if (brandDiscounts) {
    for (const [key, val] of Object.entries(brandDiscounts)) {
      normalizedDiscounts.set(key.trim().toLowerCase(), Math.max(0, Math.min(100, Number(val) || 0)));
    }
  }

  const hasBrandDiscounts =
    Array.from(normalizedDiscounts.values()).some((pct) => pct > 0);

  const brandTotals: Record<string, BrandTotalBreakdown> = {};
  let totalDiscount = 0;

  if (hasBrandDiscounts) {
    Object.entries(brandSubtotals).forEach(([brand, bSub]) => {
      const lower = brand.trim().toLowerCase();
      const bPct = normalizedDiscounts.has(lower) ? normalizedDiscounts.get(lower)! : 0;
      const bDisc = Math.round(((bSub * bPct) / 100) * 100) / 100;
      totalDiscount += bDisc;
      brandTotals[brand] = {
        subtotal: Math.round(bSub * 100) / 100,
        discountPercent: bPct,
        discount: bDisc,
        net: Math.max(0, Math.round((bSub - bDisc) * 100) / 100),
      };
    });
  } else {
    const validPercent = Math.max(0, Math.min(100, Math.round((discountPercent || 0) * 100) / 100));
    totalDiscount = Math.round(((subtotal * validPercent) / 100) * 100) / 100;
    Object.entries(brandSubtotals).forEach(([brand, bSub]) => {
      const bDisc = Math.round(((bSub * validPercent) / 100) * 100) / 100;
      brandTotals[brand] = {
        subtotal: Math.round(bSub * 100) / 100,
        discountPercent: validPercent,
        discount: bDisc,
        net: Math.max(0, Math.round((bSub - bDisc) * 100) / 100),
      };
    });
  }

  // Category-wise Extra Charges (% increase in price per category)
  const normalizedExtraCharges = new Map<string, number>();
  if (categoryExtraCharges) {
    for (const [key, val] of Object.entries(categoryExtraCharges)) {
      normalizedExtraCharges.set(key.trim().toLowerCase(), Math.max(0, Math.min(500, Number(val) || 0)));
    }
  }

  const categoryExtraTotals: Record<string, CategoryExtraTotalBreakdown> = {};
  let totalExtraCharges = 0;

  Object.entries(categorySubtotals).forEach(([cat, cSub]) => {
    const lower = cat.trim().toLowerCase();
    const extraPct = normalizedExtraCharges.has(lower) ? normalizedExtraCharges.get(lower)! : 0;
    const extraAmt = Math.round(((cSub * extraPct) / 100) * 100) / 100;
    totalExtraCharges += extraAmt;
    categoryExtraTotals[cat] = {
      subtotal: Math.round(cSub * 100) / 100,
      extraPercent: extraPct,
      extraAmount: extraAmt,
      grossWithExtra: Math.round((cSub + extraAmt) * 100) / 100,
    };
  });

  const finalDiscount = Math.min(subtotal, Math.round(totalDiscount * 100) / 100);
  const finalExtraCharges = Math.max(0, Math.round(totalExtraCharges * 100) / 100);
  const total = Math.max(0, Math.round((subtotal - finalDiscount + finalExtraCharges) * 100) / 100);
  const effectivePercent =
    subtotal > 0 ? Math.round((finalDiscount / subtotal) * 10000) / 100 : 0;
  const effectiveExtraPercent =
    subtotal > 0 ? Math.round((finalExtraCharges / subtotal) * 10000) / 100 : 0;

  return {
    subtotal,
    discountPercent: hasBrandDiscounts ? effectivePercent : Math.max(0, Math.min(100, discountPercent)),
    discount: finalDiscount,
    extraCharges: finalExtraCharges,
    extraChargePercent: effectiveExtraPercent,
    total,
    brandTotals,
    categoryExtraTotals,
  };
}

/**
 * Convert a number to Indian Rupees in words (e.g., 2778 -> "Rupees Two Thousand Seven Hundred Seventy Eight Only")
 */
export function numberToWordsINR(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  if (isNaN(rounded) || rounded === 0) return 'Rupees Zero Only';

  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const tens = [
    '', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'
  ];

  function convertTwoDigits(n: number): string {
    if (n === 0) return '';
    if (n < 20) return ones[n];
    const t = Math.floor(n / 10);
    const u = n % 10;
    return `${tens[t]}${u > 0 ? ' ' + ones[u] : ''}`;
  }

  function convertThreeDigits(n: number): string {
    const h = Math.floor(n / 100);
    const rest = n % 100;
    let res = '';
    if (h > 0) res += `${ones[h]} Hundred`;
    if (rest > 0) {
      if (res) res += ' ';
      res += convertTwoDigits(rest);
    }
    return res;
  }

  const integerPart = Math.floor(Math.abs(rounded));
  const paise = Math.round((Math.abs(rounded) - integerPart) * 100);

  let num = integerPart;
  const parts: string[] = [];

  // Crores: 10,000,000
  const crore = Math.floor(num / 10000000);
  num %= 10000000;
  if (crore > 0) {
    parts.push(`${convertThreeDigits(crore)} Crore`);
  }

  // Lakhs: 100,000
  const lakh = Math.floor(num / 100000);
  num %= 100000;
  if (lakh > 0) {
    parts.push(`${convertTwoDigits(lakh)} Lakh`);
  }

  // Thousands: 1,000
  const thousand = Math.floor(num / 1000);
  num %= 1000;
  if (thousand > 0) {
    parts.push(`${convertTwoDigits(thousand)} Thousand`);
  }

  // Hundreds & units
  if (num > 0) {
    parts.push(convertThreeDigits(num));
  }

  let words = parts.join(' ').trim();
  if (!words) words = 'Zero';

  let result = `Rupees ${words}`;
  if (paise > 0) {
    result += ` and ${convertTwoDigits(paise)} Paise`;
  }
  result += ' Only';

  return result;
}

/**
 * Format date in DD/MM/YYYY format as seen in reference invoice
 */
export function formatDateDMY(dateInput: string | Date | number): string {
  if (!dateInput) return '-';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '-';

  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  return `${day}/${month}/${year}`;
}

/**
 * Consolidate duplicate items in a bill so each product has exactly one row with combined quantity
 */
export function consolidateBillItems<
  T extends {
    product_name: string;
    unit_price: number;
    qty: number;
    line_total?: number;
    brand?: string;
    product_id?: string | null;
    id?: string;
  }
>(items: T[]): T[] {
  if (!items || items.length === 0) return [];
  const map = new Map<string, T>();

  for (const item of items) {
    const brand = (item.brand || 'Standard').trim() || 'Standard';
    const normName = (item.product_name || '').trim().toLowerCase();
    const unitPrice = Number(item.unit_price) || 0;
    // Matching key: normalized name + unit price + brand
    const key = `${normName}__${unitPrice}__${brand.toLowerCase()}`;

    const existing = map.get(key);
    if (existing) {
      const combinedQty = (Number(existing.qty) || 0) + (Number(item.qty) || 0);
      existing.qty = combinedQty;
      existing.line_total = Math.round(combinedQty * unitPrice * 100) / 100;
      if (!existing.product_id && item.product_id) {
        existing.product_id = item.product_id;
      }
    } else {
      const qty = Number(item.qty) || 0;
      map.set(key, {
        ...item,
        brand,
        unit_price: unitPrice,
        qty,
        line_total: Number(item.line_total) || Math.round(qty * unitPrice * 100) / 100,
      });
    }
  }

  return Array.from(map.values());
}
