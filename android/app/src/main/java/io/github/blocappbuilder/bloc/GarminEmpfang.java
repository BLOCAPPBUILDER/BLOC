package io.github.blocappbuilder.bloc;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import com.garmin.android.connectiq.ConnectIQ;
import com.garmin.android.connectiq.IQApp;
import com.garmin.android.connectiq.IQDevice;

import org.json.JSONObject;

import java.util.List;
import java.util.Map;

/**
 * Empfang der Garmin-Nachrichten für den ganzen App-Prozess, auch wenn BLOC auf dem Handy geschlossen ist.
 *
 * Weg: Garmin Connect bindet den Dienst IQGarminBindingService (aus dem Connect-IQ-SDK, im Manifest der Bibliothek) und startet dabei den
 * BLOC-Prozess, falls er nicht läuft (registerAppToUseBinderService). BlocApplication richtet diesen Empfang schon beim Prozessstart ein,
 * damit die erste Nachricht nicht verloren geht. Kennt Garmin Connect diesen Weg nicht (ältere Fassung), bleibt es beim alten Empfang,
 * der nur bei offener App funktioniert.
 *
 * Was hier ohne App geht:
 *  - { art:"sag" }: das Handy spricht (die Garmin kann nicht sprechen); still, solange das Handy selbst einen Lauf misst (Sprecher.handyMisst)
 *  - { art:"ton" }: Timer-Klänge (UhrTonService)
 *  - { art:"b", b:"start" }: ist BLOC nicht vorne, darf Android die App nicht von selbst öffnen (Sperre für Hintergrund-Starts ab Android 10,
 *    ohne Standort im Hintergrund auch keine Aufzeichnung). Darum ein Hinweis „Tippen = am Handy aufzeichnen“; die Uhr misst bis dahin selbst.
 * Alles andere geht an BlocGarminPlugin, wenn die App läuft.
 */
final class GarminEmpfang {
    /** Kennung der Garmin-App (garmin/manifest.xml) */
    static final String APP_ID = "a6c986d7a90e4f54a827bdfd858ee7fc";
    static final IQApp APP = new IQApp(APP_ID);
    static final String EXTRA_START = "io.github.blocappbuilder.bloc.GARMIN_START";
    private static final String KANAL = "bloc_uhrstart";
    private static final int HINWEIS_NR = 4711;

    /** BlocGarminPlugin, solange die App läuft */
    interface Zuhoerer {
        void nachricht(IQDevice dev, Map<?, ?> inhalt, String status);
        void geraet(IQDevice dev, String status);
        void bereit();
    }

    static ConnectIQ ciq;
    static boolean bereit = false, binder = false;
    static String fehler = "";
    static Zuhoerer zuhoerer;
    /** MainActivity ist sichtbar (onResume … onPause) */
    static volatile boolean vorne = false;
    private static Context kontext;
    private static final Handler haupt = new Handler(Looper.getMainLooper());

    private static final ConnectIQ.IQApplicationEventListener EMPFANG = (dev, a, nachricht, st) -> {
        if (a != null && a.getApplicationId() != null && !APP_ID.equalsIgnoreCase(a.getApplicationId())) return;
        Object inhalt = nachricht == null || nachricht.isEmpty() ? null : nachricht.get(0);
        if (!(inhalt instanceof Map)) return;
        verarbeiten(dev, (Map<?, ?>) inhalt, String.valueOf(st));
    };
    private static final ConnectIQ.IQDeviceEventListener GERAET = (dev, st) -> { if (zuhoerer != null) zuhoerer.geraet(dev, String.valueOf(st)); };

    /** Beim Prozessstart (BlocApplication) und sicherheitshalber vom Plugin; mehrfach aufrufen schadet nicht */
    static void starten(Context c) {
        if (Looper.myLooper() != Looper.getMainLooper()) { haupt.post(() -> starten(c)); return; }
        if (ciq != null) return;
        kontext = c.getApplicationContext();
        try {
            ciq = ConnectIQ.getInstance(kontext, ConnectIQ.IQConnectType.WIRELESS);
            // Sofort zuhören: Weckt Garmin Connect den Prozess, kommt die Nachricht, bevor initialize fertig ist (das SDK fragt nur dieses Feld ab)
            try {
                java.lang.reflect.Field f = ConnectIQ.class.getDeclaredField("mBindingServiceApplicationEventListener");
                f.setAccessible(true);
                f.set(ciq, EMPFANG);
            } catch (Throwable ignored) { }
            ciq.initialize(kontext, false, new ConnectIQ.ConnectIQListener() {
                @Override public void onSdkReady() { bereit = true; fehler = ""; anmelden(); if (zuhoerer != null) zuhoerer.bereit(); }
                @Override public void onInitializeError(ConnectIQ.IQSdkErrorStatus s) { bereit = false; fehler = String.valueOf(s); }   // z. B. Garmin Connect fehlt
                @Override public void onSdkShutDown() { bereit = false; }
            });
        } catch (Throwable t) { fehler = t.getClass().getSimpleName(); }
    }

    private static void anmelden() {
        // „Weckbar“ (registerAppToUseBinderService) ist aus: damit kam auf dem Pixel 10a (Garmin Connect 5.31.1) keine Nachricht der Uhr
        // und keine Sendebestätigung an (2026-12-18). Folge: Empfang nur, solange BLOC läuft – keine Ansagen/Töne/Start-Hinweise bei geschlossener App.
        binder = false;
        try {
            List<IQDevice> l = ciq.getKnownDevices();
            if (l == null) return;
            for (IQDevice d : l) {
                try { ciq.registerForDeviceEvents(d, GERAET); } catch (Throwable ignored) { }
                if (!binder) try { ciq.registerForAppEvents(d, APP, EMPFANG); } catch (Throwable ignored) { }
            }
        } catch (Throwable t) { fehler = t.getClass().getSimpleName(); }
    }

    private static void verarbeiten(IQDevice dev, Map<?, ?> m, String status) {
        String art = String.valueOf(m.get("art"));
        if ("sag".equals(art)) {   // Ansage: die Uhr kann nicht sprechen, das Handy spricht – außer es misst selbst und sagt schon an
            if (!Sprecher.handyMisst()) Sprecher.sag(kontext, String.valueOf(m.get("text")), true, false, null);
            if (zuhoerer != null) zuhoerer.nachricht(dev, m, status);
            return;
        }
        if ("ton".equals(art)) { UhrTonService.garmin(kontext, String.valueOf(m.get("t"))); return; }   // Ton „Smartphone“: das Handy spielt die Timer-Klänge
        if ("b".equals(art) && "start".equals(String.valueOf(m.get("b"))) && !(vorne && zuhoerer != null)) {
            startHinweis(m.get("o") instanceof Map ? (Map<?, ?>) m.get("o") : null);
            return;
        }
        if (zuhoerer != null) zuhoerer.nachricht(dev, m, status);
    }

    /** Start auf der Garmin, BLOC ist nicht vorne: Hinweis, Tippen öffnet BLOC und übernimmt den Lauf (solange die Uhr noch kein GPS hat) */
    private static void startHinweis(Map<?, ?> o) {
        try {
            NotificationManager nm = (NotificationManager) kontext.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm.getNotificationChannel(KANAL) == null) {
                NotificationChannel k = new NotificationChannel(KANAL, "Start von der Uhr", NotificationManager.IMPORTANCE_HIGH);
                k.setDescription("Lauf oder Fahrt auf der Garmin gestartet: Tippen übernimmt die Aufzeichnung auf dem Handy");
                nm.createNotificationChannel(k);
            }
            JSONObject j = o != null ? new JSONObject(o) : new JSONObject();
            j.put("tipp", 1);
            boolean rad = "rad".equals(j.optString("art"));
            Intent i = new Intent(kontext, MainActivity.class)
                    .setAction(EXTRA_START)
                    .putExtra(EXTRA_START, j.toString())
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent pi = PendingIntent.getActivity(kontext, HINWEIS_NR, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            boolean en = !"de".equals(java.util.Locale.getDefault().getLanguage());
            String titel = rad ? (en ? "Ride started on your Garmin" : "Fahrt auf der Garmin gestartet") : (en ? "Run started on your Garmin" : "Lauf auf der Garmin gestartet");
            String text = en ? "Tap to record on the phone. Until then the watch records." : "Tippen = auf dem Handy aufzeichnen. Bis dahin misst die Uhr.";
            Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O ? new Notification.Builder(kontext, KANAL) : new Notification.Builder(kontext);
            b.setSmallIcon(R.drawable.ic_stat_bloc).setContentTitle(titel).setContentText(text)
                    .setContentIntent(pi).setAutoCancel(true).setCategory(Notification.CATEGORY_REMINDER)
                    .setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_VIBRATE);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) b.setTimeoutAfter(3 * 60000);   // danach misst die Uhr längst selbst
            nm.notify(HINWEIS_NR, b.build());
        } catch (Throwable ignored) { }   // ohne Erlaubnis für Hinweise: die Uhr misst selbst
    }

    static void hinweisWeg() {
        try { NotificationManager nm = (NotificationManager) kontext.getSystemService(Context.NOTIFICATION_SERVICE); if (nm != null) nm.cancel(HINWEIS_NR); } catch (Throwable ignored) { }
    }
}
