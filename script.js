

const chat = document.getElementById("chat");
const message = document.getElementById("message");
const send = document.getElementById("send");
const voice = document.getElementById("voice");

let voiceOn = true;

function speak(text) {
  if (!voiceOn || !("speechSynthesis" in window)) {
    return;
  }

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

function reply(text) {
  let answer = "नमस्ते Ankit! मैं चाहत हूँ। बताइए, आपकी क्या मदद करूँ?";

  if (text.includes("नाम")) {
    answer = "मेरा नाम चाहत AI है और आपका नाम Ankit है।";
  } else if (text.includes("कैसी")) {
    answer = "मैं बिल्कुल ठीक हूँ Ankit। आप कैसे हैं?";
  } else if (text.includes("हेलो") || text.includes("नमस्ते")) {
    answer = "हेलो Ankit! मैं आपकी चाहत हूँ।";
  }

  addMessage(answer, "bot");
  speak(answer);
}

send.onclick = () => {
  const text = message.value.trim();
  if (!text) return;

  addMessage(text, "user");
  message.value = "";
  reply(text);
};

message.addEventListener("keydown", (e) => {
  if (e.key === "Enter") send.click();
});
