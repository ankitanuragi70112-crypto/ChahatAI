
const chat = document.getElementById("chat");
const message = document.getElementById("message");
const send = document.getElementById("send");
const voice = document.getElementById("voice");

let voiceOn = true;

// Text clean करने का function
function cleanText(text) {
  return String(text || "")
    .replace(/\*{1,}/g, "")
    .replace(/#{1,}/g, "")
    .replace(/`+/g, "")
    .replace(/_{1,}/g, "")
    .replace(/~~/g, "")
    .replace(/^\s*[-+]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Voice function
function speak(text) {
  if (!voiceOn || !("speechSynthesis" in window)) return;

  speechSynthesis.cancel();

  const clean = cleanText(text);
  const speech = new SpeechSynthesisUtterance(clean);

  speech.lang = "hi-IN";
  speech.rate = 0.9;
  speech.pitch = 1;

  speechSynthesis.speak(speech);
}

// Voice ON/OFF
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

// Chat message
function addMessage(text, type) {
  const div = document.createElement("div");
  div.className = "message " + type;
  div.textContent = cleanText(text);
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

// AI Reply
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

    const answer = cleanText(data.reply || "मुझे जवाब नहीं मिला।");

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

// Send button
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

// Enter key
message.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    send.click();
  }
});
const micButton = document.getElementById("mic");
const messageInput = document.getElementById("message");

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition && micButton) {
  const recognition = new SpeechRecognition();

  recognition.lang = "hi-IN";
  recognition.continuous = false;
  recognition.interimResults = false;

  micButton.addEventListener("click", () => {
    recognition.start();
    micButton.textContent = "🔴";
  });

  recognition.onresult = (event) => {
    const text = event.results[0][0].transcript;
    messageInput.value = text;
    document.getElementById("send").click();
  };

  recognition.onend = () => {
    micButton.textContent = "🎙️";
  };

  recognition.onerror = (event) => {
    micButton.textContent = "🎙️";
    alert("माइक में समस्या: " + event.error);
  };
} else if (micButton) {
  micButton.addEventListener("click", () => {
    alert("इस ब्राउज़र में Voice Recognition उपलब्ध नहीं है। Chrome में खोलकर देखें।");
  });
}