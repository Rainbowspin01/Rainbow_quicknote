package com.rainbow.quicknote;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    private static final long MIN_SPLASH_MS = 1550L;
    private static final long MAX_SPLASH_MS = 2600L;
    private static final long SPLASH_FADE_MS = 300L;

    private int safeTopDp = 0;
    private int safeBottomDp = 0;
    private Insets lastSystemAndCutout = Insets.NONE;
    private Insets lastIme = Insets.NONE;

    private View splashOverlay;
    private boolean splashDismissed = false;
    private long launchTimestampMs = 0L;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        launchTimestampMs = SystemClock.uptimeMillis();

        setupNativeSplashOverlay();

        WebView webView = getBridge().getWebView();
        if (webView == null) {
            return;
        }

        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView loadedWebView) {
                injectSafeAreaCss(loadedWebView);
                scheduleSplashDismiss();
            }
        });

        ViewCompat.setOnApplyWindowInsetsListener(webView, (view, windowInsets) -> {
            lastSystemAndCutout = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            lastIme = windowInsets.getInsets(WindowInsetsCompat.Type.ime());

            applyInsetsToWebView(webView);
            return WindowInsetsCompat.CONSUMED;
        });

        if (webView.getParent() instanceof View) {
            View parent = (View) webView.getParent();
            parent.addOnLayoutChangeListener((v, left, top, right, bottom, oldLeft, oldTop, oldRight, oldBottom) -> {
                if (top != oldTop || bottom != oldBottom) {
                    applyInsetsToWebView(webView);
                }
            });
        }

        ViewCompat.requestApplyInsets(webView);
        webView.post(() -> ViewCompat.requestApplyInsets(webView));
    }

    private void setupNativeSplashOverlay() {
        ViewGroup contentRoot = findViewById(android.R.id.content);
        if (contentRoot == null) {
            return;
        }

        ImageView splashView = new ImageView(this);
        splashView.setImageResource(R.drawable.splash_full);
        splashView.setScaleType(ImageView.ScaleType.FIT_CENTER);
        splashView.setBackgroundColor(Color.parseColor("#FDF6EE"));
        splashView.setClickable(true);
        splashView.setFocusable(true);
        splashView.setLayoutParams(
            new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );

        contentRoot.addView(splashView);
        splashOverlay = splashView;

        // 兜底自动淡出，确保任何场景下都不会卡在启动页
        mainHandler.postDelayed(this::dismissSplashOverlay, MAX_SPLASH_MS);
    }

    private void scheduleSplashDismiss() {
        long elapsed = SystemClock.uptimeMillis() - launchTimestampMs;
        long remaining = Math.max(0L, MIN_SPLASH_MS - elapsed);
        mainHandler.postDelayed(this::dismissSplashOverlay, remaining);
    }

    private void dismissSplashOverlay() {
        if (splashDismissed || splashOverlay == null) {
            return;
        }
        splashDismissed = true;
        final View overlay = splashOverlay;
        overlay
            .animate()
            .alpha(0f)
            .setDuration(SPLASH_FADE_MS)
            .setListener(
                new AnimatorListenerAdapter() {
                    @Override
                    public void onAnimationEnd(Animator animation) {
                        if (overlay.getParent() instanceof ViewGroup) {
                            ((ViewGroup) overlay.getParent()).removeView(overlay);
                        }
                        splashOverlay = null;
                    }
                }
            )
            .start();
    }

    @Override
    public void onDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    private void applyInsetsToWebView(WebView webView) {
        int alreadyInsetTop = 0;
        int alreadyShrunkBottom = 0;

        View parent = webView.getParent() instanceof View ? (View) webView.getParent() : null;
        View decorView = getWindow() != null ? getWindow().getDecorView() : null;

        if (parent != null && decorView != null && parent.getHeight() > 0 && decorView.getHeight() > 0) {
            int[] parentPos = new int[2];
            parent.getLocationInWindow(parentPos);
            alreadyInsetTop = Math.max(0, parentPos[1]);
            alreadyShrunkBottom = Math.max(0, decorView.getHeight() - (parentPos[1] + parent.getHeight()));
        }

        int neededImeBottom = Math.max(0, lastIme.bottom - alreadyShrunkBottom);
        int neededTopPx = Math.max(0, lastSystemAndCutout.top - alreadyInsetTop);
        int neededNavBottomPx =
            lastIme.bottom > 0 ? 0 : Math.max(0, lastSystemAndCutout.bottom - alreadyShrunkBottom);

        ViewGroup.LayoutParams rawParams = webView.getLayoutParams();
        if (rawParams instanceof ViewGroup.MarginLayoutParams) {
            ViewGroup.MarginLayoutParams lp = (ViewGroup.MarginLayoutParams) rawParams;
            if (
                lp.leftMargin != lastSystemAndCutout.left ||
                lp.topMargin != 0 ||
                lp.rightMargin != lastSystemAndCutout.right ||
                lp.bottomMargin != neededImeBottom
            ) {
                lp.leftMargin = lastSystemAndCutout.left;
                lp.topMargin = 0;
                lp.rightMargin = lastSystemAndCutout.right;
                lp.bottomMargin = neededImeBottom;
                webView.setLayoutParams(lp);
            }
        }

        float density = getResources().getDisplayMetrics().density;
        int nextTopDp = density > 0f ? Math.round(neededTopPx / density) : 0;
        int nextBottomDp = density > 0f ? Math.round(neededNavBottomPx / density) : 0;
        if (nextTopDp != safeTopDp || nextBottomDp != safeBottomDp) {
            safeTopDp = nextTopDp;
            safeBottomDp = nextBottomDp;
            injectSafeAreaCss(webView);
        }
    }

    private void injectSafeAreaCss(WebView webView) {
        String js =
            "document.documentElement.style.setProperty('--native-safe-top','" + safeTopDp + "px');" +
            "document.documentElement.style.setProperty('--native-safe-bottom','" + safeBottomDp + "px');";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }
}
