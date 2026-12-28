package au.zombified.lookout;

import android.app.Activity;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.webkit.CookieManager;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

// Lookout for Android TV: a full-screen WebView showing the Lookout TV screens (<server>/tv).
// The camera passwords never reach this app. It only holds the address of your Lookout server;
// the Lookout page password is typed once on the sign-in screen and kept as a cookie.
public class MainActivity extends Activity {
    private static final String DEFAULT_URL = "http://10.0.0.138:8585";
    private static final int TOMATO = 0xFFD9512C;
    private static final int CREAM = 0xFFFFF3E6;
    private static final int GROUND = 0xFF0D0C0B;
    private static final int CHARCOAL = 0xFF2B2A27;

    private SharedPreferences prefs;
    private FrameLayout root;
    private WebView web;
    private String serverUrl;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("lookout", MODE_PRIVATE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        root = new FrameLayout(this);
        root.setBackgroundColor(GROUND);
        setContentView(root);
        serverUrl = prefs.getString("url", null);
        if (serverUrl == null) showSetup(DEFAULT_URL);
        else showWeb();
    }

    private static String normalise(String raw) {
        String s = raw.trim();
        if (s.isEmpty()) return null;
        if (!s.startsWith("http://") && !s.startsWith("https://")) s = "http://" + s;
        while (s.endsWith("/")) s = s.substring(0, s.length() - 1);
        return s;
    }

    private void closeWeb() {
        if (web != null) {
            root.removeView(web);
            web.destroy();
            web = null;
        }
    }

    private void showSetup(String prefill) {
        closeWeb();
        root.removeAllViews();
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setPadding(120, 40, 120, 40);

        TextView title = new TextView(this);
        title.setText("LOOKOUT");
        title.setTextColor(CREAM);
        title.setBackgroundColor(TOMATO);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextSize(48);
        title.setPadding(48, 24, 48, 24);
        title.setGravity(Gravity.CENTER);
        box.addView(title, new LinearLayout.LayoutParams(900, LinearLayout.LayoutParams.WRAP_CONTENT));

        TextView hint = new TextView(this);
        hint.setText("Address of your Lookout server (no port forwarding, home network only)");
        hint.setTextColor(0xFFBDB6A6);
        hint.setTextSize(20);
        hint.setPadding(0, 32, 0, 12);
        box.addView(hint, new LinearLayout.LayoutParams(900, LinearLayout.LayoutParams.WRAP_CONTENT));

        final EditText input = new EditText(this);
        input.setText(prefill);
        input.setSingleLine(true);
        input.setTextColor(CREAM);
        input.setBackgroundColor(CHARCOAL);
        input.setTextSize(28);
        input.setPadding(32, 24, 32, 24);
        input.setImeOptions(EditorInfo.IME_ACTION_DONE);
        box.addView(input, new LinearLayout.LayoutParams(900, LinearLayout.LayoutParams.WRAP_CONTENT));

        Button save = new Button(this);
        save.setText("Save and open");
        save.setTextColor(0xFF1B0D08);
        save.setBackgroundColor(CREAM);
        save.setTextSize(26);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(900, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = 12;
        box.addView(save, lp);

        final Runnable commit = new Runnable() {
            @Override
            public void run() {
                String u = normalise(input.getText().toString());
                if (u == null) return;
                serverUrl = u;
                prefs.edit().putString("url", u).apply();
                showWeb();
            }
        };
        save.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                commit.run();
            }
        });
        input.setOnEditorActionListener(new TextView.OnEditorActionListener() {
            @Override
            public boolean onEditorAction(TextView v, int actionId, KeyEvent event) {
                commit.run();
                return true;
            }
        });

        root.addView(box, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        input.requestFocus();
    }

    private void showWeb() {
        closeWeb();
        root.removeAllViews();
        web = new WebView(this);
        web.setBackgroundColor(GROUND);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " LookoutTV/1");
        WebView.setWebContentsDebuggingEnabled(true);
        CookieManager.getInstance().setAcceptCookie(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showOffline(view);
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        web.loadUrl(serverUrl + "/tv");
        web.requestFocus();
    }

    private void showOffline(WebView view) {
        String target = (serverUrl + "/tv").replace("\\", "\\\\").replace("'", "\\'");
        String html = "<html><body style=\"margin:0;background:#0d0c0b;color:#fff3e6;font-family:sans-serif;text-transform:uppercase\">"
                + "<div style=\"margin:40px;padding:48px;background:#d9512c;font-size:56px;font-weight:800\">Lookout</div>"
                + "<div style=\"margin:0 40px;padding:32px 48px;background:#2b2a27;font-size:30px\">Can't reach " + serverUrl.replace("<", "") + "<br>Trying again every 5 seconds. Press Menu to change the server address.</div>"
                + "<script>setTimeout(function(){location.href='" + target + "'},5000)</script></body></html>";
        view.loadDataWithBaseURL(serverUrl + "/", html, "text/html", "utf-8", null);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_MENU || keyCode == KeyEvent.KEYCODE_SETTINGS) {
            showSetup(serverUrl == null ? DEFAULT_URL : serverUrl);
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public void onBackPressed() {
        if (web == null) {
            finish();
            return;
        }
        web.evaluateJavascript("(function(){return window.__tvBack?window.__tvBack():false})()", new android.webkit.ValueCallback<String>() {
            @Override
            public void onReceiveValue(String value) {
                if (!"true".equals(value)) finish();
            }
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        closeWeb();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }
}
