import React, { useMemo } from 'react';
import { TrendingUp, Percent, RotateCcw } from 'lucide-react';
import { formatINR } from '@/lib/format';

export interface CategoryExtraChargeItem {
  category?: string;
  qty: number;
  unit_price?: number;
  unit_cost?: number;
  line_total?: number;
}

export interface CategoryExtraSummary {
  category: string;
  itemCount: number;
  subtotal: number;
  extraPercent: number;
  extraAmount: number;
  grossWithExtra: number;
}

export interface CategoryExtraChargesTotals {
  grossSubtotal: number;
  totalExtraCharges: number;
  effectiveExtraPercent: number;
  categorySummaries: CategoryExtraSummary[];
}

/**
 * Helper to calculate category-wise extra charges (% increase in price per category)
 * across New Bill and Sale Orders.
 */
export function calculateCategoryExtraCharges(
  items: CategoryExtraChargeItem[],
  categoryExtraCharges: Record<string, number> = {},
  availableCategories: string[] = []
): CategoryExtraChargesTotals {
  const catDataMap: Record<string, { count: number; subtotal: number }> = {};

  items.forEach((item) => {
    const rawCat = (item.category || '').trim();
    const cat = rawCat || 'General';
    if (!catDataMap[cat]) {
      catDataMap[cat] = { count: 0, subtotal: 0 };
    }
    const qty = Math.max(0, Number(item.qty) || 0);
    const rate = Math.max(0, Number(item.unit_price ?? item.unit_cost) || 0);
    const lineTotal =
      item.line_total !== undefined && item.line_total > 0
        ? Number(item.line_total)
        : Math.round(qty * rate * 100) / 100;

    catDataMap[cat].count += qty;
    catDataMap[cat].subtotal += lineTotal;
  });

  const catSet = new Set<string>();
  Object.keys(catDataMap).forEach((c) => catSet.add(c));
  availableCategories.forEach((c) => {
    if (c && c.trim()) catSet.add(c.trim());
  });
  Object.keys(categoryExtraCharges).forEach((c) => {
    if (c && c.trim()) catSet.add(c.trim());
  });

  const normalizedExtraMap = new Map<string, number>();
  for (const [k, v] of Object.entries(categoryExtraCharges)) {
    if (k && k.trim()) {
      normalizedExtraMap.set(k.trim().toLowerCase(), Math.max(0, Math.min(500, Number(v) || 0)));
    }
  }

  let grossSubtotal = 0;
  let totalExtraCharges = 0;

  const categorySummaries: CategoryExtraSummary[] = Array.from(catSet)
    .sort((a, b) => a.localeCompare(b))
    .map((category) => {
      const data = catDataMap[category] || { count: 0, subtotal: 0 };
      const catSubtotal = Math.round(data.subtotal * 100) / 100;
      const lower = category.toLowerCase();
      const extraPct = normalizedExtraMap.has(lower) ? normalizedExtraMap.get(lower)! : 0;

      const extraAmt = Math.round(((catSubtotal * extraPct) / 100) * 100) / 100;
      const grossWithExtra = Math.round((catSubtotal + extraAmt) * 100) / 100;

      grossSubtotal += catSubtotal;
      totalExtraCharges += extraAmt;

      return {
        category,
        itemCount: data.count,
        subtotal: catSubtotal,
        extraPercent: extraPct,
        extraAmount: extraAmt,
        grossWithExtra,
      };
    });

  grossSubtotal = Math.round(grossSubtotal * 100) / 100;
  totalExtraCharges = Math.round(totalExtraCharges * 100) / 100;
  const effectiveExtraPercent =
    grossSubtotal > 0 ? Math.round((totalExtraCharges / grossSubtotal) * 10000) / 100 : 0;

  return {
    grossSubtotal,
    totalExtraCharges,
    effectiveExtraPercent,
    categorySummaries,
  };
}

export interface CategoryExtraChargesSectionProps {
  items: CategoryExtraChargeItem[];
  categoryExtraCharges: Record<string, number>;
  onChangeCategoryExtraCharge: (category: string, percent: number) => void;
  onClearAllExtraCharges?: () => void;
  onApplyAllExtraCharges?: (percent: number) => void;
  availableCategories?: string[];
  title?: string;
  subtitle?: string;
  readOnly?: boolean;
  className?: string;
}

export const CategoryExtraChargesSection: React.FC<CategoryExtraChargesSectionProps> = ({
  items,
  categoryExtraCharges,
  onChangeCategoryExtraCharge,
  onClearAllExtraCharges,
  onApplyAllExtraCharges,
  availableCategories = [],
  title = 'Category Extra Charges (+% Increase)',
  subtitle = 'Add % price increase for each cracker category (e.g. seasonal / packing / surcharge)',
  readOnly = false,
  className = '',
}) => {
  const [globalPercent, setGlobalPercent] = React.useState<string>('');

  const { totalExtraCharges, effectiveExtraPercent, categorySummaries } = useMemo(() => {
    return calculateCategoryExtraCharges(items, categoryExtraCharges, availableCategories);
  }, [items, categoryExtraCharges, availableCategories]);

  // Show categories that have items in the order, OR have a non-zero charge configured
  const displaySummaries = useMemo(() => {
    const active = categorySummaries.filter((s) => s.itemCount > 0 || s.extraPercent > 0);
    return active.length > 0 ? active : categorySummaries.slice(0, 4);
  }, [categorySummaries]);

  return (
    <div
      className={`rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 space-y-2.5 ${className}`}
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border/60">
        <div className="flex items-start gap-2">
          <div className="p-1.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5">
            <TrendingUp size={14} />
          </div>
          <div>
            <h4 className="text-xs font-bold text-text flex items-center gap-1.5">
              <span>{title}</span>
              {totalExtraCharges > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400 rounded-full">
                  + {formatINR(totalExtraCharges)} ({effectiveExtraPercent}% avg)
                </span>
              )}
            </h4>
            <p className="text-[11px] text-text-muted">{subtitle}</p>
          </div>
        </div>

        {/* Global Apply All & Clear */}
        {!readOnly && (
          <div className="flex items-center gap-1.5 shrink-0">
            {onApplyAllExtraCharges && (
              <div className="flex items-center gap-1 bg-surface border border-border rounded px-1.5 py-0.5">
                <span className="text-[10px] text-text-muted font-medium">All:</span>
                <input
                  type="number"
                  min={0}
                  max={500}
                  step="0.5"
                  value={globalPercent}
                  onChange={(e) => setGlobalPercent(e.target.value)}
                  placeholder="0"
                  className="w-10 text-xs font-mono font-bold text-right bg-transparent focus:outline-none"
                />
                <span className="text-[10px] text-text-muted font-bold">%</span>
                <button
                  type="button"
                  onClick={() => {
                    const val = Math.max(0, Math.min(500, parseFloat(globalPercent) || 0));
                    onApplyAllExtraCharges(val);
                  }}
                  className="ml-1 px-1.5 py-0.5 bg-amber-600 text-white text-[10px] font-bold rounded hover:bg-amber-700 transition-colors"
                >
                  Apply
                </button>
              </div>
            )}

            {onClearAllExtraCharges && totalExtraCharges > 0 && (
              <button
                type="button"
                onClick={() => {
                  setGlobalPercent('');
                  onClearAllExtraCharges();
                }}
                className="p-1 text-text-muted hover:text-danger rounded hover:bg-danger/10 transition-colors flex items-center gap-1 text-[11px]"
                title="Clear all category extra charges"
              >
                <RotateCcw size={12} />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Category Rows */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {displaySummaries.map((summary) => {
          const hasItems = summary.itemCount > 0;
          const hasCharge = summary.extraPercent > 0;

          return (
            <div
              key={summary.category}
              className={`flex items-center justify-between gap-2 p-2 rounded border transition-colors ${
                hasCharge
                  ? 'bg-amber-500/10 border-amber-500/40'
                  : 'bg-surface border-border/80'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-text truncate">{summary.category}</span>
                  {hasItems && (
                    <span className="text-[10px] px-1.5 py-0.2 bg-amber-500/15 text-amber-700 dark:text-amber-400 font-bold rounded-full shrink-0">
                      {summary.itemCount} qty
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-text-muted mt-0.5 flex items-center gap-2 font-mono">
                  <span>Sub: {formatINR(summary.subtotal)}</span>
                  {summary.extraAmount > 0 && (
                    <span className="text-amber-700 dark:text-amber-400 font-bold">
                      + {formatINR(summary.extraAmount)}
                    </span>
                  )}
                </div>
              </div>

              {/* Extra Charge % Input */}
              <div className="flex items-center gap-1 shrink-0">
                <div className="relative flex items-center">
                  <span className="text-[11px] font-bold text-amber-600 mr-1">+</span>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    step="0.5"
                    disabled={readOnly}
                    value={summary.extraPercent || ''}
                    placeholder="0"
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(500, parseFloat(e.target.value) || 0));
                      onChangeCategoryExtraCharge(summary.category, val);
                    }}
                    className={`w-14 px-1.5 py-1 text-right text-xs font-bold font-mono tabular-nums bg-background border rounded focus:outline-none focus:ring-1 focus:ring-amber-500 ${
                      hasCharge ? 'border-amber-500/50 text-amber-700 dark:text-amber-400' : 'border-border text-text'
                    } ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`}
                    title={`Extra charge % increase for ${summary.category}`}
                  />
                  <Percent size={11} className="text-text-muted ml-1" />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
