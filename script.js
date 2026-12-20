const CONFIG = {
  APP_PASSWORD: "4014515",
  GEMINI_MODEL: "gemini-2.5-flash"
};

let attachedImageBase64 = null;
let camStream = null;
let recognition = null;
let isListening = false;

function getApiKey() {
  return (localStorage.getItem("tiger_gemini_key") || "").trim();
}

function updateApiBadge() {
  const ok = Boolean(getApiKey());
  document.getElementById("apiStatus").textContent = ok ? "AI • CONNECTED" : "AI • NO KEY";
  document.getElementById("apiDot").style.background = ok ? "#22c55e" : "#f59e0b";
}

function restoreAccessibilityState() {
  const enabled = localStorage.getItem("tiger_accessibility") === "1";
  const toggle = document.getElementById("accToggle");
  const status = document.getElementById("accStatusText");
  if (toggle) toggle.checked = enabled;
  if (status) {
    status.textContent = enabled
      ? "On • Confirmation mode active (no auto-send)"
      : "Off • App commands & voice shortcuts";
  }
}

function unlockAndConnect() {
  const pass = document.getElementById("passInput").value.trim();
  const keyInput = document.getElementById("lockApiKey").value.trim();

  if (pass !== CONFIG.APP_PASSWORD) {
    document.getElementById("passError").textContent = "Galat password Sir!";
    return;
  }

  if (keyInput) {
    localStorage.setItem("tiger_gemini_key", keyInput);
  }

  document.getElementById("lockScreen").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");
  document.getElementById("voiceGender").value = localStorage.getItem("tiger_voice_gender") || "female";
  document.getElementById("voiceEnabled").checked = localStorage.getItem("tiger_voice_on") !== "0";
  restoreAccessibilityState();
  updateApiBadge();
  speak("Assalam-o-Alaikum Sir! Tiger AI connected hai.");
}

function setApiKeyManual() {
  const current = getApiKey();
  const next = prompt("Gemini API Key enter karein (khali = remove):", current);
  if (next === null) return;
  const clean = next.trim();
  if (clean) localStorage.setItem("tiger_gemini_key", clean);
  else localStorage.removeItem("tiger_gemini_key");
  updateApiBadge();
}

function openView(name) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(`view-${name}`).classList.add("active");
}

function saveVoicePref() {
  localStorage.setItem("tiger_voice_gender", document.getElementById("voiceGender").value);
  localStorage.setItem("tiger_voice_on", document.getElementById("voiceEnabled").checked ? "1" : "0");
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

function toggleAccessibility() {
  const enabled = document.getElementById("accToggle").checked;
  localStorage.setItem("tiger_accessibility", enabled ? "1" : "0");
  restoreAccessibilityState();
  speak(enabled ? "Accessibility mode on ho gaya Sir." : "Accessibility mode off ho gaya Sir.");
}

async function requestMediaPermissions() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
    stream.getTracks().forEach(track => track.stop());
    addChat("Mic aur Camera permission mil gayi Sir.", "bot");
    speak("Mic aur camera permission active hai Sir.");
  } catch {
    addChat("Permission deny ya block hai — browser site settings check karein.", "bot");
  }
}

function runAccessibilityAction(app) {
  const enabled = localStorage.getItem("tiger_accessibility") === "1";
  if (!enabled) {
    alert("Pehle Accessibility Mode ON karein Sir.");
    return;
  }
  const ok = confirm(`Accessibility Action: ${app.toUpperCase()} open kar dun Sir?`);
  if (ok) {
    openSocial(app);
    addChat(`${app} open kar diya gaya Sir.`, "bot");
  }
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
    body: JSON.stringify({
      message: `Update ${path} via Tiger AI`,
      content: btoa(unescape(encodeURIComponent(content))),
      sha
    })
  });
  alert(res.ok ? "GitHub par file upload/update ho gayi Sir!" : "GitHub upload fail hua — token permissions check karein.");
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

  const apiKey = getApiKey();
  if (!apiKey) {
    const msg = "Sir, pehle Gemini API key connect karein (Unlock screen ya Settings se).";
    addChat(msg, "bot");
    return speak(msg);
  }

  const parts = [{ text: `Reply concisely in Roman Urdu + English mix. Call user Sir. User: ${text}` }];
  const camFrame = captureCameraFrameBase64();
  const imgData = camFrame || attachedImageBase64;
  if (imgData) parts.push({ inlineData: { mimeType: "image/jpeg", data: imgData } });

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${CONFIG.GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents: [{ parts }] }) }
  );
  const data = await res.json();
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "API response nahi aaya Sir.";
  addChat(reply, "bot");
  speak(reply);
}

function addChat(text, who) {
  const feed = document.getElementById("chatFeed");
  const div = document.createElement("div");
  div.className = `bubble ${who}`;
  div.textContent = text;
  feed.appendChild(div);
  feed.scrollTop = feed.scrollHeight;
}
