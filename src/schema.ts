import { z } from "zod";

export const SupportResponseSchema = z.object({
    reply: z.string(),
    category: z.enum([
        "withdrawal",
        "deposit",
        "bonus",
        "account_verification",
        "bet_dispute",
        "responsible_gambling",
        "other",
    ]),
    escalate: z.boolean(),
    escalationReason: z.string().nullable(),
});

export type SupportResponse = z.infer<typeof SupportResponseSchema>;