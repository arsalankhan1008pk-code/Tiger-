package com.tigerai.assistant

import android.app.Activity
import android.os.Bundle
import android.content.Intent
import android.speech.RecognizerIntent
import android.speech.tts.TextToSpeech
import android.widget.*
import android.graphics.Color
import android.view.Gravity
import android.Manifest
import android.content.pm.PackageManager
import android.location.LocationManager
import android.location.Location
import java.util.Locale

class MainActivity : Activity(), TextToSpeech.OnInitListener {

    private lateinit var chat: TextView
    private lateinit var input: EditText
    private lateinit var tts: TextToSpeech

    private val green = Color.rgb(20, 85, 50)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        tts = TextToSpeech(this, this)

        val root = LinearLayout(this)
        root.orientation = LinearLayout.VERTICAL
        root.setPadding(22, 30, 22, 20)
        root.setBackgroundColor(Color.rgb(240, 247, 242))

        val title = TextView(this)
        title.text = "🐅 TIGER AI"
        title.textSize = 30f
        title.setTextColor(green)
        title.gravity = Gravity.CENTER

        val subtitle = TextView(this)
        subtitle.text = "Your Personal AI Assistant"
        subtitle.gravity = Gravity.CENTER
        subtitle.textSize = 16f

        chat = TextView(this)
        chat.text = """
            TIGER AI Ready!

            Main aapka personal AI assistant hoon.
            Apna command likhein ya voice se bolein.
        """.trimIndent()
        chat.textSize = 18f
        chat.setTextColor(Color.BLACK)
        chat.setPadding(15, 20, 15, 20)

        val scroll = ScrollView(this)
        scroll.addView(chat)

        input = EditText(this)
        input.hint = "Ask TIGER AI..."
        input.textSize = 18f

        val send = button("SEND COMMAND") {
            process(input.text.toString())
        }

        val voice = button("🎤 VOICE COMMAND") {
            startVoice()
        }

        val camera = button("📷 OPEN CAMERA") {
            openCamera()
        }

        val gps = button("📍 MY LOCATION") {
            getLocation()
        }

        root.addView(title)
        root.addView(subtitle)

        root.addView(
            scroll,
            LinearLayout.LayoutParams(
                -1, 0, 1f
            )
        )

        root.addView(input)
        root.addView(send)
        root.addView(voice)
        root.addView(camera)
        root.addView(gps)

        setContentView(root)
    }

    private fun button(
        text: String,
        action: () -> Unit
    ): Button {
        val b = Button(this)
        b.text = text
        b.setTextColor(Color.WHITE)
        b.setBackgroundColor(green)
        b.setOnClickListener { action() }
        return b
    }

    private fun addChat(text: String) {
        chat.append("\n\n$text")
    }

    private fun process(command: String) {
        if (command.isBlank()) return

        addChat("You: $command")

        val c = command.lowercase()

        when {
            c.contains("camera") -> openCamera()

            c.contains("location") ||
            c.contains("gps") -> getLocation()

            c.contains("youtube") -> openApp(
                "com.google.android.youtube"
            )

            c.contains("whatsapp") -> openApp(
                "com.whatsapp"
            )

            c.contains("facebook") -> openApp(
                "com.facebook.katana"
            )

            c.contains("instagram") -> openApp(
                "com.instagram.android"
            )

            c.contains("tiktok") -> openApp(
                "com.zhiliaoapp.musically"
            )

            else -> reply(
                "Aapka command receive ho gaya. " +
                "Full AI brain connect karne ke baad " +
                "main advanced tasks bhi kar sakunga."
            )
        }

        input.setText("")
    }

    private fun reply(text: String) {
        addChat("TIGER: $text")
        tts.speak(
            text,
            TextToSpeech.QUEUE_FLUSH,
            null,
            "tiger_reply"
        )
    }

    private fun startVoice() {
        try {
            if (checkSelfPermission(
                    Manifest.permission.RECORD_AUDIO
                ) != PackageManager.PERMISSION_GRANTED
            ) {
                requestPermissions(
                    arrayOf(Manifest.permission.RECORD_AUDIO),
                    100
                )
                return
            }

            val intent = Intent(
                RecognizerIntent.ACTION_RECOGNIZE_SPEECH
            )

            intent.putExtra(
                RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
            )

            intent.putExtra(
                RecognizerIntent.EXTRA_LANGUAGE,
                "en-PK"
            )

            startActivityForResult(intent, 101)

        } catch (e: Exception) {
            reply("Voice service available nahi hai.")
        }
    }

    override fun onActivityResult(
        requestCode: Int,
        resultCode: Int,
        data: Intent?
    ) {
        super.onActivityResult(
            requestCode, resultCode, data
        )

        if (requestCode == 101 &&
            resultCode == RESULT_OK &&
            data != null
        ) {
            val results = data.getStringArrayListExtra(
                RecognizerIntent.EXTRA_RESULTS
            )

            results?.firstOrNull()?.let {
                input.setText(it)
                process(it)
            }
        }
    }

    private fun openCamera() {
        try {
            val intent = Intent(
                android.provider.MediaStore.ACTION_IMAGE_CAPTURE
            )
            startActivity(intent)
        } catch (e: Exception) {
            reply("Camera open nahi ho saka.")
        }
    }

    private fun openApp(packageName: String) {
        val intent = packageManager
            .getLaunchIntentForPackage(packageName)

        if (intent != null) {
            startActivity(intent)
        } else {
            reply("App installed nahi hai.")
        }
    }

    private fun getLocation() {
        if (checkSelfPermission(
                Manifest.permission.ACCESS_FINE_LOCATION
            ) != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(
                arrayOf(
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                ),
                200
            )
            return
        }

        try {
            val manager = getSystemService(
                LOCATION_SERVICE
            ) as LocationManager

            val location: Location? =
                manager.getLastKnownLocation(
                    LocationManager.GPS_PROVIDER
                )

            if (location != null) {
                reply(
                    "Latitude: ${location.latitude}, " +
                    "Longitude: ${location.longitude}"
                )
            } else {
                reply(
                    "GPS location available nahi. " +
                    "Location on karke dobara try karein."
                )
            }

        } catch (e: Exception) {
            reply("Location access nahi mil saka.")
        }
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            tts.language = Locale("ur", "PK")
        }
    }

    override fun onDestroy() {
        tts.stop()
        tts.shutdown()
        super.onDestroy()
    }
}
