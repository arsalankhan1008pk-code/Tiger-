import json
import logging
import os
import ssl
import threading
import urllib.error
import urllib.request

from kivy.app import App
from kivy.clock import Clock
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.button import Button
from kivy.uix.gridlayout import GridLayout
from kivy.uix.label import Label
from kivy.uix.scrollview import ScrollView
from kivy.uix.textinput import TextInput
from kivy.utils import platform

logger = logging.getLogger("TIGER")

try:
    import certifi
    _CERT_FILE = certifi.where()
except Exception:
    _CERT_FILE = None

_SSL_CONTEXT = None
_SSL_USING_UNVERIFIED = False

def _get_ssl_context():
    global _SSL_CONTEXT, _SSL_USING_UNVERIFIED
    if _SSL_CONTEXT is not None:
        return _SSL_CONTEXT
    try:
        if _CERT_FILE and os.path.exists(_CERT_FILE):
            _SSL_CONTEXT = ssl.create_default_context(cafile=_CERT_FILE)
        else:
            _SSL_CONTEXT = ssl.create_default_context()
    except Exception as exc:
        logger.warning("SSL default context failed, falling back to unverified: %s", exc)
        _SSL_CONTEXT = ssl._create_unverified_context()
        _SSL_USING_UNVERIFIED = True
    return _SSL_CONTEXT

APP_NAME = "TIGER"
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
GEMINI_MODEL = "gemini-2.5-flash"

TIGER_SYSTEM_PROMPT = (
    "You are TIGER, a sharp, capable, and helpful AI assistant. "
    "Respond clearly in Roman Urdu or English matching the user's style. "
    "Provide strong help with coding, software engineering, architecture, "
    "legal concepts (with a clear note that this is general information and not "
    "formal legal representation), document drafting, and task planning. "
    "Be honest about technical limits: do not claim to identify strangers or "
    "reveal private personal records from a camera scan."
)

def call_tiger_gemini(prompt: str, api_key: str) -> str:
    clean_key = (api_key or "").strip()
    if not clean_key:
        return (
            "GEMINI_API_KEY missing hai. Upar box mein apni Gemini API key "
            "daalein ya environment variable set karein."
        )

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{GEMINI_MODEL}:generateContent"
    )
    payload = {
        "systemInstruction": {"parts": [{"text": TIGER_SYSTEM_PROMPT}]},
        "contents": [{"parts": [{"text": prompt}]}],
    }

    headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": clean_key,
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )

    try:
        ctx = _get_ssl_context()
        with urllib.request.urlopen(req, timeout=30, context=ctx) as resp:
            raw = resp.read().decode("utf-8")
            data = json.loads(raw)
            candidates = data.get("candidates", [])
            if not candidates:
                return "TIGER ko koi response nahi mila."
            parts = candidates[0].get("content", {}).get("parts", [])
            output = "\n".join(p.get("text", "") for p in parts if "text" in p).strip()
            if not output:
                return "Response khali aaya."
            if _SSL_USING_UNVERIFIED:
                output += "\n\n[Warning: SSL verification fallback active hai.]"
            return output
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="ignore")[:240]
        return f"API HTTP Error ({e.code}): {detail}"
    except Exception as e:
        return f"Connection/Error: {e}"

class TigerScreen(BoxLayout):
    def __init__(self, **kwargs):
        super().__init__(orientation="vertical", padding=12, spacing=8, **kwargs)

        header = Label(
            text=f"{APP_NAME} — AI COMMAND & ASSISTANT",
            size_hint_y=None,
            height=42,
            bold=True,
        )
        self.add_widget(header)

        self.key_input = TextInput(
            hint_text="Gemini API Key yahan paste karein",
            password=True,
            multiline=False,
            size_hint_y=None,
            height=44,
        )
        self.add_widget(self.key_input)

        quick_bar = GridLayout(cols=2, size_hint_y=None, height=84, spacing=6)

        btn_code = Button(text="Coding / Eng")
        btn_code.bind(
            on_press=lambda *_: self.fill_and_send(
                "Mujhe ek clean Python REST API aur system design best practices samjhao."
            )
        )
        quick_bar.add_widget(btn_code)

        btn_law_doc = Button(text="Law / Doc")
        btn_law_doc.bind(
            on_press=lambda *_: self.fill_and_send(
                "Ek simple freelance service agreement ka draft aur legal checklist banao."
            )
        )
        quick_bar.add_widget(btn_law_doc)

        btn_media = Button(text="Cam / Edit / Video")
        btn_media.bind(
            on_press=lambda *_: self.append_log(
                f"Platform: {platform} | Camera/Voice/Photo Edit/Video ke liye "
                "buildozer.spec mein CAMERA, RECORD_AUDIO, READ_EXTERNAL_STORAGE "
                "permissions aur relevant media/vision endpoints jorne honge."
            )
        )
        quick_bar.add_widget(btn_media)

        btn_store = Button(text="Play Store / Apps")
        btn_store.bind(
            on_press=lambda *_: self.append_log(
                "Android par Play Store ya kisi app ko open karne ke liye "
                "pyjnius ke zariye Android Intent (market://details?id=... ya "
                "package launch intent) call karna hoga."
            )
        )
        quick_bar.add_widget(btn_store)

        self.add_widget(quick_bar)

        self.scroll = ScrollView(size_hint=(1, 1))
        self.chat_log = Label(
            text=f"[{APP_NAME}]: Assalam-o-Alaikum! Main {APP_NAME} hoon. Apni command likhein.",
            size_hint_y=None,
            halign="left",
            valign="top",
        )
        self.chat_log.bind(
            width=lambda *_: self.chat_log.setter("text_size")(
                self.chat_log, (self.chat_log.width, None)
            ),
            texture_size=self._on_texture_size,
        )
        self.scroll.add_widget(self.chat_log)
        self.add_widget(self.scroll)

        bottom_row = BoxLayout(size_hint_y=None, height=48, spacing=8)
        self.cmd_input = TextInput(
            hint_text=f"{APP_NAME} ko command ya sawal likhein...",
            multiline=False,
        )
        self.cmd_input.bind(on_text_validate=self.on_send)
        bottom_row.add_widget(self.cmd_input)

        send_btn = Button(text="Send", size_hint_x=None, width=90)
        send_btn.bind(on_press=self.on_send)
        bottom_row.add_widget(send_btn)

        self.add_widget(bottom_row)

    def _on_texture_size(self, _instance, size):
        self.chat_log.height = size[1] + 24
        Clock.schedule_once(lambda _dt: setattr(self.scroll, "scroll_y", 0), 0.05)

    def append_log(self, message: str):
        self.chat_log.text += f"\n\n[{APP_NAME}]: {message}"

    def fill_and_send(self, prompt_text: str):
        self.cmd_input.text = prompt_text
        self.on_send()

    def on_send(self, *_args):
        user_text = self.cmd_input.text.strip()
        if not user_text:
            return
        api_key = self.key_input.text.strip() or GEMINI_API_KEY
        self.cmd_input.text = ""
        loading_marker = f"\n\n[Aap]: {user_text}\n[{APP_NAME}]: Process kar raha hai..."
        self.chat_log.text += loading_marker

        def _worker():
            reply = call_tiger_gemini(user_text, api_key)

            def _update_ui(_dt):
                final_block = f"\n\n[Aap]: {user_text}\n[{APP_NAME}]: {reply}"
                if loading_marker in self.chat_log.text:
                    self.chat_log.text = self.chat_log.text.replace(
                        loading_marker, final_block, 1
                    )
                else:
                    self.chat_log.text += final_block

            Clock.schedule_once(_update_ui, 0)

        threading.Thread(target=_worker, daemon=True).start()

class TigerApp(App):
    title = APP_NAME

    def build(self):
        return TigerScreen()

if __name__ == "__main__":
    TigerApp().run()
