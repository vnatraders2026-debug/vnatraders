-- =========================================================================
-- Supabase Migration: Customer-Wise & Location-Wise Sales Reporting Views
-- Safe to re-run multiple times (fully idempotent).
-- =========================================================================

-- 1. Location-Wise (Company) Sales Report View
-- Ranks company locations by highest net sales revenue (sales_rank = 1 is highest)
CREATE OR REPLACE VIEW public.v_location_sales_report AS
WITH bill_boxes AS (
    SELECT
        b.id AS bill_id,
        COALESCE(SUM(bi.qty), 0) AS boxes_sold
    FROM public.bills b
    LEFT JOIN public.bill_items bi ON bi.bill_id = b.id
    GROUP BY b.id
),
company_bills AS (
    SELECT
        COALESCE(b.company_id, 'c1111111-1111-1111-1111-111111110001'::uuid) AS company_id,
        COUNT(b.id) AS bill_count,
        COALESCE(SUM(bb.boxes_sold), 0) AS boxes_sold,
        COALESCE(SUM(b.subtotal), 0) AS gross_subtotal,
        COALESCE(SUM(b.discount), 0) AS total_discount,
        COALESCE(SUM(COALESCE(b.extra_charges, 0)), 0) AS total_extra_charges,
        COALESCE(SUM(b.total), 0) AS total_revenue
    FROM public.bills b
    LEFT JOIN bill_boxes bb ON bb.bill_id = b.id
    GROUP BY COALESCE(b.company_id, 'c1111111-1111-1111-1111-111111110001'::uuid)
),
company_orders AS (
    SELECT
        COALESCE(so.company_id, 'c1111111-1111-1111-1111-111111110001'::uuid) AS company_id,
        COUNT(so.id) AS sale_order_count
    FROM public.sale_orders so
    WHERE so.status <> 'cancelled'
    GROUP BY COALESCE(so.company_id, 'c1111111-1111-1111-1111-111111110001'::uuid)
),
grand_total AS (
    SELECT NULLIF(SUM(total_revenue), 0) AS all_revenue FROM company_bills
)
SELECT
    ROW_NUMBER() OVER (ORDER BY COALESCE(cb.total_revenue, 0) DESC, c.name ASC) AS sales_rank,
    c.id AS company_id,
    c.name AS company_name,
    c.city,
    c.state,
    COALESCE(cb.bill_count, 0) AS bill_count,
    COALESCE(co.sale_order_count, 0) AS sale_order_count,
    COALESCE(cb.boxes_sold, 0) AS boxes_sold,
    COALESCE(cb.gross_subtotal, 0) AS gross_subtotal,
    COALESCE(cb.total_discount, 0) AS total_discount,
    COALESCE(cb.total_extra_charges, 0) AS total_extra_charges,
    COALESCE(cb.total_revenue, 0) AS total_revenue,
    CASE
        WHEN COALESCE(cb.bill_count, 0) > 0
            THEN ROUND(COALESCE(cb.total_revenue, 0) / cb.bill_count, 2)
        ELSE 0
    END AS avg_bill_value,
    COALESCE(ROUND((COALESCE(cb.total_revenue, 0) / gt.all_revenue) * 100, 1), 0) AS revenue_share_pct
FROM public.companies c
LEFT JOIN company_bills cb ON cb.company_id = c.id
LEFT JOIN company_orders co ON co.company_id = c.id
CROSS JOIN grand_total gt
WHERE c.is_active IS NOT false
ORDER BY total_revenue DESC;

-- 2. Customer-Wise Sales Report View
CREATE OR REPLACE VIEW public.v_customer_sales_report AS
WITH bill_boxes AS (
    SELECT
        bi.bill_id,
        COALESCE(SUM(bi.qty), 0) AS boxes_purchased
    FROM public.bill_items bi
    GROUP BY bi.bill_id
),
customer_bills AS (
    SELECT
        COALESCE(NULLIF(TRIM(b.customer_name), ''), 'Counter Walk-in') AS customer_name,
        COALESCE(NULLIF(TRIM(b.customer_phone), ''), '-') AS customer_phone,
        COALESCE(b.company_id, 'c1111111-1111-1111-1111-111111110001'::uuid) AS company_id,
        COUNT(b.id) AS bill_count,
        COALESCE(SUM(bb.boxes_purchased), 0) AS boxes_purchased,
        COALESCE(SUM(b.subtotal), 0) AS gross_subtotal,
        COALESCE(SUM(b.discount), 0) AS total_discount,
        COALESCE(SUM(COALESCE(b.extra_charges, 0)), 0) AS total_extra_charges,
        COALESCE(SUM(b.total), 0) AS total_revenue,
        MAX(b.created_at) AS last_bill_at
    FROM public.bills b
    LEFT JOIN bill_boxes bb ON bb.bill_id = b.id
    GROUP BY
        COALESCE(NULLIF(TRIM(b.customer_name), ''), 'Counter Walk-in'),
        COALESCE(NULLIF(TRIM(b.customer_phone), ''), '-'),
        COALESCE(b.company_id, 'c1111111-1111-1111-1111-111111110001'::uuid)
)
SELECT
    ROW_NUMBER() OVER (ORDER BY cb.total_revenue DESC) AS customer_rank,
    cb.customer_name,
    cb.customer_phone,
    cb.company_id,
    c.name AS company_name,
    cb.bill_count,
    cb.boxes_purchased,
    cb.gross_subtotal,
    cb.total_discount,
    cb.total_extra_charges,
    cb.total_revenue,
    CASE
        WHEN cb.bill_count > 0 THEN ROUND(cb.total_revenue / cb.bill_count, 2)
        ELSE 0
    END AS avg_bill_value,
    cb.last_bill_at
FROM customer_bills cb
LEFT JOIN public.companies c ON c.id = cb.company_id
ORDER BY cb.total_revenue DESC;

-- 3. Grant read access for authenticated and anon API callers
GRANT SELECT ON public.v_location_sales_report TO authenticated, anon;
GRANT SELECT ON public.v_customer_sales_report TO authenticated, anon;
