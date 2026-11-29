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
 * Aufbau wie die App: Play, Favoriten, Workout, Mobility & Stretch, Timer, Run.
 */
class MenueBildschirm extends Bildschirm {

    private static final class Eintrag {
        String titel = "", unter = "", typ = "";
        Zeichner.Icon icon;
        boolean haupt, info, zurueck;
        Runnable aktion;
        float h() { return info ? 48 : zurueck ? 32 : 52; }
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

    void neuAufbauen() { oeffne(seite, false); }

    private void oeffne(String id, boolean merken) {
        if (merken) stapel.add(seite);
        seite = id;
        liste.clear();
        Daten d = uhr.daten;
        final Daten.Workout h = d.heute();
        switch (id) {
            case "start":
                kopf = "";
                add("Play", h != null ? Texte.s("Heute: ", "Today: ") + h.name : d.programmName.isEmpty() ? Texte.s("Kein Programm aktiv", "No programme active") : Texte.s("Heute nichts geplant", "Nothing planned today"), PLAY, true, () -> oeffne("play", true));
                add(Texte.s("Favoriten", "Favourites"), d.favoriten.size() + Texte.s(" gespeichert", " saved"), STERN, false, () -> oeffne("fav", true));
                add("Workout", Texte.s("BLOCs & Katalog", "BLOCs & catalogue"), HANTEL, false, () -> oeffne("workout", true));
                add("Mobility & Stretch", Texte.s("BLOCs & Katalog", "BLOCs & catalogue"), MOBIL, false, () -> oeffne("mob", true));
                add("Timer", Texte.s("Gespeicherte Timer", "Saved timers"), UHR, false, () -> oeffne("timer", true));
                add("Run", lauf(d.lauf), RUN, false, () -> lauf("run", false));
                add("Bike", lauf(d.rad), RAD, false, () -> lauf("bike", true));
                add(Texte.s("Einstellungen", "Settings"), Texte.s("Ton, Vibration, GPS", "Sound, vibration, GPS"), ZAHNRAD, false, () -> oeffne("einst", true));
                break;
            case "einst":
                kopf = Texte.s("EINSTELLUNGEN", "SETTINGS");
                add("Ton", Einst.tonText(), TON, false, () -> { Einst.ton = Einst.ton.equals("aus") ? "handy" : Einst.ton.equals("handy") ? "uhr" : "aus"; einstellen(); if (Einst.ton.equals("uhr")) Ton.spiele("work"); else if (Einst.ton.equals("handy")) uhr.activity.anHandy("/bloc/ton", "work"); });
                add("Vibration", Einst.vibText(), VIB, false, () -> { Einst.vib = (Einst.vib + 1) % 3; einstellen(); uhr.activity.vibriere(250); });
                add(Texte.s("Medienlautstärke", "Media volume"), Texte.s("Handy und Box", "Phone and speaker"), LAUT, false, () -> uhr.zeige(new LautBildschirm(uhr, true, this)));
                add(Texte.s("Lautstärke Uhr", "Watch volume"), Texte.s("Lautsprecher der Uhr", "Watch speaker"), LAUT, false, () -> uhr.zeige(new LautBildschirm(uhr, false, this)));
                add(Texte.s("Display an", "Display on"), Einst.an(Einst.display) + (Einst.display ? Texte.s(" im Training", " while training") : Texte.s(", spart Akku", ", saves battery")), UHR, false, () -> { Einst.display = !Einst.display; einstellen(); uhr.activity.displayAnwenden(); });
                add("GPS", Einst.gpsText(), RUN, false, () -> { Einst.gps = Einst.gps.equals("auto") ? "uhr" : "auto"; einstellen(); });
                add("Auto-Pause", Einst.an(Einst.autoPause) + Texte.s(" · Lauf ohne Handy", " · runs without phone"), PLAY, false, () -> { Einst.autoPause = !Einst.autoPause; einstellen(); });
                break;
            case "run": kopf = "RUN"; laufarten(d.lauf, false); break;
            case "bike": kopf = "BIKE"; laufarten(d.rad, true); break;
            case "play":
                kopf = "PLAY";
                Eintrag i = add(d.programmName.isEmpty() ? Texte.s("Kein Programm", "No programme") : d.programmName, d.programmInfo, null, false, null);
                i.info = true;
                if (h != null) add(Texte.s("Starten", "Start"), h.name + " · " + h.info, PLAY, true, () -> starte(h));
                if (!d.tage.isEmpty()) add(h != null ? Texte.s("Anderen Tag wählen", "Other day") : Texte.s("Tag wählen", "Choose a day"), d.tage.size() + (h != null ? Texte.s(" weitere", " more") : Texte.s(" Trainings", " workouts")), HANTEL, false, () -> oeffne("tage", true));
                break;
            case "tage":
                kopf = Texte.s("PROGRAMM", "PROGRAMME");
                for (Daten.Tag t : d.tage) { Eintrag e = add(t.name, t.info, HANTEL, false, () -> starte(t.w)); e.typ = typ(t.w); }
                break;
            case "fav": kopf = Texte.s("FAVORITEN", "FAVOURITES"); workouts(d.favoriten, STERN); break;
            case "workout":
                kopf = "WORKOUT";
                add(Texte.s("Meine BLOCs", "My BLOCs"), d.workoutBlocs.size() + " BLOCs", HANTEL, false, () -> oeffne("wblocs", true));
                add(Texte.s("Katalog", "Catalogue"), Texte.s("Fertige Workouts", "Ready-made workouts"), KATALOG, false, () -> oeffne("wkat", true));
                break;
            case "wblocs": kopf = Texte.s("WORKOUT · MEINE BLOCS", "WORKOUT · MY BLOCS"); workouts(d.workoutBlocs, HANTEL); break;
            case "wkat": kopf = Texte.s("WORKOUT · KATALOG", "WORKOUT · CATALOGUE"); workouts(d.workoutKatalog, KATALOG); break;
            case "mob":
                kopf = "MOBILITY & STRETCH";
                add(Texte.s("Meine BLOCs", "My BLOCs"), d.mobBlocs.size() + " BLOCs", MOBIL, false, () -> oeffne("mblocs", true));
                add(Texte.s("Katalog", "Catalogue"), Texte.s("Fertige Routinen", "Ready-made routines"), KATALOG, false, () -> oeffne("mkat", true));
                break;
            case "mblocs": kopf = Texte.s("MOBILITY · MEINE BLOCS", "MOBILITY · MY BLOCS"); workouts(d.mobBlocs, MOBIL); break;
            case "mkat": kopf = Texte.s("MOBILITY · KATALOG", "MOBILITY · CATALOGUE"); workouts(d.mobKatalog, KATALOG); break;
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
        if (id.equals("play") && h != null) erst = 2;   // Test 18, D: „Starten“ steht gleich in der Mitte, die Programm-Info darüber
        pos = ziel = mitten.isEmpty() ? 0 : mitten.get(erst);
    }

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
        for (Daten.Laufart a : l) add(a.name, a.unter, rad ? RAD : RUN, false, () -> {
            if (a.felder.isEmpty()) uhr.zeige(new LaufBildschirm(uhr, rad, a, null));
            else uhr.zeige(new EinstellBildschirm(uhr, rad, a, this));
        });
    }

    private void workouts(List<Daten.Workout> l, Zeichner.Icon icon) {
        if (l.isEmpty()) { Eintrag e = add(Texte.s("Noch nichts da", "Nothing here yet"), Texte.s("In der BLOC-App anlegen", "Create it in the BLOC app"), null, false, null); e.info = true; }
        for (Daten.Workout w : l) { Eintrag e = add(w.name, w.info, icon, false, () -> starte(w)); e.typ = typ(w); }
    }

    private static String typ(Daten.Workout w) { return w == null ? "" : w.art.equals("saetze") ? Texte.s("Sätze", "Sets") : "Timer"; }

    private void starte(Daten.Workout w) {
        if (w == null) return;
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
        else z.text(c, kopf, 96, 30, 6.2f, z.fett, 0xE6FFFFFF, 0.14f, android.graphics.Paint.Align.CENTER);
        if (!uhr.wartend.isEmpty()) z.text(c, uhr.wartend, 96, 183, 4.8f, z.fett, Zeichner.ORANGE, 0.06f, android.graphics.Paint.Align.CENTER);
        else if (!uhr.daten.vomHandy) z.text(c, Texte.s("BEISPIELDATEN", "SAMPLE DATA"), 96, 184, 4.6f, z.halbfett, 0x80FFFFFF, 0.1f, android.graphics.Paint.Align.CENTER);
    }

    private void eintrag(Canvas c, Eintrag e, float cy) {
        float b = e.zurueck ? 96 : 164, h = e.h();
        RectF r = new RectF(96 - b / 2, cy - h / 2, 96 + b / 2, cy + h / 2);
        z.glasPille(c, r, h / 2, e.info);
        if (e.zurueck) { z.mitte(c, e.titel, 96, cy + 3.4f, 9.5f, z.halbfett, Zeichner.WEISS); return; }
        float tx = r.left + 14;
        if (e.icon != null) {
            float ix = r.left + 7 + 19;
            z.punkt(c, ix, cy, 19, e.haupt ? Zeichner.ORANGE : 0x2EFFFFFF, false);
            e.icon.zeichne(z, c, ix, cy, 19, Zeichner.WEISS);
            tx = ix + 19 + 8;
        }
        float maxB = r.right - 12 - tx;
        z.text(c, kuerzen(e.titel, e.info ? 10 : 12.5f, z.fett, maxB), tx, cy - 0.5f, e.info ? 10 : 12.5f, z.fett, Zeichner.WEISS, 0, android.graphics.Paint.Align.LEFT);
        z.text(c, kuerzen(e.typ.isEmpty() ? e.unter : e.unter.isEmpty() ? e.typ : e.typ + " · " + e.unter, 8, z.normal, maxB), tx, cy + 10.5f, 8, z.normal, 0xB8FFFFFF, 0, android.graphics.Paint.Align.LEFT);
    }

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
        z.p.setColor(Zeichner.mitAlpha(col, z.alpha));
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
    static final Zeichner.Icon KATALOG = (z, c, x, y, g, col) -> {
        Path p = new Path();
        p.addRoundRect(new RectF(3.5f, 3.5f, 10.5f, 10.5f), 1.5f, 1.5f, Path.Direction.CW);
        p.addRoundRect(new RectF(13.5f, 3.5f, 20.5f, 10.5f), 1.5f, 1.5f, Path.Direction.CW);
        p.addRoundRect(new RectF(3.5f, 13.5f, 10.5f, 20.5f), 1.5f, 1.5f, Path.Direction.CW);
        p.addRoundRect(new RectF(13.5f, 13.5f, 20.5f, 20.5f), 1.5f, 1.5f, Path.Direction.CW);
        f(z, c, p, x, y, g, col, true, 2.4f);
    };
}
