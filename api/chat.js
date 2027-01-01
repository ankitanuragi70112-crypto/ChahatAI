
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const {
      message,
      history = [],
      memory = ""
    } = req.body || {};

    const API_KEY = process.env.GEMINI_API_KEY;

    if (!API_KEY) {
      return res.status(500).json({
        error: "API key missing"
      });
    }

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    const MODEL = "gemini-3.5-flash-lite";

    const systemInstruction = `
तुम्हारा नाम चाहत है।
तुम Ankit की Personal AI Assistant हो।

नियम:
1. हमेशा सरल हिंदी में बात करना।
2. Ankit को नाम से संबोधित करना।
3. पुरानी मेमोरी और बातचीत का संदर्भ समझना।
4. दोस्ताना और स्पष्ट जवाब देना।
5. गलत जानकारी मत देना।
6. मेमोरी में जानकारी न हो तो याद होने का झूठा दावा मत करना।

पुरानी उपयोगी मेमोरी:
${String(memory).slice(0, 6000)}
`;

    const safeHistory = Array.isArray(history)
      ? history
          .filter(item =>
            item &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string"
          )
          .slice(-10)
          .map(item => ({
            role: item.role === "assistant" ? "model" : "user",
            parts: [{ text: item.content.slice(0, 3000) }]
          }))
      : [];

    const apiUrl =
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }]
        },
        contents: [
          ...safeHistory,
          {
            role: "user",
            parts: [{ text: message.slice(0, 4000) }]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 800
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini Error:", data);

      return res.status(502).json({
        error: data.error?.message || "Gemini API error"
      });
    }

    const answer =
      data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        || "मुझे जवाब नहीं मिला।";

    let updatedMemory = String(memory || "").slice(0, 6000);

    try {
      const memoryResponse = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": API_KEY
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: `
तुम एक मेमोरी मैनेजर हो।

नियम:
1. केवल भविष्य में उपयोगी स्थायी जानकारी याद रखो।
2. प्रोजेक्ट, पसंद और महत्वपूर्ण निर्देश रखो।
3. पुरानी उपयोगी जानकारी बिना कारण मत हटाओ।
4. पासवर्ड और API keys कभी सेव मत करो।
5. संवेदनशील निजी जानकारी सेव मत करो।
6. अस्थायी सवाल सेव मत करो।
7. नई जानकारी पुरानी जानकारी सुधारती है तो अपडेट करो।
8. केवल छोटी हिंदी मेमोरी लौटाओ।
9. कुछ नया उपयोगी न हो तो पुरानी मेमोरी लौटाओ।
`
            }]
          },
          contents: [{
            role: "user",
            parts: [{
              text:
                "पुरानी मेमोरी:\n" +
                updatedMemory +
                "\n\nनई जानकारी:\n" +
                message.slice(0, 3000)
            }]
          }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 500
          }
        })
      });

      const memoryData = await memoryResponse.json();

      if (memoryResponse.ok) {
        const newMemory =
          memoryData.candidates?.[0]?.content?.parts
            ?.map(part => part.text || "")
            .join("")
            .trim();

        if (newMemory) {
          updatedMemory = newMemory.slice(0, 6000);
        }
      }

    } catch (memoryError) {
      console.error("Memory Error:", memoryError);
    }

    return res.status(200).json({
      reply: answer,
      memory: updatedMemory
    });

  } catch (error) {
    console.error("Chat Error:", error);

    return res.status(500).json({
      error: "Server error"
    });
  }
}
