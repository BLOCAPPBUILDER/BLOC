package io.github.blocappbuilder.bloc;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.os.Handler;
import android.os.Looper;

import java.util.Random;

/**
 * Hält die Tonausgabe wach: Bluetooth-Boxen und Kopfhörer schlafen bei Stille ein und verschlucken dann kurze Signaltöne.
 * Spielt dafür ein unhörbar leises Rauschen (kein reines Nichts, sonst schalten manche Boxen trotzdem ab). Kein Audio-Fokus, Musik läuft weiter.
 */
final class Stille {
    private static final int RATE = 22050;
    private static final Handler haupt = new Handler(Looper.getMainLooper());
    private static AudioTrack track;
    private static final Runnable aus = Stille::stopp;

    private Stille() { }

    /** Ab jetzt so lange wach halten (ms); verlängert sich bei erneutem Aufruf */
    static void fuer(long ms) {
        haupt.post(() -> {
            haupt.removeCallbacks(aus);
            haupt.postDelayed(aus, ms);
            if (track != null) return;
            try {
                short[] d = new short[RATE];
                Random r = new Random(7);
                for (int i = 0; i < d.length; i++) d[i] = (short) (r.nextInt(5) - 2);
                AudioTrack t = new AudioTrack.Builder()
                        .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                        .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(RATE).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                        .setBufferSizeInBytes(d.length * 2).setTransferMode(AudioTrack.MODE_STATIC).build();
                t.write(d, 0, d.length);
                t.setLoopPoints(0, d.length, -1);
                t.play();
                track = t;
            } catch (Exception ignored) { }
        });
    }

    static void stopp() {
        if (track == null) return;
        try { track.stop(); } catch (Exception ignored) { }
        track.release();
        track = null;
    }
}
