package org.tiger.ai

import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.content.Context
import android.os.Bundle

class TigerAccessibilityService :
    AccessibilityService() {

    private var running = false

    override fun onAccessibilityEvent(
        event: AccessibilityEvent?
    ) {
        if (event == null) return

        if (event.packageName != "com.whatsapp") {
            return
        }

        if (running) return

        val prefs = getSharedPreferences(
            "TigerPrefs",
            Context.MODE_PRIVATE
        )

        val pending = prefs.getBoolean(
            "pending_send",
            false
        )

        if (!pending) return

        val contact = prefs.getString(
            "target_contact",
            "Partner"
        ) ?: "Partner"

        val message = prefs.getString(
            "pending_message",
            ""
        ) ?: ""

        if (message.isEmpty()) return

        running = true

        rootInActiveWindow?.let { root ->

            // WhatsApp search button
            val searchNodes = root.findAccessibilityNodeInfosByText(
                "Search"
            )

            if (searchNodes.isNotEmpty()) {
                searchNodes[0].performAction(
                    AccessibilityNodeInfo.ACTION_CLICK
                )
            }

            rootInActiveWindow?.let { searchRoot ->

                val inputs = searchRoot.findFocus(
                    AccessibilityNodeInfo.FOCUS_INPUT
                )

                inputs?.let { input ->
                    val args = Bundle()
                    args.putCharSequence(
                        AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE,
                        contact
                    )

                    input.performAction(
                        AccessibilityNodeInfo.ACTION_SET_TEXT,
                        args
                    )
                }
            }

            // Contact select aur message sending
            // WhatsApp ke screen layout par depend karega.
            // Search result ko confirm karna zaroori hai.

            val contactNodes =
                root.findAccessibilityNodeInfosByText(contact)

            if (contactNodes.isNotEmpty()) {
                contactNodes[0].performAction(
                    AccessibilityNodeInfo.ACTION_CLICK
                )
            }

            rootInActiveWindow?.let { chatRoot ->

                val editNodes = chatRoot.findAccessibilityNodeInfosByText(
                    "Type a message"
                )

                if (editNodes.isNotEmpty()) {
                    val args = Bundle()
                    args.putCharSequence(
                        AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE,
                        message
                    )

                    editNodes[0].performAction(
                        AccessibilityNodeInfo.ACTION_SET_TEXT,
                        args
                    )
                }

                val sendNodes = chatRoot.findAccessibilityNodeInfosByText(
                    "Send"
                )

                if (sendNodes.isNotEmpty()) {
                    sendNodes[0].performAction(
                        AccessibilityNodeInfo.ACTION_CLICK
                    )

                    prefs.edit()
                        .putBoolean("pending_send", false)
                        .apply()
                }
            }
        }

        running = false
    }

    override fun onInterrupt() {
        running = false
    }
}
