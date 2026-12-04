import { z } from "zod";
import { ORDER_STATUSES, ORDER_TYPES, PAYMENT_FILTERS  } from "../domain/order";

const MAX_INT4 = 2_147_483_647;

export const orderIdParamsSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_INT4),
});

const statusListSchema = z
  .string()
  .transform((value) => value.split(",").map((s) => s.trim()).filter(Boolean))
  .pipe(z.array(z.enum(ORDER_STATUSES)).min(1).max(ORDER_STATUSES.length));

export const listOrdersQuerySchema = z.object({
  status: statusListSchema.optional(),
  type: z.enum(ORDER_TYPES).optional(),
  payment: z.enum(PAYMENT_FILTERS).default("paid"),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const updateStatusBodySchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export const orderLineSchema = z.object({
  product_id: z.string().nullable().default(null),
  product_name: z.string().nullable().default(null),
  price: z.coerce.number().min(0),
  quantity: z.coerce.number().int().min(0),
});

export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;