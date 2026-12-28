package io.github.blocappbuilder.bloc;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.SoundPool;
import android.media.ToneGenerator;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Process;
import android.os.SystemClock;

import java.io.File;
import java.util.HashMap;
import java.util.Map;

/**
 * Alle Signaltöne der App: Timer, Satzpause, Lauf und die Töne der Uhr-Apps. Fertige Klänge aus assets/klaenge (gebaut von scripts/klaenge-bauen.mjs),
 * abgespielt mit SoundPool auf einem eigenen Thread. Damit klingt es auf jedem Handy gleich, auch wenn die Webansicht gerade viel zu tun hat,
 * eine andere App vorne oder das Display dunkel ist. Kein Audio-Fokus: Musik anderer Apps läuft weiter.
 */
final class Klaenge {
    private static final String[] ARTEN = {"work", "rest", "blockrest", "prep", "done", "tick", "dong"};
    private static final Object PLAN = new Object();
    private static final Handler faden;
    static {
        HandlerThread t = new HandlerThread("bloc-klaenge", Process.THREAD_PRIORITY_AUDIO);
        t.start();
        faden = new Handler(t.getLooper());
    }
    /* nur auf dem Thread „bloc-klaenge“ */
    private static SoundPool pool;
    private static String geladen = "";
    private static float laut = 0.6f;
    private static final Map<String, Integer> ids = new HashMap<>();
    private static final Map<Integer, Boolean> bereit = new HashMap<>();
    private static int wartet = 0;
    private static long wartetBis = 0;

    private Klaenge() { }

    /** Klangstil („klangschale-1“ = Stil und Raum) und Lautstärke 0–1 merken und laden; klang leer = wie zuletzt */
    static void stand(Context c, String klang, float lautstaerke) {
        Context app = c.getApplicationContext();
        faden.post(() -> {
            SharedPreferences p = app.getSharedPreferences("bloc-klaenge", Context.MODE_PRIVATE);
            String k = klang;
            if (k == null || !k.matches("[a-z]{1,20}-[01]")) { k = p.getString("klang", "klangschale-1"); laut = p.getFloat("laut", 0.6f); }
            else {
                laut = Math.max(0f, Math.min(1f, lautstaerke));
                if (!k.equals(p.getString("klang", "")) || laut != p.getFloat("laut", -1f)) p.edit().putString("klang", k).putFloat("laut", laut).apply();
            }
            laden(app, k);
        });
    }

    private static void laden(Context app, String klang) {
        if (pool != null && klang.equals(geladen)) return;
        if (pool != null) pool.release();
        ids.clear();
        bereit.clear();
        geladen = klang;
        pool = new SoundPool.Builder().setMaxStreams(6).setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build();
        pool.setOnLoadCompleteListener((p, id, status) -> {   // kommt auf diesem Thread an (er hat den Looper)
            if (p != pool || status != 0) return;
            bereit.put(id, true);
            if (wartet == id) { wartet = 0; if (SystemClock.uptimeMillis() < wartetBis) p.play(id, laut, laut, 1, 0, 1f); }
        });
        for (String a : ARTEN) {
            try (AssetFileDescriptor fd = app.getAssets().openFd("klaenge/" + klang + "-" + a + ".ogg")) { ids.put(a, pool.load(fd, 1)); } catch (Exception ignored) { }
        }
        File alt = new File(app.getCacheDir(), "bloc-klang");   // bis 2026-12-26 lagen die Klänge im Cache
        File[] dateien = alt.listFiles();
        if (dateien != null) { for (File f : dateien) f.delete(); alt.delete(); }
    }

    /** Sofort spielen. Die Box oder der Kopfhörer bleibt danach noch kurz wach. */
    static void spiele(String art) {
        Stille.fuer(4000);
        faden.post(() -> jetzt(art));
    }

    private static void jetzt(String art) {
        Integer id = ids.get(art);
        if (pool == null || id == null) { einfach(art); return; }
        if (Boolean.TRUE.equals(bereit.get(id))) pool.play(id, laut, laut, 1, 0, 1f);
        else { wartet = id; wartetBis = SystemClock.uptimeMillis() + 800; }   // lädt noch: gleich danach, aber nicht verspätet
    }

    /** Alle kommenden Töne zu ihrer Uhrzeit (System.currentTimeMillis); ersetzt den vorigen Plan, leer = Plan weg */
    static void plan(long[] zeiten, String[] arten) {
        faden.post(() -> {
            faden.removeCallbacksAndMessages(PLAN);
            naechster(zeiten, arten, 0);
        });
    }

    private static void naechster(long[] zeiten, String[] arten, int ab) {
        long jetzt = System.currentTimeMillis();
        int i = ab;
        while (i < zeiten.length && zeiten[i] <= jetzt + 5) {
            if (zeiten[i] > jetzt - 700) jetzt(arten[i]);   // was länger vorbei ist, bleibt still
            i++;
        }
        if (i >= zeiten.length) { if (i > 0 && ab < i) Stille.fuer(6000); return; }
        long in = zeiten[i] - System.currentTimeMillis();
        Stille.fuer(Math.min(120000, Math.max(0, in) + 4000));   // Bluetooth-Boxen dürfen bis zum nächsten Ton nicht einschlafen
        final int n = i;
        faden.postAtTime(() -> naechster(zeiten, arten, n), PLAN, SystemClock.uptimeMillis() + Math.max(0, Math.min(in, 60000)));   // spätestens jede Minute neu an der Uhr ausrichten
    }

    /** true = Medienlautstärke des Handys steht auf null */
    static boolean handyStumm(Context c) {
        AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        return am != null && am.getStreamVolume(AudioManager.STREAM_MUSIC) == 0;
    }

    /** Klang nicht ladbar: schlichter Signalton statt Stille */
    private static void einfach(String art) {
        try {
            ToneGenerator t = new ToneGenerator(AudioManager.STREAM_MUSIC, Math.round(100 * laut));
            int ms = art.equals("tick") ? 60 : art.equals("done") ? 700 : 300;
            t.startTone(art.equals("work") ? ToneGenerator.TONE_DTMF_9 : ToneGenerator.TONE_DTMF_1, ms);
            faden.postDelayed(t::release, ms + 200);
        } catch (Exception ignored) { }
    }
}
