const PROMPT = `You are LIFEBridge AI, an emergency-information organizer. Analyze the supplied report and optional image.
Return ONLY valid JSON with keys: incident_type, urgency, confidence, summary, risks (array), immediate_actions (array), next_steps (array), resources (array of objects with name, purpose, verification_note), report.
Urgency must be CRITICAL, HIGH, MODERATE, or LOW. Be calm and concise.
Never invent emergency phone numbers, organizations, addresses, live conditions or verified facts. Mark resource suggestions unverified. If immediate danger is possible, advise contacting local emergency services and moving to safety if possible. Do not diagnose. Treat user claims as unverified.`;
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({error:"Use POST."});
  try {
    const {text="", image}=req.body||{};
    if (!String(text).trim() && !image?.data) return res.status(400).json({error:"Add a description or upload an image first."});
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({error:"Gemini API key is not configured. Add GEMINI_API_KEY in Vercel Project Settings → Environment Variables, or use Demo Analysis."});
    const parts=[{text:`${PROMPT}\n\nUser report:\n${String(text).slice(0,12000)||"No text description provided."}`}];
    if(image?.data && image?.mimeType){
      if(!/^image\/(jpeg|png|webp|gif)$/.test(image.mimeType)) return res.status(400).json({error:"Use JPG, PNG, WEBP or GIF."});
      parts.push({inline_data:{mime_type:image.mimeType,data:image.data}});
    }
    const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",{
      method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":process.env.GEMINI_API_KEY},
      body:JSON.stringify({contents:[{role:"user",parts}],generationConfig:{responseMimeType:"application/json",temperature:0.2}})
    });
    const payload=await r.json();
    if(!r.ok) return res.status(r.status).json({error:payload?.error?.message||"Gemini request failed. Check your key and model access."});
    const raw=payload?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("")||"";
    let result; try{result=JSON.parse(raw)}catch{return res.status(502).json({error:"AI returned an unreadable response. Try again."})}
    return res.status(200).json({result,source:"Gemini AI"});
  } catch(e){return res.status(500).json({error:"Unable to analyze this report right now. Please try again."})}
}
