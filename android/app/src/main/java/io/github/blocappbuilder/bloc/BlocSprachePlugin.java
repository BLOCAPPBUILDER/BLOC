package io.github.blocappbuilder.bloc;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Ansagen bei Lauf und Fahrt (die Arbeit macht Sprecher, den auch die Uhr über UhrTonService nutzt).
 *  - bereit(): schon beim Start wecken, damit die erste Ansage pünktlich kommt
 *  - sprechen({ text, de, anhaengen, pegel }): anhaengen = nach der laufenden Ansage, sonst wird sie abgebrochen
 *  - still(): sofort Ruhe
 *  - takt({ stufe, laut, tropfen }): Akustischer Taktgeber, 0 = still (Taktgeber)
 */
@CapacitorPlugin(name = "BlocSprache")
public class BlocSprachePlugin extends Plugin {
    @PluginMethod
    public void bereit(PluginCall call) { Sprecher.bereit(getContext()); call.resolve(); }

    @PluginMethod
    public void sprechen(PluginCall call) {
        Sprecher.sag(getContext(), call.getString("text", ""), Boolean.TRUE.equals(call.getBoolean("de", true)), Boolean.TRUE.equals(call.getBoolean("anhaengen", false)), call.getFloat("pegel", 1.6f), new Sprecher.Antwort() {
            @Override public void ok() { call.resolve(); }
            @Override public void fehler(String grund) { call.reject(grund); }
        });
    }

    @PluginMethod
    public void still(PluginCall call) { Sprecher.still(); call.resolve(); }

    @PluginMethod
    public void takt(PluginCall call) {
        Taktgeber.setze(call.getInt("stufe", 0), call.getFloat("laut", 1f), Boolean.TRUE.equals(call.getBoolean("tropfen", false)));
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() { Sprecher.still(); Taktgeber.setze(0, 1f, false); }
}
