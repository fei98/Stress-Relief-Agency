package cn.relief.agency;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Runs the bundled game on a fixed HTTPS origin with no remote document loads. */
public final class MainActivity extends Activity {
    private FrameLayout root;
    private WebView game;
    private GameBridge bridge;
    private DocumentPicker documents;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(23, 62, 56));
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets space = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(space.left, space.top, space.right, space.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::navigateBack);
        }
        documents = new DocumentPicker(this);
        loadGame();
    }

    private void loadGame() {
        root.removeAllViews();
        try {
            game = new WebView(this);
            game.setBackgroundColor(Color.TRANSPARENT);
            WebSettings settings = game.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setAllowContentAccess(false);
            settings.setAllowFileAccess(false);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            settings.setJavaScriptCanOpenWindowsAutomatically(false);
            settings.setSupportMultipleWindows(false);
            settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
            game.setWebViewClient(new LocalClient());
            root.addView(game);
            game.loadUrl(GameBridge.ENTRY);
        } catch (RuntimeException e) {
            showFailure();
        }
    }

    private void closeBridge() {
        if (bridge == null) return;
        bridge.close();
        bridge = null;
    }

    private void removeGame() {
        closeBridge();
        WebView previous = game;
        game = null;
        if (previous != null) {
            root.removeView(previous);
            previous.destroy();
        }
    }

    private void showFailure() {
        if (isFinishing() || isDestroyed()) return;
        removeGame();
        root.removeAllViews();
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        int padding = (int) (getResources().getDisplayMetrics().density * 30);
        panel.setPadding(padding, padding, padding, padding);
        TextView label = new TextView(this);
        label.setGravity(Gravity.CENTER);
        label.setTextColor(Color.WHITE);
        label.setTextSize(17);
        label.setText(R.string.load_error);
        Button retry = new Button(this);
        retry.setText(R.string.retry);
        retry.setOnClickListener(v -> loadGame());
        panel.addView(label);
        panel.addView(retry);
        root.addView(panel);
    }

    private static WebResourceResponse rejected() {
        return new WebResourceResponse("text/plain", "utf-8", 403, "Forbidden", null,
                new ByteArrayInputStream(new byte[0]));
    }

    private final class LocalClient extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            String url = request.getUrl().toString();
            if (!request.isForMainFrame() && ("about:srcdoc".equals(url)
                    || "about:blank".equals(url) || "data".equals(request.getUrl().getScheme()))) {
                return null;
            }
            if (!request.isForMainFrame() || !GameBridge.ENTRY.equals(url) || !"GET".equals(request.getMethod())) {
                return rejected();
            }
            Map<String,String> headers = new HashMap<>();
            headers.put("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; "
                    + "style-src 'unsafe-inline'; img-src data: blob:; frame-src 'self' about:; "
                    + "base-uri 'none'; form-action 'none'; object-src 'none'");
            headers.put("Cache-Control", "no-store");
            headers.put("X-Content-Type-Options", "nosniff");
            try {
                return new WebResourceResponse("text/html", "utf-8", 200, "OK", headers,
                        getAssets().open("index.html"));
            } catch (IOException e) {
                return rejected();
            }
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            String url = request.getUrl().toString();
            if (!request.isForMainFrame()) return !("about:srcdoc".equals(url) || "about:blank".equals(url));
            if (view == game && request.hasGesture() && GameBridge.ENTRY.equals(view.getUrl())
                    && ("https://developer.taptap.cn/docs/sdk/start/agreement/".equals(url)
                        || "https://www.taptap.cn/doc/children-privacy/".equals(url))) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()).addCategory(Intent.CATEGORY_BROWSABLE));
                } catch (ActivityNotFoundException | SecurityException e) {
                    android.widget.Toast.makeText(MainActivity.this, "请安装可打开文档的浏览器", android.widget.Toast.LENGTH_SHORT).show();
                }
            }
            return true;
        }

        @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            if (game == view) closeBridge();
        }

        @Override public void onPageFinished(WebView view, String url) {
            if (game != view || !GameBridge.ENTRY.equals(url) || !url.equals(view.getUrl()) || bridge != null) return;
            view.evaluateJavascript("!!document.querySelector('#orders .job')", result -> {
                if (game != view || !GameBridge.ENTRY.equals(view.getUrl()) || bridge != null) return;
                if (!"true".equals(result)) {
                    showFailure();
                    return;
                }
                try {
                    bridge = new GameBridge(MainActivity.this, view, documents);
                } catch (RuntimeException e) {
                    showFailure();
                }
            });
        }

        @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (game == view && request.isForMainFrame()) showFailure();
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (game == view) showFailure();
            return true;
        }
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        documents.onResult(requestCode, resultCode, data);
    }

    private void navigateBack() {
        WebView active = game;
        if (active == null || !GameBridge.ENTRY.equals(active.getUrl())) {
            finish();
            return;
        }
        active.evaluateJavascript("!!(window.sraBack && window.sraBack())", handled -> {
            if (game == active && !"true".equals(handled)) finish();
        });
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { navigateBack(); }

    @Override protected void onPause() {
        if (game != null) game.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
    }

    @Override protected void onDestroy() {
        if (documents != null) documents.destroy();
        removeGame();
        super.onDestroy();
    }
}
