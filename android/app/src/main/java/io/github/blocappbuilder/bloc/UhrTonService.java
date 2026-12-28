package io.github.blocappbuilder.bloc;

import android.content.Context;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;

import com.google.android.gms.wearable.MessageEvent;
import com.google.android.gms.wearable.Wearable;
import com.google.android.gms.wearable.WearableListenerService;

import java.nio.charset.StandardCharsets;

/**
 * Töne und Lautstärke für die BLOC-Uhr-App: läuft ein Timer nur auf der Uhr, spielt das Handy die Signaltöne – über den Lautsprecher, die Box oder den Kopfhörer,
 * die gerade verbunden sind. Funktioniert auch, wenn BLOC auf dem Handy nicht offen ist (Play-Dienste wecken den Dienst). Musik läuft weiter (kein Audio-Fokus).
 *  - /bloc/ton       „plan|Uhrzeit der Uhr|tick@Zeit|…“ = Töne zu diesen Zeiten (Countdown), „stopp“ = Plan weg; sonst Art: work, rest, blockrest, prep, done, tick (Klänge der App, Klaenge); „bereit“ lädt nur vor
 *  - /bloc/ton/sprache „de|Text“ = Ansage eines Laufs, den die Uhr allein misst (Sprecher)
 *  - /bloc/ton/laut  „?“ = Stand melden, „+1“ / „-1“ = Medienlautstärke ändern; Antwort /bloc/ton/stand „Stufe|Höchstwert|Ausgabe“
 * Nimmt nur Nachrichten der eigenen App an (gleiche Kennung und Signatur); gespeichert wird nichts.
 */
public class UhrTonService extends WearableListenerService {
    private static final Handler haupt = new Handler(Looper.getMainLooper());
    private static final Object PLAN = new Object();

    @Override
    public void onMessageReceived(MessageEvent e) {
        String text = new String(e.getData(), StandardCharsets.UTF_8);
        if ("/bloc/ton/sprache".equals(e.getPath())) {   // Ansage eines Laufs, den die Uhr allein misst: „de|Text“
            int k = text.indexOf('|');
            if (k < 1 || text.length() > 600) return;
            if (Sprecher.handyMisst()) return;   // das Handy misst selbst und sagt schon an: keine zweite Ansage
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            if (pm != null) pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bloc:uhrsprache").acquire(20000);
            Sprecher.sag(getApplicationContext(), text.substring(k + 1), !text.startsWith("en"), true, null);
            return;
        }
        if ("/bloc/ton".equals(e.getPath())) {
            if (text.startsWith("plan|")) { planen(text); return; }
            if (text.equals("stopp")) { haupt.removeCallbacksAndMessages(PLAN); return; }
            if (!text.matches("[a-z]{1,20}")) return;
            Stille.fuer(4000);
            PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
            if (pm != null) pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bloc:uhrton").acquire(4000);   // bis der Ton ausgeklungen ist
            Context app = getApplicationContext();
            new Handler(Looper.getMainLooper()).post(() -> spiele(app, text));
        } else if ("/bloc/ton/laut".equals(e.getPath())) {
            AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
            if (am == null) return;
            try {
                if (text.equals("+1")) am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_RAISE, 0);
                else if (text.equals("-1")) am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_LOWER, 0);
            } catch (Exception ignored) { }   // „Bitte nicht stören“ kann das verbieten
            String stand = am.getStreamVolume(AudioManager.STREAM_MUSIC) + "|" + am.getStreamMaxVolume(AudioManager.STREAM_MUSIC) + "|" + ausgabe(am);
            Wearable.getMessageClient(getApplicationContext()).sendMessage(e.getSourceNodeId(), "/bloc/ton/stand", stand.getBytes(StandardCharsets.UTF_8));
        }
    }

    /**
     * Garmin (BlocGarminPlugin): gleiche Töne. Die Garmin kennt nur Sekunden der Uhrzeit, deshalb plant sie relativ:
     * „rel|tick@1200|work@3200“ = in Millisekunden ab Ankunft; „stopp“ = Plan weg; sonst eine Art (work, rest, prep, done, tick).
     */
    static void garmin(Context c, String text) {
        if (text == null || text.length() > 300) return;
        Context app = c.getApplicationContext();
        if (text.equals("stopp")) { haupt.removeCallbacksAndMessages(PLAN); return; }
        PowerManager pm = (PowerManager) app.getSystemService(POWER_SERVICE);
        if (text.startsWith("rel|")) {
            haupt.removeCallbacksAndMessages(PLAN);
            if (pm != null) pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bloc:garminton").acquire(9000);
            Stille.fuer(9000);
            haupt.post(() -> spiele(app, "bereit"));
            String[] t = text.split("\\|");
            for (int i = 1; i < t.length && i < 12; i++) {
                String[] x = t[i].split("@");
                if (x.length != 2 || !x[0].matches("[a-z]{1,20}")) continue;
                long in;
                try { in = Long.parseLong(x[1]); } catch (Exception e) { continue; }
                if (in < 0 || in > 12000) continue;
                haupt.postAtTime(() -> spiele(app, x[0]), PLAN, android.os.SystemClock.uptimeMillis() + in);
            }
            return;
        }
        if (!text.matches("[a-z]{1,20}")) return;
        Stille.fuer(4000);
        if (pm != null) pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bloc:garminton").acquire(4000);
        haupt.post(() -> spiele(app, text));
    }

    /** Countdown: die Box wird geweckt, die Töne laufen hier nach der Uhr statt einzeln als Nachricht (pünktlicher, nichts geht verloren) */
    private void planen(String text) {
        String[] t = text.split("\\|");
        long jetzt = System.currentTimeMillis(), versatz = 0;
        try { versatz = jetzt - Long.parseLong(t[1]); } catch (Exception e) { return; }
        if (Math.abs(versatz) < 2000) versatz = 0;   // Uhr und Handy gehen gleich; der Rest ist nur die Laufzeit der Nachricht
        haupt.removeCallbacksAndMessages(PLAN);
        Context app = getApplicationContext();
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null) pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bloc:uhrton").acquire(9000);
        Stille.fuer(9000);
        haupt.post(() -> spiele(app, "bereit"));
        for (int i = 2; i < t.length && i < 12; i++) {
            String[] x = t[i].split("@");
            if (x.length != 2 || !x[0].matches("[a-z]{1,20}")) continue;
            long in;
            try { in = Long.parseLong(x[1]) + versatz - jetzt; } catch (Exception e) { continue; }
            if (in < -700 || in > 12000) continue;
            haupt.postAtTime(() -> spiele(app, x[0]), PLAN, android.os.SystemClock.uptimeMillis() + Math.max(0, in));
        }
    }

    /** box = Bluetooth, kabel = Kopfhörer mit Kabel, handy = Lautsprecher */
    private static String ausgabe(AudioManager am) {
        String a = "handy";
        for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            int t = d.getType();
            if (t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || t == AudioDeviceInfo.TYPE_BLE_HEADSET || t == AudioDeviceInfo.TYPE_BLE_SPEAKER) return "box";
            if (t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || t == AudioDeviceInfo.TYPE_WIRED_HEADSET || t == AudioDeviceInfo.TYPE_USB_HEADSET) a = "kabel";
        }
        return a;
    }

    /** Klang und Lautstärke wie zuletzt in der App eingestellt; „bereit“ lädt nur vor */
    private static void spiele(Context c, String art) {
        Klaenge.stand(c, "", 0);
        if (!art.equals("bereit")) Klaenge.spiele(art);
    }
}
