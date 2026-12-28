package io.github.blocappbuilder.bloc;

import android.app.Activity;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.view.Window;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Status- und Navigationsleiste in der Farbe der gerade gezeigten Seite. Sonst richten sie sich nach dem Design des Handys:
 * weiße Balken um eine dunkle App, wenn das Handy hell und BLOC dunkel eingestellt ist (Kevin 28.12.).
 *  - leisten({ farbe:"#rrggbb", dunkel }): dunkel = helle Symbole
 */
@CapacitorPlugin(name = "BlocFenster")
public class BlocFensterPlugin extends Plugin {
    private Integer farbe = null;
    private boolean dunkel = false;

    @PluginMethod
    public void leisten(PluginCall call) {
        try {
            farbe = Color.parseColor(call.getString("farbe", ""));
            dunkel = Boolean.TRUE.equals(call.getBoolean("dunkel", false));
        } catch (Exception e) { call.reject("Farbe unbekannt"); return; }
        getBridge().executeOnMainThread(() -> { setzen(); call.resolve(); });
    }

    /** Beim Drehen setzt Capacitor die Leisten auf das Design des Handys zurück: danach wieder unsere Farbe */
    @Override
    protected void handleOnConfigurationChanged(Configuration c) {
        super.handleOnConfigurationChanged(c);
        if (getBridge().getWebView() != null) getBridge().getWebView().post(this::setzen);
    }

    @SuppressWarnings("deprecation")
    private void setzen() {
        Activity a = getActivity();
        if (a == null || farbe == null) return;
        Window w = a.getWindow();
        w.getDecorView().setBackgroundColor(farbe);   // ab Android 15 sind die Leisten durchsichtig: dahinter liegt das Fenster
        if (Build.VERSION.SDK_INT < 35) {
            w.setStatusBarColor(farbe);
            if (Build.VERSION.SDK_INT >= 26 || dunkel) w.setNavigationBarColor(farbe);   // davor gibt es dort keine dunklen Symbole
        }
        WindowInsetsControllerCompat k = WindowCompat.getInsetsController(w, w.getDecorView());
        k.setAppearanceLightStatusBars(!dunkel);
        k.setAppearanceLightNavigationBars(!dunkel);
    }
}
