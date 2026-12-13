require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

app.use(express.json({ limit: "25mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Simple in-memory rate limit: 20 requests per minute per IP (protects your key)
const hits = new Map();
function rateLimit(req, res, next) {
  const ip = req.headers["x-forwarded-for"]?.split(",")[0].trim() || req.ip;
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (recent.length >= 20) return res.status(429).json({ error: "Too many requests. Wait a minute and try again." });
  recent.push(now);
  hits.set(ip, recent);
  next();
}
setInterval(() => hits.clear(), 10 * 60 * 1000).unref();

const SYSTEM = `You are LIFEBridge AI, an emergency triage assistant. You convert messy reports (text, photos, voice) into structured, practical guidance.
Rules:
- Use only what is in the input. Never invent facts, names, addresses, phone numbers or websites.
- who_to_contact lists TYPES of responders or organisations only (e.g. police, ambulance, fire service, disaster management authority, local NGO). No phone numbers.
- If life may be at risk, urgency is Critical or High and the first action must be to call the local emergency number.
- Actions must be short, safe, concrete and ordered. Do not give risky medical or rescue instructions beyond basic safety.
- State what you could not determine in missing_information and note uncertainty in confidence_note.
- Write all text values in the requested reply language. Keep the enum value of urgency in English.`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    language_detected: { type: "STRING" },
    situation_type: { type: "STRING" },
    summary: { type: "STRING" },
    urgency: { type: "STRING", enum: ["Critical", "High", "Medium", "Low"] },
    urgency_reason: { type: "STRING" },
    risks: { type: "ARRAY", items: { type: "STRING" } },
    immediate_actions: { type: "ARRAY", items: { type: "STRING" } },
    who_to_contact: {
      type: "ARRAY",
      items: { type: "OBJECT", properties: { type: { type: "STRING" }, why: { type: "STRING" } }, required: ["type", "why"] }
    },
    missing_information: { type: "ARRAY", items: { type: "STRING" } },
    confidence_note: { type: "STRING" }
  },
  required: ["situation_type", "summary", "urgency", "urgency_reason", "risks", "immediate_actions", "who_to_contact", "missing_information", "confidence_note"]
};

const IMG_OK = /^image\/(jpeg|png|webp|heic|heif)$/;
const AUD_OK = /^audio\/(webm|ogg|mp3|mpeg|wav|x-wav|mp4|aac|flac|x-m4a|m4a)$/;
const LANGS = ["same as the user's input language", "English", "Hindi (हिन्दी)"];

app.get("/api/health", (req, res) => res.json({ ok: true, keyConfigured: Boolean(API_KEY), model: MODEL }));

app.post("/api/analyze", rateLimit, async (req, res) => {
  if (!API_KEY) return res.status(500).json({ error: "Server is missing GEMINI_API_KEY." });

  const { text = "", lang, image, audio } = req.body || {};
  if (typeof text !== "string" || text.length > 4000) return res.status(400).json({ error: "Text must be under 4000 characters." });
  if (!text.trim() && !image && !audio) return res.status(400).json({ error: "Send text, an image, or audio." });
  if (image && (!IMG_OK.test(image.mime || "") || typeof image.data !== "string")) return res.status(400).json({ error: "Unsupported image type." });
  if (audio && (!AUD_OK.test(audio.mime || "") || typeof audio.data !== "string")) return res.status(400).json({ error: "Unsupported audio type." });
  const replyLang = LANGS.includes(lang) ? lang : LANGS[0];

  const parts = [{
    text: `Reply language: ${replyLang}.\nAnalyze this emergency report.` +
      (text.trim() ? `\nUser text: ${text.trim()}` : "") +
      (audio ? "\nA voice recording is attached. Transcribe and use it." : "") +
      (image ? "\nA photo is attached. Describe only what is visible and relevant." : "")
  }];
  if (image) parts.push({ inline_data: { mime_type: image.mime, data: image.data } });
  if (audio) parts.push({ inline_data: { mime_type: audio.mime, data: audio.data } });

  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: SCHEMA }
      }),
      signal: AbortSignal.timeout(60000)
    });
    const j = await r.json();
    if (!r.ok) {
      console.error("Gemini error:", j.error && j.error.message);
      const code = r.status === 429 ? 429 : 502;
      return res.status(code).json({ error: code === 429 ? "Gemini quota reached. Try again shortly." : "Gemini request failed. Please try again." });
    }
    const raw = j.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("");
    if (!raw) return res.status(422).json({ error: "Gemini returned no answer (possibly blocked by safety filters). Try rephrasing." });
    res.json(JSON.parse(raw.replace(/```json|```/g, "").trim()));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.name === "TimeoutError" ? "Gemini took too long. Try again." : "Could not analyze the report." });
  }
});

app.listen(PORT, () => console.log(`LIFEBridge AI running on http://localhost:${PORT}`));
