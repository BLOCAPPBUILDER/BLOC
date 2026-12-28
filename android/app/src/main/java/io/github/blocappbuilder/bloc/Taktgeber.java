package io.github.blocappbuilder.bloc;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Process;
import android.os.SystemClock;

/**
 * Akustischer Taktgeber beim Laufen: ein Holzklick, dessen Takt sich stufenlos ändert (js/16f-taktgeber.js entscheidet, wie schnell; hier wird nur gespielt).
 * Ein eigener Thread schreibt den Ton fortlaufend, deshalb klickt es auch bei dunklem Display gleichmäßig weiter und ein neuer Takt greift ohne Neustart.
 * Kein Audio-Fokus: Musik anderer Apps läuft unverändert weiter. Während einer Ansage (Sprecher) schweigt der Klick.
 * Kommt 12 s kein Lebenszeichen mehr (App beendet oder eingefroren), hört er von allein auf.
 */
final class Taktgeber {
    private static final int RATE = 44100;
    private static final Object SCHLOSS = new Object();
    private static double jeSekunde = 0;   // 0 = still
    private static float laut = 1f;
    private static long bis = 0;
    private static boolean laeuft = false;
    private static volatile boolean ansage = false;

    private Taktgeber() { }

    /** je = Klicks je Sekunde (0 = still, sonst 0,5–6); lautstaerke 0,2–2 */
    static void setze(double je, float lautstaerke) {
        synchronized (SCHLOSS) {
            jeSekunde = je > 0 ? Math.max(0.5, Math.min(6, je)) : 0;
            laut = Math.max(0.2f, Math.min(2f, lautstaerke));
            bis = SystemClock.elapsedRealtime() + 12000;
            if (jeSekunde > 0 && !laeuft) { laeuft = true; new Thread(Taktgeber::spielen, "bloc-takt").start(); }
        }
    }

    /** Ansage beginnt oder ist zu Ende (vom Sprecher) */
    static void ansage(boolean an) { ansage = an; }

    private static void spielen() {
        Process.setThreadPriority(Process.THREAD_PRIORITY_AUDIO);
        AudioTrack t = null;
        try {
            int block = RATE / 50, puffer = Math.max(AudioTrack.getMinBufferSize(RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT), block * 8);
            t = new AudioTrack.Builder()
                    .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                    .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(RATE).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                    .setBufferSizeInBytes(puffer).setTransferMode(AudioTrack.MODE_STREAM).build();
            t.play();
            short[] klick = new short[0], d = new short[block];
            float klickLaut = -1f;
            long seit = RATE;   // Abstand zum letzten Klick in Abtastwerten: der erste kommt sofort
            while (true) {
                double je;
                float l;
                synchronized (SCHLOSS) {
                    if (SystemClock.elapsedRealtime() > bis) jeSekunde = 0;
                    if (jeSekunde <= 0) { laeuft = false; break; }
                    je = jeSekunde;
                    l = laut;
                }
                if (l != klickLaut) { klick = klick(l); klickLaut = l; }
                long abstand = Math.round(RATE / je);
                boolean still = ansage;
                for (int i = 0; i < block; i++) {
                    if (seit >= abstand) seit = 0;
                    d[i] = !still && seit < klick.length ? klick[(int) seit] : 0;
                    seit++;
                }
                if (t.write(d, 0, block) < 0) throw new IllegalStateException("AudioTrack");   // z. B. Tonausgabe abgezogen: der nächste Takt startet neu
            }
        } catch (Exception e) {
            synchronized (SCHLOSS) { laeuft = false; }
        }
        if (t != null) { try { t.stop(); } catch (Exception ignored) { } t.release(); }
    }

    /** Gleiche Rechnung wie taktKlick(): ein Holzklick, 90 ms */
    static short[] klick(float laut) {
        short[] d = new short[(int) Math.round(RATE * .09)];
        for (int i = 0; i < d.length; i++) {
            double x = i / (double) RATE;
            double y = .7 * laut * Math.min(1, x / .0015) * (Math.sin(2 * Math.PI * 680 * x) * Math.exp(-x / .016) + .45 * Math.sin(2 * Math.PI * 1630 * x) * Math.exp(-x / .007));
            double b = Math.abs(y);
            if (b > .8) b = .8 + .19 * Math.tanh((b - .8) / .19);
            d[i] = (short) Math.round(Math.signum(y) * b * 32767);
        }
        return d;
    }
}
