package io.github.blocappbuilder.bloc;

import android.content.Intent;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

/**
 * Brücke zum Timer-Dienst (BlocTimerService).
 * zeigen({ titel, pause, fertig, txtPause, txtWeiter, modus:"timer"|"lauf", laufStart, schritte:[{ name, ende, dauer }] }) startet bzw. aktualisiert die Anzeige.
 * klangStand / klangSpiele / klangPlan: Signaltöne (Klaenge).
 * stoppen() nimmt alles weg. Ereignis „aktion“ ({ a:"pause"|"weiter" }): Knopf in der Benachrichtigung oder am Kopfhörer.
 */
@CapacitorPlugin(name = "BlocTimer")
public class BlocTimerPlugin extends Plugin {
    private static BlocTimerPlugin instanz = null;

    @Override
    public void load() { instanz = this; }

    static void aktionMelden(String a) {
        BlocTimerPlugin p = instanz;
        if (p == null) return;
        JSObject d = new JSObject();
        d.put("a", a);
        p.notifyListeners("aktion", d, true);
    }

    @PluginMethod
    public void zeigen(PluginCall call) {
        try {
            JSArray schritte = call.getArray("schritte", new JSArray());
            int n = Math.min(schritte.length(), 400);
            String[] namen = new String[n];
            String[] cover = new String[n];   // Cover für Uhren (JSON je Schritt, siehe UhrCover)
            long[] enden = new long[n], dauern = new long[n];
            for (int i = 0; i < n; i++) {
                JSONObject s = schritte.getJSONObject(i);
                namen[i] = s.optString("name", "");
                JSONObject cv = s.optJSONObject("cover");
                cover[i] = cv != null ? cv.toString() : "";
                enden[i] = s.optLong("ende", 0);
                dauern[i] = s.optLong("dauer", 0);
            }
            Intent it = new Intent(getContext(), BlocTimerService.class);
            it.putExtra(BlocTimerService.X_TITEL, call.getString("titel", "BLOC"));
            it.putExtra(BlocTimerService.X_NAMEN, namen);
            it.putExtra(BlocTimerService.X_COVER, cover);
            it.putExtra(BlocTimerService.X_ENDEN, enden);
            it.putExtra(BlocTimerService.X_DAUERN, dauern);
            it.putExtra(BlocTimerService.X_PAUSE, Boolean.TRUE.equals(call.getBoolean("pause", false)));
            it.putExtra(BlocTimerService.X_FERTIG, call.getString("fertig", ""));
            it.putExtra(BlocTimerService.X_TXT_PAUSE, call.getString("txtPause", "Pause"));
            it.putExtra(BlocTimerService.X_TXT_WEITER, call.getString("txtWeiter", "Weiter"));
            it.putExtra(BlocTimerService.X_MODUS, call.getString("modus", "timer"));
            Double ls = call.getDouble("laufStart", 0.0);
            it.putExtra(BlocTimerService.X_LAUF_START, ls == null ? 0L : ls.longValue());
            // Läuft der Dienst schon, bekommt er die Angaben direkt: aus dem Hintergrund darf man ihn nicht noch einmal starten
            getBridge().executeOnMainThread(() -> {
                try {
                    if (BlocTimerService.aktiv != null) BlocTimerService.aktiv.onStartCommand(it, 0, 0);
                    else ContextCompat.startForegroundService(getContext(), it);
                    call.resolve();
                } catch (Exception e) {
                    call.reject("Timer-Anzeige nicht möglich: " + e.getMessage());
                }
            });
        } catch (Exception e) {
            call.reject("Timer-Anzeige nicht möglich: " + e.getMessage());
        }
    }

    /** klangStand({ klang, laut }) merkt und lädt den Klangstil; klangSpiele({ …, art }) spielt sofort; klangPlan({ …, toene:[{ at, art }] }) ersetzt den Plan (leer = weg).
     *  Antwort: stumm = Medienlautstärke des Handys steht auf null */
    @PluginMethod
    public void klangStand(PluginCall call) { klangMerken(call); klangAntwort(call); }

    @PluginMethod
    public void klangSpiele(PluginCall call) {
        klangMerken(call);
        String art = call.getString("art", "");
        if (art != null && art.matches("[a-z]{1,20}")) Klaenge.spiele(art);
        klangAntwort(call);
    }

    @PluginMethod
    public void klangPlan(PluginCall call) {
        try {
            JSArray toene = call.getArray("toene", new JSArray());
            int m = Math.min(toene.length(), 2000);
            long[] at = new long[m];
            String[] art = new String[m];
            for (int i = 0; i < m; i++) {
                JSONObject c = toene.getJSONObject(i);
                at[i] = c.optLong("at", 0);
                art[i] = c.optString("art", "");
            }
            if (m > 0) klangMerken(call);
            Klaenge.plan(at, art);
            klangAntwort(call);
        } catch (Exception e) {
            call.reject("Töne nicht geplant: " + e.getMessage());
        }
    }

    private void klangMerken(PluginCall call) {
        Double l = call.getDouble("laut", 0.6);
        Klaenge.stand(getContext(), call.getString("klang", ""), l == null ? 0.6f : l.floatValue());
    }

    private void klangAntwort(PluginCall call) {
        JSObject o = new JSObject();
        o.put("stumm", Klaenge.handyStumm(getContext()));
        call.resolve(o);
    }

    @PluginMethod
    public void stoppen(PluginCall call) {
        getBridge().executeOnMainThread(() -> {
            BlocTimerService.aktiv = null;
            getContext().stopService(new Intent(getContext(), BlocTimerService.class));
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        if (instanz == this) instanz = null;
        Klaenge.plan(new long[0], new String[0]);
        getContext().stopService(new Intent(getContext(), BlocTimerService.class));
    }
}
