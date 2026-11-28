import express, { type ErrorRequestHandler } from "express";
import { randomUUID } from "node:crypto";
import { answerPlayer } from "./assistant";
import { findPlayer } from "./tools";
import { ChatRequestSchema } from "./validation";
import type { SupportResponse } from "./schema";

const FALLBACK_RESPONSE: SupportResponse = {
  reply: "Sorry, I'm having trouble right now. I'm connecting you with a member of our support team.",
  category: "other",
  escalate: true,
  escalationReason: "assistant_error",
};

export const app = express();
app.use(express.json({ limit: "10kb" }));

// Give every request an ID so logs can be matched to a specific player complaint.
app.use((_req, res, next) => {
  const requestId = randomUUID();
  res.locals.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  next();
});

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/chat", async (req, res) => {
  const parsed = ChatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`);
    res.status(400).json({ error: "Invalid request", details });
    return;
  }

  const { playerId, message } = parsed.data;

  if (!findPlayer(playerId)) {
    res.status(404).json({ error: "Player not found" });
    return;
  }

  try {
    const result = await answerPlayer(playerId, message);
    res.json(result);
  } catch (err) {
    const e = err as any;
    const reason = e?.code === "invalid_prompt" ? "provider_policy_block" : "assistant_error";
    console.error(`[error] request ${res.locals.requestId}`, {
      reason,
      message: e?.message,
      status: e?.status,
      code: e?.code,
      openaiRequestId: e?.requestID,
    });
    res.json({ ...FALLBACK_RESPONSE, escalationReason: reason });
  }
});

// Turns Express's default HTML error pages into JSON.
const handleErrors: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err.type === "entity.parse.failed") {
    res.status(400).json({ error: "Request body must be valid JSON" });
    return;
  }
  if (err.type === "entity.too.large") {
    res.status(413).json({ error: "Request body is too large" });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};

app.use(handleErrors);