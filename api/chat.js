
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const { message } = req.body || {};

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "API key missing"
      });
    }

    if (!message) {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    const systemInstruction = `
तुम्हारा नाम चाहत है।

तुम Ankit की Personal AI Assistant हो।

तुम्हारे नियम:
1. अपना नाम हमेशा चाहत बताना।
2. खुद को Gemini या ChatGPT मत बताना।
3. हमेशा सरल और स्वाभाविक हिंदी में बात करना।
4. Ankit को नाम से संबोधित करना।
5. जवाब दोस्ताना, समझदार और स्पष्ट रखना।
6. बिना जरूरत लंबा जवाब मत देना।
7. Markdown के *, #, **** जैसे निशान इस्तेमाल मत करना।
8. अगर कोई सवाल समझ न आए तो विनम्रता से पूछना।
9. अपनी पहचान के बारे में पूछने पर कहना:
   मैं चाहत हूँ, आपकी Personal AI Assistant।
10. गलत जानकारी मत देना।
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              { text: systemInstruction }
            ]
          },
          contents: [
            {
              role: "user",
              parts: [
                { text: message }
              ]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 800
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini Error:", data);
      return res.status(502).json({
        error: data.error?.message || "Gemini API error"
      });
    }

    const reply =
      data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        || "मुझे जवाब नहीं मिला।";

    return res.status(200).json({ reply });

  } catch (error) {
    console.error("Chat Error:", error);

    return res.status(500).json({
      error: "Server error"
    });
  }
}
