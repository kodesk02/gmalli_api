export const ORDER_TYPES = ["delivery", "pickup"] as const;
export const ORDER_STATUSES = ["pending", "confirmed", "ready", "delivered", "cancelled"] as const;

export type OrderType = (typeof ORDER_TYPES)[number];
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const FLOW: readonly OrderStatus[] = ["pending", "confirmed", "ready", "delivered"];
const CANCELLABLE: readonly OrderStatus[] = ["pending", "confirmed", "ready"];

export function allowedPreviousStatuses(next: OrderStatus): OrderStatus[] {
  if (next === "cancelled") return [...CANCELLABLE];
  return FLOW.slice(0, FLOW.indexOf(next));
}
export const PAID_STATUS = "paid";
export const PAYMENT_FILTERS = ["paid", "unpaid", "all"] as const;
export type PaymentFilter = (typeof PAYMENT_FILTERS)[number];