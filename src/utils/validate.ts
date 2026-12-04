import { z } from "zod";
import { AppError } from "./errors";

export function parseWith<S extends z.ZodType>(schema: S, data: unknown): z.infer<S> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;

  const issue = result.error.issues[0];
  const field = issue?.path.map(String).join(".");
  const message = issue?.message ?? "Invalid request";
  throw new AppError(400, field ? `Invalid "${field}": ${message}` : message);
}