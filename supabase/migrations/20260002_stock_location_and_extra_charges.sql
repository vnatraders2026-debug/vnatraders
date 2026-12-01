-- =========================================================================
-- Supabase Migration: Stock Location & Category Extra Charges (% Markup)
-- Safe to re-run multiple times (fully idempotent).
-- =========================================================================

-- 1. Bills: Category-wise extra charges (% increase in price)
ALTER TABLE public.bills ADD COLUMN IF NOT EXISTS extra_charges NUMERIC(12, 2) DEFAULT 0;
ALTER TABLE public.bills ADD COLUMN IF NOT EXISTS category_extra_charges JSONB DEFAULT '{}'::jsonb;

-- 2. Sale Orders: Category-wise extra charges (% increase in price)
ALTER TABLE public.sale_orders ADD COLUMN IF NOT EXISTS extra_charges NUMERIC(12, 2) DEFAULT 0;
ALTER TABLE public.sale_orders ADD COLUMN IF NOT EXISTS category_extra_charges JSONB DEFAULT '{}'::jsonb;

-- 3. Sale Order Items: Category name for accurate category-wise markup tracking
ALTER TABLE public.sale_order_items ADD COLUMN IF NOT EXISTS category TEXT;

-- 4. Ensure products.company_id exists for Stock Location filtering
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES public.companies(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_products_company_id ON public.products(company_id);
