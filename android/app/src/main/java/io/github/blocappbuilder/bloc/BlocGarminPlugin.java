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

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Verbindung zur BLOC-App auf Garmin-Uhren (Connect IQ) über die Garmin-Connect-App auf dem Handy (Bluetooth), ohne BLOC-Konto und ohne Server.
 * Nachrichten der Uhr kommen als Ereignis „garminNachricht“ { art:"nachricht", daten:{…} } an die App (js/26-uhr.js, garminVonUhr);
 * { art:"sag", text } spricht das Handy sofort (die Garmin kann nicht sprechen). docs/GARMIN-PLAN.md, Abschnitt 11.
 *  - status(): { bereit, fehler, geraete:[{ name, id, status }] }
 *  - daten({ json }): JSON-Objekt an die BLOC-App auf allen bekannten Garmin-Uhren (Verzeichnis, Workouts, Befehle)
 *  - senden({ text }): Text an die Uhr (Test)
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
                    if (inhalt instanceof Map && "ton".equals(String.valueOf(((Map<?, ?>) inhalt).get("art")))) {   // Ton „Smartphone“: das Handy spielt die Timer-Klänge (über Box/Kopfhörer)
                        UhrTonService.garmin(getContext(), String.valueOf(((Map<?, ?>) inhalt).get("t")));
                        return;
                    }
                    JSObject o = new JSObject();
                    o.put("art", "nachricht"); o.put("name", dev.getFriendlyName()); o.put("status", String.valueOf(st));
                    try { if (inhalt instanceof Map) o.put("daten", new JSObject(new JSONObject((Map<?, ?>) inhalt).toString())); } catch (Throwable ignored) { }
                    notifyListeners("garminNachricht", o, true);
                    if (inhalt instanceof Map && "hallo".equals(String.valueOf(((Map<?, ?>) inhalt).get("art"))))
                        antworten(dev, "Handy: " + new SimpleDateFormat("HH:mm:ss", Locale.GERMANY).format(new Date()));
                });
            }
        } catch (Throwable t) { fehler = t.getClass().getSimpleName(); }
    }

    /** BLOC auf der Uhr öffnen (die Uhr fragt nach); für den Trainingsstart auf dem Handy */
    private void oeffnen(IQDevice d) {
        try {
            ciq.openApplication(d, app, (dev, a, st) -> {
                JSObject o = new JSObject(); o.put("art", "oeffnen"); o.put("name", dev.getFriendlyName()); o.put("status", String.valueOf(st));
                notifyListeners("garminNachricht", o);
            });
        } catch (Throwable t) { fehler = t.getClass().getSimpleName(); }
    }

    /** JSON in Map/List/String/Zahl/Boolean umwandeln: so versteht es Connect IQ (Monkey C hat keinen JSON-Leser) */
    static Object wandle(Object v) throws Exception {
        if (v instanceof JSONObject) {
            JSONObject j = (JSONObject) v; Map<String, Object> m = new HashMap<>();
            for (java.util.Iterator<String> it = j.keys(); it.hasNext(); ) { String k = it.next(); m.put(k, wandle(j.get(k))); }
            return m;
        }
        if (v instanceof JSONArray) {
            JSONArray a = (JSONArray) v; List<Object> l = new ArrayList<>();
            for (int i = 0; i < a.length(); i++) l.add(wandle(a.get(i)));
            return l;
        }
        if (v == JSONObject.NULL) return null;
        if (v instanceof Long && (Long) v <= Integer.MAX_VALUE && (Long) v >= Integer.MIN_VALUE) return ((Long) v).intValue();
        if (v instanceof Double) return ((Double) v).floatValue();
        return v;
    }

    private void schicke(IQDevice dev, Object nachricht) {
        try {
            ciq.sendMessage(dev, app, nachricht, (d, a, st) -> {
                if (st != ConnectIQ.IQMessageStatus.SUCCESS) { JSObject o = new JSObject(); o.put("art", "fehler"); o.put("status", String.valueOf(st)); notifyListeners("garminNachricht", o); }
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
    public void daten(PluginCall call) {
        String json = call.getString("json", "");
        haupt.post(() -> {
            try {
                if (!bereit) { call.reject("nicht bereit: " + fehler); return; }
                Object m = wandle(new JSONObject(json));
                for (IQDevice d : ciq.getKnownDevices()) schicke(d, m);
                call.resolve();
            } catch (Throwable t) { call.reject(t.getClass().getSimpleName()); }
        });
    }

    @PluginMethod
    public void oeffnen(PluginCall call) {
        haupt.post(() -> {
            try { if (bereit) for (IQDevice d : ciq.getKnownDevices()) oeffnen(d); call.resolve(); }
            catch (Throwable t) { call.reject(t.getClass().getSimpleName()); }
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
