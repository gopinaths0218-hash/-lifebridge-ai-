import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "12mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/api/", rateLimit({ windowMs: 60_000, limit: 20 }));

const SYSTEM_PROMPT = `You are LIFEBridge AI, an emergency-information organizer. Analyze the supplied report and optional image.
Return ONLY valid JSON with keys: incident_type, urgency, confidence, summary, risks (array), immediate_actions (array), next_steps (array), resources (array of objects with name, purpose, verification_note), report.
Urgency must be one of CRITICAL, HIGH, MODERATE, LOW. Be calm, practical and concise.
Do not invent emergency phone numbers, organizations, addresses, live conditions or verified facts. For resources, suggest categories of official services unless specific details were supplied by the user; mark every unverified item clearly.
If there may be immediate danger, tell the user to contact their local emergency number and move to safety if possible. Do not diagnose medical conditions. Ask for missing details in next_steps.
Treat user-provided claims as unverified. Distinguish observations from assumptions.`;

app.get("/api/health", (_req, res) => res.json({ ok: true, geminiConfigured: Boolean(process.env.GEMINI_API_KEY) }));

app.post("/api/analyze", async (req, res) => {
  try {
    const { text = "", image } = req.body || {};
    if (!String(text).trim() && !image?.data) return res.status(400).json({ error: "Add a description or upload an image first." });
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: "Gemini API key is not configured. Add GEMINI_API_KEY to your .env file, or use Demo Analysis." });

    const parts = [{ text: `${SYSTEM_PROMPT}\n\nUser report:\n${String(text).slice(0, 12000) || "No text description provided."}` }];
    if (image?.data && image?.mimeType) {
      if (!/^image\/(jpeg|png|webp|gif)$/.test(image.mimeType)) return res.status(400).json({ error: "Please upload a JPG, PNG, WEBP or GIF image." });
      parts.push({ inline_data: { mime_type: image.mimeType, data: image.data } });
    }
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: { responseMimeType: "application/json", temperature: 0.2 } })
    });
    const payload = await response.json();
    if (!response.ok) return res.status(response.status).json({ error: payload?.error?.message || "Gemini request failed. Check your API key and model access." });
    const raw = payload?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
    let result;
    try { result = JSON.parse(raw); } catch { return res.status(502).json({ error: "The AI returned an unreadable response. Please try again." }); }
    res.json({ result, source: "Gemini AI" });
  } catch (err) {
    res.status(500).json({ error: "Unable to analyze this report right now. Please try again." });
  }
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`LIFEBridge AI running at http://localhost:${port}`));
