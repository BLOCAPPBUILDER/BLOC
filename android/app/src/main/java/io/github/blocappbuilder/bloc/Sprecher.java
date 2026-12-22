package io.github.blocappbuilder.bloc;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import java.io.File;
import java.io.FileOutputStream;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Ansagen bei Lauf und Fahrt mit der Sprachausgabe von Android: für BLOC selbst (BlocSprachePlugin) und für die Uhr, wenn sie allein misst (UhrTonService).
 * Spricht auch, wenn BLOC nicht vorne oder das Display dunkel ist. Musik anderer Apps wird währenddessen nur leiser.
 * Die Ansage entsteht erst vollständig als Datei im Zwischenspeicher und wird dann wie Musik abgespielt (danach gelöscht). Direkt gesprochen klang sie über
 * Bluetooth-Kopfhörer verzerrt und zu schnell: die Stimme kam stückweise, während das Handy bei dunklem Display bremst und der Kopfhörer gerade aufwacht.
 * Alles läuft auf dem Haupt-Thread.
 */
final class Sprecher {
    interface Antwort { void ok(); void fehler(String grund); }

    private static final Handler haupt = new Handler(Looper.getMainLooper());
    private static Context app;
    private static TextToSpeech tts;
    private static boolean fertig = false;
    private static final List<Runnable> wartend = new ArrayList<>();
    private static int nr = 0;
    /** Was noch kommt, in der Reihenfolge der Ansagen: Kennung -> Auftrag */
    private static final Map<String, Auftrag> offen = new LinkedHashMap<>();
    private static MediaPlayer spieler;
    private static AudioFocusRequest fokus;

    private static final class Auftrag { final String text; final File datei; boolean da = false, direkt = false; float pegel = 1.6f; Auftrag(String t, File d) { text = t; datei = d; } }
    /** Lautstärke der Ansagen (Faktor, 0,6–2,5), zuletzt vom Handy gesetzt; Uhr-Ansagen nutzen den zuletzt gesetzten Wert */
    private static volatile float pegelStand = 1.6f;
    private static android.media.audiofx.LoudnessEnhancer verstaerker;

    private Sprecher() { }

    /**
     * Wer ansagt, wenn Uhr und Handy zugleich messen: das Handy. Solange die App einen Lauf misst (oder im Countdown ist), meldet sie das
     * mit jedem Live-Stand an die Uhren (BlocUhrPlugin.laufLive, etwa alle 2 s); dann bleiben Ansagen der Uhr (Wear /bloc/ton/sprache, Garmin „sag“) still.
     * Kommt 10 s kein Stand mehr (App beendet), sagt wieder die Uhr an.
     */
    private static volatile long handyMisstBis = 0;
    static void handyLauf(boolean aktiv) { handyMisstBis = aktiv ? android.os.SystemClock.elapsedRealtime() + 10000 : 0; }
    static boolean handyMisst() { return android.os.SystemClock.elapsedRealtime() < handyMisstBis; }

    /** Schon vorher wecken, damit die erste Ansage pünktlich kommt */
    static void bereit(Context c) { haupt.post(() -> wecken(c)); }

    /** anhaengen = nach der laufenden Ansage, sonst wird sie abgebrochen */
    static void sag(Context c, String text, boolean de, boolean anhaengen, Antwort a) { sag(c, text, de, anhaengen, pegelStand, false, a); }

    static void sag(Context c, String text, boolean de, boolean anhaengen, float pegel, boolean energisch, Antwort a) {
        float p = Math.max(0.6f, Math.min(2.5f, pegel)) * (energisch ? 1.5f : 1f);
        pegelStand = Math.max(0.6f, Math.min(2.5f, pegel));
        haupt.post(() -> {
            wecken(c);
            Runnable los = () -> reden(text, de, anhaengen, p, a);
            if (fertig) los.run(); else wartend.add(los);
        });
    }

    /** Sofort Ruhe */
    static void still() {
        haupt.post(() -> {
            wartend.clear();
            leeren();
            fokusWeg();
        });
    }

    private static void wecken(Context c) {
        if (app == null) app = c.getApplicationContext();
        if (tts != null) return;
        fertig = false;
        tts = new TextToSpeech(app, status -> haupt.post(() -> {
            List<Runnable> l = new ArrayList<>(wartend);
            wartend.clear();
            if (status != TextToSpeech.SUCCESS || tts == null) {
                if (tts != null) { tts.shutdown(); tts = null; }   // beim nächsten Mal neu versuchen
                fertig = false;
                for (Runnable r : l) r.run();   // reden() meldet dann den Fehler
                return;
            }
            tts.setAudioAttributes(attribute());
            tts.setSpeechRate(1f);   // sonst gilt die Geschwindigkeit, die am Handy für Vorlesehilfen eingestellt ist
            tts.setPitch(1f);
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { haupt.post(() -> fertigGestellt(id)); }
                @Override public void onError(String id) { haupt.post(() -> misslungen(id)); }
                @Override public void onStop(String id, boolean unterbrochen) { haupt.post(() -> { Auftrag a = offen.get(id); if (a != null) weg(id, a); weiter(); }); }
            });
            fertig = true;
            for (Runnable r : l) r.run();
        }));
    }

    private static AudioAttributes attribute() {
        return new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
    }

    private static void fokusHolen() {
        AudioManager am = (AudioManager) app.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            if (fokus == null) fokus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(attribute()).build();
            am.requestAudioFocus(fokus);
        } else am.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
    }

    private static void fokusWeg() {
        if (app == null) return;
        AudioManager am = (AudioManager) app.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        if (Build.VERSION.SDK_INT >= 26) { if (fokus != null) am.abandonAudioFocusRequest(fokus); }
        else am.abandonAudioFocus(null);
    }

    /** Keine Stimme, die den Text ins Internet schickt: eine auf dem Gerät nehmen */
    private static void offline(Locale l) {
        try {
            android.speech.tts.Voice v = tts.getVoice();
            if (v == null || !v.isNetworkConnectionRequired()) return;
            for (android.speech.tts.Voice x : tts.getVoices()) {
                if (!x.isNetworkConnectionRequired() && x.getLocale().getLanguage().equals(l.getLanguage()) && !x.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) { tts.setVoice(x); return; }
            }
        } catch (Exception ignored) { }
    }

    private static final java.util.concurrent.ExecutorService BAUER = java.util.concurrent.Executors.newSingleThreadExecutor();

    private static void reden(String text, boolean de, boolean anhaengen, float pegel, Antwort antwort) {
        if (text == null || text.trim().isEmpty()) { if (antwort != null) antwort.ok(); return; }
        Klangspieler.Plan plan = null;
        try { plan = Klangspieler.planen(app, text, de); } catch (Throwable ignored) { }
        if (plan == null && (tts == null || !fertig)) { if (antwort != null) antwort.fehler("keine Sprachausgabe"); return; }
        Locale l = de ? Locale.GERMANY : Locale.UK;
        try {
            if (plan == null && tts.setLanguage(l) < TextToSpeech.LANG_AVAILABLE) { if (antwort != null) antwort.fehler("Sprache fehlt"); return; }
            if (plan == null) offline(l);
            fokusHolen();
            if (!anhaengen) leeren();
            Stille.fuer(12000);   // Bluetooth-Kopfhörer wecken, während die Stimme entsteht
            String id = "bloc" + (++nr);
            Auftrag a = new Auftrag(text, new File(app.getCacheDir(), "ansage-" + nr + ".wav"));
            a.pegel = pegel;
            offen.put(id, a);
            if (plan != null) {
                // Fertige Bausteine (Stimmen Thorsten und Alba): auf einem Hintergrund-Thread zusammensetzen, danach wie jede Ansage abspielen.
                // Klappt das nicht, spricht die Sprachausgabe des Handys denselben Text.
                final Klangspieler.Plan p = plan;
                BAUER.execute(() -> {
                    boolean ok = Klangspieler.bauen(app, p, a.datei);
                    haupt.post(() -> {
                        if (offen.get(id) != a) { try { a.datei.delete(); } catch (Exception ignored) { } return; }   // inzwischen abgebrochen
                        if (ok) { a.da = true; weiter(); }
                        else if (!ttsAuftrag(id, a, de)) { weg(id, a); weiter(); }
                    });
                });
                if (antwort != null) antwort.ok();
                return;
            }
            if (ttsAuftrag(id, a, de)) { if (antwort != null) antwort.ok(); return; }
            weg(id, a);
        } catch (Exception ignored) { }
        fokusWeg();
        if (tts != null) { tts.shutdown(); tts = null; fertig = false; }   // Dienst der Sprachausgabe weg: nächstes Mal neu verbinden
        if (antwort != null) antwort.fehler("Ansage nicht möglich");
    }

    /** Den Text mit der Sprachausgabe des Handys sprechen (erst als Datei, sonst direkt). false = nicht möglich */
    private static boolean ttsAuftrag(String id, Auftrag a, boolean de) {
        if (tts == null || !fertig) return false;
        Locale l = de ? Locale.GERMANY : Locale.UK;
        try {
            if (tts.setLanguage(l) < TextToSpeech.LANG_AVAILABLE) return false;
            offline(l);
            int erg = tts.synthesizeToFile(a.text, new Bundle(), a.datei, id);
            if (erg != TextToSpeech.SUCCESS) { a.direkt = true; erg = tts.speak(a.text, TextToSpeech.QUEUE_ADD, new Bundle(), id); }
            return erg == TextToSpeech.SUCCESS;
        } catch (Exception e) { return false; }
    }

    private static void weg(String id, Auftrag a) {
        offen.remove(id);
        try { a.datei.delete(); } catch (Exception ignored) { }
    }

    /** Datei fertig (oder direkt gesprochen zu Ende) */
    private static void fertigGestellt(String id) {
        Auftrag a = offen.get(id);
        if (a == null) return;
        if (a.direkt) weg(id, a); else a.da = true;
        weiter();
    }

    /** Keine Datei möglich: diese eine Ansage direkt sprechen */
    private static void misslungen(String id) {
        Auftrag a = offen.get(id);
        if (a == null) return;
        if (!a.direkt && tts != null) {
            a.direkt = true;
            if (tts.speak(a.text, TextToSpeech.QUEUE_ADD, new Bundle(), id) == TextToSpeech.SUCCESS) return;
        }
        weg(id, a);
        weiter();
    }

    /** Die vorderste Ansage abspielen, sobald sie fertig ist; ist nichts mehr da, darf die Musik wieder lauter */
    private static void weiter() {
        if (spieler != null) return;
        if (offen.isEmpty()) { fokusWeg(); return; }
        Map.Entry<String, Auftrag> e = offen.entrySet().iterator().next();
        String id = e.getKey();
        Auftrag a = e.getValue();
        if (!a.da) return;
        MediaPlayer m = new MediaPlayer();
        spieler = m;
        try {
            // Lautstärke: leiser = Player-Lautstärke; lauter = Loudness-Enhancer (die Bausteine sind schon fast ausgesteuert, ein reiner Faktor brächte nichts hörbares)
            if (!a.direkt) {
                if (a.pegel < 0.98f) m.setVolume(a.pegel, a.pegel);
                else if (a.pegel > 1.02f) {
                    boolean ok = false;
                    try {
                        verstaerker = new android.media.audiofx.LoudnessEnhancer(m.getAudioSessionId());
                        verstaerker.setTargetGain(Math.round(2000f * (float) Math.log10(a.pegel)));
                        verstaerker.setEnabled(true);
                        ok = true;
                    } catch (Throwable t) { if (verstaerker != null) { try { verstaerker.release(); } catch (Throwable ignored) { } verstaerker = null; } }
                    if (!ok) verstaerken(a.datei, a.pegel);
                }
            }
            m.setAudioAttributes(attribute());
            m.setWakeMode(app, PowerManager.PARTIAL_WAKE_LOCK);   // bei dunklem Display nicht stocken
            m.setDataSource(a.datei.getAbsolutePath());
            m.setOnCompletionListener(x -> { if (spieler == x) { spielerWeg(); weg(id, a); weiter(); } });
            m.setOnErrorListener((x, w, n) -> { if (spieler == x) { spielerWeg(); a.da = false; misslungen(id); } return true; });
            m.setOnPreparedListener(x -> haupt.postDelayed(() -> { if (spieler == x) try { x.start(); } catch (Exception ex) { spielerWeg(); weg(id, a); weiter(); } }, 250));   // der Kopfhörer ist durch Stille schon wach
            m.prepareAsync();
        } catch (Exception ex) { spielerWeg(); a.da = false; misslungen(id); }
    }

    /** Die Ansage-Datei (16-Bit-WAV) lauter machen: Faktor mit weichem Begrenzer, damit nichts übersteuert. Fehler = Datei bleibt, wie sie ist */
    private static void verstaerken(File f, float g) {
        try {
            byte[] b = new byte[(int) f.length()];
            try (java.io.FileInputStream in = new java.io.FileInputStream(f)) { int o = 0, n; while (o < b.length && (n = in.read(b, o, b.length - o)) > 0) o += n; }
            int p = 12, daten = -1, len = 0;
            while (p + 8 <= b.length) {
                int n = (b[p + 4] & 255) | (b[p + 5] & 255) << 8 | (b[p + 6] & 255) << 16 | (b[p + 7] & 255) << 24;
                if (b[p] == 'd' && b[p + 1] == 'a' && b[p + 2] == 't' && b[p + 3] == 'a') { daten = p + 8; len = n < 0 || daten + n > b.length ? b.length - daten : n; break; }
                p += 8 + n + (n & 1);
            }
            if (daten < 0) return;
            for (int i = daten; i + 1 < daten + len; i += 2) {
                float x = (short) ((b[i] & 255) | (b[i + 1] << 8)) / 32768f * g;
                float a = Math.abs(x);
                if (a > 0.6f) a = 0.6f + 0.4f * (float) Math.tanh((a - 0.6f) / 0.4f);
                short y = (short) Math.round(Math.signum(x) * Math.min(a, 1f) * 32767f);
                b[i] = (byte) (y & 255); b[i + 1] = (byte) ((y >> 8) & 255);
            }
            try (FileOutputStream out = new FileOutputStream(f)) { out.write(b); }
        } catch (Throwable ignored) { }
    }

    private static void spielerWeg() {
        MediaPlayer m = spieler;
        spieler = null;
        if (verstaerker != null) { try { verstaerker.release(); } catch (Throwable ignored) { } verstaerker = null; }
        if (m == null) return;
        try { m.stop(); } catch (Exception ignored) { }
        m.release();
    }

    /** Alles abbrechen: laufende und wartende Ansagen */
    private static void leeren() {
        Map<String, Auftrag> l = new LinkedHashMap<>(offen);
        offen.clear();
        for (Auftrag a : l.values()) try { a.datei.delete(); } catch (Exception ignored) { }
        if (tts != null && fertig) tts.stop();
        spielerWeg();
    }
}
