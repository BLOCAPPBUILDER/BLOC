package io.github.blocappbuilder.bloc.wear;

import android.app.Activity;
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
public class BlocUhrActivity extends Activity implements SensorEventListener, DataClient.OnDataChangedListener,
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
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        Texte.laden(this);   // vor der Ansicht: sie baut gleich das Menü
        ansicht = new UhrAnsicht(this);
        setContentView(ansicht);
        ansicht.requestFocus();
        sensoren = (SensorManager) getSystemService(SENSOR_SERVICE);
        pulsSensor = sensoren != null ? sensoren.getDefaultSensor(Sensor.TYPE_HEART_RATE) : null;
        vibrator = (Vibrator) getSystemService(VIBRATOR_SERVICE);
    }

    @Override
    protected void onNewIntent(android.content.Intent i) {
        super.onNewIntent(i);
        testen(i);
    }

    /** Nur in der Testfassung: Nachrichten vom Handy nachstellen (Extras „lauf“ bzw. „handy“ als JSON, „puls“) */
    private void testen(android.content.Intent i) {
        if (i == null || (getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) == 0) return;
        try {
            if (i.hasExtra("lauf")) ansicht.laufLive(new JSONObject(new String(android.util.Base64.decode(i.getStringExtra("lauf"), 0), StandardCharsets.UTF_8)));
            if (i.hasExtra("handy")) ansicht.handy(new JSONObject(new String(android.util.Base64.decode(i.getStringExtra("handy"), 0), StandardCharsets.UTF_8)));
            if (i.hasExtra("puls")) ansicht.puls = i.getIntExtra("puls", 0);
        } catch (Exception ignored) { }
    }

    private String pulsRecht() {
        return Build.VERSION.SDK_INT >= 36 ? "android.permission.health.READ_HEART_RATE" : "android.permission.BODY_SENSORS";
    }

    @Override
    protected void onResume() {
        super.onResume();
        ansicht.requestFocus();
        ansicht.tagPruefen();
        if (pulsSensor != null) {
            if (checkSelfPermission(pulsRecht()) == PackageManager.PERMISSION_GRANTED) pulsStarten();
            else requestPermissions(new String[]{pulsRecht()}, ANFRAGE_PULS);
        }
        Wearable.getDataClient(this).addListener(this);
        datenHolen();
        Wearable.getMessageClient(this).addListener(this);
        anHandy("/bloc/lauf/befehl", "stand");   // läuft auf dem Handy gerade etwas? Dann zeigt die Uhr es gleich
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (sensoren != null) sensoren.unregisterListener(this);
        Wearable.getDataClient(this).removeListener(this);
        Wearable.getMessageClient(this).removeListener(this);
    }

    private void pulsStarten() {
        sensoren.registerListener(this, pulsSensor, SensorManager.SENSOR_DELAY_NORMAL);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] rechte, int[] ergebnis) {
        super.onRequestPermissionsResult(code, rechte, ergebnis);
        if (code == ANFRAGE_PULS && ergebnis.length > 0 && ergebnis[0] == PackageManager.PERMISSION_GRANTED) pulsStarten();
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        if (e.sensor.getType() != Sensor.TYPE_HEART_RATE || e.values.length == 0) return;
        if (e.accuracy == SensorManager.SENSOR_STATUS_NO_CONTACT) { ansicht.puls = 0; return; }
        int bpm = Math.round(e.values[0]);
        ansicht.puls = bpm > 25 && bpm < 250 ? bpm : 0;
    }

    @Override public void onAccuracyChanged(Sensor s, int a) { }

    void vibriere(long ms) {
        if (vibrator == null || !vibrator.hasVibrator()) return;
        vibrator.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE));
    }

    @Override
    public void onBackPressed() {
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
    }

    /**
     * Eingetragenen Satz ans Handy schicken; ist das Handy gerade nicht da, liefert der Data Layer später nach.
     * Nochmal mit demselben Zeitpunkt = korrigierter Satz (gleicher Pfad, ersetzt den alten). Beispieldaten gehen nie ans Handy.
     */
    void satzEingetragen(Daten.Workout w, Daten.Uebung u, int satz, int wdh, float kg, long at, String sid) {
        if (w.id.isEmpty()) return;
        try {
            JSONObject o = new JSONObject();
            o.put("workout", w.id); o.put("uebung", u.id); o.put("name", u.name);
            o.put("satz", satz); o.put("wdh", wdh); o.put("kg", Math.round(kg * 100) / 100.0); o.put("at", at); o.put("sid", sid);
            if (u.zeit) o.put("zeit", 1);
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

    /** Ohne Speichern verlassen: das Handy nimmt die auf der Uhr eingetragenen Sätze dieses Trainings wieder heraus */
    void trainingVerwerfen(Daten.Workout w, String sid) {
        if (w.id.isEmpty()) return;
        try {
            JSONObject o = new JSONObject();
            o.put("art", "verwerfen"); o.put("workout", w.id); o.put("sid", sid); o.put("at", System.currentTimeMillis());
            senden("verwerfen-" + sid, o);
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
        boolean lauf = "/bloc/lauf".equals(e.getPath());
        if (!lauf && !"/bloc/handy".equals(e.getPath())) return;
        try {
            JSONObject o = new JSONObject(new String(e.getData(), StandardCharsets.UTF_8));
            runOnUiThread(() -> { if (lauf) ansicht.laufLive(o); else ansicht.handy(o); });
        } catch (Exception ignored) { }
    }

    /** Kurze Befehle ans Handy (Lauf: start, pause, weiter, stopp, abbrechen) */
    void anHandy(String pfad, String text) {
        Wearable.getNodeClient(this).getConnectedNodes().addOnSuccessListener(knoten -> {
            for (Node n : knoten) Wearable.getMessageClient(this).sendMessage(n.getId(), pfad, text.getBytes(StandardCharsets.UTF_8));
        });
    }
}
