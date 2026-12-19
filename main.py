# TIGER AI - Accessibility Assistant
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
    "v1beta/models/gemini-2.5-flash:generateContent"
)

Window.clearcolor = (0.04, 0.08, 0.13, 1)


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
            text="[b]TIGER AI 🐯[/b]\nPersonal AI Assistant",
            markup=True,
            size_hint_y=None,
            height=65
        )
        root.add_widget(title)

        self.api_key = TextInput(
            hint_text="Gemini API Key",
            password=True,
            multiline=False,
            size_hint_y=None,
            height=48
        )
        root.add_widget(self.api_key)

        self.chat = Label(
            text="TIGER AI Ready!",
            size_hint_y=None,
            valign="top",
            halign="left"
        )
        self.chat.bind(
            width=lambda obj, value:
            setattr(obj, "text_size", (value, None))
        )

        scroll = ScrollView()
        scroll.add_widget(self.chat)
        root.add_widget(scroll)
        self.scroll = scroll

        self.message = TextInput(
            hint_text="Write or speak your command...",
            size_hint_y=None,
            height=75
        )
        root.add_widget(self.message)

        send = Button(
            text="SEND TO TIGER",
            size_hint_y=None,
            height=50
        )
        send.bind(on_release=self.send_message)
        root.add_widget(send)

        access = Button(
            text="ENABLE TIGER ACCESSIBILITY",
            size_hint_y=None,
            height=50
        )
        access.bind(on_release=self.open_accessibility)
        root.add_widget(access)

        return root

    def add_text(self, text):
        self.chat.text += "\n\n" + text
        self.chat.texture_update()
        self.chat.height = max(
            self.chat.texture_size[1] + 30,
            100
        )
        self.scroll.scroll_y = 0

    def open_accessibility(self, instance):
        try:
            from jnius import autoclass

            Intent = autoclass("android.content.Intent")
            Settings = autoclass(
                "android.provider.Settings"
            )
            PythonActivity = autoclass(
                "org.kivy.android.PythonActivity"
            )

            intent = Intent(
                Settings.ACTION_ACCESSIBILITY_SETTINGS
            )
            intent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
            )

            PythonActivity.mActivity.startActivity(intent)

            self.add_text(
                "TIGER: Accessibility settings opened. "
                "Settings mein TIGER AI service ON karein."
            )

        except Exception as e:
            self.add_text(
                "Accessibility settings error: " + str(e)
            )

    def send_message(self, instance):
        question = self.message.text.strip()
        key = self.api_key.text.strip()

        if not question:
            return

        self.message.text = ""
        self.add_text("YOU: " + question)

        # WhatsApp command
        lower = question.lower()

        if (
            "whatsapp" in lower
            or "message karo" in lower
            or "msg karo" in lower
            or "partner ko" in lower
        ):
            self.whatsapp_command(question)
            return

        if not key:
            self.add_text(
                "TIGER: Gemini API key enter karein."
            )
            return

        self.history.append({
            "role": "user",
            "parts": [{"text": question}]
        })

        self.add_text("TIGER: Thinking...")

        threading.Thread(
            target=self.ask_gemini,
            args=(key,),
            daemon=True
        ).start()

    def whatsapp_command(self, question):
        try:
            from jnius import autoclass

            Intent = autoclass("android.content.Intent")
            Uri = autoclass("android.net.Uri")
            PythonActivity = autoclass(
                "org.kivy.android.PythonActivity"
            )

            # Example:
            # Partner ko message karo game ready ho gayi hai

            text = question

            for phrase in [
                "Partner ko message karo",
                "partner ko msg karo",
                "WhatsApp par message karo",
                "whatsapp message karo"
            ]:
                text = text.replace(phrase, "")

            text = text.strip()

            if not text:
                text = "Hello"

            # Accessibility service ko message
            activity = PythonActivity.mActivity

            prefs = activity.getSharedPreferences(
                "TigerPrefs", 0
            )

            editor = prefs.edit()
            editor.putString("target_contact", "Partner")
            editor.putString("pending_message", text)
            editor.putBoolean("pending_send", True)
            editor.apply()

            # WhatsApp open
            intent = Intent(
                Intent.ACTION_VIEW,
                Uri.parse("https://wa.me/")
            )
            intent.setPackage("com.whatsapp")
            intent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
            )

            activity.startActivity(intent)

            self.add_text(
                "TIGER: WhatsApp opened.\n"
                "Accessibility service message process karegi."
            )

        except Exception as e:
            self.add_text(
                "WhatsApp error: " + str(e)
            )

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

            answer = result["candidates"][0][
                "content"
            ]["parts"][0]["text"]

            self.history.append({
                "role": "model",
                "parts": [{"text": answer}]
            })

        except urllib.error.HTTPError as e:
            answer = "Gemini API Error: " + e.read().decode(
                "utf-8", errors="replace"
            )

        except Exception as e:
            answer = "Connection Error: " + str(e)

        Clock.schedule_once(
            lambda dt: self.add_text("TIGER: " + answer)
        )


if __name__ == "__main__":
    TigerAI().run()
