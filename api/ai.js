export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();

  if (!openaiKey && !geminiKey) {
    return res.status(200).json({
      usedLlm: false,
      provider: 'local-statistical-engine',
      reply: null,
    });
  }

  try {
    const { prompt, contextFacts, mode = 'chat' } = req.body || {};
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Invalid prompt' });
    }

    const systemPrompt =
      mode === 'insight'
        ? 'Anda adalah peneliti senior analitik kesehatan. Tulis 1 paragraf ringkasan eksekutif (3-4 kalimat) dalam Bahasa Indonesia berdasarkan HANYA angka aktual pada JSON berikut. Jangan mengarang angka.'
        : 'Anda adalah DIABETECH AI Assistant untuk aplikasi penelitian "Visualisasi dan Klasifikasi Risiko Diabetes". Jawab dalam Bahasa Indonesia yang rapi, ringkas, dan profesional. ATURAN KETAT: Gunakan HANYA angka dan fakta dari JSON konteks berikut. Jangan mengarang angka, jangan mendiagnosis medis, dan sertakan catatan edukasi jika membahas risiko.';

    const fullContext = contextFacts ? JSON.stringify(contextFacts) : '{}';

    if (openaiKey) {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.2,
          messages: [
            { role: 'system', content: `${systemPrompt}\n\nKONTEKS FAKTUAL:\n${fullContext}` },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) {
          return res.status(200).json({ usedLlm: true, provider: 'openai', reply: text });
        }
      }
    }

    if (geminiKey) {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `${systemPrompt}\n\nKONTEKS FAKTUAL:\n${fullContext}\n\nPermintaan:\n${prompt}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return res.status(200).json({ usedLlm: true, provider: 'gemini', reply: text });
        }
      }
    }

    return res.status(200).json({ usedLlm: false, provider: 'local-statistical-engine', reply: null });
  } catch (err) {
    return res.status(200).json({
      usedLlm: false,
      provider: 'local-statistical-engine',
      reply: null,
      warning: String(err?.message || err),
    });
  }
}
