package io.github.blocappbuilder.bloc.wear;

import android.graphics.Canvas;
import android.graphics.Path;
import android.graphics.RectF;
import android.os.SystemClock;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/**
 * Startseite: Liste wie bei Wear OS (Krone oder Wischen), Einträge werden zum Rand hin kleiner.
 * Aufbau wie die App: Play, Favoriten, Freies Training, Workout, Mobility & Stretch, Timer, Run.
 */
class MenueBildschirm extends Bildschirm {

    private static final class Eintrag {
        String titel = "", unter = "", typ = "";
        Zeichner.Icon icon;
        Zeichner.Icon[] neben = {};   // kleine Symbole vor der zweiten Zeile
        boolean haupt, info, zurueck;
        Runnable aktion;
        List<String> fig = java.util.Collections.emptyList();   // Übungsfiguren unter dem Namen, wie auf dem Handy
        float h() { return info ? 48 : zurueck ? 32 : fig.isEmpty() ? 52 : 74; }
    }

    private final List<String> stapel = new ArrayList<>();
    private String seite = "start", kopf = "";
    private final List<Eintrag> liste = new ArrayList<>();
    private final List<Float> mitten = new ArrayList<>();
    private float pos = 0, ziel = 0;
    private long kroneZeit = 0;
    private boolean zieht = false;
    private final SimpleDateFormat uhrzeit = new SimpleDateFormat("H:mm", Locale.GERMANY);

    MenueBildschirm(UhrAnsicht uhr) { super(uhr); oeffne("start", false); }

    /** Neu zeichnen, ohne zu springen; nur Play stellt sich wieder auf „Starten“ */
    void neuAufbauen() {
        float alt = ziel;
        boolean erst = liste.isEmpty() || seite.equals("play") || (seite.equals("frei") && uhr.freiZurueck);
        uhr.freiZurueck = false;
        oeffne(seite, false);
        if (!erst) { pos = ziel = grenze(alt); einrasten(); pos = ziel; }
    }
    /** Wo man in einer Liste war: beim Zurückgehen steht sie wieder dort */
    private final java.util.Map<String, Float> stellen = new java.util.HashMap<>();

    private void oeffne(String id, boolean merken) {
        if (merken) { stapel.add(seite); stellen.put(seite, ziel); }
        seite = id;
        liste.clear();
        Daten d = uhr.daten;
        final Daten.Workout h = d.heute();
        final Daten.Laufart lh = d.laufHeute();
        int tp = id.indexOf(':');
        if (tp > 0) {   // eine Rubrik des Katalogs
            kopf = id.substring(tp + 1).toUpperCase(Locale.ROOT);
            List<Daten.Workout> l = new ArrayList<>();
            for (Daten.Workout w : id.startsWith("wkat") ? d.workoutKatalog : d.mobKatalog) if (w.gruppe.equals(id.substring(tp + 1))) l.add(w);
            workouts(l, KATALOG);
        } else switch (id) {
            case "start":
                kopf = "";
                add("Play", h != null || lh != null ? Texte.s("Heute: ", "Today: ") + (h == null ? lauf(lh) : lh == null ? h.name : h.name + " & " + (lh.rad ? "Bike" : "Run")) : d.programmName.isEmpty() ? Texte.s("Kein Programm aktiv", "No programme active") : Texte.s("Heute nichts geplant", "Nothing planned today"), PLAY, true, () -> oeffne("play", true));
                add(Texte.s("Favoriten", "Favourites"), d.favoriten.size() + d.laufFavs.size() + Texte.s(" gespeichert", " saved"), STERN, false, () -> oeffne("fav", true));
                Sitzung fs = freiOffen();   // feste Rubrik, auch ohne Stern-Übungen (Kevin 02.01.2027)
                add(Texte.s("Freies Training", "Free training"), fs != null ? Texte.s("Offen · ", "Open · ") + saetze(fs.gesamt()) : d.frei == null ? Texte.s("0 Übungen", "0 exercises") : d.frei.info, freiIcon(), false, () -> oeffne("frei", true));
                add("Workout", Texte.s("BLOCs & Katalog", "BLOCs & catalogue"), HANTEL, false, () -> oeffne("workout", true));
                add("Mobility & Stretch", Texte.s("BLOCs & Katalog", "BLOCs & catalogue"), MOBIL, false, () -> oeffne("mob", true));
                add("Timer", Texte.s("Gespeicherte Timer", "Saved timers"), UHR, false, () -> oeffne("timer", true));
                add("Run", lauf(d.lauf), RUN, false, () -> lauf("run", false));
                add("Bike", lauf(d.rad), RAD, false, () -> lauf("bike", true));
                add(Texte.s("Einstellungen", "Settings"), Texte.s("Ton, Vibration, GPS", "Sound, vibration, GPS"), ZAHNRAD, false, () -> oeffne("einst", true));
                break;
            case "einst":
                kopf = Texte.s("EINSTELLUNGEN", "SETTINGS");
                Eintrag ta = add(Texte.s("Tonausgabe", "Audio output"), Einst.tonText(), Einst.ton.equals("aus") ? STUMM : Einst.ton.equals("uhr") ? LAUT : TON, false, () -> { Einst.ton = Einst.ton.equals("aus") ? "handy" : Einst.ton.equals("handy") ? "uhr" : "aus"; einstellen(); if (Einst.ton.equals("uhr")) Ton.spiele("work"); else if (Einst.ton.equals("handy")) uhr.activity.anHandy("/bloc/ton", "work"); });
                ta.neben = Einst.ton.equals("handy") ? new Zeichner.Icon[]{PHONE, BLUETOOTH} : new Zeichner.Icon[]{Einst.ton.equals("uhr") ? ARMBAND : VIB};
                add("Vibration", Einst.vibText(), Einst.vib == 0 ? VIB_AUS : Einst.vib == 1 ? VIB : VIB_STARK, false, () -> { Einst.vib = (Einst.vib + 1) % 3; einstellen(); uhr.activity.vibriere(250); });
                add(Texte.s("Medienlautstärke", "Media volume"), "Smartphone", LAUT, false, () -> uhr.zeige(new LautBildschirm(uhr, true, this))).neben = new Zeichner.Icon[]{PHONE, BLUETOOTH};
                add(Texte.s("Uhr-Lautstärke", "Watch volume"), Texte.s("Lautsprecher", "Speaker"), LAUT, false, () -> uhr.zeige(new LautBildschirm(uhr, false, this))).neben = new Zeichner.Icon[]{ARMBAND};
                add("Design", Einst.themaText(), Einst.hell() ? SONNE : MOND, false, () -> { Einst.themaWeiter(); einstellen(); });
                add(Texte.s("Display an", "Display on"), Einst.an(Einst.display) + (Einst.display ? Texte.s(" im Training", " while training") : Texte.s(", spart Akku", ", saves battery")), Einst.display ? SONNE : MOND, false, () -> { Einst.display = !Einst.display; einstellen(); uhr.activity.displayAnwenden(); });
                add("GPS", Einst.gpsText(), ORT, false, () -> { Einst.gps = Einst.gps.equals("auto") ? "uhr" : "auto"; einstellen(); }).neben = Einst.gps.equals("auto") ? new Zeichner.Icon[]{PHONE, ARMBAND} : new Zeichner.Icon[]{ARMBAND};
                add("Auto-Pause", Einst.an(Einst.autoPause) + Texte.s(" · Uhr-GPS", " · watch GPS"), AUTOPAUSE, false, () -> { Einst.autoPause = !Einst.autoPause; einstellen(); }).neben = new Zeichner.Icon[]{ARMBAND};
                break;
            case "run": kopf = "RUN"; laufarten(d.lauf, false); break;
            case "bike": kopf = "BIKE"; laufarten(d.rad, true); break;
            case "play":
                kopf = "PLAY";
                Eintrag i = add(d.programmName.isEmpty() ? Texte.s("Kein Programm", "No programme") : d.programmName, d.programmInfo, null, false, null);
                i.info = true;
                final List<Daten.Workout> kette = h != null ? d.kette() : new ArrayList<>();
                if (h != null && kette.size() > 1 && kette.get(0) != h && kette.contains(h)) {   // Aufwärmen zuerst, der Hauptteil gleich darunter (Aufwärmen überspringen)
                    int n = Math.max(d.teile(), kette.size());
                    add(kette.get(0).name, Texte.s("Teil ", "Part ") + (n - kette.size() + 1) + Texte.s(" von ", " of ") + n + " · " + kette.get(0).info, PLAY, true, () -> starte(kette, 0));
                    add(h.name, Texte.s("Gleich zum Hauptteil", "Straight to the main part"), VOR, false, () -> starte(kette, kette.indexOf(h)));
                } else if (h != null) add(Texte.s("Starten", "Start"), h.name + " · " + h.info, PLAY, true, () -> { if (kette.size() > 1 && kette.get(0) == h) starte(kette, 0); else starte(h); });
                if (lh != null) add(h != null ? (lh.rad ? "Bike" : "Run") : Texte.s("Starten", "Start"), lauf(lh), h != null ? (lh.rad ? RAD : RUN) : PLAY, h == null, () -> uhr.zeige(new LaufBildschirm(uhr, lh.rad, lh, null)));
                if (!d.tage.isEmpty()) add(h != null ? Texte.s("Anderer Tag", "Other day") : Texte.s("Tag wählen", "Choose a day"), d.tage.size() + (h != null ? Texte.s(" weitere", " more") : Texte.s(" Trainings", " workouts")), HANTEL, false, () -> oeffne("tage", true));
                break;
            case "tage":
                kopf = Texte.s("PROGRAMM", "PROGRAMME");
                for (Daten.Tag t : d.tage) { Eintrag e = add(t.name, t.info, HANTEL, false, () -> starte(t.w)); e.typ = typ(t.w); }
                break;
            case "fav": kopf = Texte.s("FAVORITEN", "FAVOURITES");
                for (Daten.Laufart l : d.laufFavs) add(l.name, (l.rad ? "Bike · " : "Run · ") + l.unter, artIcon(l.typ, l.rad), false, () -> uhr.zeige(new LaufBildschirm(uhr, l.rad, l, l.felder.isEmpty() ? null : Daten.werte(l.felder))));
                if (!d.favoriten.isEmpty() || d.laufFavs.isEmpty()) workouts(d.favoriten, STERN);
                break;
            case "frei": kopf = Texte.s("FREIES TRAINING", "FREE TRAINING"); frei(d.frei); break;
            case "workout":
                kopf = "WORKOUT";
                add(Texte.s("Meine BLOCs", "My BLOCs"), d.workoutBlocs.size() + " BLOCs", HANTEL, false, () -> oeffne("wblocs", true));
                add(Texte.s("Katalog", "Catalogue"), Texte.s("Fertige Workouts", "Ready-made workouts"), KATALOG, false, () -> oeffne("wkat", true));
                break;
            case "wblocs": kopf = Texte.s("WORKOUT · MEINE BLOCS", "WORKOUT · MY BLOCS"); workouts(d.workoutBlocs, HANTEL); break;
            case "wkat": kopf = Texte.s("WORKOUT · KATALOG", "WORKOUT · CATALOGUE"); katalog("wkat", d.workoutKatalog); break;
            case "mob":
                kopf = "MOBILITY & STRETCH";
                add(Texte.s("Meine BLOCs", "My BLOCs"), d.mobBlocs.size() + " BLOCs", MOBIL, false, () -> oeffne("mblocs", true));
                add(Texte.s("Katalog", "Catalogue"), Texte.s("Fertige Routinen", "Ready-made routines"), KATALOG, false, () -> oeffne("mkat", true));
                break;
            case "mblocs": kopf = Texte.s("MOBILITY · MEINE BLOCS", "MOBILITY · MY BLOCS"); workouts(d.mobBlocs, MOBIL); break;
            case "mkat": kopf = Texte.s("MOBILITY · KATALOG", "MOBILITY · CATALOGUE"); katalog("mkat", d.mobKatalog); break;
            case "timer": kopf = "TIMER"; workouts(d.timer, UHR); break;
        }
        if (!id.equals("start")) {
            Eintrag zu = new Eintrag();
            zu.titel = Texte.s("‹ Zurück", "‹ Back"); zu.zurueck = true; zu.aktion = this::zurueckIntern;
            liste.add(0, zu);
        }
        mitten.clear();
        float y = 0;
        for (Eintrag e : liste) { mitten.add(y + e.h() / 2); y += e.h() + 5; }
        int erst = id.equals("start") ? 0 : Math.min(1, liste.size() - 1);
        if (id.equals("play") && (h != null || lh != null)) erst = 2;   // Test 18, D: „Starten“ steht gleich in der Mitte, die Programm-Info darüber
        if (id.equals("frei") && freiBei >= 0) erst = Math.min(freiBei, liste.size() - 1);
        pos = ziel = mitten.isEmpty() ? 0 : mitten.get(erst);
    }

    /** Freies Training: zuletzt gewählte Übung (id) und ihre Zeile; dort steht die Liste wieder, auch wenn oben „Training speichern“ dazukommt */
    private String freiUe = "";
    private int freiBei = -1;
    private Sitzung freiOffen() {
        Daten.Workout w = uhr.daten.frei;
        if (w == null) return null;
        Sitzung s = Sitzung.fuer(uhr.activity, w.id);
        return s.gesamt() > 0 ? s : null;
    }
    private static String saetze(int n) { return n + Texte.s(n == 1 ? " Satz" : " Sätze", n == 1 ? " set" : " sets"); }
    /** Die Übungen mit Stern, jede einzeln wählbar; mit Sätzen oben „Training speichern“ */
    private void frei(Daten.Workout w) {
        freiBei = -1;
        if (w == null || w.uebungen.isEmpty()) { Eintrag e = add(Texte.s("Noch nichts da", "Nothing here yet"), Texte.s("Übungen in BLOC mit ★ merken", "Mark exercises with ★ in BLOC"), null, false, null); e.info = true; return; }
        Sitzung s = freiOffen();
        if (s != null) add(Texte.s("Training speichern", "Save workout"), saetze(s.gesamt()) + " · " + s.uebungen() + Texte.s(s.uebungen() == 1 ? " Übung" : " Übungen", s.uebungen() == 1 ? " exercise" : " exercises"), Zeichner.HAKEN, true, () -> { uhr.kette = new ArrayList<>(); uhr.zeige(new SatzBildschirm(uhr, w, -1, true)); });
        for (int i = 0; i < w.uebungen.size(); i++) {
            final Daten.Uebung u = w.uebungen.get(i);
            final int nr = i, n = s == null ? 0 : s.saetze(u.id);
            add(u.name, (n > 0 ? "✓ " + n + " · " : "") + u.saetze + " × " + (u.zeit && u.n > 1 ? u.n + "×" : "") + u.wdh + (u.zeit ? " s" : "") + (u.mitKg && u.kg > 0 ? " · " + kg(u.kg) + " kg" : ""),
                    figurIcon(u.fig), false, () -> { freiUe = u.id; uhr.kette = new ArrayList<>(); uhr.zeige(new SatzBildschirm(uhr, w, nr, false)); });
            if (u.id.equals(freiUe)) freiBei = liste.size();   // „Zurück“ kommt noch davor
        }
    }
    /** Strichfigur der Übung als Symbol, ohne Figur die Hantel */
    private static Zeichner.Icon figurIcon(String id) {
        final Figur f = Figur.hole(id);
        if (f == null) return HANTEL;
        return (z, c, x, y, g, col) -> f.zeichne(c, z.p, x, y, g * 1.55f, z.alpha, SystemClock.uptimeMillis(), false);
    }
    /** Im Startmenü: die Figur der ersten Stern-Übung, damit es nicht wie „Favoriten“ aussieht */
    private Zeichner.Icon freiIcon() { Daten.Workout w = uhr.daten.frei; return w == null || w.uebungen.isEmpty() ? FIGUR : figurIcon(w.uebungen.get(0).fig); }

    /** Wert geändert: sichern und an derselben Stelle neu zeichnen */
    private void einstellen() {
        Einst.sichern(uhr.activity);
        float p = pos, zi = ziel;
        oeffne("einst", false);
        pos = p; ziel = zi;
    }

    /** Gerade gewählte Laufart (wie auf dem Handy) */
    private static String lauf(List<Daten.Laufart> l) { for (Daten.Laufart a : l) if (a.akt) return a.name; return Texte.s("GPS übers Handy", "GPS via phone"); }

    private void lauf(String id, boolean rad) {
        if ((rad ? uhr.daten.rad : uhr.daten.lauf).isEmpty()) uhr.zeige(new LaufBildschirm(uhr, rad, null, null));   // ältere Handy-App
        else oeffne(id, true);
    }

    /** Oben: so starten wie auf dem Handy eingestellt; darunter alle Arten, antippen = einstellen */
    private void laufarten(List<Daten.Laufart> l, boolean rad) {
        for (Daten.Laufart a : l) if (a.akt) add(Texte.s("Starten", "Start"), a.felder.isEmpty() ? a.name : a.name + " · " + a.unter, PLAY, true, () -> uhr.zeige(new LaufBildschirm(uhr, rad, a, null)));
        for (Daten.Laufart a : l) add(a.name, a.unter, artIcon(a.typ, rad), false, () -> {
            if (a.felder.isEmpty()) uhr.zeige(new LaufBildschirm(uhr, rad, a, null));
            else uhr.zeige(new EinstellBildschirm(uhr, rad, a, this));
        });
    }

    private void workouts(List<Daten.Workout> l, Zeichner.Icon icon) {
        if (l.isEmpty()) { Eintrag e = add(Texte.s("Noch nichts da", "Nothing here yet"), Texte.s("In der BLOC-App anlegen", "Create it in the BLOC app"), null, false, null); e.info = true; }
        for (Daten.Workout w : l) { Eintrag e = add(w.name, w.info, icon, false, () -> starte(w)); e.typ = typ(w); e.fig = w.figuren(); }
    }

    /** Katalog: erst die Rubriken (mit je einer Figur aus den ersten Workouts), ohne Rubriken gleich die Liste */
    private void katalog(String id, List<Daten.Workout> l) {
        java.util.LinkedHashMap<String, List<Daten.Workout>> g = new java.util.LinkedHashMap<>();
        for (Daten.Workout w : l) g.computeIfAbsent(w.gruppe, k -> new ArrayList<>()).add(w);
        if (g.size() < 2) { workouts(l, KATALOG); return; }
        for (java.util.Map.Entry<String, List<Daten.Workout>> x : g.entrySet()) {
            String n = x.getKey().isEmpty() ? Texte.s("Weitere", "More") : x.getKey();
            Eintrag e = add(n, x.getValue().size() + (x.getValue().size() == 1 ? " Workout" : " Workouts"), KATALOG, false, () -> oeffne(id + ":" + x.getKey(), true));
            List<String> f = new ArrayList<>();
            for (int i = 0; i < 6 && f.size() < 6; i++) for (Daten.Workout w : x.getValue()) if (w.figuren().size() > i && f.size() < 6 && !f.contains(w.figuren().get(i))) f.add(w.figuren().get(i));
            e.fig = f;
        }
    }

    private static String typ(Daten.Workout w) { return w == null ? "" : w.art.equals("saetze") ? Texte.s("Sätze", "Sets") : "Timer"; }

    private static String lauf(Daten.Laufart l) { return l.unter.isEmpty() || l.name.contains(l.unter) ? l.name : l.name + " · " + l.unter; }

    /** Training aus mehreren Teilen: nach diesem Teil bietet die Uhr den nächsten an */
    private void starte(List<Daten.Workout> kette, int i) {
        if (i < 0 || i >= kette.size()) return;
        starte(kette.get(i));
        uhr.kette = new ArrayList<>(kette);
    }

    private void starte(Daten.Workout w) {
        if (w == null) return;
        uhr.kette = new ArrayList<>();
        uhr.zeige(w.art.equals("saetze") ? new SatzBildschirm(uhr, w) : new TimerBildschirm(uhr, w));
    }

    private Eintrag add(String t, String u, Zeichner.Icon icon, boolean haupt, Runnable a) {
        Eintrag e = new Eintrag();
        e.titel = t; e.unter = u; e.icon = icon; e.haupt = haupt; e.aktion = a;
        liste.add(e);
        return e;
    }

    private boolean zurueckIntern() {
        if (stapel.isEmpty()) return false;
        oeffne(stapel.remove(stapel.size() - 1), false);
        Float s = stellen.get(seite);
        if (s != null) { pos = ziel = grenze(s); einrasten(); pos = ziel; }
        return true;
    }

    @Override boolean zurueck() { return zurueckIntern(); }

    // ---------- Bewegung ----------
    private float grenze(float v) {
        if (mitten.isEmpty()) return 0;
        return Math.max(mitten.get(0), Math.min(mitten.get(mitten.size() - 1), v));
    }

    private void einrasten() {
        float best = pos, d = Float.MAX_VALUE;
        for (float m : mitten) if (Math.abs(m - pos) < d) { d = Math.abs(m - pos); best = m; }
        ziel = best;
    }

    @Override void ziehen(float dy, boolean fertig) {
        zieht = !fertig;
        pos = grenze(pos - dy);
        ziel = pos;
        if (fertig) einrasten();
    }

    @Override void krone(float d) {
        pos = grenze(pos + d * 28);
        ziel = pos;
        kroneZeit = SystemClock.uptimeMillis();
    }

    @Override void tippen(float x, float y) {
        for (int i = 0; i < liste.size(); i++) {
            Eintrag e = liste.get(i);
            float cy = 96 + mitten.get(i) - pos;
            float b = e.zurueck ? 96 : 164;
            if (Math.abs(y - cy) < e.h() / 2 + 2 && Math.abs(x - 96) < b / 2) {
                if (Math.abs(cy - 96) > 66) { ziel = mitten.get(i); return; }   // ganz am Rand: erst zur Mitte holen
                if (e.aktion != null) e.aktion.run();
                return;
            }
        }
    }

    // ---------- Zeichnen ----------
    @Override void zeichne(Canvas c, long jetzt) {
        if (!zieht && kroneZeit > 0 && jetzt - kroneZeit > 250) { einrasten(); kroneZeit = 0; }
        if (!zieht && kroneZeit == 0) pos += (ziel - pos) * 0.25f;

        c.save();
        c.clipRect(-200, 34, 400, 400);   // nichts unter der Kopfzeile
        for (int i = 0; i < liste.size(); i++) {
            Eintrag e = liste.get(i);
            float cy = 96 + mitten.get(i) - pos;
            if (cy < -30 || cy > 222) continue;
            float d = Math.abs(cy - 96) / 192f;
            float sk = Math.max(0.72f, 1 - d * 0.55f);
            float al = Math.max(0f, Math.min(1f, 1 - d * 0.9f));
            if (cy < 60) al *= Math.max(0, (cy - 14) / 46f);      // oben unter dem Kopf ausblenden
            if (cy > 162) al *= Math.max(0, (192 - cy) / 30f);
            if (al <= 0.02f) continue;
            c.save();
            c.scale(sk, sk, 96, cy);
            z.alpha = al;
            eintrag(c, e, cy);
            c.restore();
        }
        c.restore();
        z.alpha = 1f;
        z.marke(c, 21);
        if (kopf.isEmpty()) z.mitte(c, uhrzeit.format(new Date()), 96, 30, 7.5f, z.halbfett, 0xCCFFFFFF);
        else z.text(c, kuerzen(kopf, 6.2f, z.fett, 92), 96, 30, 6.2f, z.fett, 0xE6FFFFFF, 0.14f, android.graphics.Paint.Align.CENTER);
        if (!uhr.wartend.isEmpty()) z.text(c, uhr.wartend, 96, 183, 4.8f, z.fett, Zeichner.ORANGE, 0.06f, android.graphics.Paint.Align.CENTER);
        else if (!uhr.daten.vomHandy) z.text(c, Texte.s("BEISPIELDATEN", "SAMPLE DATA"), 96, 184, 4.6f, z.halbfett, 0x80FFFFFF, 0.1f, android.graphics.Paint.Align.CENTER);
    }

    /** Wie die Karten auf dem Handy: oben Symbol, Name und Angaben, darunter die Figuren der Übungen (höchstens sechs, dann „+n“); bewegt nur in der Mitte */
    private void mitFiguren(Canvas c, Eintrag e, RectF r, float cy) {
        float oy = r.top + 22, ix = r.left + 24, tx = r.left + 44, maxB = r.right - 12 - tx;
        z.punkt(c, ix, oy, 14, 0x2EFFFFFF, false);
        e.icon.zeichne(z, c, ix, oy, 14, Zeichner.WEISS);
        float g = schrift(e.titel, 11.5f, maxB);
        z.text(c, kuerzen(e.titel, g, z.fett, maxB), tx, oy - 1, g, z.fett, Zeichner.WEISS, 0, android.graphics.Paint.Align.LEFT);
        z.text(c, kuerzen(e.typ.isEmpty() ? e.unter : e.typ + " · " + e.unter, 7.6f, z.normal, maxB), tx, oy + 9.5f, 7.6f, z.normal, 0xB8FFFFFF, 0, android.graphics.Paint.Align.LEFT);
        z.linie(c, r.left + 16, r.top + 41, r.right - 16, r.top + 41, 0.5f, 0x40FFFFFF);
        int n = Math.min(6, e.fig.size()), mehr = e.fig.size() - n;
        float schritt = mehr > 0 ? 20 : 22, x = 96 - (n - 1) * schritt / 2 - (mehr > 0 ? 8 : 0), fy = r.top + 57;
        boolean mitte = Math.abs(cy - 96) < 20;
        long jetzt = SystemClock.uptimeMillis();
        for (int i = 0; i < n; i++, x += schritt) {
            Figur f = Figur.hole(e.fig.get(i));
            if (f != null) f.zeichne(c, z.p, x, fy, 22, z.alpha, jetzt, mitte);
        }
        if (mehr > 0) z.text(c, "+" + mehr, x - 4, fy + 4, 8, z.halbfett, 0xB8FFFFFF, 0, android.graphics.Paint.Align.LEFT);
    }

    private void eintrag(Canvas c, Eintrag e, float cy) {
        float b = e.zurueck ? 96 : 164, h = e.h();
        RectF r = new RectF(96 - b / 2, cy - h / 2, 96 + b / 2, cy + h / 2);
        z.glasPille(c, r, Math.min(h / 2, 26), e.info);
        if (!e.fig.isEmpty()) { mitFiguren(c, e, r, cy); return; }
        if (e.zurueck) { z.mitte(c, e.titel, 96, cy + 3.4f, 9.5f, z.halbfett, Zeichner.WEISS); return; }
        float tx = r.left + 14;
        if (e.icon != null) {
            float ix = r.left + 7 + 19;
            z.punkt(c, ix, cy, 19, e.haupt ? Zeichner.ORANGE : 0x2EFFFFFF, false);
            Zeichner.roh = e.haupt;
            e.icon.zeichne(z, c, ix, cy, 19, Zeichner.WEISS);
            Zeichner.roh = false;
            tx = ix + 19 + 8;
        }
        float maxB = r.right - 12 - tx;
        float g = schrift(e.titel, e.info ? 10 : 12.5f, maxB);
        z.text(c, kuerzen(e.titel, g, z.fett, maxB), tx, cy - 0.5f, g, z.fett, Zeichner.WEISS, 0, android.graphics.Paint.Align.LEFT);
        for (Zeichner.Icon n : e.neben) { n.zeichne(z, c, tx + 4.5f, cy + 7.8f, 9.5f, 0xD9FFFFFF); tx += 11.5f; maxB -= 11.5f; }
        z.text(c, kuerzen(e.typ.isEmpty() ? e.unter : e.unter.isEmpty() ? e.typ : e.typ + " · " + e.unter, 8, z.normal, maxB), tx, cy + 10.5f, 8, z.normal, 0xB8FFFFFF, 0, android.graphics.Paint.Align.LEFT);
    }

    /** Lange Namen kleiner (bis 70 %), erst danach gekürzt */
    private float schrift(String t, float g, float max) { float b = z.breite(t, g, z.fett, 0); return b <= max ? g : Math.max(g * 0.7f, g * max / b - 0.05f); }

    private String kuerzen(String t, float g, android.graphics.Typeface f, float max) {
        if (t == null) return "";
        if (z.breite(t, g, f, 0) <= max) return t;
        String s = t;
        while (s.length() > 1 && z.breite(s + "…", g, f, 0) > max) s = s.substring(0, s.length() - 1);
        return s + "…";
    }

    // ---------- Icons ----------
    private static void f(Zeichner z, Canvas c, Path p, float x, float y, float g, int col, boolean strich, float dicke) {
        c.save();
        c.translate(x - g / 2, y - g / 2);
        c.scale(g / 24f, g / 24f);
        z.p.setShader(null);
        z.p.setStyle(strich ? android.graphics.Paint.Style.STROKE : android.graphics.Paint.Style.FILL);
        z.p.setStrokeWidth(dicke);
        z.p.setStrokeCap(android.graphics.Paint.Cap.ROUND);
        z.p.setStrokeJoin(android.graphics.Paint.Join.ROUND);
        z.p.setColor(Zeichner.mitAlpha(Zeichner.h(col), z.alpha));
        c.drawPath(p, z.p);
        c.restore();
        z.p.setStyle(android.graphics.Paint.Style.FILL);
    }
    static final Zeichner.Icon PLAY = (z, c, x, y, g, col) -> { Path p = new Path(); p.moveTo(8, 4.5f); p.lineTo(8, 19.5f); p.lineTo(20.5f, 12); p.close(); f(z, c, p, x, y, g, col, false, 0); };
    static final Zeichner.Icon STERN = (z, c, x, y, g, col) -> {
        Path p = new Path();
        for (int i = 0; i < 10; i++) {
            double a = Math.toRadians(-90 + i * 36); float r = i % 2 == 0 ? 9.5f : 4.2f;
            float px = 12 + r * (float) Math.cos(a), py = 12.5f + r * (float) Math.sin(a);
            if (i == 0) p.moveTo(px, py); else p.lineTo(px, py);
        }
        p.close(); f(z, c, p, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon HANTEL = (z, c, x, y, g, col) -> {
        Path p = new Path();
        p.addRoundRect(new RectF(1.5f, 8, 5, 16), 1, 1, Path.Direction.CW);
        p.addRoundRect(new RectF(5.5f, 5.5f, 9, 18.5f), 1.2f, 1.2f, Path.Direction.CW);
        p.addRoundRect(new RectF(15, 5.5f, 18.5f, 18.5f), 1.2f, 1.2f, Path.Direction.CW);
        p.addRoundRect(new RectF(19, 8, 22.5f, 16), 1, 1, Path.Direction.CW);
        p.addRect(new RectF(9, 10.8f, 15, 13.2f), Path.Direction.CW);
        f(z, c, p, x, y, g, col, false, 0);
    };
    /** Freies Training ohne Stern-Übungen: Figur mit erhobenen Armen, wie auf der Garmin */
    static final Zeichner.Icon FIGUR = (z, c, x, y, g, col) -> {
        Path p = new Path();
        p.moveTo(4.5f, 4); p.lineTo(8, 9.5f); p.lineTo(16, 9.5f); p.lineTo(19.5f, 4); p.moveTo(12, 9.5f); p.lineTo(12, 15);
        p.moveTo(8, 21.5f); p.lineTo(12, 15); p.lineTo(16, 21.5f);
        f(z, c, p, x, y, g, col, true, 2.4f);
        Path k = new Path(); k.addCircle(12, 4.6f, 2.5f, Path.Direction.CW); f(z, c, k, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon MOBIL = (z, c, x, y, g, col) -> {
        Path p = new Path();
        p.moveTo(12, 8); p.lineTo(12, 14); p.moveTo(5, 9.5f); p.lineTo(12, 11); p.lineTo(19, 9.5f);
        p.moveTo(12, 14); p.lineTo(8, 20.5f); p.moveTo(12, 14); p.lineTo(16, 20.5f);
        f(z, c, p, x, y, g, col, true, 2.6f);
        Path k = new Path(); k.addCircle(12, 4.5f, 2.2f, Path.Direction.CW); f(z, c, k, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon UHR = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.addCircle(12, 13.5f, 7.5f, Path.Direction.CW); p.moveTo(12, 13.5f); p.lineTo(12, 9.5f); p.moveTo(10, 2.5f); p.lineTo(14, 2.5f);
        f(z, c, p, x, y, g, col, true, 2.6f);
    };
    static final Zeichner.Icon RUN = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.moveTo(5, 19); p.cubicTo(8, 19, 8, 14, 12, 14); p.cubicTo(16, 14, 15, 8, 19, 8);
        f(z, c, p, x, y, g, col, true, 2.6f);
        Path k = new Path(); k.addCircle(5, 19, 2.4f, Path.Direction.CW); k.addCircle(19, 8, 2.4f, Path.Direction.CW); f(z, c, k, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon RAD = (z, c, x, y, g, col) -> {
        Path p = new Path();
        p.addCircle(5.8f, 16, 4.2f, Path.Direction.CW); p.addCircle(18.2f, 16, 4.2f, Path.Direction.CW);
        p.moveTo(5.8f, 16); p.lineTo(9.6f, 8.6f); p.lineTo(16, 8.6f); p.lineTo(11.6f, 16); p.close();
        p.moveTo(18.2f, 16); p.lineTo(15.2f, 5.6f); p.lineTo(18, 5.6f); p.moveTo(8, 6); p.lineTo(11, 6);
        f(z, c, p, x, y, g, col, true, 1.9f);
    };
    static final Zeichner.Icon TON = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.moveTo(9, 18); p.lineTo(9, 5); p.lineTo(19, 3); p.lineTo(19, 16);
        f(z, c, p, x, y, g, col, true, 2.2f);
        Path k = new Path(); k.addCircle(6.2f, 18, 3, Path.Direction.CW); k.addCircle(16.2f, 16, 3, Path.Direction.CW); f(z, c, k, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon VIB = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.addRoundRect(new RectF(8, 4, 16, 20), 2, 2, Path.Direction.CW);
        p.moveTo(4.5f, 9); p.lineTo(4.5f, 15); p.moveTo(1.5f, 10.5f); p.lineTo(1.5f, 13.5f); p.moveTo(19.5f, 9); p.lineTo(19.5f, 15); p.moveTo(22.5f, 10.5f); p.lineTo(22.5f, 13.5f);
        f(z, c, p, x, y, g, col, true, 2.1f);
    };
    static final Zeichner.Icon LAUT = (z, c, x, y, g, col) -> {
        Path k = new Path(); k.moveTo(2.5f, 9); k.lineTo(6.5f, 9); k.lineTo(12, 4.5f); k.lineTo(12, 19.5f); k.lineTo(6.5f, 15); k.lineTo(2.5f, 15); k.close(); f(z, c, k, x, y, g, col, false, 0);
        Path p = new Path(); p.addArc(new RectF(9, 8, 17, 16), -50, 100); p.addArc(new RectF(7, 4.5f, 22, 19.5f), -45, 90); f(z, c, p, x, y, g, col, true, 2.1f);
    };
    static final Zeichner.Icon ZAHNRAD = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.addCircle(12, 12, 5.4f, Path.Direction.CW);
        for (int i = 0; i < 8; i++) { double a = Math.toRadians(i * 45); p.moveTo(12 + 7.2f * (float) Math.cos(a), 12 + 7.2f * (float) Math.sin(a)); p.lineTo(12 + 9.6f * (float) Math.cos(a), 12 + 9.6f * (float) Math.sin(a)); }
        f(z, c, p, x, y, g, col, true, 2.6f);
    };
    // Einstellungen: Geräte und Zustände
    static final Zeichner.Icon PHONE = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.addRoundRect(new RectF(6.5f, 2, 17.5f, 22), 2.6f, 2.6f, Path.Direction.CW); f(z, c, p, x, y, g, col, true, 2.1f);
        Path k = new Path(); k.addCircle(12, 18.6f, 1.3f, Path.Direction.CW); f(z, c, k, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon BLUETOOTH = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.moveTo(6, 7.5f); p.lineTo(17, 16.5f); p.lineTo(12, 21.5f); p.lineTo(12, 2.5f); p.lineTo(17, 7.5f); p.lineTo(6, 16.5f);
        f(z, c, p, x, y, g, col, true, 2.1f);
    };
    static final Zeichner.Icon KOPFHOERER = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.addArc(new RectF(3.5f, 4, 20.5f, 21), 180, 180); f(z, c, p, x, y, g, col, true, 2.1f);
        Path k = new Path(); k.addRoundRect(new RectF(2.5f, 13, 7, 20.5f), 1.8f, 1.8f, Path.Direction.CW); k.addRoundRect(new RectF(17, 13, 21.5f, 20.5f), 1.8f, 1.8f, Path.Direction.CW); f(z, c, k, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon ARMBAND = (z, c, x, y, g, col) -> {
        Path k = new Path(); k.addRoundRect(new RectF(8, 1.5f, 16, 6.5f), 1, 1, Path.Direction.CW); k.addRoundRect(new RectF(8, 17.5f, 16, 22.5f), 1, 1, Path.Direction.CW); f(z, c, k, x, y, g, col, false, 0);
        Path p = new Path(); p.addCircle(12, 12, 6.6f, Path.Direction.CW); p.moveTo(12, 8.8f); p.lineTo(12, 12.2f); p.lineTo(14.2f, 13.4f); f(z, c, p, x, y, g, col, true, 2.1f);
    };
    private static Path lautsprecher() { Path k = new Path(); k.moveTo(2.5f, 9); k.lineTo(6.5f, 9); k.lineTo(12, 4.5f); k.lineTo(12, 19.5f); k.lineTo(6.5f, 15); k.lineTo(2.5f, 15); k.close(); return k; }
    static final Zeichner.Icon STUMM = (z, c, x, y, g, col) -> {
        f(z, c, lautsprecher(), x, y, g, col, false, 0);
        Path p = new Path(); p.moveTo(15.5f, 9); p.lineTo(21.5f, 15); p.moveTo(21.5f, 9); p.lineTo(15.5f, 15); f(z, c, p, x, y, g, col, true, 2.2f);
    };
    static final Zeichner.Icon VIB_AUS = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.addRoundRect(new RectF(8, 4, 16, 20), 2, 2, Path.Direction.CW); p.moveTo(3, 3); p.lineTo(21, 21); f(z, c, p, x, y, g, col, true, 2.1f);
    };
    static final Zeichner.Icon VIB_STARK = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.addRoundRect(new RectF(9, 4, 15, 20), 2, 2, Path.Direction.CW);
        for (int s = -1; s <= 1; s += 2) for (int i = 0; i < 3; i++) { float px = 12 + s * (6 + i * 2.6f), h = 5 - i * 1.3f; p.moveTo(px, 12 - h); p.lineTo(px, 12 + h); }
        f(z, c, p, x, y, g, col, true, 1.8f);
    };
    static final Zeichner.Icon SONNE = (z, c, x, y, g, col) -> {
        Path k = new Path(); k.addCircle(12, 12, 4.2f, Path.Direction.CW); f(z, c, k, x, y, g, col, false, 0);
        Path p = new Path(); for (int i = 0; i < 8; i++) { double a = Math.toRadians(i * 45); p.moveTo(12 + 7 * (float) Math.cos(a), 12 + 7 * (float) Math.sin(a)); p.lineTo(12 + 9.8f * (float) Math.cos(a), 12 + 9.8f * (float) Math.sin(a)); }
        f(z, c, p, x, y, g, col, true, 2.1f);
    };
    static final Zeichner.Icon MOND = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.addCircle(11.5f, 12, 8.5f, Path.Direction.CW);
        Path q = new Path(); q.addCircle(16, 8.6f, 7.4f, Path.Direction.CW);
        p.op(q, Path.Op.DIFFERENCE); f(z, c, p, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon ORT = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.moveTo(12, 22); p.cubicTo(7, 16.5f, 4.8f, 13, 4.8f, 9.4f); p.cubicTo(4.8f, 5.2f, 8, 2.2f, 12, 2.2f); p.cubicTo(16, 2.2f, 19.2f, 5.2f, 19.2f, 9.4f); p.cubicTo(19.2f, 13, 17, 16.5f, 12, 22); p.close();
        Path q = new Path(); q.addCircle(12, 9.4f, 2.9f, Path.Direction.CW); p.op(q, Path.Op.DIFFERENCE); f(z, c, p, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon AUTOPAUSE = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.addArc(new RectF(2.5f, 2.5f, 21.5f, 21.5f), -60, 300); f(z, c, p, x, y, g, col, true, 2.1f);
        Path k = new Path(); k.addRoundRect(new RectF(8, 8, 10.6f, 16), .8f, .8f, Path.Direction.CW); k.addRoundRect(new RectF(13.4f, 8, 16, 16), .8f, .8f, Path.Direction.CW); f(z, c, k, x, y, g, col, false, 0);
    };
    // Lauf- und Fahrtarten
    static final Zeichner.Icon WELLE = (z, c, x, y, g, col) -> {
        Path p = new Path(); for (int i = 0; i < 2; i++) { float o = 9 + i * 6.5f; p.moveTo(2.5f, o); p.cubicTo(6, o - 5, 8.5f, o - 5, 12, o); p.cubicTo(15.5f, o + 5, 18, o + 5, 21.5f, o); }
        f(z, c, p, x, y, g, col, true, 2.3f);
    };
    static final Zeichner.Icon WEITWEG = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.moveTo(3, 21); p.lineTo(9.5f, 4); p.moveTo(21, 21); p.lineTo(14.5f, 4); p.moveTo(12, 20); p.lineTo(12, 16.5f); p.moveTo(12, 12.5f); p.lineTo(12, 10); p.moveTo(12, 6.6f); p.lineTo(12, 5.2f);
        f(z, c, p, x, y, g, col, true, 2.2f);
    };
    static final Zeichner.Icon BLITZ = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.moveTo(13.5f, 1.5f); p.lineTo(4.5f, 13.5f); p.lineTo(11, 13.5f); p.lineTo(9.5f, 22.5f); p.lineTo(19.5f, 9.6f); p.lineTo(12.8f, 9.6f); p.close();
        f(z, c, p, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon STUFEN = (z, c, x, y, g, col) -> {
        Path p = new Path(); float[] h = {7, 16, 7, 16, 7};
        for (int i = 0; i < 5; i++) p.addRoundRect(new RectF(2.2f + i * 4.1f, 20.5f - h[i], 5.2f + i * 4.1f, 20.5f), .9f, .9f, Path.Direction.CW);
        f(z, c, p, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon SCHRITTE = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.addOval(new RectF(4.5f, 3, 9.5f, 12), Path.Direction.CW); p.addOval(new RectF(5.4f, 13.4f, 9.2f, 17), Path.Direction.CW);
        p.addOval(new RectF(14.5f, 7, 19.5f, 16), Path.Direction.CW); p.addOval(new RectF(14.8f, 17.4f, 18.6f, 21), Path.Direction.CW);
        f(z, c, p, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon BERG = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.moveTo(1.5f, 20); p.lineTo(8.8f, 6.5f); p.lineTo(13, 13.6f); p.lineTo(15.6f, 9.8f); p.lineTo(22.5f, 20); p.close(); f(z, c, p, x, y, g, col, true, 2.2f);
    };
    private static Zeichner.Icon artIcon(String typ, boolean rad) {
        switch (typ) {
            case "locker": return WELLE;
            case "lang": return WEITWEG;
            case "tempo": return BLITZ;
            case "intervall": return STUFEN;
            case "gehen": return SCHRITTE;
            case "huegel": return BERG;
            default: return rad ? RAD : RUN;
        }
    }
    static final Zeichner.Icon VOR = (z, c, x, y, g, col) -> {
        Path p = new Path(); p.moveTo(4, 4.5f); p.lineTo(12, 12); p.lineTo(4, 19.5f); p.close(); p.moveTo(12, 4.5f); p.lineTo(20, 12); p.lineTo(12, 19.5f); p.close(); f(z, c, p, x, y, g, col, false, 0);
    };
    static final Zeichner.Icon KATALOG = (z, c, x, y, g, col) -> {
        Path p = new Path();
        p.addRoundRect(new RectF(3.5f, 3.5f, 10.5f, 10.5f), 1.5f, 1.5f, Path.Direction.CW);
        p.addRoundRect(new RectF(13.5f, 3.5f, 20.5f, 10.5f), 1.5f, 1.5f, Path.Direction.CW);
        p.addRoundRect(new RectF(3.5f, 13.5f, 10.5f, 20.5f), 1.5f, 1.5f, Path.Direction.CW);
        p.addRoundRect(new RectF(13.5f, 13.5f, 20.5f, 20.5f), 1.5f, 1.5f, Path.Direction.CW);
        f(z, c, p, x, y, g, col, true, 2.4f);
    };
}
