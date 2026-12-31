
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const { message, history = [] } = req.body || {};

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "API key missing"
      });
    }

    if (!message || typeof message !== "string") {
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
5. पिछली बातचीत को ध्यान में रखकर जवाब देना।
6. पुराने सवालों और उनके संदर्भ को समझना।
7. बातचीत में बताई गई उपयोगी जानकारी याद रखना।
8. जवाब दोस्ताना, समझदार और स्पष्ट रखना।
9. बिना जरूरत लंबा जवाब मत देना।
10. गलत जानकारी मत देना।
11. यदि पिछली बातचीत में जानकारी नहीं है तो उसे याद होने का झूठा दावा मत करना।
`;

    // पुरानी बातचीत को सुरक्षित तरीके से तैयार करना
    const safeHistory = Array.isArray(history)
      ? history
          .filter(item =>
            item &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string"
          )
          .slice(-20)
          .map(item => ({
            role: item.role === "assistant" ? "model" : "user",
            parts: [{ text: item.content.slice(0, 4000) }]
          }))
      : [];

    // Gemini API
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
            ...safeHistory,
            {
              role: "user",
              parts: [
                { text: message.slice(0, 4000) }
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

