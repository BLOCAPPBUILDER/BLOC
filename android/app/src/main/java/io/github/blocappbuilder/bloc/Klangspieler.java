package io.github.blocappbuilder.bloc;

import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.media.MediaCodec;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.util.LruCache;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStreamReader;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Baut aus den Sprach-Bausteinen (assets/sprache/de|en, Stimmen Thorsten und Alba) eine fertige Ansage als WAV-Datei.
 * Die Datei spielt Sprecher dann wie jede andere Ansage ab (Audiofokus, Bluetooth-Weckton, Wecksperre bleiben dort).
 * Läuft auf einem Hintergrund-Thread. Klappt etwas nicht (Baustein fehlt, Opus nicht lesbar), liefert bauen() false
 * und Sprecher nimmt die Sprachausgabe des Handys.
 */
final class Klangspieler {
    private Klangspieler() { }

    private static final class Satz { final Map<String, String[]> clips = new HashMap<>(); }   // Schlüssel -> { Datei, Millisekunden }
    private static Satz de, en;
    private static boolean geladen = false;
    /** Entschlüsselte Bausteine (16 Bit, Mono), höchstens etwa 8 MB */
    private static final LruCache<String, short[]> pcm = new LruCache<String, short[]>(4 * 1024 * 1024) {
        @Override protected int sizeOf(String k, short[] v) { return v.length; }   // Kurzwerte: 4 Mi Einträge = 8 MB
    };
    private static int rate = 48000;

    static final class Plan { final boolean de; final List<Klangbau.Schritt> schritte; Plan(boolean d, List<Klangbau.Schritt> s) { de = d; schritte = s; } }

    private static synchronized void laden(Context c) {
        if (geladen) return;
        geladen = true;
        de = lesen(c, "de");
        en = lesen(c, "en");
    }

    private static Satz lesen(Context c, String sp) {
        Satz s = new Satz();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getAssets().open("sprache/" + sp + "/manifest.txt"), StandardCharsets.UTF_8))) {
            String z;
            while ((z = r.readLine()) != null) {
                String[] t = z.split("\t");
                if (t.length >= 3) s.clips.put(t[0], new String[]{t[1], t[2]});
            }
        } catch (Exception ignored) { }
        return s.clips.isEmpty() ? null : s;
    }

    /** Welche Sprache geht auf: zuerst die bevorzugte, dann die andere. null = nicht aus Bausteinen sprechbar */
    static Plan planen(Context c, String text, boolean bevorzugtDe) {
        laden(c);
        for (int i = 0; i < 2; i++) {
            boolean d = (i == 0) == bevorzugtDe;
            Satz s = d ? de : en;
            if (s == null) continue;
            List<Klangbau.Schritt> p = Klangbau.plan(text, s.clips.keySet(), d);
            if (p != null) return new Plan(d, p);
        }
        return null;
    }

    /** Schreibt die Ansage nach ziel. true = fertig */
    static boolean bauen(Context c, Plan plan, File ziel) {
        try {
            Satz s = plan.de ? de : en;
            String sp = plan.de ? "de" : "en";
            java.io.ByteArrayOutputStream roh = new java.io.ByteArrayOutputStream();
            for (Klangbau.Schritt st : plan.schritte) {
                short[] x = baustein(c, sp, st.schluessel, s.clips.get(st.schluessel)[0]);
                if (x == null) return false;
                schreiben(roh, x, x.length);
                int stille = rate * st.pauseMs / 1000;
                schreiben(roh, null, stille);
            }
            byte[] daten = roh.toByteArray();
            try (FileOutputStream o = new FileOutputStream(ziel)) {
                o.write(kopf(daten.length, rate));
                o.write(daten);
            }
            return true;
        } catch (Throwable e) {
            return false;
        }
    }

    private static void schreiben(java.io.ByteArrayOutputStream o, short[] x, int n) {
        ByteBuffer b = ByteBuffer.allocate(n * 2).order(ByteOrder.LITTLE_ENDIAN);
        for (int i = 0; i < n; i++) b.putShort(x == null ? 0 : x[i]);
        o.write(b.array(), 0, n * 2);
    }

    private static byte[] kopf(int len, int sr) {
        ByteBuffer b = ByteBuffer.allocate(44).order(ByteOrder.LITTLE_ENDIAN);
        b.put("RIFF".getBytes()).putInt(36 + len).put("WAVE".getBytes()).put("fmt ".getBytes()).putInt(16).putShort((short) 1).putShort((short) 1)
         .putInt(sr).putInt(sr * 2).putShort((short) 2).putShort((short) 16).put("data".getBytes()).putInt(len);
        return b.array();
    }

    private static short[] baustein(Context c, String sp, String schluessel, String datei) throws Exception {
        String k = sp + "/" + datei;
        short[] x = pcm.get(k);
        if (x != null) return x;
        x = entschluesseln(c, "sprache/" + k);
        if (x != null) pcm.put(k, x);
        return x;
    }

    /** Opus-Datei aus den Assets in 16-Bit-Mono lesen */
    private static short[] entschluesseln(Context c, String pfad) throws Exception {
        MediaExtractor ex = new MediaExtractor();
        MediaCodec dec = null;
        try (AssetFileDescriptor fd = c.getAssets().openFd(pfad)) {
            ex.setDataSource(fd.getFileDescriptor(), fd.getStartOffset(), fd.getLength());
            MediaFormat f = ex.getTrackFormat(0);
            ex.selectTrack(0);
            dec = MediaCodec.createDecoderByType(f.getString(MediaFormat.KEY_MIME));
            dec.configure(f, null, null, 0);
            dec.start();
            MediaCodec.BufferInfo bi = new MediaCodec.BufferInfo();
            java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
            boolean eingabeEnde = false, ausgabeEnde = false;
            int kanaele = 1;
            long ende = System.nanoTime() + 5_000_000_000L;
            while (!ausgabeEnde) {
                if (System.nanoTime() > ende) return null;
                if (!eingabeEnde) {
                    int ii = dec.dequeueInputBuffer(10000);
                    if (ii >= 0) {
                        ByteBuffer ib = dec.getInputBuffer(ii);
                        int n = ex.readSampleData(ib, 0);
                        if (n < 0) { dec.queueInputBuffer(ii, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM); eingabeEnde = true; }
                        else { dec.queueInputBuffer(ii, 0, n, ex.getSampleTime(), 0); ex.advance(); }
                    }
                }
                int oi = dec.dequeueOutputBuffer(bi, 10000);
                if (oi >= 0) {
                    ByteBuffer ob = dec.getOutputBuffer(oi);
                    byte[] t = new byte[bi.size];
                    ob.position(bi.offset); ob.get(t, 0, bi.size);
                    o.write(t, 0, t.length);
                    dec.releaseOutputBuffer(oi, false);
                    if ((bi.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) ausgabeEnde = true;
                } else if (oi == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                    MediaFormat of = dec.getOutputFormat();
                    if (of.containsKey(MediaFormat.KEY_SAMPLE_RATE)) rate = of.getInteger(MediaFormat.KEY_SAMPLE_RATE);
                    if (of.containsKey(MediaFormat.KEY_CHANNEL_COUNT)) kanaele = of.getInteger(MediaFormat.KEY_CHANNEL_COUNT);
                }
            }
            ByteBuffer b = ByteBuffer.wrap(o.toByteArray()).order(ByteOrder.LITTLE_ENDIAN);
            int n = b.remaining() / 2 / kanaele;
            short[] x = new short[n];
            for (int i = 0; i < n; i++) {
                int s = 0;
                for (int ch = 0; ch < kanaele; ch++) s += b.getShort();
                x[i] = (short) (s / kanaele);
            }
            return x;
        } finally {
            try { if (dec != null) { dec.stop(); dec.release(); } } catch (Exception ignored) { }
            ex.release();
        }
    }
}
