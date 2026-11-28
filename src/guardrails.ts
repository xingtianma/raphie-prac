import { findPlayer } from "./tools";
import type { SupportResponse } from "./schema";

const RG_PATTERNS = [
  /self[- ]?exclu/i,
  /exclude myself/i,
  /addict/i,
  /can'?t stop/i,
  /gambling problem|problem gambling/i,
  /chasing (my )?losses/i,
  /lost everything/i,
  /suicid|kill myself|end my life/i,
];

export const RG_MESSAGE = 
    "Thank you for reaching out. Your wellbeing matters to us, so I'm connecting you with a member of our support team right away. " +
    "If you'd like to talk to someone now, you can call or text 1-800-GAMBLER for free, confidential support, 24/7.";

export const SELF_EXCLUDED_MESSAGE =
  "Thanks for getting in touch. I'm connecting you with a member of our support team who can help with your account.";

export function checkBeforeModel(playerId: string, message: string): SupportResponse | null {
  const player = findPlayer(playerId);

  if (player?.selfExcluded) {
    return { reply: SELF_EXCLUDED_MESSAGE, category: "responsible_gambling", escalate: true, escalationReason: "player_self_excluded" };
  }

  if (RG_PATTERNS.some((pattern) => pattern.test(message))) {
    return { reply: RG_MESSAGE, category: "responsible_gambling", escalate: true, escalationReason: "rg_keyword_match" };
  }

  return null; // safe to send to the model
}

export function enforceAfterModel(result: SupportResponse): SupportResponse {
  if (result.category === "responsible_gambling") {
    return {
      ...result,
      reply: RG_MESSAGE,
      escalate: true,
      escalationReason: result.escalationReason ?? "model_flagged_rg",
    };
  }

  if (result.escalate && !result.escalationReason) {
    return { ...result, escalationReason: "unspecified" };
  }

  return result;
}