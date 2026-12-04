import type { OrderStatus, OrderType } from "../domain/order";

export type OrderRow = {
  id: number;
  order_type: OrderType;
  status: OrderStatus;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pickup_code: string;
  pickup_expires_at: Date | null;
  collected_at: Date | null;
  payment_status: string | null;
  payment_reference: string | null;
  total_price: number | string;
  created_at: Date;
  updated_at: Date;
  items: unknown;
};

export interface OrderItemDto {
  productId: string | null;
  name: string;
  price: number;
  quantity: number;
}

export interface OrderDto {
  id: number;
  type: OrderType;
  status: OrderStatus;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pickupCode: string | null; 
  pickupExpiresAt: string | null;
  collectedAt: string | null;
  paymentStatus: string | null;
  paymentReference: string | null;
  items: OrderItemDto[];
  itemCount: number;
  total: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrdersPage {
  orders: OrderDto[];
  total: number;
  page: number;
  limit: number;
}