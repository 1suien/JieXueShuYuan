package org.apache.cordova;

import android.app.Activity;

import java.util.concurrent.ExecutorService;

/** Compile-time stub for Cordova 6.2.3 (not packaged into the APK). */
public interface CordovaInterface {
    Activity getActivity();

    ExecutorService getThreadPool();
}
