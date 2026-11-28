import { describe, it, expect } from "vitest";
import { checkBeforeModel, enforceAfterModel, RG_MESSAGE } from "./guardrails";

describe("checkBeforeModel", () => {
  it("escalates self-excluded players without calling the model", () => {
    expect(checkBeforeModel("P1003", "Where is my money?")).toMatchObject({
      escalate: true,
      escalationReason: "player_self_excluded",
    });
  });

  it("escalates clear problem-gambling messages", () => {
    expect(checkBeforeModel("P1001", "I think I'm addicted to betting")).toMatchObject({
      escalate: true,
      category: "responsible_gambling",
    });
  });

  it("lets ordinary messages through", () => {
    expect(checkBeforeModel("P1001", "Where is my withdrawal?")).toBeNull();
  });
});

describe("enforceAfterModel", () => {
  it("forces escalation when the model labels a message responsible_gambling", () => {
    const result = enforceAfterModel({
      reply: "model text",
      category: "responsible_gambling",
      escalate: false,
      escalationReason: null,
    });
    expect(result).toMatchObject({ escalate: true, reply: RG_MESSAGE });
  });
});