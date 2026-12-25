package io.github.blocappbuilder.bloc;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Handler;
import android.os.Looper;

/**
 * Akustischer Taktgeber beim Laufen (js/16f-taktgeber.js entscheidet über die Stufe, hier wird nur gespielt).
 * Eine Stufe ist eine kurze Schleife mit einem Klick: sie läuft auch bei dunklem Display gleichmäßig weiter, ohne dass die App etwas tun muss.
 * Kein Audio-Fokus: Musik anderer Apps läuft unverändert weiter. Während einer Ansage (Sprecher) schweigt der Klick.
 * Kommt 12 s kein Lebenszeichen mehr (App beendet oder eingefroren), hört er von allein auf.
 */
final class Taktgeber {
    private static final int RATE = 44100;
    /** Klicks je Sekunde, Lautstärke und Tonhöhe je Stufe 1–4, wie TAKT_STUFEN in js/16f-taktgeber.js */
    private static final double[] JE_S = {1, 1.5, 2.2, 4}, LAUT = {.24, .43, .62, .78}, HOCH = {1, 1.08, 1.17, 1.26};
    private static final Handler haupt = new Handler(Looper.getMainLooper());
    private static final Runnable ende = Taktgeber::stopp;
    private static AudioTrack track;
    private static String sig = "";
    private static boolean ansage = false;

    private Taktgeber() { }

    /** stufe 0 = still; laut 0,2–2 */
    static void setze(int stufe, float laut, boolean tropfen) {
        haupt.post(() -> {
            haupt.removeCallbacks(ende);
            if (stufe < 1 || stufe > 4) { stopp(); return; }
            haupt.postDelayed(ende, 12000);
            float l = Math.max(0.2f, Math.min(2f, laut));
            String neu = stufe + ":" + l + ":" + tropfen;
            if (track != null && neu.equals(sig)) return;
            stopp();
            try {
                short[] d = schleife(stufe, l, tropfen);
                AudioTrack t = new AudioTrack.Builder()
                        .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                        .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(RATE).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                        .setBufferSizeInBytes(d.length * 2).setTransferMode(AudioTrack.MODE_STATIC).build();
                t.write(d, 0, d.length);
                t.setLoopPoints(0, d.length, -1);
                t.setVolume(ansage ? 0f : 1f);
                t.play();
                track = t;
                sig = neu;
            } catch (Exception ignored) { }
        });
    }

    /** Ansage beginnt oder ist zu Ende (vom Sprecher, Haupt-Thread) */
    static void ansage(boolean an) {
        ansage = an;
        if (track != null) try { track.setVolume(an ? 0f : 1f); } catch (Exception ignored) { }
    }

    private static void stopp() {
        sig = "";
        if (track == null) return;
        try { track.setVolume(0f); track.stop(); } catch (Exception ignored) { }
        track.release();
        track = null;
    }

    /** Gleiche Rechnung wie taktPuffer(): Klick in der Mitte der Periode; mindestens 1 s lang, damit die Schleife sparsam läuft */
    static short[] schleife(int stufe, float laut, boolean tropfen) {
        double f = JE_S[stufe - 1], a = LAUT[stufe - 1] * laut, h = HOCH[stufe - 1], ph = 0;
        int n = (int) Math.round(RATE / f), mal = Math.max(1, (int) Math.ceil(f)), m = (int) Math.round(RATE * (tropfen ? .16 : .09));
        double[] p = new double[n];
        for (int i = 0; i < m; i++) {
            double x = i / (double) RATE, y;
            if (tropfen) {
                ph += 2 * Math.PI * 430 * h * (1 + .35 * Math.min(1, x / .05)) / RATE;
                y = 1.05 * Math.min(1, x / .004) * (Math.sin(ph) + .18 * Math.sin(2 * ph)) * Math.exp(-x / .032);
            } else y = Math.min(1, x / .0015) * (Math.sin(2 * Math.PI * 620 * h * x) * Math.exp(-x / .016) + .45 * Math.sin(2 * Math.PI * 1490 * h * x) * Math.exp(-x / .007));
            p[(Math.round(n / 2f) + i) % n] += a * y;
        }
        short[] d = new short[n * mal];
        for (int i = 0; i < n; i++) {
            double b = Math.abs(p[i]);
            if (b > .8) b = .8 + .19 * Math.tanh((b - .8) / .19);
            short s = (short) Math.round(Math.signum(p[i]) * b * 32767);
            for (int k = 0; k < mal; k++) d[k * n + i] = s;
        }
        return d;
    }
}
