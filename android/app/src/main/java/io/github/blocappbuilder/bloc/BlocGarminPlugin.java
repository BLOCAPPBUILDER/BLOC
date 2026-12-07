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
 * Empfangen wird für den ganzen Prozess in GarminEmpfang (auch bei geschlossener App: Ansagen, Töne, Start-Hinweis). docs/GARMIN-PLAN.md, Abschnitt 11.
 *  - status(): { bereit, fehler, weckbar (Garmin Connect weckt BLOC), geraete:[{ name, id, status }] }
 *  - daten({ json }): JSON-Objekt an die BLOC-App auf allen bekannten Garmin-Uhren (Verzeichnis, Workouts, Befehle)
 *  - senden({ text }): Text an die Uhr (Test)
 */
@CapacitorPlugin(name = "BlocGarmin")
public class BlocGarminPlugin extends Plugin {
    /** Kennung der Garmin-App (garmin/manifest.xml) */
    static final String APP_ID = GarminEmpfang.APP_ID;

    private final Handler haupt = new Handler(Looper.getMainLooper());
    private ConnectIQ ciq;
    private boolean bereit = false;
    private String fehler = "";
    private final IQApp app = GarminEmpfang.APP;
    /** Start aus dem Hinweis „Lauf auf der Garmin gestartet“ (MainActivity), bis die Seite bereit ist */
    private static String startWartet = null;
    private static BlocGarminPlugin aktiv = null;

    @Override
    public void load() {
        aktiv = this;
        haupt.post(this::starten);
    }

    /** Den Empfang hat BlocApplication schon beim Prozessstart eingerichtet (GarminEmpfang); hier hängt sich nur die App daran */
    private void starten() {
        GarminEmpfang.starten(getContext());
        ciq = GarminEmpfang.ciq;
        GarminEmpfang.zuhoerer = new GarminEmpfang.Zuhoerer() {
            @Override public void bereit() { bereit = true; fehler = ""; }
            @Override public void geraet(IQDevice dev, String st) {
                JSObject o = new JSObject(); o.put("art", "status"); o.put("name", dev.getFriendlyName()); o.put("status", st);
                notifyListeners("garminNachricht", o);
            }
            @Override public void nachricht(IQDevice dev, Map<?, ?> inhalt, String st) { weiter(dev, inhalt, st); }
        };
        bereit = GarminEmpfang.bereit;
        fehler = GarminEmpfang.fehler;
        startAusHinweis();
    }

    /** Nachricht der Uhr an die Seite (js/26-uhr.js, garminVonUhr) */
    private void weiter(IQDevice dev, Map<?, ?> inhalt, String st) {
        JSObject o = new JSObject();
        o.put("art", "nachricht"); o.put("name", dev != null ? dev.getFriendlyName() : ""); o.put("status", st);
        try { o.put("daten", new JSObject(new JSONObject(inhalt).toString())); } catch (Throwable ignored) { }
        notifyListeners("garminNachricht", o, true);
        if ("hallo".equals(String.valueOf(inhalt.get("art"))) && dev != null)
            antworten(dev, "Handy: " + new SimpleDateFormat("HH:mm:ss", Locale.GERMANY).format(new Date()));
    }

    /** MainActivity: Hinweis angetippt (Intent mit GarminEmpfang.EXTRA_START) */
    static void startAngetippt(android.content.Intent i) {
        String j = i == null ? null : i.getStringExtra(GarminEmpfang.EXTRA_START);
        if (j == null) return;
        i.removeExtra(GarminEmpfang.EXTRA_START);   // nicht noch einmal bei Drehen oder Neustart der Activity
        GarminEmpfang.hinweisWeg();
        startWartet = j;
        if (aktiv != null) aktiv.haupt.post(aktiv::startAusHinweis);
    }

    private void startAusHinweis() {
        String j = startWartet;
        if (j == null) return;
        startWartet = null;
        try {
            JSObject d = new JSObject(); d.put("art", "b"); d.put("b", "start"); d.put("o", new JSObject(j));
            JSObject o = new JSObject(); o.put("art", "nachricht"); o.put("name", ""); o.put("status", "SUCCESS"); o.put("daten", d);
            notifyListeners("garminNachricht", o, true);   // bleibt liegen, bis js/26-uhr.js zuhört
        } catch (Throwable ignored) { }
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
            bereit = GarminEmpfang.bereit; ciq = GarminEmpfang.ciq; if (!GarminEmpfang.fehler.isEmpty()) fehler = GarminEmpfang.fehler;
            r.put("bereit", bereit); r.put("fehler", fehler); r.put("weckbar", GarminEmpfang.binder);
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
                if (!GarminEmpfang.bereit) { call.reject("nicht bereit: " + fehler); return; }
                Object m = wandle(new JSONObject(json));
                for (IQDevice d : ciq.getKnownDevices()) schicke(d, m);
                call.resolve();
            } catch (Throwable t) { call.reject(t.getClass().getSimpleName()); }
        });
    }

    @PluginMethod
    public void oeffnen(PluginCall call) {
        haupt.post(() -> {
            try { if (GarminEmpfang.bereit) for (IQDevice d : ciq.getKnownDevices()) oeffnen(d); call.resolve(); }
            catch (Throwable t) { call.reject(t.getClass().getSimpleName()); }
        });
    }

    @PluginMethod
    public void senden(PluginCall call) {
        String text = call.getString("text", "Hallo von BLOC");
        haupt.post(() -> {
            try {
                if (!GarminEmpfang.bereit) { call.reject("nicht bereit: " + fehler); return; }
                for (IQDevice d : ciq.getKnownDevices()) antworten(d, text);
                call.resolve();
            } catch (Throwable t) { call.reject(t.getClass().getSimpleName()); }
        });
    }

    @Override
    protected void handleOnDestroy() {
        // Den Empfang nicht beenden: er gehört dem Prozess (GarminEmpfang), damit Ansagen und der Start-Hinweis auch ohne offene App kommen
        if (aktiv == this) aktiv = null;
        GarminEmpfang.zuhoerer = null;
    }
}
