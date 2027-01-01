export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const API_KEY = process.env.GEMINI_API_KEY;
    const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

    if (!API_KEY) {
      return res.status(500).json({
        error: "GEMINI_API_KEY missing"
      });
    }

    const {
      message,
      history = [],
      memory = ""
    } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    const systemInstruction = `
तुम्हारा नाम चाहत है।
तुम एक मददगार AI Assistant हो।
यूज़र से हमेशा सरल और विनम्र हिंदी में बात करो।
जहाँ उचित हो, छोटे और स्पष्ट जवाब दो।
पुरानी उपयोगी जानकारी का ध्यान रखो।
पासवर्ड, API keys या दूसरी गोपनीय जानकारी याद मत रखो।

यूज़र की उपयोगी पुरानी जानकारी:
${String(memory).slice(0, 3000)}
`;

    // अगर history में आखिरी मैसेज वही है तो उसे दोबारा न भेजें।
    const safeHistory = Array.isArray(history)
      ? history
          .filter(item =>
            item &&
            ["user", "model"].includes(item.role) &&
            typeof item.text === "string"
          )
          .slice(-10)
          .map(item => ({
            role: item.role,
            parts: [{ text: item.text }]
          }))
      : [];

    if (
      safeHistory.length > 0 &&
      safeHistory[safeHistory.length - 1].role === "user" &&
      safeHistory[safeHistory.length - 1].parts[0].text === message
    ) {
      safeHistory.pop();
    }

    const apiUrl =
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }]
        },
        contents: [
          ...safeHistory,
          {
            role: "user",
            parts: [{ text: message }]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1000
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini Error:", data);
      return res.status(response.status).json({
        error: data.error?.message || "Gemini API error"
      });
    }

    const reply =
      data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        .trim();

    if (!reply) {
      return res.status(500).json({
        error: "AI reply not received"
      });
    }

    return res.status(200).json({
      reply
    });

  } catch (error) {
    console.error("Server Error:", error);

    return res.status(500).json({
      error: "Server error"
    });
  }
}