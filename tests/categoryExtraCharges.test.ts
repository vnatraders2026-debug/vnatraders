import { describe, it, expect } from 'vitest';
import { calculateBillTotals } from '../src/lib/format';
import { calculateCategoryExtraCharges } from '../src/components/CategoryExtraChargesSection';

describe('Category Extra Charges (+% Price Increase)', () => {
  it('computes category-wise % increase in price accurately', () => {
    const items = [
      { category: 'Sparklers', qty: 10, unit_price: 100 }, // 1000
      { category: 'Rockets', qty: 5, unit_price: 200 },   // 1000
    ];

    const result = calculateCategoryExtraCharges(items, {
      Sparklers: 10, // +10% => +100
      Rockets: 5,    // +5% => +50
    });

    expect(result.grossSubtotal).toBe(2000);
    expect(result.totalExtraCharges).toBe(150);
    expect(result.effectiveExtraPercent).toBe(7.5);
  });

  it('combines brand discounts and category extra charges in calculateBillTotals', () => {
    const items = [
      { brand: 'Standard', category: 'Sparklers', qty: 10, unit_price: 100 }, // 1000
      { brand: 'General', category: 'Rockets', qty: 5, unit_price: 200 },    // 1000
    ];

    const totals = calculateBillTotals(
      items,
      0,
      { Standard: 20, General: 0 },     // -200 discount
      { Sparklers: 10, Rockets: 15 }    // +100 + 150 = +250 extra charges
    );

    expect(totals.subtotal).toBe(2000);
    expect(totals.discount).toBe(200);
    expect(totals.extraCharges).toBe(250);
    expect(totals.total).toBe(2050); // 2000 - 200 + 250
  });
});
