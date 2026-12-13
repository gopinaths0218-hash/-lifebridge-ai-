# LIFEBridge AI

A mobile-friendly emergency-information organizer built with Express and the Gemini API.

## Features
- Text report input and optional image upload
- Gemini-powered structured incident analysis
- Urgency classification, risks, immediate actions and next steps
- Resource suggestions with explicit verification notes
- Browser speech-to-text where supported
- Copyable and downloadable text report
- Demo mode that works without an API key

## Requirements
- Node.js 18 or newer
- A Gemini API key from Google AI Studio

## Run locally
1. Extract this ZIP.
2. Open a terminal in the `LIFEBridge_AI` folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Add your key to `.env` as `GEMINI_API_KEY=...`.
6. Run `npm start`.
7. Open `http://localhost:3000`.

Never put the Gemini API key in frontend JavaScript or commit `.env` to GitHub.

## Deploy
Deploy the folder to a Node.js hosting service that supports environment variables. Set `GEMINI_API_KEY` in the host's environment settings and use `npm start`. Do not publish your API key in screenshots, source code or GitHub.

## Important safety limits
LIFEBridge AI is a prototype, not an emergency service. AI output may be wrong or incomplete. Resource suggestions are not verified live contacts. Confirm all information with official local authorities. In immediate danger, contact local emergency services; do not wait for an AI response.

## GitHub
Create a public repository named `LIFEBridge-AI`, upload the project files (not `.env` or `node_modules`), and add this README.
