package io.github.blocappbuilder.bloc;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Ansagen bei Lauf und Fahrt mit der Sprachausgabe von Android: spricht auch, wenn BLOC nicht vorne oder das Display dunkel ist (der WebView schweigt dann).
 * Musik anderer Apps wird währenddessen nur leiser. Nichts wird gespeichert; gesprochen wird mit der Sprachausgabe, die auf dem Handy eingestellt ist.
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
    private String letzte = "";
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
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { zuEnde(id); }
                @Override public void onError(String id) { zuEnde(id); }
                @Override public void onStop(String id, boolean unterbrochen) { zuEnde(id); }
            });
            fertig = true;
            for (PluginCall c : l) reden(c);
        }));
    }

    private static AudioAttributes attribute() {
        return new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
    }

    private void zuEnde(String id) { haupt.post(() -> { if (id != null && id.equals(letzte)) fokusWeg(); }); }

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
            String id = "bloc" + (++nr);
            letzte = id;
            int erg = tts.speak(text, Boolean.TRUE.equals(call.getBoolean("anhaengen", false)) ? TextToSpeech.QUEUE_ADD : TextToSpeech.QUEUE_FLUSH, new Bundle(), id);
            if (erg == TextToSpeech.SUCCESS) { call.resolve(); return; }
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
            if (tts != null && fertig) tts.stop();
            fokusWeg();
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); tts = null; }
        fokusWeg();
    }
}
