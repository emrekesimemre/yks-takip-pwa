package com.mentorapp.dev;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MentorPdfPlugin.class);
        super.onCreate(savedInstanceState);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView view = getBridge().getWebView();
                view.evaluateJavascript(
                    "window.dispatchEvent(new Event('mentor:back', {cancelable:true}))",
                    unhandled -> {
                        if ("false".equals(unhandled) || isFinishing() || isDestroyed()) return;
                        if (view.canGoBack()) view.goBack();
                        else moveTaskToBack(true);
                    }
                );
            }
        });
    }
}
