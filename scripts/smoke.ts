import "dotenv/config"
import OpenAI from "openai";

const client = new OpenAI(); //reads openai key from .env

const response = await client.responses.create({
    model: process.env.OPENAI_MODEL!,
    input: "Say hello in exactly five words.",
});

console.log(response.output_text);