import { orderLineSchema } from "../schemas/order.schema";
import type { OrderDto, OrderItemDto, OrderRow } from "../types/order";

function parseItems(raw: unknown): OrderItemDto[] {
  if (!Array.isArray(raw)) return [];

  return raw.flatMap((entry): OrderItemDto[] => {
    const line = orderLineSchema.safeParse(entry);
    if (!line.success) return [];

    return [
      {
        productId: line.data.product_id,
        name: line.data.product_name ?? "Unnamed product",
        price: line.data.price,
        quantity: line.data.quantity,
      },
    ];
  });
}

const toIso = (date: Date | null): string | null => (date ? date.toISOString() : null);

export function toOrderDto(row: OrderRow): OrderDto {
  const items = parseItems(row.items);

  return {
    id: row.id,
    type: row.order_type,
    status: row.status,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    address: row.address,
    city: row.city,
    state: row.state,
    pickupCode: row.order_type === "pickup" ? row.pickup_code : null,
    pickupExpiresAt: toIso(row.pickup_expires_at),
    collectedAt: toIso(row.collected_at),
    paymentStatus: row.payment_status,
    paymentReference: row.payment_reference,
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    total: Number(row.total_price),
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}