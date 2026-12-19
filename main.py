# tiger vo.2
import json
import ssl
import threading
import urllib.request
import urllib.error

import certifi

from kivy.app import App
from kivy.clock import Clock
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.label import Label
from kivy.uix.textinput import TextInput
from kivy.uix.button import Button
from kivy.uix.scrollview import ScrollView
from kivy.core.window import Window

API_URL = (
    "https://generativelanguage.googleapis.com/"
    "v1beta/models/gemini-3.5-flash-lite:generateContent"
)

Window.clearcolor = (0.06, 0.10, 0.13, 1)


class TigerAI(App):

    def build(self):
        self.title = "TIGER AI"
        self.mode = "General AI"
        self.history = []

        root = BoxLayout(
            orientation="vertical",
            padding=10,
            spacing=8
        )

        title = Label(
            text="[b]TIGER AI 🐯[/b]\n"
                 "Your Personal AI Assistant",
            markup=True,
            size_hint_y=None,
            height=65
        )
        root.add_widget(title)

        self.api_key = TextInput(
            hint_text="Enter Gemini API Key",
            password=True,
            multiline=False,
            size_hint_y=None,
            height=48
        )
        root.add_widget(self.api_key)

        modes = BoxLayout(
            size_hint_y=None,
            height=48,
            spacing=5
        )

        for name in ["Coding", "Law", "Doc"]:
            btn = Button(text=name)
            btn.bind(
                on_release=lambda obj, m=name:
                self.set_mode(m)
            )
            modes.add_widget(btn)

        root.add_widget(modes)

        self.chat = Label(
            text="TIGER AI Ready!\n"
                 "Ask me anything.",
            size_hint_y=None,
            valign="top",
            halign="left"
        )

        self.chat.bind(
            width=lambda obj, value:
            setattr(obj, "text_size", (value, None))
        )

        self.scroll = ScrollView()
        self.scroll.add_widget(self.chat)
        root.add_widget(self.scroll)

        self.message = TextInput(
            hint_text="Write your message...",
            size_hint_y=None,
            height=90
        )
        root.add_widget(self.message)

        send = Button(
            text="SEND TO TIGER",
            size_hint_y=None,
            height=55,
            background_color=(0.0, 0.65, 0.35, 1)
        )
        send.bind(on_release=self.send_message)
        root.add_widget(send)

        return root

    def set_mode(self, mode):
        self.mode = mode
        self.add_text("Mode changed: " + mode)

    def add_text(self, text):
        self.chat.text += "\n\n" + text
        self.chat.texture_update()
        self.chat.height = max(
            self.chat.texture_size[1] + 25,
            100
        )
        self.scroll.scroll_y = 0

    def send_message(self, instance):
        key = self.api_key.text.strip()
        question = self.message.text.strip()

        if not key:
            self.add_text(
                "TIGER: Please enter Gemini API Key."
            )
            return

        if not question:
            return

        self.add_text("YOU: " + question)
        self.message.text = ""

        prompts = {
            "Coding": (
                "Act as an expert software engineer. "
                "Write working code, explain it and help debug. "
            ),
            "Law": (
                "Act as a legal information assistant. "
                "Explain laws clearly, mention jurisdiction "
                "and recommend professional legal advice "
                "for important decisions. "
            ),
            "Doc": (
                "Act as a professional document assistant. "
                "Help write, edit, summarize and explain documents. "
            ),
            "General AI": (
                "You are TIGER AI, a helpful expert assistant. "
            )
        }

        prompt = prompts[self.mode] + question

        self.history.append({
            "role": "user",
            "parts": [{"text": prompt}]
        })

        self.add_text("TIGER: Thinking...")

        threading.Thread(
            target=self.ask_gemini,
            args=(key,),
            daemon=True
        ).start()

    def ask_gemini(self, key):
        try:
            payload = {
                "contents": self.history[-20:],
                "generationConfig": {
                    "temperature": 0.7,
                    "maxOutputTokens": 4096
                }
            }

            body = json.dumps(payload).encode("utf-8")

            request = urllib.request.Request(
                API_URL,
                data=body,
                headers={
                    "Content-Type": "application/json",
                    "x-goog-api-key": key
                },
                method="POST"
            )

            context = ssl.create_default_context(
                cafile=certifi.where()
            )

            with urllib.request.urlopen(
                request,
                context=context,
                timeout=90
            ) as response:

                result = json.loads(
                    response.read().decode("utf-8")
                )

            answer = (
                result["candidates"][0]
                ["content"]["parts"][0]["text"]
            )

            self.history.append({
                "role": "model",
                "parts": [{"text": answer}]
            })

        except urllib.error.HTTPError as e:
            answer = (
                "Gemini API Error: "
                + e.read().decode("utf-8", errors="replace")
            )

        except Exception as e:
            answer = "Connection Error: " + str(e)

        Clock.schedule_once(
            lambda dt: self.add_text("TIGER: " + answer)
        )


if __name__ == "__main__":
    TigerAI().run()
