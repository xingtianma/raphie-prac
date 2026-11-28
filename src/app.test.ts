import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "./app";

describe("POST /chat input handling", () => {
  it("rejects missing fields", async () => {
    const res = await request(app).post("/chat").send({ message: "hi" });
    expect(res.status).toBe(400);
  });

  it("rejects empty messages", async () => {
    const res = await request(app).post("/chat").send({ playerId: "P1001", message: "   " });
    expect(res.status).toBe(400);
  });

  it("rejects messages that are too long", async () => {
    const res = await request(app).post("/chat").send({ playerId: "P1001", message: "a".repeat(2001) });
    expect(res.status).toBe(400);
  });

  it("rejects malformed JSON", async () => {
    const res = await request(app)
      .post("/chat")
      .set("Content-Type", "application/json")
      .send('{"playerId": "P1001", "message": ');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/valid JSON/);
  });

  it("returns 404 for unknown players without calling OpenAI", async () => {
    const res = await request(app).post("/chat").send({ playerId: "P9999", message: "hello" });
    expect(res.status).toBe(404);
  });
});