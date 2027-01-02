package io.github.blocappbuilder.bloc.wear;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Was die Uhr anzeigt: Programm (Play), Favoriten, BLOCs und Katalog, Timer.
 * Kommt vom Handy (BLOC-App, Pfad /bloc/uhr als JSON). Solange nichts da ist, zeigt die Uhr Beispieldaten.
 * Gebaut wird nur in der App – die Uhr wählt aus und startet.
 */
final class Daten {

    static final class Uebung {
        String id = "", name = "", fig = "", zuletzt = "";
        int saetze = 3, wdh = 10;
        /** Satzzahl in der Leichtwoche (0 = keine) */
        int saetzeLeicht = 0;
        float kg = 0;
        /** Pause in Sekunden und Gewichtsschritt dieser Übung (wie auf dem Handy) */
        int pause = 90;
        float schritt = 2.5f;
        /** mit Gewicht; zeit: wdh sind Sekunden; tipp: auf dem Handy wartet ein Vorschlag */
        boolean mitKg = false, zeit = false, tipp = false;
        /** Test 30: nach Zeit laufen je Satz n × wdh Sekunden mit np Sekunden dazwischen; seite: links und rechts; bl: gleiche Kennung = Supersatz oder Zirkel */
        int n = 1, np = 5;
        boolean seite = false;
        String bl = "";
        /** Gewichtsvorschlag des Handys vor Satz 1 (Test 20, L); hatTipp: er ist noch offen */
        boolean hatTipp = false;
        float tippKg = 0;
        int tippWdh = 0, tippSaetze = 0;
        String einheit() { return zeit ? "s" : Texte.s("Wdh.", "reps"); }
    }

    /** heute als JJJJ-MM-TT */
    static String heuteTag() { return new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.ROOT).format(new java.util.Date()); }

    static final class Schritt {
        String ph = "work", name = "", fig = "", block = "";
        int d = 30, r = 1, n = 1;
        /** Test 31, 4: Zeit-Übung aus einem BLOC: Satz, von, Wiederholung, von, Seite (1 links, 2 rechts); satzN 0 = eigener Timer, dann zählt die Runde */
        int satz = 0, satzN = 0, wdh = 0, wdhN = 0, seite = 0;
        Schritt(String ph, int d, String name, String fig, String block, int r, int n) {
            this.ph = ph; this.d = d; this.name = name; this.fig = fig; this.block = block; this.r = r; this.n = n;
        }
    }

    static final class Workout {
        String id = "", name = "", info = "", art = "timer";   // "timer" oder "saetze"
        final List<Uebung> uebungen = new ArrayList<>();
        /** Tage mit Leichtwoche */
        /** Rubrik im Katalog (Ganzkörper, Brust …), leer = keine */
        String gruppe = "";
        private List<String> figuren;
        /** Übungen mit Strichfigur in der Reihenfolge des Workouts, jede einmal */
        List<String> figuren() {
            if (figuren == null) {
                figuren = new ArrayList<>();
                for (Uebung u : uebungen) if (!figuren.contains(u.fig) && Figur.hole(u.fig) != null) figuren.add(u.fig);
                for (Schritt s : schritte) if (s.ph.equals("work") && !s.fig.isEmpty() && !figuren.contains(s.fig) && Figur.hole(s.fig) != null) figuren.add(s.fig);
            }
            return figuren;
        }
        /** Freies Training: die Übungen mit Stern, einzeln wählbar; es endet nie von selbst */
        boolean frei = false;
        final List<String> leicht = new ArrayList<>();
        boolean leichtHeute() { return leicht.contains(heuteTag()); }
        int saetze(Uebung u) { return u.saetzeLeicht > 0 && leichtHeute() ? u.saetzeLeicht : u.saetze; }
        final List<Schritt> schritte = new ArrayList<>();
        boolean mitUebungen() { for (Schritt s : schritte) if (!s.name.isEmpty()) return true; return false; }
    }

    /** Ein Wert einer Laufart (Zeit, Strecke, Anzahl …), auf der Uhr änderbar */
    static final class Feld {
        String k = "", name = "", f = "anz", wKey = "", wWert = "";
        int v, lo, hi, st = 1;
        String wahl = "";
        final List<String[]> optionen = new ArrayList<>();
        Feld kopie() { Feld x = new Feld(); x.k = k; x.name = name; x.f = f; x.wKey = wKey; x.wWert = wWert; x.v = v; x.lo = lo; x.hi = hi; x.st = st; x.wahl = wahl; x.optionen.addAll(optionen); return x; }
    }
    /** Werte der sichtbaren Felder (die zur Wahl passen), dazu je Wert die Einheit unter „…_f“ */
    static JSONObject werte(List<Feld> alle) {
        JSONObject v = new JSONObject();
        try {
            for (Feld f : alle) {
                boolean ok = f.wKey.isEmpty();
                for (Feld g : alle) if (g.k.equals(f.wKey) && g.wahl.equals(f.wWert)) ok = true;
                if (!ok) continue;
                if (f.f.equals("wahl")) v.put(f.k, f.wahl); else { v.put(f.k, f.v); v.put(f.k + "_f", f.f); }
            }
        } catch (Exception ignored) { }
        return v;
    }

    /** Laufart bzw. Fahrtart wie auf dem Handy */
    static final class Laufart {
        String typ = "", name = "", unter = "";
        boolean akt;
        final List<Feld> felder = new ArrayList<>();
        /** Termin im Kalender (Test 20, E): Kennung, Tag und Ziel; leer = keiner */
        String termin = "", tag = "";
        boolean rad = false;
        JSONObject ziel = null;
    }
    private final List<Laufart> laufTermine = new ArrayList<>();
    /** Lauf oder Fahrt, die heute im Kalender steht (null = keine) */
    Laufart laufHeute() { for (Laufart l : laufTermine) if (l.tag.equals(heuteTag())) return l; return null; }

    /** lauf, rad: alle Arten; laufFavs: Favoriten mit ihren eigenen Werten (rad je Eintrag) */
    final List<Laufart> lauf = new ArrayList<>(), rad = new ArrayList<>(), laufFavs = new ArrayList<>();

    private static void laufarten(JSONArray a, List<Laufart> ziel) throws Exception {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.getJSONObject(i);
            Laufart l = new Laufart();
            l.typ = o.optString("typ"); l.name = o.optString("n"); l.unter = o.optString("u"); l.akt = o.optInt("akt") == 1; l.rad = o.optInt("rad") == 1;
            JSONArray f = o.optJSONArray("f");
            if (f != null) for (int k = 0; k < f.length(); k++) {
                JSONObject x = f.getJSONObject(k);
                Feld e = new Feld();
                e.k = x.optString("k"); e.name = x.optString("l"); e.f = x.optString("f");
                JSONArray w = x.optJSONArray("w");
                if (w != null && w.length() > 1) { e.wKey = w.optString(0); e.wWert = w.optString(1); }
                if (e.f.equals("wahl")) {
                    e.wahl = x.optString("v");
                    JSONArray op = x.optJSONArray("o");
                    if (op != null) for (int q = 0; q < op.length(); q++) e.optionen.add(new String[]{op.getJSONArray(q).optString(0), op.getJSONArray(q).optString(1)});
                } else { e.v = x.optInt("v"); e.lo = x.optInt("lo"); e.hi = x.optInt("hi", 100); e.st = Math.max(1, x.optInt("st", 1)); }
                l.felder.add(e);
            }
            ziel.add(l);
        }
    }

    static final class Tag { String name = "", info = ""; Workout w; }

    String programmName = "", programmInfo = "";
    private Workout heute;
    /** Tag, für den „heute“ gilt, und was an den nächsten Tagen im Kalender steht (Tag → BLOC) */
    private String heuteFuer = "";
    private final java.util.Map<String, String> termine = new java.util.HashMap<>();
    /** Teile des Trainings in ihrer Reihenfolge (Aufwärmen, Hauptteil …), je Tag; „“ = heute laut Handy. teile = wie viele es insgesamt sind */
    private final java.util.Map<String, List<String>> ketten = new java.util.HashMap<>();
    private final java.util.Map<String, Integer> teile = new java.util.HashMap<>();
    private String ketteTag() { return heuteFuer.isEmpty() || heuteFuer.equals(heuteTag()) ? "" : heuteTag(); }
    /** Noch offene Teile von heute, leer = nur der Hauptteil */
    List<Workout> kette() {
        List<Workout> l = new ArrayList<>();
        List<String> k = ketten.get(ketteTag());
        Workout h = heute();
        if (k == null || h == null) return l;
        for (String id : k) {
            if (id.equals(h.id)) { l.add(h); continue; }
            for (Workout w : vorrat) if (w.id.equals(id)) { l.add(w); break; }
        }
        int ab = -1;   // was auf der Uhr schon gemacht ist (das Handy weiß es vielleicht noch nicht), fällt vorn weg
        for (int i = 0; i < l.size(); i++) if (gemacht.contains(heuteTag() + l.get(i).id)) ab = i;
        return ab < 0 ? l : new ArrayList<>(l.subList(ab + 1, l.size()));
    }
    int teile() { Integer n = teile.get(ketteTag()); return n == null ? 0 : n; }
    /** Heute auf der Uhr abgeschlossene Teile (Tag + Kennung) */
    static final java.util.Set<String> gemacht = new java.util.HashSet<>();
    private void kette(String tag, JSONObject o) {
        JSONArray a = o.optJSONArray("kette");
        if (a == null) return;
        List<String> l = new ArrayList<>();
        for (int i = 0; i < a.length(); i++) l.add(a.optString(i));
        ketten.put(tag, l);
        teile.put(tag, o.optInt("teile", l.size()));
    }
    private final List<Workout> vorrat = new ArrayList<>();

    /** Der BLOC von heute wie auf der Startseite des Handys; null, wenn heute nichts ansteht */
    Workout heute() {
        if (heuteFuer.isEmpty() || heuteFuer.equals(heuteTag())) return heute;
        String id = termine.get(heuteTag());
        if (id != null) for (Workout w : vorrat) if (w.id.equals(id)) return w;
        return null;
    }
    /** Freies Training (Übungen mit Stern) oder null */
    Workout frei = null;
    final List<Tag> tage = new ArrayList<>();
    final List<Workout> favoriten = new ArrayList<>(), workoutBlocs = new ArrayList<>(), workoutKatalog = new ArrayList<>(),
            mobBlocs = new ArrayList<>(), mobKatalog = new ArrayList<>(), timer = new ArrayList<>();
    int hfMax = 190;
    /** Puls-Grenze des Coachs (0 = Coach aus oder Maximalpuls unbekannt) */
    int grenze = 0;
    /** Signaltöne sind auf dem Handy eingeschaltet */
    boolean ton = true;
    boolean vomHandy = false;
    /** Sprache der App auf dem Handy („de“ oder „en“), leer bei älterer Handy-App */
    String lang = "";
    /** Ansagen wie auf dem Handy (alle je km; was: km, pace, schnitt, zeit, kcal, hm, puls); je 0 = aus. Gilt für Läufe, die die Uhr allein misst */
    static int ansageJe = 0;
    static final java.util.Set<String> ansageWas = new java.util.HashSet<>();

    // ---------- vom Handy ----------
    /** Darstellung der Handy-App (für „Design: Wie Handy“) */
    static boolean handyHell = false;

    static Daten ausJson(String text) {
        try {
            JSONObject o = new JSONObject(text);
            Daten d = new Daten();
            d.vomHandy = true;
            d.hfMax = o.optInt("hfmax", 190);
            handyHell = o.optInt("hell", 0) == 1;
            d.lang = o.optString("lang");
            d.grenze = o.optInt("grenze", 0);
            d.ton = o.optInt("ton", 1) == 1;
            JSONObject an = o.optJSONObject("ansage");
            if (an != null) {
                ansageJe = Math.max(0, an.optInt("je", 0));
                ansageWas.clear();
                JSONArray w = an.optJSONArray("was");
                if (w != null) for (int i = 0; i < w.length(); i++) ansageWas.add(w.optString(i));
            }
            JSONObject p = o.optJSONObject("programm");
            if (p != null) {
                d.programmName = p.optString("name");
                d.programmInfo = p.optString("info");
                if (p.has("heute")) d.heute = workout(p.getJSONObject("heute"));
                d.heuteFuer = p.optString("tag");
                d.kette("", p);
                liste(p.optJSONArray("vorrat"), d.vorrat);
                JSONArray te = p.optJSONArray("termine");
                if (te != null) for (int i = 0; i < te.length(); i++) { d.termine.put(te.getJSONObject(i).optString("tag"), te.getJSONObject(i).optString("id")); d.kette(te.getJSONObject(i).optString("tag"), te.getJSONObject(i)); }
                JSONArray t = p.optJSONArray("tage");
                if (t != null) for (int i = 0; i < t.length(); i++) {
                    JSONObject x = t.getJSONObject(i);
                    Tag tag = new Tag();
                    tag.name = x.optString("name"); tag.info = x.optString("info");
                    if (x.has("w")) tag.w = workout(x.getJSONObject("w"));
                    d.tage.add(tag);
                }
            }
            liste(o.optJSONArray("favoriten"), d.favoriten);
            if (o.optJSONObject("frei") != null) d.frei = workout(o.getJSONObject("frei"));
            JSONObject w = o.optJSONObject("workout");
            if (w != null) { liste(w.optJSONArray("blocs"), d.workoutBlocs); liste(w.optJSONArray("katalog"), d.workoutKatalog); }
            JSONObject m = o.optJSONObject("mobility");
            if (m != null) { liste(m.optJSONArray("blocs"), d.mobBlocs); liste(m.optJSONArray("katalog"), d.mobKatalog); }
            liste(o.optJSONArray("timer"), d.timer);
            laufarten(o.optJSONArray("lauf"), d.lauf);
            laufarten(o.optJSONArray("rad"), d.rad);
            laufarten(o.optJSONArray("laufFavs"), d.laufFavs);
            JSONArray lt = o.optJSONArray("laufTermine");
            if (lt != null) for (int i = 0; i < lt.length(); i++) {
                JSONObject x = lt.getJSONObject(i);
                Laufart l = new Laufart();
                l.termin = x.optString("id"); l.tag = x.optString("tag"); l.rad = x.optInt("rad") == 1; l.typ = x.optString("typ", "frei");
                l.name = x.optString("n"); l.unter = x.optString("u"); l.ziel = x.optJSONObject("w");
                d.laufTermine.add(l);
            }
            JSONObject f = o.optJSONObject("figuren");
            if (f != null) {
                JSONArray namen = f.names();
                if (namen != null) for (int i = 0; i < namen.length(); i++) {
                    String id = namen.getString(i);
                    JSONArray pz = f.getJSONArray(id);
                    Figur.merke(id, pz.optString(0, null), pz.length() > 1 && !pz.isNull(1) ? pz.optString(1, null) : null);
                }
            }
            return d;
        } catch (Exception e) {
            return null;
        }
    }

    private static void liste(JSONArray a, List<Workout> ziel) throws Exception {
        if (a == null) return;
        for (int i = 0; i < a.length(); i++) ziel.add(workout(a.getJSONObject(i)));
    }

    static Workout workout(JSONObject o) throws Exception {
        Workout w = new Workout();
        w.id = o.optString("id"); w.name = o.optString("name"); w.info = o.optString("info");
        w.art = o.optString("art", "timer");
        w.gruppe = o.optString("g");
        w.frei = o.optInt("frei") == 1;
        JSONArray lt = o.optJSONArray("leicht");
        if (lt != null) for (int i = 0; i < lt.length(); i++) w.leicht.add(lt.optString(i));
        JSONArray u = o.optJSONArray("uebungen");
        if (u != null) for (int i = 0; i < u.length(); i++) {
            JSONObject x = u.getJSONObject(i);
            Uebung ue = new Uebung();
            ue.id = x.optString("id"); ue.name = x.optString("name"); ue.fig = x.optString("fig", ue.id);
            ue.saetze = x.optInt("saetze", 3); ue.wdh = x.optInt("wdh", 10); ue.kg = (float) x.optDouble("kg", 0);
            ue.zuletzt = x.optString("zuletzt");
            ue.pause = Math.max(0, x.optInt("pause", 90)); ue.schritt = (float) Math.max(0.25, x.optDouble("schritt", 2.5));
            ue.mitKg = x.has("mitKg") ? x.optInt("mitKg") == 1 : ue.kg > 0;
            ue.n = Math.max(1, Math.min(30, x.optInt("n", 1))); ue.np = Math.max(0, x.optInt("np", 5)); ue.seite = x.optInt("seite") == 1; ue.bl = x.optString("bl");
            ue.zeit = x.optInt("zeit") == 1; ue.tipp = x.optInt("tipp") == 1; ue.hatTipp = x.has("tippKg"); ue.tippKg = (float) x.optDouble("tippKg", 0); ue.tippWdh = x.optInt("tippWdh", ue.wdh); ue.tippSaetze = x.optInt("tippSaetze", ue.saetze); ue.saetzeLeicht = x.optInt("saetzeLeicht", 0);
            w.uebungen.add(ue);
        }
        JSONArray s = o.optJSONArray("schritte");
        if (s != null) for (int i = 0; i < s.length(); i++) {
            JSONObject x = s.getJSONObject(i);
            Schritt sc = new Schritt(x.optString("ph", "work"), x.optInt("d", 30), x.optString("name"), x.optString("fig"),
                    x.optString("block"), x.optInt("r", 1), x.optInt("n", 1));
            JSONArray sz = x.optJSONArray("z");
            if (sz != null) { sc.satz = sz.optInt(0); sc.satzN = sz.optInt(1); sc.wdh = sz.optInt(2); sc.wdhN = sz.optInt(3); sc.seite = sz.optInt(4); }
            w.schritte.add(sc);
        }
        if (w.art.equals("timer") && (w.schritte.isEmpty() || !w.schritte.get(w.schritte.size() - 1).ph.equals("done")))
            w.schritte.add(new Schritt("done", 0, "", "", "", 1, 1));
        return w;
    }

    // ---------- Beispieldaten (bis das Handy etwas schickt) ----------
    static Workout timerWorkout(String name, String info, int arbeit, int pause, int runden, String block, String[][] ueb) {
        Workout w = new Workout();
        w.name = name; w.info = info; w.art = "timer";
        String n0 = ueb != null ? ueb[0][0] : "", f0 = ueb != null ? ueb[0][1] : "";
        w.schritte.add(new Schritt("prep", 5, n0, f0, block, 1, runden));
        for (int r = 1; r <= runden; r++) {
            String n = ueb != null ? ueb[(r - 1) % ueb.length][0] : "", f = ueb != null ? ueb[(r - 1) % ueb.length][1] : "";
            String nn = ueb != null ? ueb[r % ueb.length][0] : "", nf = ueb != null ? ueb[r % ueb.length][1] : "";
            w.schritte.add(new Schritt("work", arbeit, n, f, block, r, runden));
            if (r < runden) w.schritte.add(new Schritt("rest", pause, nn, nf, block, r, runden));
        }
        w.schritte.add(new Schritt("done", 0, "", "", block, runden, runden));
        return w;
    }

    private static Uebung ue(String name, String fig, int saetze, int wdh, float kg, String zuletzt) {
        Uebung u = new Uebung();
        u.name = name; u.fig = fig; u.id = fig; u.saetze = saetze; u.wdh = wdh; u.kg = kg; u.zuletzt = zuletzt; u.mitKg = kg > 0;
        return u;
    }

    static Workout saetzeWorkout(String name, String info, Uebung... ue) {
        Workout w = new Workout();
        w.name = name; w.info = info; w.art = "saetze";
        for (Uebung u : ue) w.uebungen.add(u);
        return w;
    }

    static Daten beispiel() {
        Daten d = new Daten();
        String[][] hiit = {{"Burpees", "burpees"}, {Texte.s("Kniebeuge", "Squat"), "air-squats"}, {"Mountain Climbers", "mountain-climbers"}, {Texte.s("Liegestütze", "Push-ups"), "push-ups"}};
        Workout beine = saetzeWorkout(Texte.s("Beine schwer", "Heavy legs"), Texte.s("3 Übungen · Sätze", "3 exercises · sets"),
                ue(Texte.s("Kniebeuge", "Squat"), "barbell-squat", 4, 10, 60, Texte.s("10 × 57,5 kg", "10 × 57.5 kg")),
                ue(Texte.s("Bankdrücken", "Bench press"), "bench-press", 3, 8, 50, Texte.s("8 × 47,5 kg", "8 × 47.5 kg")),
                ue(Texte.s("Liegestütze", "Push-ups"), "push-ups", 3, 12, 0, Texte.s("12 Wdh.", "12 reps")));
        Workout ganz = timerWorkout(Texte.s("Ganzkörper HIIT", "Full body HIIT"), Texte.s("4 Übungen · 8 Runden", "4 exercises · 8 rounds"), 40, 20, 8, Texte.s("Ganzkörper", "Full body"), hiit);
        Workout mob = timerWorkout(Texte.s("Morgen-Mobility", "Morning mobility"), Texte.s("8 min · 4 Übungen", "8 min · 4 exercises"), 45, 15, 8, "Mobility",
                new String[][]{{Texte.s("Kniebeuge", "Squat"), "air-squats"}, {Texte.s("Liegestütze", "Push-ups"), "push-ups"}});
        Workout tabata = timerWorkout("Tabata", "8 × 20 / 10", 20, 10, 8, "Tabata", null);
        Workout t3015 = timerWorkout("8 × 30 / 15", "Timer", 30, 15, 8, "Block A", null);
        Workout emom = timerWorkout("EMOM 12 min", Texte.s("jede Minute neu", "every minute"), 60, 0, 12, "EMOM", null);
        emom.schritte.removeIf(s -> s.ph.equals("rest"));

        d.programmName = Texte.s("Kraft-Aufbau · Woche 2", "Strength · week 2");
        d.programmInfo = Texte.s("Tag 3 von 4 · ca. 45 min", "Day 3 of 4 · about 45 min");
        d.heute = beine;
        Tag t1 = new Tag(); t1.name = Texte.s("Tag 1 · Push", "Day 1 · Push"); t1.info = Texte.s("erledigt ✓", "done ✓"); t1.w = beine;
        Tag t2 = new Tag(); t2.name = Texte.s("Tag 2 · Pull", "Day 2 · Pull"); t2.info = Texte.s("erledigt ✓", "done ✓"); t2.w = beine;
        Tag t4 = new Tag(); t4.name = Texte.s("Tag 4 · Ganzkörper", "Day 4 · Full body"); t4.info = Texte.s("Intervall · 24 min", "Interval · 24 min"); t4.w = ganz;
        d.tage.add(t1); d.tage.add(t2); d.tage.add(t4);
        d.favoriten.add(beine); d.favoriten.add(mob); d.favoriten.add(tabata);
        d.frei = saetzeWorkout(Texte.s("Freies Training", "Free training"), Texte.s("3 Übungen", "3 exercises"), beine.uebungen.toArray(new Uebung[0]));
        d.frei.frei = true;
        d.workoutBlocs.add(beine); d.workoutBlocs.add(ganz);
        d.workoutKatalog.add(timerWorkout("Bodyweight Basics", Texte.s("20 min · ohne Geräte", "20 min · no equipment"), 40, 20, 10, "Basics", hiit));
        d.mobBlocs.add(mob);
        for (Workout x : d.workoutKatalog) x.gruppe = Texte.s("Ganzkörper", "Full body");
        Workout bk = timerWorkout(Texte.s("Brust kompakt", "Compact chest"), Texte.s("12 min · Leicht", "12 min · easy"), 40, 20, 8, "Brust", new String[][]{{Texte.s("Liegestütze", "Push-ups"), "push-ups"}, {"Burpees", "burpees"}});
        bk.gruppe = Texte.s("Brust", "Chest");
        d.workoutKatalog.add(bk);
        d.mobKatalog.add(timerWorkout(Texte.s("Dehnen nach dem Lauf", "Stretching after the run"), "8 min", 45, 15, 8, Texte.s("Dehnen", "Stretching"), new String[][]{{Texte.s("Kniebeuge", "Squat"), "air-squats"}}));
        d.timer.add(t3015); d.timer.add(tabata); d.timer.add(emom);
        try {
            laufarten(new JSONArray("[{typ:'frei',n:'" + Texte.s("Frei", "Free") + "',u:'" + Texte.s("Einfach loslaufen", "Just start running") + "',akt:1,f:[]},"
                    + "{typ:'locker',n:'" + Texte.s("Locker", "Easy") + "',u:'30 min',f:[{k:'art',l:'" + Texte.s("Vorgabe", "Target") + "',f:'wahl',v:'min',o:[['min','" + Texte.s("Zeit", "Time") + "'],['km','" + Texte.s("Strecke", "Distance") + "']]},{k:'min',l:'" + Texte.s("Zeit", "Time") + "',f:'min',v:30,lo:5,hi:300,st:5,w:['art','min']},{k:'km',l:'" + Texte.s("Strecke", "Distance") + "',f:'km',v:5,lo:1,hi:42,st:1,w:['art','km']}]},"
                    + "{typ:'tempo',n:'Tempo',u:'5 km · 5:30 /km',f:[{k:'km',l:'" + Texte.s("Strecke", "Distance") + "',f:'km',v:5,lo:1,hi:42,st:1},{k:'pace',l:'" + Texte.s("Zielpace", "Target pace") + "',f:'pace',v:330,lo:180,hi:600,st:5}]},"
                    + "{typ:'intervall',n:'" + Texte.s("Intervalle", "Intervals") + "',u:'6 × 400 m',f:[{k:'n',l:'" + Texte.s("Anzahl", "Number") + "',f:'anz',v:6,lo:1,hi:30,st:1},{k:'wert',l:'" + Texte.s("je", "each") + "',f:'m',v:400,lo:50,hi:10000,st:50},{k:'pWert',l:'Pause',f:'zeit',v:90,lo:15,hi:3600,st:15}]}]"), d.lauf);
            laufarten(new JSONArray("[{typ:'frei',n:'" + Texte.s("Frei", "Free") + "',u:'" + Texte.s("Einfach losfahren", "Just start riding") + "',akt:1,f:[]},"
                    + "{typ:'lang',n:'" + Texte.s("Lange Fahrt", "Long ride") + "',u:'60 min',f:[{k:'min',l:'" + Texte.s("Zeit", "Time") + "',f:'min',v:60,lo:5,hi:480,st:5}]}]"), d.rad);
        } catch (Exception ignored) { }
        return d;
    }
}
