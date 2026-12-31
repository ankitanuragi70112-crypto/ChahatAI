
const chat = document.getElementById("chat");
const message = document.getElementById("message");
const send = document.getElementById("send");
const voice = document.getElementById("voice");
const micButton = document.getElementById("mic");

let voiceOn = true;
let conversation = [];

const MEMORY_KEY = "chahat_chat_memory";

// पुरानी बातचीत लोड करना
function loadMemory() {
  try {
    const saved = JSON.parse(localStorage.getItem(MEMORY_KEY) || "[]");

    if (Array.isArray(saved)) {
      conversation = saved;
    }

    if (conversation.length > 0) {
      chat.innerHTML = "";

      conversation.forEach(item => {
        addMessage(
          item.content,
          item.role === "user" ? "user" : "bot"
        );
      });
    }
  } catch (error) {
    console.error("Memory Load Error:", error);
  }
}

// बातचीत सेव करना
function saveMemory() {
  try {
    localStorage.setItem(
      MEMORY_KEY,
      JSON.stringify(conversation.slice(-50))
    );
  } catch (error) {
    console.error("Memory Save Error:", error);
  }
}

// Text clean करना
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

  const speech = new SpeechSynthesisUtterance(cleanText(text));
  speech.lang = "hi-IN";
  speech.rate = 0.9;
  speech.pitch = 1;

  speechSynthesis.speak(speech);
}

// Voice ON/OFF
voice.onclick = () => {
  voiceOn = !voiceOn;

  if (!voiceOn) {
    if ("speechSynthesis" in window) {
      speechSynthesis.cancel();
    }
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
    const history = conversation.slice(0, -1);

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: text,
        history: history.slice(-20)
      })
    });

    const data = await response.json();

    loading.remove();

    if (!response.ok) {
      throw new Error(data.error || "API Error");
    }

    const answer = cleanText(data.reply || "मुझे जवाब नहीं मिला।");

    conversation.push({
      role: "assistant",
      content: answer
    });

    saveMemory();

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

// Send message
send.onclick = async () => {
  const text = message.value.trim();
  if (!text || send.disabled) return;

  addMessage(text, "user");

  conversation.push({
    role: "user",
    content: text
  });

  saveMemory();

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

// Microphone
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition && micButton) {
  const recognition = new SpeechRecognition();

  recognition.lang = "hi-IN";
  recognition.continuous = false;
  recognition.interimResults = false;

  micButton.addEventListener("click", () => {
    try {
      recognition.start();
      micButton.textContent = "🔴";
    } catch (error) {
      console.error("Mic Error:", error);
    }
  });

  recognition.onresult = (event) => {
    const text = event.results[0][0].transcript;
    message.value = text;
    send.click();
  };

  recognition.onend = () => {
    micButton.textContent = "🎙️";
  };

  recognition.onerror = (event) => {
    micButton.textContent = "🎙️";
    console.error("Mic Error:", event.error);
  };

} else if (micButton) {
  micButton.addEventListener("click", () => {
    alert("इस ब्राउज़र में Voice Recognition उपलब्ध नहीं है। Chrome में खोलकर देखें।");
  });
}

// पुरानी Memory लोड करें
loadMemory();
