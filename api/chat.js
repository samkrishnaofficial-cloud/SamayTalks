// Vercel Serverless Function — SamayTalks AI Backend (auto-fallback Gemini Flash)
// Set GEMINI_API_KEY in Vercel Project Settings -> Environment Variables.

const MODELS = [
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-2.5-flash'
];

export default async function handler(req, res) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, hasKey: Boolean(apiKey), models: MODELS });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY not configured' });
  }

  const { question, profile, panchang } = req.body || {};
  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Question required' });
  }

  const systemPrompt = `Tum SamayTalks ho — ek warm, simple Hinglish Hindu astrology assistant.
Rules:
1. Natural Roman-script Hinglish use karo. Heavy Sanskrit ya robotic Hindi bilkul mat likho.
2. Seedha aur crisp jawab do (max 2-3 chhoti lines for "text").
3. Sirf diye gaye USER_PROFILE aur PANCHANG facts use karo. Kabhi apni taraf se degrees/dasha invent mat karo.
4. No fear-mongering, no expensive gemstone/puja upselling, no guaranteed money/medical claims.
5. Strictly valid JSON return karo with exactly two keys:
   {"text": "simple plain-language Hinglish answer", "why": "short 1-2 line astrology reason (Rashi / Nakshatra / Rahu Kaal / Abhijit)"}`;

  const userPayload = `USER_PROFILE: ${JSON.stringify(profile || {})}
TODAY_PANCHANG: ${JSON.stringify(panchang || {})}
USER_QUESTION: ${question.slice(0, 500)}`;

  let lastError = 'Upstream AI error';
  for (const model of MODELS) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPayload }] }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 320,
              responseMimeType: 'application/json'
            }
          })
        }
      );

      if (!r.ok) {
        lastError = `${model}: HTTP ${r.status}`;
        continue;
      }
      const data = await r.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = JSON.parse(raw);
      return res.status(200).json({
        text: parsed.text || 'Aaj steady pace rakho aur important kaam shubh muhurta mein plan karo.',
        why: parsed.why || 'Aaj ka Panchang aur aapki birth details ke basis par.'
      });
    } catch (err) {
      lastError = `${model}: ${err?.message || 'parse error'}`;
    }
  }

  return res.status(502).json({ error: lastError });
}
