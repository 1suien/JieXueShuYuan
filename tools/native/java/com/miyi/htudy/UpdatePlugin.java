package com.miyi.htudy;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import org.apache.cordova.CallbackContext;
import org.apache.cordova.CordovaPlugin;
import org.apache.cordova.PluginResult;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.Closeable;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/**
 * In-app updater for 戒学书院.
 *
 * Actions: checkPermission, openInstallSettings, download, cancelDownload,
 * checkCached, install.  The download callback stays alive and receives
 * {phase:"download", urlIndex, url, downloaded, total, percent} updates; its
 * final result is {path, size, sha256, version}.  install launches the system
 * PackageInstaller (Android 5.0+) and never installs silently.
 */
public class UpdatePlugin extends CordovaPlugin {
    private static final String TAG = "JxUpdate";
    private static final String APK_NAME = "jxsy-update.apk";
    private static final String ACTION_INSTALL_RESULT = "com.miyi.htudy.UPDATE_INSTALL_RESULT";
    private static final int BUFFER_SIZE = 64 * 1024;

    private volatile boolean cancelRequested = false;
    private volatile boolean downloading = false;

    @Override
    public boolean execute(String action, JSONArray args, CallbackContext callbackContext) throws JSONException {
        if ("checkPermission".equals(action)) {
            checkPermission(callbackContext);
            return true;
        }
        if ("openInstallSettings".equals(action)) {
            openInstallSettings(callbackContext);
            return true;
        }
        if ("download".equals(action)) {
            startDownload(args, callbackContext);
            return true;
        }
        if ("cancelDownload".equals(action)) {
            cancelDownload(callbackContext);
            return true;
        }
        if ("checkCached".equals(action)) {
            checkCached(args, callbackContext);
            return true;
        }
        if ("install".equals(action)) {
            startInstall(args, callbackContext);
            return true;
        }
        return false;
    }

    private Activity activity() {
        try {
            return cordova != null ? cordova.getActivity() : null;
        } catch (Throwable t) {
            return null;
        }
    }

    private void sendOk(final CallbackContext cb, final JSONObject obj, final boolean keep) {
        PluginResult res = new PluginResult(PluginResult.Status.OK, obj);
        res.setKeepCallback(keep);
        send(cb, res);
    }

    private void sendError(final CallbackContext cb, final String msg) {
        send(cb, new PluginResult(PluginResult.Status.ERROR, msg));
    }

    private void send(final CallbackContext cb, final PluginResult res) {
        if (cb == null) {
            return;
        }
        Activity act = activity();
        if (act != null) {
            act.runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        cb.sendPluginResult(res);
                    } catch (Throwable t) {
                        Log.w(TAG, "sendPluginResult failed", t);
                    }
                }
            });
        } else {
            try {
                cb.sendPluginResult(res);
            } catch (Throwable t) {
                Log.w(TAG, "sendPluginResult failed", t);
            }
        }
    }

    private void runBackground(Runnable task) {
        try {
            if (cordova != null && cordova.getThreadPool() != null) {
                cordova.getThreadPool().execute(task);
                return;
            }
        } catch (Throwable ignored) {
            // fall through to a plain thread
        }
        new Thread(task, "jx-update").start();
    }

    private static JSONObject opts(JSONArray args) {
        if (args == null || args.length() == 0) {
            return null;
        }
        return args.optJSONObject(0);
    }

    private void checkPermission(CallbackContext cb) {
        JSONObject out = new JSONObject();
        int sdk = Build.VERSION.SDK_INT;
        boolean granted = sdk < 26;
        try {
            Activity act = activity();
            if (sdk >= 26) {
                granted = act != null && act.getPackageManager().canRequestPackageInstalls();
            }
            out.put("granted", granted);
            out.put("sdk", sdk);
        } catch (Throwable t) {
            try {
                out.put("granted", false);
                out.put("sdk", sdk);
                out.put("error", String.valueOf(t.getMessage()));
            } catch (Throwable ignored) {
                // nothing else we can report
            }
        }
        sendOk(cb, out, false);
    }

    private void openInstallSettings(CallbackContext cb) {
        Activity act = activity();
        if (act == null) {
            sendError(cb, "当前环境无法打开系统设置");
            return;
        }
        if (Build.VERSION.SDK_INT >= 26) {
            try {
                Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + act.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                act.startActivity(intent);
            } catch (Throwable t) {
                sendError(cb, "无法打开系统设置：" + t.getMessage());
                return;
            }
        }
        JSONObject out = new JSONObject();
        try {
            out.put("opened", Build.VERSION.SDK_INT >= 26);
        } catch (Throwable ignored) {
            // ignore
        }
        sendOk(cb, out, false);
    }

    private void startDownload(JSONArray args, final CallbackContext cb) {
        final JSONObject o = opts(args);
        if (o == null) {
            sendError(cb, "缺少下载参数");
            return;
        }
        final JSONArray urls = o.optJSONArray("urls");
        if (urls == null || urls.length() == 0) {
            sendError(cb, "缺少下载地址");
            return;
        }
        if (downloading) {
            sendError(cb, "downloading");
            return;
        }
        final long size = o.optLong("size", 0L);
        final String sha = o.optString("sha256", "");
        final String version = o.optString("version", "");
        final Activity act = activity();
        if (act == null) {
            sendError(cb, "当前环境无法下载");
            return;
        }
        cancelRequested = false;
        downloading = true;
        runBackground(new Runnable() {
            public void run() {
                doDownload(act, urls, size, sha, version, cb);
            }
        });
    }

    private void doDownload(Activity act, JSONArray urls, long size, String sha, String version, CallbackContext cb) {
        File cache;
        try {
            cache = new File(act.getCacheDir(), APK_NAME);
        } catch (Throwable t) {
            downloading = false;
            sendError(cb, "无法创建下载目录");
            return;
        }
        try {
            if (cache.exists()) {
                cache.delete();
            }
        } catch (Throwable ignored) {
            // ignore
        }
        for (int i = 0; i < urls.length(); i++) {
            if (cancelRequested) {
                downloading = false;
                sendError(cb, "cancelled");
                return;
            }
            String url = urls.optString(i, "");
            if (url == null || url.length() == 0) {
                continue;
            }
            try {
                try {
                    JSONObject start = new JSONObject();
                    start.put("phase", "download");
                    start.put("urlIndex", i);
                    start.put("url", url);
                    start.put("downloaded", 0);
                    start.put("total", size > 0 ? size : 0);
                    start.put("percent", 0);
                    sendOk(cb, start, true);
                } catch (Throwable ignored) {
                    // progress is best-effort
                }
                downloadOne(url, cache, size, i, cb);
                if (cancelRequested) {
                    throw new Exception("cancelled");
                }
                long len = cache.length();
                if (size > 0 && len != size) {
                    throw new Exception("size mismatch: " + len + " != " + size);
                }
                String got = sha256(cache);
                if (sha != null && sha.length() > 0 && !got.equalsIgnoreCase(sha)) {
                    throw new Exception("sha256 mismatch");
                }
                JSONObject done = new JSONObject();
                done.put("path", cache.getAbsolutePath());
                done.put("size", len);
                done.put("sha256", got);
                done.put("version", version);
                downloading = false;
                sendOk(cb, done, false);
                return;
            } catch (Throwable t) {
                Log.w(TAG, "download attempt " + i + " failed", t);
                try {
                    cache.delete();
                } catch (Throwable ignored) {
                    // ignore
                }
                if (cancelRequested || "cancelled".equals(String.valueOf(t.getMessage()))) {
                    downloading = false;
                    sendError(cb, "cancelled");
                    return;
                }
            }
        }
        downloading = false;
        sendError(cb, cancelRequested ? "cancelled" : "下载失败，请检查网络或改用浏览器下载");
    }

    private void downloadOne(String urlStr, File cache, long expected, int index, CallbackContext cb) throws Exception {
        HttpURLConnection conn = null;
        InputStream in = null;
        FileOutputStream out = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setConnectTimeout(20000);
            conn.setReadTimeout(45000);
            conn.setInstanceFollowRedirects(true);
            conn.setRequestProperty("User-Agent", "JieXueShuYuan/1.6 (Android)");
            conn.setRequestProperty("Accept", "*/*");
            int code = conn.getResponseCode();
            if (code < 200 || code >= 300) {
                throw new Exception("HTTP " + code);
            }
            long total = expected > 0 ? expected : (long) conn.getContentLength();
            in = conn.getInputStream();
            out = new FileOutputStream(cache);
            byte[] buf = new byte[BUFFER_SIZE];
            long got = 0;
            long lastReport = 0;
            int n;
            while ((n = in.read(buf)) > 0) {
                if (cancelRequested) {
                    throw new Exception("cancelled");
                }
                out.write(buf, 0, n);
                got += n;
                long now = System.currentTimeMillis();
                if (now - lastReport >= 220 || (total > 0 && got >= total)) {
                    lastReport = now;
                    sendProgress(cb, index, urlStr, got, total > 0 ? total : got);
                }
            }
            out.flush();
            sendProgress(cb, index, urlStr, got, total > 0 ? total : got);
        } finally {
            closeQuietly(in);
            closeQuietly(out);
            if (conn != null) {
                conn.disconnect();
            }
        }
    }

    private void sendProgress(CallbackContext cb, int index, String url, long got, long total) {
        try {
            JSONObject p = new JSONObject();
            p.put("phase", "download");
            p.put("urlIndex", index);
            p.put("url", url);
            p.put("downloaded", got);
            p.put("total", total);
            p.put("percent", total > 0 ? Math.min(100L, Math.round(got * 100.0 / total)) : 0);
            sendOk(cb, p, true);
        } catch (Throwable ignored) {
            // progress is best-effort
        }
    }

    private void cancelDownload(CallbackContext cb) {
        cancelRequested = true;
        JSONObject out = new JSONObject();
        try {
            out.put("cancelling", downloading);
            out.put("cancelled", true);
        } catch (Throwable ignored) {
            // ignore
        }
        sendOk(cb, out, false);
    }

    private void checkCached(JSONArray args, final CallbackContext cb) {
        final JSONObject o = opts(args);
        final long size = o != null ? o.optLong("size", 0L) : 0L;
        final String sha = o != null ? o.optString("sha256", "") : "";
        final Activity act = activity();
        if (act == null) {
            sendError(cb, "当前环境无法读取安装包");
            return;
        }
        runBackground(new Runnable() {
            public void run() {
                try {
                    File cache = new File(act.getCacheDir(), APK_NAME);
                    JSONObject out = new JSONObject();
                    if (!cache.isFile()) {
                        out.put("ok", false);
                        out.put("reason", "missing");
                        sendOk(cb, out, false);
                        return;
                    }
                    long len = cache.length();
                    if (size > 0 && len != size) {
                        out.put("ok", false);
                        out.put("reason", "size");
                        sendOk(cb, out, false);
                        return;
                    }
                    String got = sha256(cache);
                    if (sha != null && sha.length() > 0 && !got.equalsIgnoreCase(sha)) {
                        out.put("ok", false);
                        out.put("reason", "sha256");
                        sendOk(cb, out, false);
                        return;
                    }
                    out.put("ok", true);
                    out.put("path", cache.getAbsolutePath());
                    out.put("size", len);
                    out.put("sha256", got);
                    sendOk(cb, out, false);
                } catch (Throwable t) {
                    sendError(cb, "校验安装包失败");
                }
            }
        });
    }

    private void startInstall(JSONArray args, final CallbackContext cb) {
        final JSONObject o = opts(args);
        final Activity act = activity();
        if (act == null) {
            sendError(cb, "当前环境无法安装");
            return;
        }
        final String pathArg = o != null ? o.optString("path", "") : "";
        runBackground(new Runnable() {
            public void run() {
                try {
                    File file = pathArg != null && pathArg.length() > 0
                            ? new File(pathArg) : new File(act.getCacheDir(), APK_NAME);
                    if (!file.isFile()) {
                        sendError(cb, "安装包不存在，请重新下载");
                        return;
                    }
                    if (Build.VERSION.SDK_INT >= 26) {
                        boolean can = act.getPackageManager().canRequestPackageInstalls();
                        if (!can) {
                            JSONObject out = new JSONObject();
                            out.put("needPermission", true);
                            sendOk(cb, out, false);
                            return;
                        }
                    }
                    if (Build.VERSION.SDK_INT >= 21) {
                        installViaPackageInstaller(act, file);
                        JSONObject out = new JSONObject();
                        out.put("started", true);
                        out.put("path", file.getAbsolutePath());
                        sendOk(cb, out, false);
                    } else {
                        final Intent intent = new Intent(Intent.ACTION_VIEW);
                        intent.setDataAndType(Uri.fromFile(file), "application/vnd.android.package-archive");
                        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        act.runOnUiThread(new Runnable() {
                            public void run() {
                                try {
                                    act.startActivity(intent);
                                    JSONObject out = new JSONObject();
                                    out.put("started", true);
                                    sendOk(cb, out, false);
                                } catch (Throwable t) {
                                    sendError(cb, "无法打开安装器：" + t.getMessage());
                                }
                            }
                        });
                    }
                } catch (Throwable t) {
                    sendError(cb, "无法调起系统安装器：" + t.getMessage());
                }
            }
        });
    }

    private void installViaPackageInstaller(Activity act, File apkFile) throws Exception {
        PackageInstaller installer = act.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(
                PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setSize(apkFile.length());
        int sessionId = installer.createSession(params);
        PackageInstaller.Session session = null;
        InputStream in = null;
        OutputStream out = null;
        try {
            session = installer.openSession(sessionId);
            in = new FileInputStream(apkFile);
            out = session.openWrite("base.apk", 0, apkFile.length());
            byte[] buf = new byte[BUFFER_SIZE];
            int n;
            while ((n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
            }
            out.flush();
            try {
                session.fsync(out);
            } catch (Throwable ignored) {
                // fsync is an optimisation; stream close still flushes
            }
            closeQuietly(out);
            out = null;
            closeQuietly(in);
            in = null;

            Intent result = new Intent(ACTION_INSTALL_RESULT);
            result.setPackage(act.getPackageName());
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 31) {
                flags |= 0x02000000; // PendingIntent.FLAG_MUTABLE (API 31+)
            }
            PendingIntent pending = PendingIntent.getBroadcast(act, sessionId, result, flags);
            session.commit(pending.getIntentSender());
            session = null;
        } catch (Throwable t) {
            try {
                if (session != null) {
                    session.close();
                }
            } catch (Throwable ignored) {
                // ignore
            }
            try {
                installer.abandonSession(sessionId);
            } catch (Throwable ignored) {
                // ignore
            }
            throw new Exception(String.valueOf(t.getMessage()));
        } finally {
            closeQuietly(in);
            closeQuietly(out);
        }
    }

    private static String sha256(File file) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        InputStream in = new FileInputStream(file);
        try {
            byte[] buf = new byte[BUFFER_SIZE];
            int n;
            while ((n = in.read(buf)) > 0) {
                md.update(buf, 0, n);
            }
        } finally {
            closeQuietly(in);
        }
        byte[] d = md.digest();
        StringBuilder sb = new StringBuilder(d.length * 2);
        for (int i = 0; i < d.length; i++) {
            sb.append(Character.forDigit((d[i] >> 4) & 0xF, 16));
            sb.append(Character.forDigit(d[i] & 0xF, 16));
        }
        return sb.toString();
    }

    private static void closeQuietly(Closeable c) {
        if (c != null) {
            try {
                c.close();
            } catch (Throwable ignored) {
                // ignore
            }
        }
    }
}
