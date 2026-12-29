
const chat = document.getElementById("chat");
const message = document.getElementById("message");
const send = document.getElementById("send");
const voice = document.getElementById("voice");

let voiceOn = true;

function speak(text) {
  if (!voiceOn || !("speechSynthesis" in window)) return;

  speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "hi-IN";
  speech.rate = 0.9;
  speech.pitch = 1;

  speechSynthesis.speak(speech);
}

voice.onclick = () => {
  voiceOn = !voiceOn;

  if (!voiceOn) {
    speechSynthesis.cancel();
    voice.textContent = "🔇";
  } else {
    voice.textContent = "🎙️";
    speak("नमस्ते Ankit, मैं चाहत हूँ।");
  }
};

function addMessage(text, type) {
  const div = document.createElement("div");
  div.className = "message";
  div.textContent = text;
  chat.appendChild(div);
}

async function reply(text) {
  const loading = document.createElement("div");
  loading.className = "message";
  loading.textContent = "चाहत जवाब सोच रही है... 💙";
  chat.appendChild(loading);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: text
      })
    });

    const data = await response.json();

    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "API Error");
    }

    const answer = data.reply || "मुझे जवाब नहीं मिला।";

    addMessage(answer, "bot");
    speak(answer);

  } catch (error) {
    loading.remove();

    const errorMessage =
      "माफ कीजिए Ankit, अभी सर्वर से कनेक्शन नहीं हो पाया। कृपया दोबारा कोशिश करें।";

    addMessage(errorMessage, "bot");
    console.error("Chahat AI Error:", error);
  }
}

send.onclick = async () => {
  const text = message.value.trim();
  if (!text) return;

  addMessage(text, "user");
  message.value = "";

  send.disabled = true;

  try {
    await reply(text);
  } finally {
    send.disabled = false;
    message.focus();
  }
};

message.addEventListener("keydown", (e) => {
  if (e.key === "Enter") send.click();
});

