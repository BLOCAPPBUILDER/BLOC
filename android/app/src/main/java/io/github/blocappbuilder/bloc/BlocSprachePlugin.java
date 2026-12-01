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

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Ansagen bei Lauf und Fahrt mit der Sprachausgabe von Android: spricht auch, wenn BLOC nicht vorne oder das Display dunkel ist (der WebView schweigt dann).
 * Musik anderer Apps wird währenddessen nur leiser; gesprochen wird mit der Sprachausgabe, die auf dem Handy eingestellt ist.
 * Die Ansage entsteht erst vollständig als Datei im Zwischenspeicher und wird dann wie Musik abgespielt (danach gelöscht). Direkt gesprochen klang sie über
 * Bluetooth-Kopfhörer verzerrt und zu schnell: die Stimme kam stückweise, während das Handy bei dunklem Display bremst und der Kopfhörer gerade aufwacht.
 *  - bereit(): schon beim Start wecken, damit die erste Ansage pünktlich kommt
 *  - sprechen({ text, de, anhaengen }): anhaengen = nach der laufenden Ansage, sonst wird sie abgebrochen
 *  - still(): sofort Ruhe
 */
@CapacitorPlugin(name = "BlocSprache")
public class BlocSprachePlugin extends Plugin {
    private final Handler haupt = new Handler(Looper.getMainLooper());
    private TextToSpeech tts;
    private boolean fertig = false;
    private final List<PluginCall> wartend = new ArrayList<>();
    private int nr = 0;
    /** Was noch kommt, in der Reihenfolge der Ansagen: Kennung -> Auftrag */
    private final Map<String, Auftrag> offen = new LinkedHashMap<>();
    private MediaPlayer spieler;
    private static final class Auftrag { final String text; final Locale sprache; final File datei; boolean da = false, direkt = false; Auftrag(String t, Locale l, File d) { text = t; sprache = l; datei = d; } }
    private AudioFocusRequest fokus;

    private void wecken() {   // nur auf dem Haupt-Thread
        if (tts != null) return;
        fertig = false;
        tts = new TextToSpeech(getContext().getApplicationContext(), status -> haupt.post(() -> {
            List<PluginCall> l = new ArrayList<>(wartend);
            wartend.clear();
            if (status != TextToSpeech.SUCCESS || tts == null) {
                if (tts != null) { tts.shutdown(); tts = null; }   // beim nächsten Mal neu versuchen
                for (PluginCall c : l) c.reject("keine Sprachausgabe");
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
            for (PluginCall c : l) reden(c);
        }));
    }

    private static AudioAttributes attribute() {
        return new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
    }

    private void weg(String id, Auftrag a) {
        offen.remove(id);
        try { a.datei.delete(); } catch (Exception ignored) { }
    }

    /** Datei fertig (oder direkt gesprochen zu Ende) */
    private void fertigGestellt(String id) {
        Auftrag a = offen.get(id);
        if (a == null) return;
        if (a.direkt) weg(id, a); else a.da = true;
        weiter();
    }

    /** Keine Datei möglich: diese eine Ansage direkt sprechen */
    private void misslungen(String id) {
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
    private void weiter() {
        if (spieler != null) return;
        if (offen.isEmpty()) { fokusWeg(); return; }
        Map.Entry<String, Auftrag> e = offen.entrySet().iterator().next();
        String id = e.getKey();
        Auftrag a = e.getValue();
        if (!a.da) return;
        MediaPlayer m = new MediaPlayer();
        spieler = m;
        try {
            m.setAudioAttributes(attribute());
            m.setWakeMode(getContext().getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);   // bei dunklem Display nicht stocken
            m.setDataSource(a.datei.getAbsolutePath());
            m.setOnCompletionListener(x -> { if (spieler == x) { spielerWeg(); weg(id, a); weiter(); } });
            m.setOnErrorListener((x, w, n) -> { if (spieler == x) { spielerWeg(); a.da = false; misslungen(id); } return true; });
            m.setOnPreparedListener(x -> haupt.postDelayed(() -> { if (spieler == x) try { x.start(); } catch (Exception ex) { spielerWeg(); weg(id, a); weiter(); } }, 250));   // der Kopfhörer ist durch Stille schon wach
            m.prepareAsync();
        } catch (Exception ex) { spielerWeg(); a.da = false; misslungen(id); }
    }

    private void spielerWeg() {
        MediaPlayer m = spieler;
        spieler = null;
        if (m == null) return;
        try { m.stop(); } catch (Exception ignored) { }
        m.release();
    }

    /** Alles abbrechen: laufende und wartende Ansagen */
    private void leeren() {
        Map<String, Auftrag> l = new LinkedHashMap<>(offen);
        offen.clear();
        for (Auftrag a : l.values()) try { a.datei.delete(); } catch (Exception ignored) { }
        if (tts != null && fertig) tts.stop();
        spielerWeg();
    }

    private void fokusHolen() {
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        if (Build.VERSION.SDK_INT >= 26) {
            if (fokus == null) fokus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(attribute()).build();
            am.requestAudioFocus(fokus);
        } else am.requestAudioFocus(null, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
    }

    private void fokusWeg() {
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return;
        if (Build.VERSION.SDK_INT >= 26) { if (fokus != null) am.abandonAudioFocusRequest(fokus); }
        else am.abandonAudioFocus(null);
    }

    /** Keine Stimme, die den Text ins Internet schickt: eine auf dem Gerät nehmen */
    private void offline(Locale l) {
        try {
            android.speech.tts.Voice v = tts.getVoice();
            if (v == null || !v.isNetworkConnectionRequired()) return;
            for (android.speech.tts.Voice x : tts.getVoices()) {
                if (!x.isNetworkConnectionRequired() && x.getLocale().getLanguage().equals(l.getLanguage()) && !x.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) { tts.setVoice(x); return; }
            }
        } catch (Exception ignored) { }
    }

    private void reden(PluginCall call) {
        String text = call.getString("text", "");
        if (text == null || text.trim().isEmpty()) { call.resolve(); return; }
        Locale l = Boolean.TRUE.equals(call.getBoolean("de", true)) ? Locale.GERMANY : Locale.UK;
        try {
            if (tts.setLanguage(l) < TextToSpeech.LANG_AVAILABLE) { call.reject("Sprache fehlt"); return; }
            offline(l);
            fokusHolen();
            if (!Boolean.TRUE.equals(call.getBoolean("anhaengen", false))) leeren();
            Stille.fuer(12000);   // Bluetooth-Kopfhörer wecken, während die Stimme entsteht
            String id = "bloc" + (++nr);
            Auftrag a = new Auftrag(text, l, new File(getContext().getCacheDir(), "ansage-" + nr + ".wav"));
            offen.put(id, a);
            int erg = tts.synthesizeToFile(text, new Bundle(), a.datei, id);
            if (erg != TextToSpeech.SUCCESS) { a.direkt = true; erg = tts.speak(text, TextToSpeech.QUEUE_ADD, new Bundle(), id); }
            if (erg == TextToSpeech.SUCCESS) { call.resolve(); return; }
            weg(id, a);
        } catch (Exception ignored) { }
        fokusWeg();
        if (tts != null) { tts.shutdown(); tts = null; fertig = false; }   // Dienst der Sprachausgabe weg: nächstes Mal neu verbinden
        call.reject("Ansage nicht möglich");
    }

    @PluginMethod
    public void bereit(PluginCall call) {
        haupt.post(() -> { wecken(); call.resolve(); });
    }

    @PluginMethod
    public void sprechen(PluginCall call) {
        haupt.post(() -> {
            wecken();
            if (fertig) reden(call); else wartend.add(call);
        });
    }

    @PluginMethod
    public void still(PluginCall call) {
        haupt.post(() -> {
            for (PluginCall c : wartend) c.resolve();
            wartend.clear();
            leeren();
            fokusWeg();
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        leeren();
        if (tts != null) { tts.shutdown(); tts = null; }
        fokusWeg();
    }
}
