package io.github.blocappbuilder.bloc.wear;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONObject;

import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;

/**
 * Ein laufendes Satz-Training auf der Uhr: Kennung (sid) fürs Handy und je Übung die eingetragenen Sätze.
 * Bleibt gespeichert, damit man nach dem Verlassen des Screens oder der App dort weitermacht (bis 4 Stunden nach dem letzten Satz).
 */
final class Sitzung {
    private static final String ABLAGE = "satzTraining";
    private static final long OFFEN_MS = 4 * 3600_000L;

    final String workout, sid;
    long letzte = 0;
    private final Map<String, Integer> saetze = new HashMap<>();
    /** Test 31, 5: davon nicht bestanden (✕), für den Abschluss „3 von 4 Sätzen“ */
    private final Map<String, Integer> verfehlt = new HashMap<>();

    private Sitzung(String workout, String sid) { this.workout = workout; this.sid = sid; }

    int saetze(String uebung) { Integer n = saetze.get(uebung); return n == null ? 0 : n; }
    int verfehlt(String uebung) { Integer n = verfehlt.get(uebung); return n == null ? 0 : Math.min(n, saetze(uebung)); }
    int gesamt() { int n = 0; for (int x : saetze.values()) n += x; return n; }

    /** Übungen mit mindestens einem Satz */
    int uebungen() { int n = 0; for (int x : saetze.values()) if (x > 0) n++; return n; }

    private static SharedPreferences ablage(Context c) { return c.getSharedPreferences(ABLAGE, Context.MODE_PRIVATE); }

    /** Weiter mit dem offenen Training dieses BLOCs, sonst ein neues */
    static Sitzung fuer(Context c, String workout) {
        try {
            String t = ablage(c).getString("offen", null);
            if (t != null) {
                JSONObject o = new JSONObject(t);
                if (workout.equals(o.optString("workout")) && System.currentTimeMillis() - o.optLong("letzte") < OFFEN_MS) {
                    Sitzung s = new Sitzung(workout, o.getString("sid"));
                    s.letzte = o.optLong("letzte");
                    JSONObject m = o.getJSONObject("saetze");
                    for (Iterator<String> i = m.keys(); i.hasNext(); ) { String k = i.next(); s.saetze.put(k, m.getInt(k)); }
                    JSONObject v = o.optJSONObject("verfehlt");
                    if (v != null) for (Iterator<String> i = v.keys(); i.hasNext(); ) { String k = i.next(); s.verfehlt.put(k, v.getInt(k)); }
                    return s;
                }
            }
        } catch (Exception ignored) { }
        return new Sitzung(workout, "u" + System.currentTimeMillis());
    }

    /** Stand vom Handy übernehmen (dort eingetragene oder gelöschte Sätze) */
    void setze(String uebung, int n) { saetze.put(uebung, n); }
    void setzeVerfehlt(String uebung, int n) { verfehlt.put(uebung, Math.max(0, n)); }

    void satz(Context c, String uebung, long at, boolean x) {
        saetze.put(uebung, saetze(uebung) + 1);
        if (x) setzeVerfehlt(uebung, verfehlt(uebung) + 1);
        letzte = at;
        sichern(c);
    }
    /** Beim Korrigieren doch noch bestanden */
    void bestanden(Context c, String uebung) { setzeVerfehlt(uebung, verfehlt(uebung) - 1); sichern(c); }

    private void sichern(Context c) {
        try {
            JSONObject o = new JSONObject(), m = new JSONObject(), v = new JSONObject();
            for (Map.Entry<String, Integer> e : verfehlt.entrySet()) if (e.getValue() > 0) v.put(e.getKey(), e.getValue());
            for (Map.Entry<String, Integer> e : saetze.entrySet()) m.put(e.getKey(), e.getValue());
            o.put("workout", workout); o.put("sid", sid); o.put("letzte", letzte); o.put("saetze", m); o.put("verfehlt", v);
            ablage(c).edit().putString("offen", o.toString()).apply();
        } catch (Exception ignored) { }
    }

    /** Das Handy hat dieses Training gespeichert: auch wenn es auf der Uhr gerade nicht offen ist, beginnt das nächste neu */
    static void beendenFalls(Context c, String sid) {
        try {
            String t = ablage(c).getString("offen", null);
            if (t != null && sid.equals(new JSONObject(t).optString("sid"))) ablage(c).edit().remove("offen").apply();
        } catch (Exception ignored) { }
    }

    /** Abgeschlossen: das nächste Mal beginnt ein neues Training */
    void beenden(Context c) { ablage(c).edit().remove("offen").apply(); }
}
