package io.github.blocappbuilder.bloc.wear;

import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;

import java.util.HashMap;
import java.util.Map;

/** Signaltöne über den Lautsprecher der Uhr (oder einen mit ihr verbundenen Kopfhörer), einmal berechnet; mischt sich zu laufender Musik */
final class Ton {
    private static final int RATE = 22050;
    private static final Map<String, short[]> fertig = new HashMap<>();
    private Ton() { }

    /** [Frequenz, Beginn ms, Dauer ms] */
    private static int[][] noten(String art) {
        switch (art) {
            case "work": return new int[][]{{880, 0, 140}, {1175, 150, 260}};
            case "done": return new int[][]{{784, 0, 160}, {988, 170, 160}, {1319, 340, 420}};
            case "tick": return new int[][]{{1000, 0, 60}};
            default: return new int[][]{{660, 0, 160}, {523, 170, 260}};   // rest, prep, blockrest
        }
    }

    private static synchronized short[] daten(String art) {
        short[] d = fertig.get(art);
        if (d != null) return d;
        int ende = 0;
        for (int[] n : noten(art)) ende = Math.max(ende, n[1] + n[2]);
        float[] f = new float[(ende + 40) * RATE / 1000];
        for (int[] n : noten(art)) {
            int a = n[1] * RATE / 1000, l = n[2] * RATE / 1000;
            for (int i = 0; i < l && a + i < f.length; i++) {
                double huelle = Math.min(1, i / (RATE * 0.005)) * Math.pow(1 - i / (double) l, 1.4);
                f[a + i] += 0.8 * huelle * (Math.sin(2 * Math.PI * n[0] * i / RATE) + 0.25 * Math.sin(4 * Math.PI * n[0] * i / RATE));
            }
        }
        d = new short[f.length];
        for (int i = 0; i < f.length; i++) d[i] = (short) (Math.max(-1, Math.min(1, f[i])) * 30000);
        fertig.put(art, d);
        return d;
    }

    static void spiele(String art) {
        new Thread(() -> {
            AudioTrack t = null;
            try {
                short[] d = daten(art);
                t = new AudioTrack.Builder()
                        .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                        .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(RATE).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                        .setBufferSizeInBytes(d.length * 2).setTransferMode(AudioTrack.MODE_STATIC).build();
                t.write(d, 0, d.length);
                t.play();
                Thread.sleep(d.length * 1000L / RATE + 250);
            } catch (Exception ignored) {
            } finally { if (t != null) t.release(); }
        }).start();
    }
}
