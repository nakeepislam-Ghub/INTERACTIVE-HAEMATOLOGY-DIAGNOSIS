package io.github.nakeepislam.haematology;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** A thin window onto the published book. The book's own service worker keeps the offline copy. */
public class MainActivity extends Activity {
    private static final String HOME = "https://nakeepislam-ghub.github.io/INTERACTIVE-HAEMATOLOGY-DIAGNOSIS/";
    private static final int PICK = 1, SAVE = 2;

    private FrameLayout root;
    private WebView web;
    private View fullView;
    private WebChromeClient.CustomViewCallback fullDone;
    private ValueCallback<Uri[]> picking;
    private String pendingText;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setUserAgentString(s.getUserAgentString() + " HaemApp/1.0");
        web.addJavascriptInterface(new Bridge(), "HaemApp");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!r.isForMainFrame() || inBook(u.toString())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); }
                catch (ActivityNotFoundException e) { toast("No app can open this link"); }
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (!r.isForMainFrame()) return;
                v.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'>"
                    + "<body style='font-family:sans-serif;text-align:center;padding:3em 1.5em'>"
                    + "<h2>Connect to the internet once</h2><p>The first opening downloads the book. After that it opens offline.</p>"
                    + "<p dir=rtl>افتح التطبيق أول مرة وأنت متصل بالإنترنت، وبعدها يعمل بدون إنترنت.</p>"
                    + "<p><a href='" + HOME + "'>Try again · حاول مرة أخرى</a></p>", "text/html", "utf-8", null);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onShowCustomView(View view, CustomViewCallback done) {
                if (fullView != null) { done.onCustomViewHidden(); return; }
                fullView = view;
                fullDone = done;
                view.setBackgroundColor(0xff000000);
                root.addView(view, new FrameLayout.LayoutParams(-1, -1));
                web.setVisibility(View.GONE);
                getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
            }

            @Override
            public void onHideCustomView() { leaveFullScreen(); }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = cb;
                Intent i = p.createIntent();
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(i, PICK); }
                catch (ActivityNotFoundException e) { picking = null; return false; }
                return true;
            }
        });

        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    private static boolean inBook(String url) {
        return url.regionMatches(true, 0, HOME, 0, HOME.length());
    }

    /** Lets the page save a progress backup: Android asks the reader where to put it. */
    private class Bridge {
        @JavascriptInterface
        public void saveFile(final String name, final String text) {
            runOnUiThread(() -> {
                pendingText = text;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("application/json");
                i.putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, SAVE); }
                catch (ActivityNotFoundException e) { toast("Cannot save files on this device"); }
            });
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (code == PICK && picking != null) {
            Uri[] uris = null;
            if (result == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    uris = new Uri[data.getClipData().getItemCount()];
                    for (int k = 0; k < uris.length; k++) uris[k] = data.getClipData().getItemAt(k).getUri();
                } else if (data.getData() != null) {
                    uris = new Uri[]{data.getData()};
                }
            }
            picking.onReceiveValue(uris);
            picking = null;
        } else if (code == SAVE && result == RESULT_OK && data != null && pendingText != null) {
            try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                out.write(pendingText.getBytes(StandardCharsets.UTF_8));
                toast("Saved");
            } catch (Exception e) {
                toast("Could not save the file");
            }
            pendingText = null;
        }
    }

    private void toast(String m) { Toast.makeText(this, m, Toast.LENGTH_SHORT).show(); }

    private void leaveFullScreen() {
        if (fullView == null) return;
        ((ViewGroup) fullView.getParent()).removeView(fullView);
        fullView = null;
        web.setVisibility(View.VISIBLE);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        fullDone.onCustomViewHidden();
    }

    @Override
    public void onBackPressed() {
        if (fullView != null) leaveFullScreen();
        else if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }
}
