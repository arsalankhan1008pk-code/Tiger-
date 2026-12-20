// ==========================================
// 1. PASSWORD (Code mein key bilkul nahi hai)
// ==========================================
const CONFIG = {
  APP_PASSWORD: "4014515",
  GEMINI_MODEL: "gemini-2.0-flash"
};

let ownerName = localStorage.getItem("tiger_owner") || "Sir";
let botName = localStorage.getItem("tiger_bot") || "Tiger";
let personality = localStorage.getItem("tiger_mode") || "Balanced";
let pendingWhatsAppMsg = "";
let recognition = null;
let isListening = false;

// Live hone ke baad key yahan se set / change / remove karein
function getApiKey(askIfMissing = false) {
  let key = (localStorage.getItem("tiger_gemini_key") || "").trim();
  if (!key && askIfMissing) {
    key = (prompt("Sir, apni Gemini API Key enter karein (sirf is browser/phone mein save hogi):") || "").trim();
    if (key) localStorage.setItem("tiger_gemini_key", key);
  }
  return key;
}

function setApiKeyManual() {
  const current = localStorage.getItem("tiger_gemini_key") || "";
  const next = prompt("Gemini API Key enter karein (khali chhor kar OK dabayein to remove ho jayegi):", current);
  if (next === null) return;
  const clean = next.trim();
  if (clean) {
    localStorage.setItem("tiger_gemini_key", clean);
    alert("API Key save ho gayi Sir!");
  } else {
    localStorage.removeItem("tiger_gemini_key");
    alert("API Key remove ho gayi Sir!");
  }
}

// PASSWORD CHECK
function unlockApp() {
  const val = document.getElementById("passInput").value.trim();
  if (val === CONFIG.APP_PASSWORD) {
    document.getElementById("lockScreen").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    document.getElementById("setOwner").value = ownerName;
    document.getElementById("setBot").value = botName;
    speak(`Assalam-o-Alaikum ${ownerName}! Main ${botName} hazir hoon.`);
  } else {
    document.getElementById("passError").textContent = "Galat password Sir!";
  }
}

// VIEW SWITCHING (Home / Settings / Chat)
function openView(name) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${name}`).classList.add("active");
}

// SETTINGS
function setMode(btn, mode) {
  document.querySelectorAll(".seg-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  personality = mode;
}

function saveSettings() {
  ownerName = document.getElementById("setOwner").value.trim() || "Sir";
  botName = document.getElementById("setBot").value.trim() || "Tiger";
  localStorage.setItem("tiger_owner", ownerName);
  localStorage.setItem("tiger_bot", botName);
  localStorage.setItem("tiger_mode", personality);
  alert("Settings save ho gayin Sir!");
  openView("home");
}

// VOICE RECOGNITION
function toggleVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return alert("Aap ka browser voice recognition support nahi karta.");

  if (!recognition) {
    recognition = new SR();
    recognition.lang = "en-PK";
    recognition.onresult = (e) => {
      const text = e.results[0][0].transcript;
      processCommand(text);
    };
    recognition.onend = () => {
      isListening = false;
      document.getElementById("waveform").classList.remove("active");
      document.getElementById("listenText").innerHTML = `Tiger AI is <b>ready...</b> Tap mic to speak`;
    };
  }

  if (isListening) {
    recognition.stop();
  } else {
    isListening = true;
    document.getElementById("waveform").classList.add("active");
    document.getElementById("listenText").innerHTML = `Tiger AI is <b>listening...</b>`;
    recognition.start();
  }
}

function handleInput(inputId) {
  const el = document.getElementById(inputId);
  const text = el.value.trim();
  if (!text) return;
  el.value = "";
  processCommand(text);
}

// MAIN COMMAND BRAIN
async function processCommand(text) {
  document.getElementById("lastCommandText").textContent = `"${text}"`;
  addChat(text, "user");

  const lower = text.toLowerCase();

  // SECURITY RULE: NO BANK / OTP / ATM / PASSWORD
  const blocked = ["bank", "otp", "atm", "pin", "password", "transfer", "easypaisa", "jazzcash"];
  if (blocked.some(w => lower.includes(w))) {
    const msg = "Sorry Sir, Bank wala kaam main nahi karta, ye safe nahi hai.";
    addChat(msg, "bot");
    return speak(msg);
  }

  // WHATSAPP CONFIRMATION (Never auto-send)
  if (lower.includes("whatsapp") && (lower.includes("send") || lower.includes("bhej") || lower.includes("message"))) {
    pendingWhatsAppMsg = text.replace(/whatsapp|send|bhej|message|karo|do/gi, "").trim() || "Game ready ho gayi hai";
    document.getElementById("waPreview").textContent = pendingWhatsAppMsg;
    document.getElementById("waActionCard").classList.remove("hidden");
    openView("home");
    return speak("Message tayyar hai Sir. Bhej dun Sir?");
  }

  // APP OPENERS
  if (lower.includes("youtube")) { window.open("https://youtube.com", "_blank"); return replyAndSpeak("YouTube khol raha hoon Sir."); }
  if (lower.includes("map")) { window.open("https://maps.google.com", "_blank"); return replyAndSpeak("Google Maps khol raha hoon Sir."); }

  // GEMINI API REPLY (Key sirf live site ke localStorage se aati hai)
  const apiKey = getApiKey(false);
  if (apiKey) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${CONFIG.GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `You are ${botName}, a loyal AI assistant (${personality} mode). Call the user "${ownerName}". Reply briefly in Roman Urdu + English mix. Never ask for bank/OTP info. User: ${text}` }] }]
        })
      });
      const data = await res.json();
      if (!res.ok) {
        return replyAndSpeak("Sir, API key ya request mein masla hai. Dobara key check karein.");
      }
      const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "Samajh nahi aaya Sir.";
      return replyAndSpeak(aiText);
    } catch {
      return replyAndSpeak("Sir, network ya API connect nahi hui.");
    }
  }

  replyAndSpeak(`Ji ${ownerName}! App live hai, ab apni Gemini API key set kar lein (Settings button ya setApiKeyManual() se).`);
}

function confirmWhatsApp() {
  window.open(`https://wa.me/?text=${encodeURIComponent(pendingWhatsAppMsg)}`, "_blank");
  document.getElementById("waActionCard").classList.add("hidden");
}

function cancelWhatsApp() {
  document.getElementById("waActionCard").classList.add("hidden");
}

function addChat(msg, who) {
  const feed = document.getElementById("chatFeed");
  const div = document.createElement("div");
  div.className = `bubble ${who}`;
  div.textContent = msg;
  feed.appendChild(div);
  feed.scrollTop = feed.scrollHeight;
}

function replyAndSpeak(msg) {
  addChat(msg, "bot");
  speak(msg);
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1.0;
  window.speechSynthesis.speak(u);
}
