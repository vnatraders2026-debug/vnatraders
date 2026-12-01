import { describe, it, expect } from 'vitest';

describe('Customer-Wise & Location-Wise Sales Report Aggregation', () => {
  it('ranks company locations by highest net sales revenue', () => {
    const companies = [
      { id: 'c1', name: 'VNA TRADERS', city: 'Hosur' },
      { id: 'c2', name: 'SRI BALAJI FIREWORKS', city: 'Salem' },
    ];
    const bills = [
      { id: 'b1', company_id: 'c1', total: 5000 },
      { id: 'b2', company_id: 'c2', total: 12000 },
      { id: 'b3', company_id: 'c2', total: 3000 },
    ];

    const totals = new Map<string, number>();
    companies.forEach((c) => totals.set(c.id, 0));
    bills.forEach((b) => totals.set(b.company_id, (totals.get(b.company_id) || 0) + b.total));

    const ranked = companies
      .map((c) => ({ ...c, totalRevenue: totals.get(c.id) || 0 }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue);

    expect(ranked[0].name).toBe('SRI BALAJI FIREWORKS');
    expect(ranked[0].totalRevenue).toBe(15000);
    expect(ranked[1].name).toBe('VNA TRADERS');
    expect(ranked[1].totalRevenue).toBe(5000);
  });

  it('aggregates customer-wise totals and ranks top customer first', () => {
    const bills = [
      { customer_name: 'Ramesh', customer_phone: '9876543210', total: 4000 },
      { customer_name: 'Suresh', customer_phone: '9999999999', total: 9500 },
      { customer_name: 'Ramesh', customer_phone: '9876543210', total: 2500 },
    ];

    const map = new Map<string, { name: string; total: number; count: number }>();
    bills.forEach((b) => {
      const key = `${b.customer_name.toLowerCase()}__${b.customer_phone}`;
      const cur = map.get(key) || { name: b.customer_name, total: 0, count: 0 };
      map.set(key, { name: cur.name, total: cur.total + b.total, count: cur.count + 1 });
    });

    const sorted = Array.from(map.values()).sort((a, b) => b.total - a.total);
    expect(sorted[0].name).toBe('Suresh');
    expect(sorted[0].total).toBe(9500);
    expect(sorted[1].name).toBe('Ramesh');
    expect(sorted[1].total).toBe(6500);
    expect(sorted[1].count).toBe(2);
  });
});
