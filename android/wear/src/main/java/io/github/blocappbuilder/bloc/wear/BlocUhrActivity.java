package io.github.blocappbuilder.bloc.wear;

import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.WindowManager;

import com.google.android.gms.wearable.DataClient;
import com.google.android.gms.wearable.DataEvent;
import com.google.android.gms.wearable.DataEventBuffer;
import com.google.android.gms.wearable.DataItem;
import com.google.android.gms.wearable.DataMapItem;
import com.google.android.gms.wearable.Node;
import com.google.android.gms.wearable.PutDataMapRequest;
import com.google.android.gms.wearable.Wearable;

import org.json.JSONObject;

import java.nio.charset.StandardCharsets;

/**
 * BLOC auf der Uhr: Menü, Lauf, Timer/Intervall und Satz für Satz.
 * Daten (Programm, Favoriten, BLOCs, Katalog, Timer) kommen direkt vom Handy über die Wear-OS-Verbindung
 * (Data Layer, Pfad /bloc/uhr) – ohne Konto und ohne Server. Eingetragene Sätze gehen als Nachricht zurück.
 */
public class BlocUhrActivity extends androidx.activity.ComponentActivity implements SensorEventListener, DataClient.OnDataChangedListener,
        com.google.android.gms.wearable.MessageClient.OnMessageReceivedListener {

    static final String PFAD_DATEN = "/bloc/uhr";
    static final String PFAD_SATZ = "/bloc/satz";
    private static final int ANFRAGE_PULS = 1;

    private UhrAnsicht ansicht;
    private SensorManager sensoren;
    private Sensor pulsSensor;
    private Vibrator vibrator;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Einst.laden(this);
        displayAnwenden();
        Texte.laden(this);   // vor der Ansicht: sie baut gleich das Menü
        ansicht = new UhrAnsicht(this);
        setContentView(ansicht);
        ansicht.requestFocus();
        sensoren = (SensorManager) getSystemService(SENSOR_SERVICE);
        pulsSensor = sensoren != null ? sensoren.getDefaultSensor(Sensor.TYPE_HEART_RATE) : null;
        vibrator = (Vibrator) getSystemService(VIBRATOR_SERVICE);
        if (getPackageManager().hasSystemFeature(PackageManager.FEATURE_WATCH)) ambient();
        JSONObject offen = GpsLauf.unterbrochen(this);   // beim letzten Mal abgebrochen: sichern
        if (offen != null) { laufSenden(offen); ansicht.hinweis(Texte.s("Unterbrochener Lauf gesichert", "Interrupted run saved"), 4000); }
        else GpsLauf.verwerfen(this);
        java.io.File[] fertige = getFilesDir().listFiles((d, n) -> n.startsWith("lauf-fertig-"));   // noch nicht übergebene Läufe
        if (fertige != null) for (java.io.File f : fertige) {
            try { laufSenden(new JSONObject(new String(java.nio.file.Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8))); } catch (Exception ignored) { }
        }
    }

    @Override
    protected void onNewIntent(android.content.Intent i) {
        super.onNewIntent(i);
        testen(i);
    }

    /** Nur in der Testfassung: Nachrichten vom Handy nachstellen (Extras „lauf“ bzw. „handy“ als JSON, „puls“, „pulsfrage“) */
    private void testen(android.content.Intent i) {
        if (i == null || (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) == 0) return;
        try {
            if (i.hasExtra("pulsfrage")) { pulsGefragt = false; pulsErklaeren(); }   // Emulator ohne Pulssensor
            if (i.hasExtra("lauf")) ansicht.laufLive(new JSONObject(new String(android.util.Base64.decode(i.getStringExtra("lauf"), 0), StandardCharsets.UTF_8)));
            if (i.hasExtra("handy")) ansicht.handy(new JSONObject(new String(android.util.Base64.decode(i.getStringExtra("handy"), 0), StandardCharsets.UTF_8)));
            if (i.hasExtra("datei")) { Daten d = Daten.ausJson(new String(java.nio.file.Files.readAllBytes(new java.io.File(getFilesDir(), i.getStringExtra("datei")).toPath()), StandardCharsets.UTF_8)); if (d != null) ansicht.neueDaten(d); }
            if (i.hasExtra("puls")) { ansicht.puls = i.getIntExtra("puls", 0); ansicht.pulsZeit = android.os.SystemClock.uptimeMillis(); }
        } catch (Exception ignored) { }
    }

    /**
     * Stromspar-Modus (Ambient): ohne das hier zeigt Wear OS beim Abdunkeln das Zifferblatt, und der Druck auf die Krone führt aus der App.
     * So bleibt BLOC gedimmt stehen, der Druck weckt nur auf; während eines Trainings laufen Zeit und Vibration weiter.
     */
    private void ambient() {
        try {
            getLifecycle().addObserver(androidx.wear.ambient.AmbientLifecycleObserverKt.AmbientLifecycleObserver(this, new androidx.wear.ambient.AmbientLifecycleObserver.AmbientLifecycleCallback() {
                @Override public void onEnterAmbient(androidx.wear.ambient.AmbientLifecycleObserver.AmbientDetails d) { ansicht.ambient(true); }
                @Override public void onExitAmbient() { ansicht.ambient(false); }
                @Override public void onUpdateAmbient() { ansicht.ambient(true); }
            }));
        } catch (Throwable ignored) { }   // Uhr ohne Ambient-Bibliothek: alles wie bisher
    }

    /** Training begonnen oder zu Ende (UhrAnsicht.zeige) */
    void training(boolean an, String text) {
        if (an) TrainingDienst.starten(this, text, false);
        else {
            TrainingDienst.beenden(this);
            if (!sichtbar) abmelden();
        }
    }

    // ---------- Lauf ohne Handy (GPS der Uhr) ----------
    private Runnable standortDanach;
    boolean standortErlaubt() { return checkSelfPermission("android.permission.ACCESS_FINE_LOCATION") == PackageManager.PERMISSION_GRANTED; }
    /** Fragt bei Bedarf nach dem Standort; danach wird in jedem Fall weitergemacht (dann ohne GPS) */
    void standort(Runnable danach) {
        if (standortErlaubt()) { danach.run(); return; }
        standortDanach = danach;
        requestPermissions(new String[]{"android.permission.ACCESS_FINE_LOCATION", "android.permission.ACCESS_COARSE_LOCATION"}, ANFRAGE_PULS + 2);
    }
    void trainingGps() { TrainingDienst.starten(this, "Run / Bike", true); }

    /** Fertigen Lauf ans Handy schicken; ist es nicht da, liefert der Data Layer später nach. Erst dann verschwindet die Sicherung. */
    void laufSenden(JSONObject o) {
        java.io.File sicher = new java.io.File(getFilesDir(), "lauf-fertig-" + o.optLong("start") + ".json");
        try (java.io.FileWriter w = new java.io.FileWriter(sicher)) { w.write(o.toString()); } catch (Exception e) { return; }   // die offene Datei bleibt dann liegen
        GpsLauf.verwerfen(this);
        wartendZaehlen();
        new Thread(() -> {
            try {
                java.io.ByteArrayOutputStream bytes = new java.io.ByteArrayOutputStream();
                try (java.util.zip.GZIPOutputStream gz = new java.util.zip.GZIPOutputStream(bytes)) { gz.write(o.toString().getBytes(StandardCharsets.UTF_8)); }
                PutDataMapRequest r = PutDataMapRequest.create("/bloc/lauf-uhr/" + o.getLong("start"));
                r.getDataMap().putAsset("lauf", com.google.android.gms.wearable.Asset.createFromBytes(bytes.toByteArray()));
                com.google.android.gms.tasks.Tasks.await(Wearable.getDataClient(this).putDataItem(r.asPutDataRequest().setUrgent()));
                sicher.delete();
                wartendZaehlen();
            } catch (Exception ignored) { }   // bleibt in der Datei, nächster Start versucht es wieder
        }).start();
    }

    private boolean sichtbar = false;
    /** Display dunkel, Training läuft: der Screen rechnet unsichtbar weiter (Zeit, Vibration, Puls ans Handy) */
    private final android.os.Handler takt = new android.os.Handler(android.os.Looper.getMainLooper());
    private final Runnable unsichtbar = new Runnable() {
        @Override public void run() {
            if (sichtbar || !ansicht.training()) return;
            ansicht.weiterrechnen();
            takt.postDelayed(this, 250);
        }
    };

    private void abmelden() {
        if (sensoren != null) sensoren.unregisterListener(this);
        Wearable.getDataClient(this).removeListener(this);
        Wearable.getMessageClient(this).removeListener(this);
    }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.shutdown(); tts = null; }
        abmelden();
        takt.removeCallbacks(unsichtbar);
        TrainingDienst.beenden(this);
        super.onDestroy();
    }

    boolean pulsErlaubt() { return pulsSensor != null && checkSelfPermission(pulsRecht()) == PackageManager.PERMISSION_GRANTED; }

    /** Akku in Prozent (0 = unbekannt oder lädt) */
    int akku() {
        android.content.Intent b = registerReceiver(null, new android.content.IntentFilter(android.content.Intent.ACTION_BATTERY_CHANGED));   // letzter Stand, ohne Empfänger
        if (b == null || b.getIntExtra("plugged", 0) != 0) return 0;
        int s = b.getIntExtra("scale", 100);
        return s > 0 ? Math.max(0, b.getIntExtra("level", 0) * 100 / s) : 0;
    }

    /** Zählt, was noch nicht beim Handy angekommen ist: es löscht die Einträge, sobald es sie gesichert hat */
    private void wartendZaehlen() {
        new Thread(() -> {
            int l = 0, s = 0, t = 0;
            try {
                com.google.android.gms.wearable.DataItemBuffer p = com.google.android.gms.tasks.Tasks.await(Wearable.getDataClient(this).getDataItems());
                for (DataItem it : p) {
                    String pf = String.valueOf(it.getUri().getPath());
                    if (pf.startsWith("/bloc/lauf-uhr/")) l++;
                    else if (pf.matches(PFAD_SATZ + "/[0-9]+")) s++;
                    else if (pf.startsWith(PFAD_SATZ + "/timer-")) t++;
                }
                p.release();
            } catch (Exception ignored) { }
            java.io.File[] f = getFilesDir().listFiles((d, n) -> n.startsWith("lauf-fertig-"));
            final int laeufe = l + (f != null ? f.length : 0), saetze = s, timer = t;
            runOnUiThread(() -> ansicht.wartend(laeufe, saetze, timer));
        }).start();
    }

    private String pulsRecht() {
        return Build.VERSION.SDK_INT >= 36 ? "android.permission.health.READ_HEART_RATE" : "android.permission.BODY_SENSORS";
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (erklaerung == null) ansicht.requestFocus();
        sichtbar = true;
        abmelden();   // nicht doppelt anmelden, wenn das Training im Dunkeln weiterlief
        ansicht.tagPruefen();
        if (pulsSensor != null) {
            if (checkSelfPermission(pulsRecht()) == PackageManager.PERMISSION_GRANTED) { pulsStarten(); hinweisRecht(); }
            else pulsErklaeren();
        }
        Wearable.getDataClient(this).addListener(this);
        datenHolen();
        wartendZaehlen();
        Wearable.getMessageClient(this).addListener(this);
        anHandy("/bloc/lauf/befehl", "stand");   // läuft auf dem Handy gerade etwas? Dann zeigt die Uhr es gleich
    }

    @Override
    protected void onPause() {
        super.onPause();
        sichtbar = false;
        ansicht.ambient(false);
        takt.removeCallbacks(unsichtbar);
        if (ansicht.training()) takt.postDelayed(unsichtbar, 250); else abmelden();
    }

    /** Vor der Android-Frage nach dem Puls steht, wofür BLOC ihn braucht (Google: klare Erklärung vor Gesundheitsdaten). Höchstens einmal je App-Start,
     *  nie im Training; nach zweimal „Nicht jetzt“ fragt BLOC nicht mehr (dann nur noch über die Einstellungen der Uhr). */
    private PulsErklaerung erklaerung;
    private boolean pulsGefragt = false;
    private void pulsErklaeren() {
        if (pulsGefragt || erklaerung != null || ansicht.training()) return;
        final android.content.SharedPreferences p = getSharedPreferences("puls", MODE_PRIVATE);
        if (p.getInt("nein", 0) >= 2) { hinweisRecht(); return; }
        pulsGefragt = true;
        erklaerung = new PulsErklaerung(this, ja -> {
            pulsErklaerungWeg();
            if (ja) rechteFragen();
            else { p.edit().putInt("nein", p.getInt("nein", 0) + 1).apply(); hinweisRecht(); }
        });
        addContentView(erklaerung, new android.view.ViewGroup.LayoutParams(-1, -1));
        erklaerung.requestFocus();
    }
    private void pulsErklaerungWeg() {
        if (erklaerung == null) return;
        ((android.view.ViewGroup) erklaerung.getParent()).removeView(erklaerung);
        erklaerung = null;
        ansicht.requestFocus();
    }

    /** Einmal fragen: Puls und (ab Android 13) Benachrichtigung, damit das Training auf dem Zifferblatt sichtbar bleibt */
    private void rechteFragen() {
        requestPermissions(Build.VERSION.SDK_INT >= 33 ? new String[]{pulsRecht(), "android.permission.POST_NOTIFICATIONS"} : new String[]{pulsRecht()}, ANFRAGE_PULS);
    }

    /** Einmal je App-Start, nur im Menü (nicht mitten im Training); nach zwei Absagen fragt Android nicht mehr */
    private boolean hinweisGefragt = false;
    private void hinweisRecht() {
        if (hinweisGefragt || ansicht.training() || Build.VERSION.SDK_INT < 33 || checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED) return;
        hinweisGefragt = true;
        requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, ANFRAGE_PULS + 1);
    }

    private void pulsStarten() {
        sensoren.registerListener(this, pulsSensor, SensorManager.SENSOR_DELAY_NORMAL);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] rechte, int[] ergebnis) {
        super.onRequestPermissionsResult(code, rechte, ergebnis);
        if (code == ANFRAGE_PULS + 2 && standortDanach != null) { Runnable r = standortDanach; standortDanach = null; r.run(); }
        if (code == ANFRAGE_PULS && ergebnis.length > 0 && ergebnis[0] == PackageManager.PERMISSION_GRANTED) pulsStarten();
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        if (e.sensor.getType() != Sensor.TYPE_HEART_RATE || e.values.length == 0) return;
        ansicht.keinKontakt = e.accuracy == SensorManager.SENSOR_STATUS_NO_CONTACT;
        if (ansicht.keinKontakt) { ansicht.puls = 0; return; }
        ansicht.pulsZeit = android.os.SystemClock.uptimeMillis();
        int bpm = Math.round(e.values[0]);
        ansicht.puls = bpm > 25 && bpm < 250 ? bpm : 0;
    }

    @Override public void onAccuracyChanged(Sensor s, int a) { }

    /** Einstellung „Display an“: sonst schaltet die Uhr es wie gewohnt ab, das Training läuft weiter */
    void displayAnwenden() {
        if (Einst.display) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    android.media.AudioManager audio() { return (android.media.AudioManager) getSystemService(AUDIO_SERVICE); }

    /** Signalton eines Trainings, das nur auf der Uhr läuft (work, rest, prep, done, tick): je nach Einstellung Uhr oder Handy und Box */
    /** Ansage eines Laufs, den die Uhr allein misst: je nach Einstellung über das Handy (Kopfhörer, Box) oder den Lautsprecher der Uhr */
    private android.speech.tts.TextToSpeech tts;
    private boolean ttsBereit = false;
    void sprich(String text, boolean anhaengen) {
        if (text == null || text.isEmpty() || Einst.ton.equals("aus")) return;
        if (tonAmHandy()) { anHandy("/bloc/ton/sprache", (Texte.en ? "en|" : "de|") + text); return; }
        if (!Einst.ton.equals("uhr")) return;
        if (tts == null) {
            tts = new android.speech.tts.TextToSpeech(getApplicationContext(), s -> runOnUiThread(() -> { ttsBereit = s == android.speech.tts.TextToSpeech.SUCCESS; if (ttsBereit) sprich(text, anhaengen); }));
            return;
        }
        if (!ttsBereit) return;
        try {
            tts.setLanguage(Texte.en ? java.util.Locale.UK : java.util.Locale.GERMANY);
            tts.setSpeechRate(1f);
            tts.speak(text, anhaengen ? android.speech.tts.TextToSpeech.QUEUE_ADD : android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "bloc" + System.currentTimeMillis());
        } catch (Exception ignored) { }
    }

    boolean tonAmHandy() { return Einst.ton.equals("handy") && ansicht.daten.ton && ansicht.daten.vomHandy; }
    void ton(String art) {
        if (Einst.ton.equals("uhr")) Ton.spiele(art);
        else if (tonAmHandy()) anHandy("/bloc/ton", art);
    }

    /** Krone im Training: Medienlautstärke des Handys (bzw. der Box), ohne Handy die der Uhr */
    void lauter(int r) {
        if (Einst.ton.equals("uhr")) lauterUhr(r); else anHandy("/bloc/ton/laut", r > 0 ? "+1" : "-1", () -> lauterUhr(r));
    }
    private void lauterUhr(int r) {
        audio().adjustStreamVolume(android.media.AudioManager.STREAM_MUSIC, r > 0 ? android.media.AudioManager.ADJUST_RAISE : android.media.AudioManager.ADJUST_LOWER, 0);
        ansicht.hinweis(Texte.s("Uhr ", "Watch ") + audio().getStreamVolume(android.media.AudioManager.STREAM_MUSIC) + "/" + audio().getStreamMaxVolume(android.media.AudioManager.STREAM_MUSIC));
    }

    void vibriere(long ms) {
        if (Einst.vib == 0 || vibrator == null || !vibrator.hasVibrator()) return;
        vibrator.vibrate(VibrationEffect.createOneShot(Einst.vib == 2 ? Math.round(ms * 1.5) : ms, Einst.vib == 2 ? 255 : VibrationEffect.DEFAULT_AMPLITUDE));
    }

    void vibriereMuster(long... muster) {
        if (Einst.vib == 0 || vibrator == null || !vibrator.hasVibrator()) return;
        vibrator.vibrate(VibrationEffect.createWaveform(muster, -1));
    }

    @Override
    public void onBackPressed() {
        if (erklaerung != null) { erklaerung.nein(); return; }
        if (!ansicht.zurueck()) super.onBackPressed();
    }

    // ---------- Handy ↔ Uhr ----------
    private void datenHolen() {
        Wearable.getDataClient(this).getDataItems(new Uri.Builder().scheme("wear").path(PFAD_DATEN).build())
                .addOnSuccessListener(puffer -> {
                    for (DataItem it : puffer) uebernehmen(it);
                    puffer.release();
                });
    }

    /** Die Daten kommen gezippt als Anhang (Asset); lesen und auswerten im Hintergrund */
    private void uebernehmen(DataItem it) {
        if (!PFAD_DATEN.equals(it.getUri().getPath())) return;
        com.google.android.gms.wearable.Asset a = DataMapItem.fromDataItem(it).getDataMap().getAsset("daten");
        if (a == null) return;
        Wearable.getDataClient(this).getFdForAsset(a).addOnSuccessListener(antwort -> new Thread(() -> {
            try (java.io.InputStream in = new java.util.zip.GZIPInputStream(antwort.getInputStream())) {
                java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
                byte[] puffer = new byte[16384];
                int n;
                while ((n = in.read(puffer)) > 0) out.write(puffer, 0, n);
                Daten d = Daten.ausJson(out.toString("UTF-8"));
                if (d != null) runOnUiThread(() -> ansicht.neueDaten(d));
            } catch (Exception ignored) { }
        }).start());
    }

    @Override
    public void onDataChanged(DataEventBuffer ereignisse) {
        for (DataEvent e : ereignisse) if (e.getType() == DataEvent.TYPE_CHANGED) uebernehmen(e.getDataItem());
        wartendZaehlen();
    }

    /**
     * Eingetragenen Satz ans Handy schicken; ist das Handy gerade nicht da, liefert der Data Layer später nach.
     * Nochmal mit demselben Zeitpunkt = korrigierter Satz (gleicher Pfad, ersetzt den alten). Beispieldaten gehen nie ans Handy.
     */
    void satzEingetragen(Daten.Workout w, Daten.Uebung u, int satz, int wdh, float kg, long at, String sid) { satzEingetragen(w, u, satz, wdh, kg, at, sid, 0, false); }

    /** soll: Sekunden des ganzen Satzes je Seite (nur nach Zeit); verfehlt: mindestens die Hälfte, aber nicht ganz gehalten (Test 30) */
    void satzEingetragen(Daten.Workout w, Daten.Uebung u, int satz, int wdh, float kg, long at, String sid, int soll, boolean verfehlt) {
        if (w.id.isEmpty()) return;
        try {
            JSONObject o = new JSONObject();
            o.put("workout", w.id); o.put("uebung", u.id); o.put("name", u.name);
            o.put("satz", satz); o.put("wdh", wdh); o.put("kg", Math.round(kg * 100) / 100.0); o.put("at", at); o.put("sid", sid);
            if (u.zeit) {
                o.put("zeit", 1);
                if (u.n > 1) o.put("n", u.n);
                if (soll > 0) o.put("soll", soll);
                if (verfehlt) o.put("x", 1);
            }
            senden(String.valueOf(at), o);
        } catch (Exception ignored) { }
    }

    /** Training abgeschlossen: das Handy speichert es am Tag des Trainings */
    void trainingFertig(Daten.Workout w, String sid, long at) {
        if (w.id.isEmpty()) return;
        try {
            JSONObject o = new JSONObject();
            o.put("art", "fertig"); o.put("workout", w.id); o.put("sid", sid); o.put("at", at);
            senden("fertig-" + sid, o);
        } catch (Exception ignored) { }
    }

    /** Vorschlag angenommen (ja) oder abgelehnt: das Handy übernimmt ihn bzw. lässt ihn ruhen */
    void tippAntwort(Daten.Workout w, Daten.Uebung u, float kg, boolean ja) {
        if (w.id.isEmpty()) return;
        try {
            long at = System.currentTimeMillis();
            JSONObject o = new JSONObject();
            o.put("art", "tipp"); o.put("workout", w.id); o.put("uebung", u.id); o.put("kg", Math.round(kg * 100) / 100.0); o.put("ja", ja ? 1 : 0); o.put("at", at); o.put("id", "tipp" + at);
            senden("tipp-" + at, o);
        } catch (Exception ignored) { }
    }

    /** Ohne Speichern verlassen: das Handy nimmt die auf der Uhr eingetragenen Sätze dieses Trainings wieder heraus */
    void trainingVerwerfen(Daten.Workout w, String sid) {
        if (w.id.isEmpty()) return;
        try {
            JSONObject o = new JSONObject();
            o.put("art", "verwerfen"); o.put("workout", w.id); o.put("sid", sid); o.put("at", System.currentTimeMillis());
            senden("verwerfen-" + sid, o);
        } catch (Exception ignored) { }
    }

    /** Lauf oder Fahrt des Handys an der Uhr beendet (weg = verwerfen): bleibt liegen, bis das Handy es verarbeitet hat, auch wenn BLOC dort gerade schläft */
    void laufStopp(boolean weg) {
        try {
            long at = System.currentTimeMillis();
            JSONObject o = new JSONObject();
            o.put("art", "laufstopp"); o.put("at", at); if (weg) o.put("weg", 1);
            senden("laufstopp-" + at, o);
        } catch (Exception ignored) { }
    }

    /** Timer oder Intervall, das nur auf der Uhr lief: das Handy trägt es in die Auswertung ein */
    /** gehalten: Zehntelsekunden je beendetem Arbeits-Schritt, hn: Arbeits-Schritte insgesamt – daraus trägt das Handy die Sätze eines BLOCs ein (Test 30, 1) */
    void timerGemacht(Daten.Workout w, long start, boolean fertig, int dauer, int arbeit, java.util.List<String> uebungen, java.util.List<Integer> gehalten, int hn) {
        if (w.id.isEmpty()) return;
        try {
            JSONObject o = new JSONObject();
            o.put("art", "timer"); o.put("workout", w.id); o.put("id", "t" + start); o.put("at", System.currentTimeMillis());
            o.put("fertig", fertig ? 1 : 0); o.put("dauer", dauer); o.put("arbeit", arbeit); o.put("ex", new org.json.JSONArray(uebungen));
            if (w.id.startsWith("plan:")) { o.put("h", new org.json.JSONArray(gehalten)); o.put("hn", hn); }
            senden("timer-" + start, o);
        } catch (Exception ignored) { }
    }

    private void senden(String name, JSONObject o) {
        PutDataMapRequest r = PutDataMapRequest.create(PFAD_SATZ + "/" + name);
        r.getDataMap().putString("json", o.toString());
        Wearable.getDataClient(this).putDataItem(r.asPutDataRequest().setUrgent());
    }

    /** Live-Stand des Laufs (/bloc/lauf), Timer oder Satz-Training (/bloc/handy) vom Handy */
    @Override
    public void onMessageReceived(com.google.android.gms.wearable.MessageEvent e) {
        if ("/bloc/ton/stand".equals(e.getPath())) { String[] t = new String(e.getData(), StandardCharsets.UTF_8).split("\\|"); runOnUiThread(() -> ansicht.lautStand(t)); return; }
        boolean lauf = "/bloc/lauf".equals(e.getPath());
        if (!lauf && !"/bloc/handy".equals(e.getPath())) return;
        try {
            JSONObject o = new JSONObject(new String(e.getData(), StandardCharsets.UTF_8));
            runOnUiThread(() -> { if (lauf) ansicht.laufLive(o); else ansicht.handy(o); });
        } catch (Exception ignored) { }
    }

    /** Kurze Befehle ans Handy (Lauf: start, pause, weiter, stopp, abbrechen) */
    void anHandy(String pfad, String text) { anHandy(pfad, text, null); }
    /** keins: läuft, wenn gerade kein Handy verbunden ist */
    void anHandy(String pfad, String text, Runnable keins) {
        Wearable.getNodeClient(this).getConnectedNodes().addOnFailureListener(e -> { if (keins != null) runOnUiThread(keins); }).addOnSuccessListener(knoten -> {
            if (knoten.isEmpty() && keins != null) runOnUiThread(keins);
            for (Node n : knoten) Wearable.getMessageClient(this).sendMessage(n.getId(), pfad, text.getBytes(StandardCharsets.UTF_8));
        });
    }
}
