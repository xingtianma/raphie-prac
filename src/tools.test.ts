import { describe, it, expect } from "vitest";
import { getPlayerAccount, getWithdrawals, runTool } from "./tools";

describe("tools", () => {
  it("returns the account for a known player", () => {
    expect(getPlayerAccount("P1001")).toMatchObject({ name: "Alex", balance: 245.5 });
  });

  it("returns an error for an unknown player", () => {
    expect(getPlayerAccount("P9999")).toEqual({ error: "player_not_found" });
  });

  it("returns only that player's withdrawals", () => {
    expect(getWithdrawals("P1002")).toEqual({
      withdrawals: [expect.objectContaining({ status: "on_hold", reason: "kyc_incomplete" })],
    });
  });

  it("handles unknown tool names", () => {
    expect(runTool("delete_everything", "P1001")).toEqual({ error: "unknown_tool: delete_everything" });
  });
});