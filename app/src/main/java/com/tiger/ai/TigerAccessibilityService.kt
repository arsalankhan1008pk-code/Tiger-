
package com.tiger.ai

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Toast

class TigerAccessibilityService : AccessibilityService() {

    companion object {
        var instance: TigerAccessibilityService? = null
    }

    override fun onServiceConnected() {
        super.onServiceConnected()

        instance = this

        serviceInfo = serviceInfo.apply {
            eventTypes =
                AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED or
                AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED

            feedbackType =
                AccessibilityServiceInfo.FEEDBACK_GENERIC

            flags =
                AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS or
                AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS

            notificationTimeout = 100
        }

        Toast.makeText(
            this,
            "TIGER AI Accessibility Connected",
            Toast.LENGTH_SHORT
        ).show()
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        // Accessibility events received here.
        // TIGER can inspect accessible UI elements
        // when the user gives a command.
    }

    override fun onInterrupt() {
        // Service interrupted by Android.
    }

    fun openApp(packageName: String): Boolean {

        return try {

            val intent =
                packageManager.getLaunchIntentForPackage(packageName)

            if (intent != null) {

                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

                startActivity(intent)

                true

            } else {

                false
            }

        } catch (e: Exception) {

            false
        }
    }

    fun openWhatsApp(): Boolean {
        return openApp("com.whatsapp")
    }

    fun openYouTube(): Boolean {
        return openApp("com.google.android.youtube")
    }

    fun openGoogleMaps(destination: String): Boolean {

        return try {

            val intent = Intent(
                Intent.ACTION_VIEW,
                Uri.parse(
                    "google.navigation:q=${Uri.encode(destination)}&mode=d"
                )
            )

            intent.setPackage(
                "com.google.android.apps.maps"
            )

            intent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
            )

            startActivity(intent)

            true

        } catch (e: Exception) {

            false
        }
    }

    fun clickText(text: String): Boolean {

        val root = rootInActiveWindow ?: return false

        val nodes = root.findAccessibilityNodeInfosByText(text)

        for (node in nodes) {

            if (node.isClickable && node.isEnabled) {

                return node.performAction(
                    AccessibilityNodeInfo.ACTION_CLICK
                )
            }

            val parent = node.parent

            if (parent != null &&
                parent.isClickable &&
                parent.isEnabled) {

                return parent.performAction(
                    AccessibilityNodeInfo.ACTION_CLICK
                )
            }
        }

        return false
    }

    fun typeText(text: String): Boolean {

        val root = rootInActiveWindow ?: return false

        val node = root.findFocus(
            AccessibilityNodeInfo.FOCUS_INPUT
        ) ?: return false

        if (!node.isEditable || !node.isEnabled) {
            return false
        }

        val arguments = Bundle()

        arguments.putCharSequence(
            AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE,
            text
        )

        return node.performAction(
            AccessibilityNodeInfo.ACTION_SET_TEXT,
            arguments
        )
    }

    fun pressBack(): Boolean {

        return performGlobalAction(
            GLOBAL_ACTION_BACK
        )
    }

    fun pressHome(): Boolean {

        return performGlobalAction(
            GLOBAL_ACTION_HOME
        )
    }

    fun scrollForward(): Boolean {

        val root = rootInActiveWindow ?: return false

        return root.performAction(
            AccessibilityNodeInfo.ACTION_SCROLL_FORWARD
        )
    }

    override fun onDestroy() {

        instance = null

        super.onDestroy()
    }
}
