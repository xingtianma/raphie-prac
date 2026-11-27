import type OpenAI from "openai";
import { players, withdrawals } from "./data/mockData";

export function findPlayer(playerId: string) {
    return players.find((p) => p.id === playerId);
}

export function getPlayerAccount(playerId: string) {
    const player = findPlayer(playerId);

    if (!player) {
        return { error: "player_not_found" };
    }
    return player;
}

export function getWithdrawals(playerId: string) {
    if (!findPlayer(playerId)) {
        return { error: "player_not_found" };
    }
    return { withdrawals: withdrawals.filter((w) => w.playerId === playerId) };
}

export function runTool(name: string, playerId: string) {
  switch (name) {
    case "get_player_account":
      return getPlayerAccount(playerId);
    case "get_withdrawals":
      return getWithdrawals(playerId);
    default:
      return { error: `unknown_tool: ${name}` };
  }
}

const noParams = {
  type: "object",
  properties: {},
  required: [],
  additionalProperties: false,
} as const;

export const toolDefinitions: OpenAI.Responses.Tool[] = [
  {
    type: "function",
    name: "get_player_account",
    description: "Get the current player's account: name, balance, KYC verification status, and state.",
    parameters: noParams,
    strict: true,
  },
  {
    type: "function",
    name: "get_withdrawals",
    description: "Get the current player's withdrawal requests, including status and any hold reason.",
    parameters: noParams,
    strict: true,
  },
];