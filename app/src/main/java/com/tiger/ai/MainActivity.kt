
package com.tiger.ai

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.speech.RecognizerIntent
import android.speech.tts.TextToSpeech
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import java.util.Locale

class MainActivity : AppCompatActivity(), TextToSpeech.OnInitListener {

    private lateinit var title: TextView
    private lateinit var status: TextView
    private lateinit var response: TextView
    private lateinit var commandBox: EditText
    private lateinit var voiceButton: Button

    private var tts: TextToSpeech? = null

    companion object {
        private const val VOICE_REQUEST = 1001
        private const val CAMERA_REQUEST = 1002
        private const val PERMISSION_REQUEST = 1003
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        tts = TextToSpeech(this, this)

        createUI()
        requestPermissionsIfNeeded()
    }

    private fun createUI() {

        val root = LinearLayout(this)

        root.orientation = LinearLayout.VERTICAL
        root.gravity = Gravity.CENTER
        root.setPadding(28, 35, 28, 35)

        root.setBackgroundColor(
            android.graphics.Color.rgb(12, 30, 24)
        )

        title = TextView(this)
        title.text = "🐯 TIGER AI"
        title.textSize = 32f
        title.setTextColor(
            android.graphics.Color.rgb(150, 230, 170)
        )
        title.gravity = Gravity.CENTER

        status = TextView(this)
        status.text = "Your Personal AI Assistant"
        status.textSize = 16f
        status.gravity = Gravity.CENTER
        status.setTextColor(android.graphics.Color.WHITE)

        response = TextView(this)
        response.text = "Assalam o Alaikum!\nMain TIGER AI hoon.\nAap kya karna chahte hain?"
        response.textSize = 20f
        response.gravity = Gravity.CENTER
        response.setTextColor(android.graphics.Color.WHITE)
        response.setPadding(10, 35, 10, 35)

        commandBox = EditText(this)
        commandBox.hint = "Speak or type your command..."
        commandBox.setTextColor(android.graphics.Color.WHITE)
        commandBox.setHintTextColor(
            android.graphics.Color.LTGRAY
        )

        voiceButton = makeButton("🎤  Speak to TIGER")
        voiceButton.setOnClickListener {
            startVoiceRecognition()
        }

        val sendButton = makeButton("➤  Send Command")
        sendButton.setOnClickListener {
            processCommand(commandBox.text.toString())
        }

        val cameraButton = makeButton("📷  Take Picture")
        cameraButton.setOnClickListener {
            openCamera()
        }

        val mapsButton = makeButton("📍  Google Maps")
        mapsButton.setOnClickListener {
            openMaps("PM House")
        }

        val whatsappButton = makeButton("💬  WhatsApp")
        whatsappButton.setOnClickListener {
            openWhatsApp("")
        }

        root.addView(title)
        root.addView(status)

        root.addView(
            response,
            LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                180
            )
        )

        root.addView(commandBox)
        root.addView(voiceButton)
        root.addView(sendButton)
        root.addView(cameraButton)
        root.addView(mapsButton)
        root.addView(whatsappButton)

        setContentView(root)
    }

    private fun makeButton(text: String): Button {

        val button = Button(this)

        button.text = text
        button.textSize = 16f

        button.setTextColor(
            android.graphics.Color.WHITE
        )

        button.setBackgroundColor(
            android.graphics.Color.rgb(35, 100, 65)
        )

        return button
    }

    override fun onInit(result: Int) {

        if (result == TextToSpeech.SUCCESS) {

            tts?.language = Locale("ur", "PK")

            speak("Assalam o Alaikum. TIGER AI ready hai.")
        }
    }

    private fun speak(text: String) {

        tts?.speak(
            text,
            TextToSpeech.QUEUE_FLUSH,
            null,
            "TIGER_SPEECH"
        )
    }

    private fun startVoiceRecognition() {

        try {

            val intent = Intent(
                RecognizerIntent.ACTION_RECOGNIZE_SPEECH
            )

            intent.putExtra(
                RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
            )

            intent.putExtra(
                RecognizerIntent.EXTRA_LANGUAGE,
                "ur-PK"
            )

            intent.putExtra(
                RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE,
                "ur-PK"
            )

            intent.putExtra(
                RecognizerIntent.EXTRA_PROMPT,
                "TIGER ko apna command dein"
            )

            startActivityForResult(
                intent,
                VOICE_REQUEST
            )

        } catch (e: Exception) {

            status.text = "Voice recognition unavailable"

            Toast.makeText(
                this,
                "Google voice recognition service check karein",
                Toast.LENGTH_LONG
            ).show()
        }
    }

    override fun onActivityResult(
        requestCode: Int,
        resultCode: Int,
        data: Intent?
    ) {

        super.onActivityResult(requestCode, resultCode, data)

        if (requestCode == VOICE_REQUEST &&
            resultCode == Activity.RESULT_OK) {

            val results = data?.getStringArrayListExtra(
                RecognizerIntent.EXTRA_RESULTS
            )

            val command = results?.firstOrNull() ?: ""

            commandBox.setText(command)

            processCommand(command)
        }

        if (requestCode == CAMERA_REQUEST &&
            resultCode == Activity.RESULT_OK) {

            showResponse(
                "Camera ne picture capture kar li. Gallery ya camera app mein photo check karein."
            )
        }
    }

    private fun processCommand(command: String) {

        val text = command.lowercase(Locale.ROOT).trim()

        if (text.isEmpty()) {
            showResponse("Bhai command batao.")
            return
        }

        status.text = "Command received"

        when {

            text.contains("maps") ||
            text.contains("navigation") ||
            text.contains("red zone") ||
            text.contains("pm house") ||
            text.contains("rasta") -> {

                openMaps(command)
            }

            text.contains("whatsapp") ||
            text.contains("message") ||
            text.contains("msg") ||
            text.contains("partner ko") -> {

                val message = extractMessage(command)

                openWhatsApp(message)
            }

            text.contains("camera") ||
            text.contains("pic kheencho") ||
            text.contains("picture") ||
            text.contains("photo") -> {

                openCamera()
            }

            text.contains("youtube") ||
            text.contains("video chalao") -> {

                openYouTube(command)
            }

            text.contains("accessibility") ||
            text.contains("phone control") -> {

                openAccessibilitySettings()
            }

            text.contains("github") -> {

                openGitHub()
            }

            text.contains("website bana") ||
            text.contains("app bana") ||
            text.contains("video ad bana") -> {

                showResponse(
                    "Main aapka project plan aur code banane mein madad kar sakta hoon. Is ke liye AI service connection zaroori hai."
                )
            }

            text.contains("hello") ||
            text.contains("salam") ||
            text.contains("assalam") -> {

                showResponse(
                    "Wa Alaikum Assalam! TIGER AI aapki khidmat mein hazir hai."
                )
            }

            else -> {

                showResponse(
                    "Command samajh aa gayi: $command. Is action ke liye mazeed AI integration chahiye."
                )
            }
        }
    }

    private fun extractMessage(command: String): String {

        val text = command.lowercase(Locale.ROOT)

        val marker = listOf(
            "message karo",
            "msg karo",
            "message bhejo",
            "msg bhejo",
            "text karo"
        )

        for (m in marker) {

            val index = text.indexOf(m)

            if (index >= 0) {

                return command.substring(
                    index + m.length
                ).trim()
            }
        }

        return command
    }

    private fun openWhatsApp(message: String) {

        try {

            val intent = Intent(
                Intent.ACTION_SEND
            )

            intent.type = "text/plain"

            intent.setPackage("com.whatsapp")

            intent.putExtra(
                Intent.EXTRA_TEXT,
                message
            )

            startActivity(intent)

            showResponse(
                "WhatsApp khul raha hai. Recipient select karein aur Send dabayein."
            )

        } catch (e: Exception) {

            try {

                val intent = Intent(
                    Intent.ACTION_VIEW,
                    Uri.parse("https://wa.me/")
                )

                startActivity(intent)

            } catch (ex: Exception) {

                showResponse(
                    "WhatsApp install nahi hai."
                )
            }
        }
    }

    private fun openMaps(destination: String) {

        try {

            val uri = Uri.parse(
                "google.navigation:q=" +
                Uri.encode(destination) +
                "&mode=d"
            )

            val intent = Intent(
                Intent.ACTION_VIEW,
                uri
            )

            intent.setPackage("com.google.android.apps.maps")

            startActivity(intent)

            showResponse(
                "Google Maps navigation open ho rahi hai."
            )

        } catch (e: Exception) {

            val uri = Uri.parse(
                "https://www.google.com/maps/dir/?api=1&destination=" +
                Uri.encode(destination)
            )

            startActivity(
                Intent(Intent.ACTION_VIEW, uri)
            )
        }
    }

    private fun openCamera() {

        if (ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.CAMERA
            ) != PackageManager.PERMISSION_GRANTED) {

            ActivityCompat.requestPermissions(
                this,
                arrayOf(Manifest.permission.CAMERA),
                PERMISSION_REQUEST
            )

            return
        }

        try {

            val intent = Intent(
                android.provider.MediaStore.ACTION_IMAGE_CAPTURE
            )

            startActivityForResult(
                intent,
                CAMERA_REQUEST
            )

        } catch (e: Exception) {

            showResponse(
                "Camera open nahi ho saka."
            )
        }
    }

    private fun openYouTube(command: String) {

        try {

            val intent = Intent(
                Intent.ACTION_VIEW,
                Uri.parse("https://www.youtube.com/results?search_query=" +
                    Uri.encode(command))
            )

            intent.setPackage("com.google.android.youtube")

            startActivity(intent)

        } catch (e: Exception) {

            startActivity(
                Intent(
                    Intent.ACTION_VIEW,
                    Uri.parse(
                        "https://www.youtube.com/results?search_query=" +
                        Uri.encode(command)
                    )
                )
            )
        }
    }

    private fun openGitHub() {

        startActivity(
            Intent(
                Intent.ACTION_VIEW,
                Uri.parse("https://github.com/")
            )
        )

        showResponse(
            "GitHub open ho gaya. File upload ke liye GitHub integration chahiye."
        )
    }

    private fun openAccessibilitySettings() {

        startActivity(
            Intent(
                android.provider.Settings.ACTION_ACCESSIBILITY_SETTINGS
            )
        )

        showResponse(
            "Accessibility Settings khul gayi hain. TIGER AI service enable karein."
        )
    }

    private fun requestPermissionsIfNeeded() {

        val permissions = arrayOf(
            Manifest.permission.RECORD_AUDIO,
            Manifest.permission.CAMERA
        )

        val missing = permissions.filter {

            ContextCompat.checkSelfPermission(
                this,
                it
            ) != PackageManager.PERMISSION_GRANTED
        }

        if (missing.isNotEmpty()) {

            ActivityCompat.requestPermissions(
                this,
                missing.toTypedArray(),
                PERMISSION_REQUEST
            )
        }
    }

    private fun showResponse(text: String) {

        response.text = text

        status.text = "TIGER AI Ready"

        speak(text)
    }

    override fun onDestroy() {

        tts?.stop()
        tts?.shutdown()

        super.onDestroy()
    }
}
