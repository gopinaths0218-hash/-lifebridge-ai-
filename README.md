# LIFEBridge AI

**Turning real-world crises into clear, actionable guidance with Gemini.**

People in emergencies (road accidents, floods, medical incidents, missing persons, food shortages, public safety threats) often have information scattered across voice messages, photos, texts and screenshots. LIFEBridge AI is a smart bridge between people facing a problem and the help that can reach them: it reads the messy input, works out what is happening and how urgent it is, and returns a clear plan.

> **In immediate danger, call your local emergency number first (112 in India).** LIFEBridge AI is an aid, not a replacement for emergency services. Its output is AI-generated and unverified.

## Features

| Feature | How it works |
|---|---|
| Smart Input | Text, photo/screenshot upload, and in-browser voice recording |
| AI Analysis | Gemini identifies the situation, risks and urgency (Critical / High / Medium / Low) |
| Action Planner | Ordered, practical step-by-step checklist |
| Resource Connection | Suggests *types* of help (police, ambulance, fire, disaster authority, NGOs). It never invents phone numbers |
| Smart Reporting | One-tap copy or download of a shareable report |
| Multilingual | Understands Hindi and English input; reply language is selectable |

## How Gemini is used

A single multimodal `generateContent` request sends the text, image and audio together with a system instruction. The response is constrained with `responseMimeType: application/json` and a `responseSchema`, so the UI can render a structured result (summary, urgency, risks, actions, contacts, missing information, confidence note).

Model options: `gemini-2.5-flash` (default), `gemini-2.5-pro`, `gemini-2.0-flash`.

## Responsible-AI design

- Does **not** fabricate emergency contacts. Gemini is told to return responder *types* only.
- The only phone numbers shown are a fixed, hand-written reference list (112, 100, 101, 102/108, 1098), clearly labelled "verify for your area".
- Lists what is still unknown and states confidence in every answer.
- A visible "unverified AI output" warning appears on the page and in every exported report.
- All AI text is inserted with `textContent`, so model output cannot inject HTML.

## Run it

No build step. It is one static file.

1. Get a free API key at <https://aistudio.google.com>.
2. Serve the folder (microphone access needs `https` or `localhost`):
   ```bash
   python3 -m http.server 8000
   ```
3. Open <http://localhost:8000>, expand **Gemini API settings**, paste your key, and press **Analyze situation**.

### Deploy on GitHub Pages
Repo **Settings → Pages → Deploy from a branch → `main` / root**. Your app will be live at `https://<username>.github.io/<repo>/`.

## Example

Input: a photo of a flooded street plus *"Children are stuck near the school, roads are blocked and water levels are rising."*

Output: **Critical** urgency, risks (rising water, children stranded, blocked access), steps starting with calling emergency services, responder types (disaster management authority, police, ambulance, local NGO), and a downloadable report.

## Security note

For this prototype the API key is entered by the user and kept in the browser's `localStorage`. For a public production deployment, route requests through your own backend so the key is never exposed to the client.

## Tech stack

HTML, CSS, vanilla JavaScript, Gemini API (REST), MediaRecorder API.

## License

MIT
