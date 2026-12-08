import type { FastifyInstance } from "fastify";
import {
  listOrdersQuerySchema,
  orderIdParamsSchema,
  updateStatusBodySchema,
} from "../schemas/order.schema";
import type { OrderDto, OrdersPage } from "../types/order";
import { parseWith } from "../utils/validate";
import { getOrderById, listOrders, transitionOrderStatus } from "../service/orders.service";

const WRITE_LIMIT = { rateLimit: { max: 30, timeWindow: "1 minute" } };

export async function orderRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get("/orders", async (req): Promise<OrdersPage> =>
    listOrders(parseWith(listOrdersQuerySchema, req.query))
  );

  fastify.get("/orders/:id", async (req): Promise<{ order: OrderDto }> => {
    const { id } = parseWith(orderIdParamsSchema, req.params);
    return { order: await getOrderById(id) };
  });

  fastify.patch(
    "/orders/:id/status",
    { config: WRITE_LIMIT },
    async (req): Promise<{ order: OrderDto }> => {
      const { id } = parseWith(orderIdParamsSchema, req.params);
      const { status } = parseWith(updateStatusBodySchema, req.body);
      return { order: await transitionOrderStatus(id, status) };
    }
  );

  fastify.patch(
    "/orders/:id/collect",
    { config: WRITE_LIMIT },
    async (req): Promise<{ order: OrderDto }> => {
      const { id } = parseWith(orderIdParamsSchema, req.params);
      return { order: await transitionOrderStatus(id, "delivered", "pickup") };
    }
  );
}