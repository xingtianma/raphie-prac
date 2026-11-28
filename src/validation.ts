import { z } from "zod";

export const ChatRequestSchema = z.object({
  playerId: z.string().trim().min(1, "is required").max(64),
  message: z
    .string()
    .trim()
    .min(1, "cannot be empty")
    .max(2000, "is too long (max 2000 characters)"),
});