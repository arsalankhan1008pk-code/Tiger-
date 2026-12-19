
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
from kivy.utils import get_color_from_hex


Window.clearcolor = get_color_from_hex("#101820")

API_URL = (
    "https://generativelanguage.googleapis.com/"
    "v1beta/models/gemini-2.5-flash:generateContent"
)


class TigerAI(App):

    def build(self):
        self.title = "TIGER AI"

        root = BoxLayout(
            orientation="vertical",
            padding=12,
            spacing=10
        )

        title = Label(
            text="[b]🐯 TIGER AI[/b]\n"
                 "Your Personal AI Assistant",
            markup=True,
            size_hint_y=None,
            height=75,
            color=get_color_from_hex("#00E676")
        )
        root.add_widget(title)

        self.api_key = TextInput(
            hint_text="Enter Gemini API Key",
            password=True,
            multiline=False,
            size_hint_y=None,
            height=50
        )
        root.add_widget(self.api_key)

        self.chat = Label(
            text="TIGER AI Ready!\nAsk me anything.",
            markup=False,
            size_hint_y=None,
            valign="top",
            halign="left",
            color=(1, 1, 1, 1)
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
            multiline=True,
            size_hint_y=None,
            height=100
        )
        root.add_widget(self.message)

        send = Button(
            text="SEND TO TIGER",
            size_hint_y=None,
            height=55,
            background_color=get_color_from_hex("#00A86B")
        )
        send.bind(on_release=self.send_message)
        root.add_widget(send)

        return root

    def add_text(self, text):
        self.chat.text += "\n\n" + text
        self.chat.texture_update()
        self.chat.height = max(
            self.chat.texture_size[1] + 30,
            100
        )
        self.scroll.scroll_y = 0

    def send_message(self, instance):
        key = self.api_key.text.strip()
        question = self.message.text.strip()

        if not key:
            self.add_text("TIGER: Please enter Gemini API Key.")
            return

        if not question:
            return

        self.add_text("YOU: " + question)
        self.message.text = ""

        self.add_text("TIGER: Thinking...")

        threading.Thread(
            target=self.ask_gemini,
            args=(key, question),
            daemon=True
        ).start()

    def ask_gemini(self, key, question):
        try:
            data = {
                "contents": [
                    {
                        "parts": [
                            {"text": question}
                        ]
                    }
                ],
                "generationConfig": {
                    "temperature": 0.7,
                    "maxOutputTokens": 2048
                }
            }

            body = json.dumps(data).encode("utf-8")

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
                timeout=60
            ) as response:

                result = json.loads(
                    response.read().decode("utf-8")
                )

            answer = result["candidates"][0]["content"]["parts"][0]["text"]

        except urllib.error.HTTPError as e:
            try:
                detail = e.read().decode("utf-8")
            except Exception:
                detail = str(e)

            answer = "Gemini API Error:\n" + detail

        except Exception as e:
            answer = "Connection Error:\n" + str(e)

        Clock.schedule_once(
            lambda dt: self.add_text("TIGER: " + answer)
        )


if __name__ == "__main__":
    TigerAI().run()
