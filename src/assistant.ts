import OpenAI from "openai";
import { buildInstructions } from "./prompt";
import { toolDefinitions, runTool } from "./tools";

const client = new OpenAI();
const MAX_TOOL_ROUNDS = 5;

export async function answerPlayer(playerId: string, message: string): Promise<string> {
    const model = process.env.OPENAI_MODEL!;
    const instructions = buildInstructions();
    const input: any[] = [{ role: "user", content: message }];

    for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
        const response = await client.responses.create({
            model,
            instructions,
            input,
            tools: toolDefinitions,
        });

        const toolCalls = response.output.filter((item) => item.type === "function_call");

        if (toolCalls.length === 0) {
            return response.output_text;
        }

        input.push(...response.output);

        for (const call of toolCalls) {
            const result = runTool(call.name, playerId);
            console.log(`[tool] ${call.name} ->`, JSON.stringify(result));
            input.push({
                type: "function_call_output",
                call_id: call.call_id,
                output: JSON.stringify(result),
            });
        }
    }

    throw new Error("Too many tool rounds without a final answer");
}