import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { buildInstructions } from "./prompt";
import { toolDefinitions, runTool } from "./tools";
import { SupportResponseSchema, type SupportResponse } from "./schema";
import { checkBeforeModel, enforceAfterModel } from "./guardrails";
import { config } from "./config";

const client = new OpenAI({
  apiKey: config.OPENAI_API_KEY,
  timeout: 20_000, // give up after 20 seconds
  maxRetries: 2,   // the SDK retries rate limits and server errors with backoff
});

const MAX_TOOL_ROUNDS = 5;

function toInputItem(item: any) {
  if (item.type === "function_call") {
    const { parsed_arguments, ...rest } = item;
    return rest;
  }
  if (item.type === "message") {
    return { ...item, content: item.content.map(({ parsed, ...rest }: any) => rest) };
  }
  return item;
}

export async function answerPlayer(playerId: string, message: string): Promise<SupportResponse> {
  const early = checkBeforeModel(playerId, message);
  if (early) {
    console.log(`[guardrail] escalated before model: ${early.escalationReason}`);
    return early;
  }

   const model = config.OPENAI_MODEL;
  const instructions = buildInstructions();
  const input: any[] = [{ role: "user", content: message }];

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const response = await client.responses.parse({
      model,
      instructions,
      input,
      tools: toolDefinitions,
      text: { format: zodTextFormat(SupportResponseSchema, "support_response") },
    });

    const toolCalls = response.output.filter((item) => item.type === "function_call");

    if (toolCalls.length === 0) {
      if (!response.output_parsed) {
        throw new Error("Model returned no structured output");
      }
      return enforceAfterModel(response.output_parsed);
    }

    input.push(...response.output.map(toInputItem));

    for (const call of toolCalls) {
      const result = runTool(call.name, playerId);
      console.log(`[tool] ${call.name} ->`, JSON.stringify(result));
      input.push({ type: "function_call_output", call_id: call.call_id, output: JSON.stringify(result) });
    }
  }

  throw new Error("Too many tool rounds without a final answer");
}