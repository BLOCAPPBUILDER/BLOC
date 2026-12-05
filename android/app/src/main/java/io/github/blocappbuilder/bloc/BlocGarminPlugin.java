package io.github.blocappbuilder.bloc;

import android.os.Handler;
import android.os.Looper;

import com.garmin.android.connectiq.ConnectIQ;
import com.garmin.android.connectiq.IQApp;
import com.garmin.android.connectiq.IQDevice;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Verbindung zur BLOC-App auf Garmin-Uhren (Connect IQ) über die Garmin-Connect-App auf dem Handy (Bluetooth), ohne BLOC-Konto und ohne Server.
 * Machbarkeitstest (2026-12-05): Nachrichten der Uhr kommen als Ereignis „garminNachricht“ an die App, das Handy antwortet sofort mit Uhrzeit.
 * Später derselbe Vertrag wie bei Wear (docs/GARMIN-PLAN.md, Abschnitt 11), nur über diesen Weg.
 *  - status(): { bereit, fehler, geraete:[{ name, id, status }] }
 *  - senden({ text }): an die BLOC-App auf allen verbundenen Garmin-Uhren
 */
@CapacitorPlugin(name = "BlocGarmin")
public class BlocGarminPlugin extends Plugin {
    /** Kennung der Garmin-App (garmin/manifest.xml) */
    static final String APP_ID = "a6c986d7a90e4f54a827bdfd858ee7fc";

    private final Handler haupt = new Handler(Looper.getMainLooper());
    private ConnectIQ ciq;
    private boolean bereit = false;
    private String fehler = "";
    private final IQApp app = new IQApp(APP_ID);

    @Override
    public void load() {
        haupt.post(this::starten);
    }

    private void starten() {
        try {
            ciq = ConnectIQ.getInstance(getContext(), ConnectIQ.IQConnectType.WIRELESS);
            ciq.initialize(getContext(), false, new ConnectIQ.ConnectIQListener() {
                @Override public void onSdkReady() { bereit = true; fehler = ""; anmelden(); }
                @Override public void onInitializeError(ConnectIQ.IQSdkErrorStatus s) { bereit = false; fehler = String.valueOf(s); }   // z. B. Garmin Connect fehlt
                @Override public void onSdkShutDown() { bereit = false; }
            });
        } catch (Throwable t) { fehler = t.getClass().getSimpleName(); }
    }

    /** Für jede bekannte Garmin-Uhr: Nachrichten der BLOC-App empfangen */
    private void anmelden() {
        try {
            List<IQDevice> l = ciq.getKnownDevices();
            if (l == null) return;
            for (IQDevice d : l) {
                ciq.registerForDeviceEvents(d, (dev, st) -> {
                    JSObject o = new JSObject(); o.put("art", "status"); o.put("name", dev.getFriendlyName()); o.put("status", String.valueOf(st));
                    notifyListeners("garminNachricht", o);
                });
                ciq.registerForAppEvents(d, app, (dev, a, nachricht, st) -> {
                    Object inhalt = nachricht == null || nachricht.isEmpty() ? null : nachricht.get(0);
                    if (inhalt instanceof Map && "sag".equals(String.valueOf(((Map<?, ?>) inhalt).get("art")))) {   // Ansage: die Uhr kann nicht sprechen, das Handy spricht
                        Sprecher.sag(getContext(), String.valueOf(((Map<?, ?>) inhalt).get("text")), true, false, null);
                    }
                    JSObject o = new JSObject();
                    o.put("art", "nachricht"); o.put("name", dev.getFriendlyName()); o.put("status", String.valueOf(st));
                    o.put("text", nachricht == null || nachricht.isEmpty() ? "" : String.valueOf(nachricht.get(0)));
                    notifyListeners("garminNachricht", o);
                    antworten(dev, "Handy hat es: " + new SimpleDateFormat("HH:mm:ss", Locale.GERMANY).format(new Date()));
                });
                if (!oeffnenProbiert) oeffnen(d);
            }
        } catch (Throwable t) { fehler = t.getClass().getSimpleName(); }
    }

    /** Machbarkeitstest: einmal je Start der Handy-App BLOC auf der Uhr öffnen (die Uhr fragt nach). Später nur beim Trainingsstart. */
    private static boolean oeffnenProbiert = false;
    private void oeffnen(IQDevice d) {
        oeffnenProbiert = true;
        try {
            ciq.openApplication(d, app, (dev, a, st) -> {
                JSObject o = new JSObject(); o.put("art", "oeffnen"); o.put("name", dev.getFriendlyName()); o.put("status", String.valueOf(st));
                notifyListeners("garminNachricht", o, true);
            });
        } catch (Throwable t) { fehler = t.getClass().getSimpleName(); }
    }

    private void antworten(IQDevice dev, String text) {
        try {
            Map<String, Object> m = new HashMap<>();
            m.put("text", text);
            ciq.sendMessage(dev, app, m, (d, a, st) -> {
                JSObject o = new JSObject(); o.put("art", "gesendet"); o.put("name", d.getFriendlyName()); o.put("status", String.valueOf(st));
                notifyListeners("garminNachricht", o);
            });
        } catch (Throwable t) { fehler = t.getClass().getSimpleName(); }
    }

    @PluginMethod
    public void status(PluginCall call) {
        haupt.post(() -> {
            JSObject r = new JSObject();
            r.put("bereit", bereit); r.put("fehler", fehler);
            JSArray g = new JSArray();
            try {
                if (bereit) for (IQDevice d : ciq.getKnownDevices()) {
                    JSObject o = new JSObject(); o.put("name", d.getFriendlyName()); o.put("id", String.valueOf(d.getDeviceIdentifier()));
                    try { o.put("status", String.valueOf(ciq.getDeviceStatus(d))); } catch (Throwable t) { o.put("status", "?"); }
                    g.put(o);
                }
            } catch (Throwable t) { r.put("fehler", t.getClass().getSimpleName()); }
            r.put("geraete", g);
            call.resolve(r);
        });
    }

    @PluginMethod
    public void senden(PluginCall call) {
        String text = call.getString("text", "Hallo von BLOC");
        haupt.post(() -> {
            try {
                if (!bereit) { call.reject("nicht bereit: " + fehler); return; }
                for (IQDevice d : ciq.getKnownDevices()) antworten(d, text);
                call.resolve();
            } catch (Throwable t) { call.reject(t.getClass().getSimpleName()); }
        });
    }

    @Override
    protected void handleOnDestroy() {
        try { if (ciq != null) ciq.shutdown(getContext()); } catch (Throwable ignored) { }
    }
}
