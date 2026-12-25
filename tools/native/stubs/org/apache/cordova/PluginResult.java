package org.apache.cordova;

import org.json.JSONObject;

/** Compile-time stub for Cordova 6.2.3 (not packaged into the APK). */
public class PluginResult {
    public enum Status {
        OK,
        ERROR
    }

    public PluginResult(Status status, JSONObject message) {
    }

    public PluginResult(Status status, String message) {
    }

    public void setKeepCallback(boolean b) {
    }
}
