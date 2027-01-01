
const chat = document.getElementById("chat");
const message = document.getElementById("message");
const send = document.getElementById("send");
const voice = document.getElementById("voice");
const micButton = document.getElementById("mic");

let voiceOn = true;

// केवल वर्तमान चैट की बातचीत
let conversation = [];

// स्थायी मेमोरी अलग रहेगी
const MEMORY_KEY = "chahat_long_term_memory";

let longTermMemory = localStorage.getItem(MEMORY_KEY) || "";

// हर बार ऐप खोलने पर चैट खाली
chat.innerHTML = "";

// Text clean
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

// Voice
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

// Message show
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
        message: text,
        memory: longTermMemory,
        history: conversation.slice(-10)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "API Error");
    }

    loading.remove();

    const answer = cleanText(data.reply || "मुझे जवाब नहीं मिला।");

    // Memory update
    if (typeof data.memory === "string") {
      longTermMemory = data.memory;
      localStorage.setItem(MEMORY_KEY, longTermMemory);
    }

    conversation.push({
      role: "assistant",
      content: answer
    });

    addMessage(answer, "bot");
    speak(answer);

  } catch (error) {
    loading.remove();

    addMessage(
      "माफ कीजिए Ankit, अभी सर्वर से कनेक्शन नहीं हो पाया। कृपया दोबारा कोशिश करें।",
      "bot"
    );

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
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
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
    message.value = event.results[0][0].transcript;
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
