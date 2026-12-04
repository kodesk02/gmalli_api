import pool from "../lib/db";
import {
  PAID_STATUS,
  allowedPreviousStatuses,
  type OrderStatus,
  type OrderType,
} from "../domain/order";
import { toOrderDto } from "../mappers/order.mapper";
import type { ListOrdersQuery } from "../schemas/order.schema";
import type { OrderDto, OrderRow, OrdersPage } from "../types/order";
import { AppError } from "../utils/errors";
import { ORDER_SELECT, buildWhere } from "./orders.sql";

export async function listOrders(query: ListOrdersQuery): Promise<OrdersPage> {
  const { page, limit } = query;
  const where = buildWhere(query);
  const limitParam = where.values.length + 1;

  const [rows, count] = await Promise.all([
    pool.query<OrderRow>(
      `SELECT ${ORDER_SELECT} FROM orders o ${where.sql}
       ORDER BY o.id DESC
       LIMIT $${limitParam} OFFSET $${limitParam + 1}`,
      [...where.values, limit, (page - 1) * limit]
    ),
    pool.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM orders o ${where.sql}`,
      where.values
    ),
  ]);

  return {
    orders: rows.rows.map(toOrderDto),
    total: count.rows[0]?.count ?? 0,
    page,
    limit,
  };
}

export async function getOrderById(id: number): Promise<OrderDto> {
  const result = await pool.query<OrderRow>(
    `SELECT ${ORDER_SELECT} FROM orders o WHERE o.id = $1`,
    [id]
  );

  const row = result.rows[0];
  if (!row) throw new AppError(404, "Order not found");
  return toOrderDto(row);
}

export async function transitionOrderStatus(
  id: number,
  next: OrderStatus,
  requiredType?: OrderType
): Promise<OrderDto> {
  const result = await pool.query<{ id: number }>(
    `UPDATE orders
        SET status = $1::text,
            collected_at = CASE
              WHEN order_type = 'pickup' AND $1::text = 'delivered' THEN now()
              ELSE collected_at
            END
      WHERE id = $2
        AND status = ANY($3::text[])
        AND ($4::text IS NULL OR order_type = $4::text)
        AND ($5::boolean OR payment_status = $6::text)
      RETURNING id`,
    [next, id, allowedPreviousStatuses(next), requiredType ?? null, next === "cancelled", PAID_STATUS]
  );

  if (result.rowCount === 0) throw await explainFailedTransition(id, next, requiredType);

  return getOrderById(id);
}

async function explainFailedTransition(
  id: number,
  next: OrderStatus,
  requiredType?: OrderType
): Promise<AppError> {
  const result = await pool.query<{
    status: OrderStatus;
    order_type: OrderType;
    payment_status: string | null;
  }>("SELECT status, order_type, payment_status FROM orders WHERE id = $1", [id]);

  const current = result.rows[0];
  if (!current) return new AppError(404, "Order not found");

  if (requiredType && current.order_type !== requiredType) {
    return new AppError(400, `This is a ${current.order_type} order, not a ${requiredType} order`);
  }
  if (!allowedPreviousStatuses(next).includes(current.status)) {
    return new AppError(409, `A ${current.status} order cannot be changed to ${next}`);
  }
  if (next !== "cancelled" && current.payment_status !== PAID_STATUS) {
    return new AppError(409, "This order hasn't been paid for yet, so it can only be cancelled");
  }
  return new AppError(409, "This order was just changed elsewhere. Refresh and try again");
}