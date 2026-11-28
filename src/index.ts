import "dotenv/config";
import express from "express";
import { answerPlayer } from "./assistant";

const app = express();
app.use(express.json());

app.get("/health", (_req, res) => {
    res.json({ok: true});
})

app.post("/chat", async (req, res) => {
    const { playerId, message } = req.body ?? {};

    if (typeof playerId !== "string" || typeof message !== "string") {
        res.status(400).json({ error: "playerId and message are required strings"});
        return;
    }

    try {
        const result = await answerPlayer(playerId, message);
        res.json({ result });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Something went wrong. Please try again." });
    }
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`Listening on http://localhost:${port}`));