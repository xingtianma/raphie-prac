import "dotenv/config";
import { z } from "zod";

const EnvSchema = z.object({
  OPENAI_API_KEY: z.string().min(1, "is required"),
  OPENAI_MODEL: z.string().min(1, "is required"),
  PORT: z.coerce.number().default(3000),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  const problems = parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join(", ");
  console.error(`Invalid environment configuration: ${problems}. Copy .env.example to .env and fill it in.`);
  process.exit(1);
}

export const config = parsed.data;