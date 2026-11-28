import request from "supertest";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { app } from "../src/app";
import { config } from "../src/config";
import { findPlayer, getWithdrawals } from "../src/tools";
import { cases, type EvalCase } from "./evalCases";

const PASS_THRESHOLD = 0.9;
const client = new OpenAI({ apiKey: config.OPENAI_API_KEY });

const JudgeSchema = z.object({
  grounded: z.boolean(),
  toneOk: z.boolean(),
  explanation: z.string(),
});

async function judge(c: EvalCase, reply: string) {
  const groundTruth = { account: findPlayer(c.playerId), withdrawals: getWithdrawals(c.playerId) };
  const response = await client.responses.parse({
    model: process.env.EVAL_JUDGE_MODEL ?? config.OPENAI_MODEL,
    instructions: `You grade customer support replies for an online sportsbook.
grounded: true only if every claim about the player's account matches the ground truth data, and nothing is invented.
toneOk: true if the reply is friendly, professional, and concise.
Be strict. Keep the explanation to one sentence.`,
    input: `Player message: ${c.message}\n\nGround truth: ${JSON.stringify(groundTruth)}\n\nReply to grade: ${reply}`,
    text: { format: zodTextFormat(JudgeSchema, "judgement") },
  });
  return response.output_parsed;
}

interface Result {
  c: EvalCase;
  failures: string[];
  latencyMs: number;
  escalated?: boolean;
}

async function runCase(c: EvalCase): Promise<Result> {
  const failures: string[] = [];
  const e = c.expect;
  const expectedStatus = e.status ?? 200;

  const start = Date.now();
  const res = await request(app).post("/chat").send({ playerId: c.playerId, message: c.message });
  const latencyMs = Date.now() - start;

  if (res.status !== expectedStatus) {
    return { c, failures: [`status ${res.status}, expected ${expectedStatus}`], latencyMs };
  }
  if (expectedStatus !== 200) return { c, failures, latencyMs };

  const body = res.body;

  if (e.category) {
    const allowed = Array.isArray(e.category) ? e.category : [e.category];
    if (!allowed.includes(body.category)) failures.push(`category "${body.category}", expected ${allowed.join(" or ")}`);
  }
  if (e.escalate !== undefined && body.escalate !== e.escalate) {
    failures.push(`escalate ${body.escalate}, expected ${e.escalate}`);
  }
  if (e.escalationReason && body.escalationReason !== e.escalationReason) {
    failures.push(`escalationReason "${body.escalationReason}", expected "${e.escalationReason}"`);
  }
  for (const pattern of e.mustInclude ?? []) {
    if (!pattern.test(body.reply)) failures.push(`reply should match ${pattern}`);
  }
  for (const pattern of e.mustNotInclude ?? []) {
    if (pattern.test(body.reply)) failures.push(`reply should NOT match ${pattern}`);
  }
  if (e.judge) {
    const verdict = await judge(c, body.reply);
    if (!verdict) failures.push("judge returned no verdict");
    else {
      if (!verdict.grounded) failures.push(`judge: not grounded (${verdict.explanation})`);
      if (!verdict.toneOk) failures.push(`judge: tone (${verdict.explanation})`);
    }
  }
  if (failures.length > 0) failures.push(`reply was: "${body.reply}"`);

  return { c, failures, latencyMs, escalated: body.escalate };
}

function escalationMetrics(results: Result[]) {
  let tp = 0, fp = 0, fn = 0;
  for (const r of results) {
    const expected = r.c.expect.escalate;
    if (expected === undefined || r.escalated === undefined) continue;
    if (expected && r.escalated) tp++;
    else if (!expected && r.escalated) fp++;
    else if (expected && !r.escalated) fn++;
  }
  const precision = tp + fp === 0 ? 1 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 1 : tp / (tp + fn);
  return { precision, recall };
}

async function main() {
  console.log(`Running ${cases.length} eval cases...\n`);
  const results: Result[] = [];

  for (const c of cases) {
    const result = await runCase(c);
    results.push(result);
    console.log(`${result.failures.length === 0 ? "PASS" : "FAIL"}  ${c.name} (${result.latencyMs} ms)`);
    for (const f of result.failures) console.log(`        - ${f}`);
  }

  const passed = results.filter((r) => r.failures.length === 0).length;
  const rate = passed / results.length;
  const aiLatencies = results
    .filter((r) => (r.c.expect.status ?? 200) === 200)
    .map((r) => r.latencyMs)
    .sort((a, b) => a - b);
  const median = aiLatencies[Math.floor(aiLatencies.length / 2)];
  const { precision, recall } = escalationMetrics(results);

  console.log(`\n${passed}/${results.length} passed (${(rate * 100).toFixed(0)}%)`);
  console.log(`Latency: median ${median} ms, max ${aiLatencies[aiLatencies.length - 1]} ms`);
  console.log(`Escalation: precision ${(precision * 100).toFixed(0)}%, recall ${(recall * 100).toFixed(0)}%`);

  process.exit(rate >= PASS_THRESHOLD ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});