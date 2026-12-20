const CONFIG = {
  APP_PASSWORD: "4014515",
  GEMINI_MODEL: "gemini-2.0-flash"
};

let attachedImageBase64 = null;
let camStream = null;
let recognition = null;
let isListening = false;
let pendingWhatsAppMsg = "";

function getApiKey() {
  return (localStorage.getItem("tiger_gemini_key") || "").trim();
}

function getOwnerName() {
  return (localStorage.getItem("tiger_owner") || "Sir").trim() || "Sir";
}

function getPersonality() {
  return localStorage.getItem("tiger_mode") || "Balanced";
}

function updateApiBadge(labelOverride, colorOverride) {
  const ok = Boolean(getApiKey());
  const statusEl = document.getElementById("apiStatus");
  const dotEl = document.getElementById("apiDot");
  const diagEl = document.getElementById("apiDiagText");
  if (statusEl) statusEl.textContent = labelOverride || (ok ? "AI • CONNECTED" : "AI • NO KEY");
  if (dotEl) dotEl.style.background = colorOverride || (ok ? "#22c55e" : "#f59e0b");
  if (diagEl) diagEl.textContent = `Model: ${CONFIG.GEMINI_MODEL} • ${ok ? "Key saved locally" : "No key"}`;
}

function restoreAccessibilityState() {
  const enabled = localStorage.getItem("tiger_accessibility") === "1";
  const toggle = document.getElementById("accToggle");
  const status = document.getElementById("accStatusText");
  if (toggle) toggle.checked = enabled;
  if (status) {
    status.textContent = enabled
      ? "On • Confirmation shortcuts only (no auto-send)"
      : "Off • Confirmation shortcuts only";
  }
}

function unlockAndConnect() {
  const pass = document.getElementById("passInput").value.trim();
  const keyInput = document.getElementById("lockApiKey").value.trim();

  if (pass !== CONFIG.APP_PASSWORD) {
    document.getElementById("passError").textContent = "Galat password Sir!";
    return;
  }
  if (keyInput) localStorage.setItem("tiger_gemini_key", keyInput);

  document.getElementById("lockScreen").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");

  document.getElementById("setOwner").value = getOwnerName();
  document.getElementById("setMode").value = getPersonality();
  document.getElementById("voiceGender").value = localStorage.getItem("tiger_voice_gender") || "female";
  document.getElementById("voiceEnabled").checked = localStorage.getItem("tiger_voice_on") !== "0";
  restoreAccessibilityState();
  updateApiBadge();
  speak(`Assalam-o-Alaikum ${getOwnerName()}! Tiger AI connected hai.`);
}

function setApiKeyManual() {
  const next = prompt("Gemini API Key enter karein (khali = local key remove):", getApiKey());
  if (next === null) return;
  const clean = next.trim();
  if (clean) localStorage.setItem("tiger_gemini_key", clean);
  else localStorage.removeItem("tiger_gemini_key");
  updateApiBadge();
}

function savePrefs() {
  localStorage.setItem("tiger_owner", document.getElementById("setOwner").value.trim() || "Sir");
  localStorage.setItem("tiger_mode", document.getElementById("setMode").value);
  localStorage.setItem("tiger_voice_gender", document.getElementById("voiceGender").value);
  localStorage.setItem("tiger_voice_on", document.getElementById("voiceEnabled").checked ? "1" : "0");
  alert("Settings save ho gayin Sir!");
}

function openView(name) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${name}`).classList.add("active");
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  if (localStorage.getItem("tiger_voice_on") === "0") return;
  window.speechSynthesis.cancel();

  const u = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const gender = localStorage.getItem("tiger_voice_gender") || "female";
  const pick = voices.find(v =>
    gender === "female"
      ? /female|zira|samantha|google uk english female|aria/i.test(v.name)
      : /male|david|daniel|google uk english male|ryan/i.test(v.name)
  );
  if (pick) u.voice = pick;
  u.pitch = gender === "female" ? 1.15 : 0.88;
  u.rate = 1.02;
  window.speechSynthesis.speak(u);
}

function toggleVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return alert("Browser mic API support nahi karta.");

  if (!recognition) {
    recognition = new SR();
    recognition.lang = "en-PK";
    recognition.onresult = (e) => handleCommand(e.results[0][0].transcript);
    recognition.onend = () => {
      isListening = false;
      document.getElementById("waveform").classList.remove("active");
      document.getElementById("listenText").innerHTML = "Tiger AI is <b>ready...</b> Tap mic to speak";
    };
  }

  if (isListening) recognition.stop();
  else {
    isListening = true;
    document.getElementById("waveform").classList.add("active");
    document.getElementById("listenText").innerHTML = "Tiger AI is <b>listening...</b>";
    recognition.start();
  }
}

async function toggleCamera() {
  const video = document.getElementById("camVideo");
  if (camStream) {
    camStream.getTracks().forEach(t => t.stop());
    camStream = null;
    video.classList.add("hidden");
    return;
  }
  camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
  video.srcObject = camStream;
  video.classList.remove("hidden");
}

function captureCameraFrameBase64() {
  const video = document.getElementById("camVideo");
  if (!camStream || video.readyState < 2) return null;
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 360;
  c.getContext("2d").drawImage(video, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.7).split(",")[1];
}

function handlePicUpload(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = document.getElementById("picPreview");
    img.src = reader.result;
    img.classList.remove("hidden");
    attachedImageBase64 = reader.result.split(",")[1];
    addChat("Photo attach ho gayi Sir.", "user");
  };
  reader.readAsDataURL(file);
}

function makeVideoAd() {
  const canvas = document.getElementById("videoCanvas");
  const ctx = canvas.getContext("2d");
  canvas.classList.remove("hidden");

  ctx.fillStyle = "#04132b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#00d4ff";
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("TIGER AI PRO", 36, 95);
  ctx.fillStyle = "#00d4ff";
  ctx.font = "18px sans-serif";
  ctx.fillText("Smart Voice • Vision • Studio Ad", 36, 138);

  const stream = canvas.captureStream(20);
  const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
  const chunks = [];
  recorder.ondataavailable = (ev) => chunks.push(ev.data);
  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: "video/webm" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tiger-ai-ad.webm";
    a.click();
    addChat("Ad video clip ban kar download ho gayi Sir.", "bot");
  };
  recorder.start();
  setTimeout(() => recorder.stop(), 3000);
}

function openSocial(app) {
  const links = {
    youtube: "https://youtube.com",
    facebook: "https://facebook.com",
    instagram: "https://instagram.com",
    whatsapp: "https://wa.me/",
    messenger: "https://www.messenger.com",
    tiktok: "https://www.tiktok.com"
  };
  if (links[app]) window.open(links[app], "_blank");
}

function confirmWhatsApp() {
  window.open(`https://wa.me/?text=${encodeURIComponent(pendingWhatsAppMsg)}`, "_blank");
  document.getElementById("waActionCard").classList.add("hidden");
}

function cancelWhatsApp() {
  document.getElementById("waActionCard").classList.add("hidden");
}

function toggleAccessibility() {
  const enabled = document.getElementById("accToggle").checked;
  localStorage.setItem("tiger_accessibility", enabled ? "1" : "0");
  restoreAccessibilityState();
  speak(enabled ? "Accessibility mode on ho gaya Sir." : "Accessibility mode off ho gaya Sir.");
}

async function requestMediaPermissions() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
    stream.getTracks().forEach(t => t.stop());
    addChat("Mic aur Camera permission mil gayi Sir.", "bot");
  } catch {
    addChat("Permission deny ya block hai — browser settings check karein.", "bot");
  }
}

function runAccessibilityAction(app) {
  if (localStorage.getItem("tiger_accessibility") !== "1") return alert("Pehle Accessibility Mode ON karein Sir.");
  if (confirm(`${app.toUpperCase()} open kar dun Sir?`)) openSocial(app);
}

async function pushToGitHub() {
  const owner = document.getElementById("ghOwner").value.trim();
  const repo = document.getElementById("ghRepo").value.trim();
  const token = document.getElementById("ghToken").value.trim();
  const path = document.getElementById("ghPath").value.trim();
  const content = document.getElementById("ghContent").value;
  if (!owner || !repo || !token || !path) return alert("Owner, Repo, Token aur Path zaroori hain.");

  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
  let sha = undefined;
  const check = await fetch(apiUrl, { headers: { Authorization: `Bearer ${token}` } });
  if (check.ok) sha = (await check.json()).sha;

  const res = await fetch(apiUrl, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ message: `Update ${path} via Tiger AI`, content: btoa(unescape(encodeURIComponent(content))), sha })
  });
  alert(res.ok ? "GitHub par file upload/update ho gayi Sir!" : "GitHub upload fail hua — token check karein.");
}

function isRestrictedPrivacyRequest(text) {
  const lower = text.toLowerCase();
  const blocked = [
    "bank", "iban", "account number", "atm", "cvv", "otp", "pin", "password",
    "transfer", "jazzcash", "easypaisa", "cnic", "phone number", "address of",
    "private info", "personal details", "leak", "dox"
  ];
  return blocked.some(w => lower.includes(w));
}

function formatGeminiError(status, payload, rawText) {
  const msg = payload?.error?.message || rawText || `HTTP ${status}`;
  if (!navigator.onLine) return "Internet nahi hai Sir — connection check karein.";
  if (status === 400 && /api key|invalid/i.test(msg)) return "API Key galat hai Sir.";
  if (status === 403) return "API Key block ya restricted hai Sir.";
  if (status === 404) return `Model '${CONFIG.GEMINI_MODEL}' nahi mila Sir.`;
  if (status === 429) return "Rate limit aa gaya Sir — thori der baad try karein.";
  return `API error (${status}): ${msg}`;
}

async function callGemini(parts) {
  const apiKey = getApiKey();
  if (!apiKey) return { ok: false, error: "API Key nahi mili Sir — Unlock ya Settings se key lagayein." };
  if (!navigator.onLine) return { ok: false, error: "Internet nahi hai Sir." };

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(CONFIG.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts }] })
    });
    const raw = await res.text();
    let data = null;
    try { data = raw ? JSON.parse(raw) : null; } catch (e) { console.error("[Tiger AI] JSON parse:", e, raw); }

    if (!res.ok) {
      console.error("[Tiger AI] API error:", res.status, data || raw);
      return { ok: false, error: formatGeminiError(res.status, data, raw) };
    }
    const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("").trim();
    if (!reply) return { ok: false, error: "Empty response aaya Sir." };
    return { ok: true, text: reply };
  } catch (err) {
    console.error("[Tiger AI] Network/CORS:", err);
    return { ok: false, error: "Network ya CORS error aaya Sir." };
  }
}

async function testApiConnection() {
  updateApiBadge("AI • TESTING", "#38bdf8");
  const r = await callGemini([{ text: "Reply with only: OK" }]);
  if (r.ok) {
    updateApiBadge("AI • LIVE", "#22c55e");
    addChat(`Test API OK: ${r.text}`, "bot");
    alert("API chal rahi hai Sir!");
  } else {
    updateApiBadge("AI • ERROR", "#ef4444");
    addChat(`Test API Error: ${r.error}`, "bot");
    alert(r.error);
  }
}

function handleInput(id) {
  const el = document.getElementById(id);
  const text = el.value.trim();
  if (!text) return;
  el.value = "";
  handleCommand(text);
}

async function handleCommand(text) {
  document.getElementById("lastCommandText").textContent = `"${text}"`;
  addChat(text, "user");

  if (isRestrictedPrivacyRequest(text)) {
    const msg = "Sorry Sir, Bank wala kaam ya doosron ki personal details/credentials main na leta hoon na deta hoon.";
    addChat(msg, "bot");
    return speak(msg);
  }

  const lower = text.toLowerCase();
  if (lower.includes("whatsapp") && (lower.includes("send") || lower.includes("bhej") || lower.includes("message"))) {
    pendingWhatsAppMsg = text.replace(/whatsapp|send|bhej|message|karo|do/gi, "").trim() || "Assalam-o-Alaikum Sir";
    document.getElementById("waPreview").textContent = pendingWhatsAppMsg;
    document.getElementById("waActionCard").classList.remove("hidden");
    openView("home");
    return speak("Bhej dun Sir?");
  }

  const owner = getOwnerName();
  const mode = getPersonality();
  const parts = [{
    text: `You are Tiger AI (${mode} mode). Call user "${owner}". Reply concisely in Roman Urdu + English mix. Never ask for or reveal bank, OTP, passwords, or other people's personal details. User: ${text}`
  }];
  const imgData = captureCameraFrameBase64() || attachedImageBase64;
  if (imgData) parts.push({ inlineData: { mimeType: "image/jpeg", data: imgData } });

  const result = await callGemini(parts);
  if (!result.ok) {
    updateApiBadge("AI • ERROR", "#ef4444");
    addChat(result.error, "bot");
    return speak(result.error);
  }

  updateApiBadge("AI • CONNECTED", "#22c55e");
  addChat(result.text, "bot");
  speak(result.text);
}

function addChat(text, who) {
  const feed = document.getElementById("chatFeed");
  const div = document.createElement("div");
  div.className = `bubble ${who}`;
  div.textContent = text;
  feed.appendChild(div);
  feed.scrollTop = feed.scrollHeight;
}
