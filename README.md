# LIFEBridge AI — Vercel deployment
This version uses `index.html` as the homepage and `/api/*` as Vercel serverless functions.

1. Extract this ZIP.
2. Upload `index.html`, `api/`, `package.json`, `vercel.json`, and `README.md` to a GitHub repository. Do not upload API keys.
3. In Vercel choose Add New → Project and import the repository.
4. Framework Preset: Other. Leave Build Command and Output Directory empty.
5. Deploy.
6. In Vercel Project → Settings → Environment Variables, add `GEMINI_API_KEY` with your Google AI Studio key for Production (and Preview if desired).
7. Save and redeploy the latest deployment.
8. Test `https://YOUR-DOMAIN/api/health`. It should show `ok: true`; `geminiConfigured` should be `true` after adding the key and redeploying.

Demo Analysis works without a key. Gemini Analysis requires the key.
Safety: prototype only. Verify information with official local authorities. In immediate danger, contact local emergency services; do not wait for AI.
