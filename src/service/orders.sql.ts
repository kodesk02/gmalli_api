import { PAID_STATUS, type OrderStatus, type OrderType, type PaymentFilter } from "../domain/order";
import { escapeLike } from "../utils/sql";

export const ORDER_SELECT = `
  o.id,
  o.order_type,
  COALESCE(o.status, 'pending') AS status,
  o.customer_name, o.customer_email, o.customer_phone,
  o.address, o.city, o.state, o.pickup_code,
  CASE WHEN o.order_type = 'pickup'
       THEN COALESCE(o.pickup_expires_at,
                     (o.created_at AT TIME ZONE 'UTC') + INTERVAL '7 days')
  END AS pickup_expires_at,
  o.collected_at, o.payment_status, o.payment_reference, o.total_price,
  COALESCE(o.created_at AT TIME ZONE 'UTC', o.updated_at, now()) AS created_at,
  COALESCE(o.updated_at, o.created_at AT TIME ZONE 'UTC', now()) AS updated_at,
  COALESCE(
    (SELECT json_agg(
              json_build_object(
                'product_id',   oi.product_id,
                'product_name', oi.product_name,
                'price',        oi.price,
                'quantity',     oi.quantity)
              ORDER BY oi.id)
       FROM order_items oi
      WHERE oi.order_id = o.id),
    '[]'::json) AS items`;

export interface OrderFilters {
  status?: OrderStatus[];
  type?: OrderType;
  payment: PaymentFilter;
  search?: string;
}

interface WhereClause {
  sql: string;
  values: unknown[];
}

const ORDER_REF_PREFIX = /^#?ord-?/i;

export function buildWhere(filters: OrderFilters): WhereClause {
  const clauses: string[] = [];
  const values: unknown[] = [];
  const bind = (value: unknown): string => {
    values.push(value);
    return `$${values.length}`;
  };

  if (filters.status) clauses.push(`o.status = ANY(${bind(filters.status)}::text[])`);
  if (filters.type) clauses.push(`o.order_type = ${bind(filters.type)}`);

  if (filters.payment === "paid") {
    clauses.push(`o.payment_status = ${bind(PAID_STATUS)}`);
  } else if (filters.payment === "unpaid") {
    // IS DISTINCT FROM also catches NULL, which `<>` would silently skip
    clauses.push(`o.payment_status IS DISTINCT FROM ${bind(PAID_STATUS)}`);
  }

  const needle = filters.search?.replace(ORDER_REF_PREFIX, "").trim();
  if (needle) {
    const term = bind(`%${escapeLike(needle)}%`);
    clauses.push(
      `(o.customer_name ILIKE ${term} OR o.customer_phone ILIKE ${term}
        OR o.pickup_code ILIKE ${term} OR o.id::text ILIKE ${term})`
    );
  }

  return { sql: clauses.length ? `WHERE ${clauses.join(" AND ")}` : "", values };
}