package io.github.blocappbuilder.bloc.wear;

import android.graphics.Canvas;
import android.os.SystemClock;

import java.util.ArrayList;
import java.util.List;

/**
 * Timer-Workout und Intervall mit Übungen (Entwurf im C2-Stil).
 * Aussen der weisse Bogen = Restzeit der Phase, in der Linse Phase und Countdown (mit Übungen: Strichfigur),
 * links die Runde, rechts der Puls, unten was als Nächstes kommt. Zeit-Übungen aus einem BLOC zeigen wie im Satz-Training links den Satz und unten die Wiederholung.
 * Knöpfe: X (zweimal tippen = abbrechen), Pause, überspringen. Gewischt wird hier nichts; Krone = Lautstärke.
 * Läuft der Timer auf dem Handy (handyKey), zeigt die Uhr dasselbe und steuert ihn.
 */
class TimerBildschirm extends Bildschirm {
    private final Daten.Workout w;
    private int idx = 0;
    private float rest;                 // Restsekunden der Phase
    private boolean pause = false;
    private long letzt = SystemClock.elapsedRealtime(), wechselZeit = SystemClock.uptimeMillis(), endeSeit = 0;
    private final boolean mitUebungen;
    private final List<String> uebungen = new ArrayList<>();
    private int letzterPiep = -1;
    private final long anfang = SystemClock.elapsedRealtime();
    private int dauer = 0;
    private final long start = System.currentTimeMillis();
    private boolean gemeldet = false;
    /** Zehntelsekunden je beendetem Arbeits-Schritt */
    private final List<Integer> gehalten = new ArrayList<>();
    /** Kennung des Timers auf dem Handy, null = läuft nur auf der Uhr */
    final String handyKey;

    TimerBildschirm(UhrAnsicht uhr, Daten.Workout w) { this(uhr, w, null); }

    TimerBildschirm(UhrAnsicht uhr, Daten.Workout w, String handyKey) {
        super(uhr);
        this.handyKey = handyKey;
        this.w = w;
        mitUebungen = w.mitUebungen();
        for (Daten.Schritt s : w.schritte) if (!s.name.isEmpty() && !uebungen.contains(s.name)) uebungen.add(s.name);
        rest = w.schritte.isEmpty() ? 0 : w.schritte.get(0).d;
        uhr.activity.vibriere(60);
    }

    /** Stand vom Handy: Schritt, Rest (ms), Pause */
    void abgleich(int i, long ms, boolean p) {
        if (i < 0 || i >= w.schritte.size()) return;
        if (i == idx - 1 && ms < 1500 && !p) return;   // die Uhr hat gerade selbst weitergeschaltet
        if (i != idx) { idx = i - 1; weiter(); }
        if (Math.abs(rest - ms / 1000f) > 0.4f) rest = ms / 1000f;
        if (p != pause) { pause = p; uhr.hinweis(pause ? Texte.s("Pausiert", "Paused") : Texte.s("Weiter geht’s", "Let’s go on")); }
        letzt = SystemClock.elapsedRealtime();
    }

    /** Auf dem Handy zu Ende oder beendet */
    void handyAus(boolean geschafft) {
        if (fertig()) return;
        if (geschafft) { idx = w.schritte.size() - 2; weiter(); return; }
        uhr.hinweis(Texte.s("Auf dem Handy beendet", "Ended on the phone"));
        uhr.menue();
    }

    @Override boolean aktiv() { return !fertig(); }
    boolean fertig() { return st().ph.equals("done"); }
    private void anHandy(String b) { if (handyKey != null) uhr.activity.anHandy("/bloc/lauf/befehl", "t:" + b); }

    private Daten.Schritt st() { return w.schritte.get(Math.min(idx, w.schritte.size() - 1)); }

    private void weiter() {
        if (st().ph.equals("work")) gehalten.add(Math.round((st().d - Math.max(0, rest)) * 10));
        if (idx < w.schritte.size() - 1) idx++;
        rest = st().d;
        wechselZeit = SystemClock.uptimeMillis();
        letzterPiep = -1;
        if (st().ph.equals("done")) { melden(true); uhr.teilGemacht(w); uhr.activity.vibriere(400); dauer = (int) ((SystemClock.elapsedRealtime() - anfang) / 1000); endeSeit = SystemClock.uptimeMillis(); }
        else uhr.activity.vibriere(st().ph.equals("work") ? 180 : 90);
        if (handyKey == null) tonWechsel(tonArt(st().ph));   // läuft er auf dem Handy, tönt es dort selbst
    }

    /** Wie logHistory auf dem Handy: durchlaufene Schritte; läuft der Timer auf dem Handy, trägt es selbst ein */
    private void melden(boolean fertig) {
        if (gemeldet || handyKey != null) return;
        gemeldet = true;
        int d = 0, arbeit = 0;
        List<String> ex = new ArrayList<>();
        for (int i = 0; i <= idx && i < w.schritte.size(); i++) {
            Daten.Schritt s = w.schritte.get(i);
            if (i < idx) d += s.d;
            if (!s.ph.equals("work") || s.fig.isEmpty() || (i == idx && !fertig && s.d - rest < 5)) continue;
            arbeit += i < idx ? s.d : Math.max(0, Math.round(s.d - rest));
            if (!ex.contains(s.fig)) ex.add(s.fig);
        }
        if (!st().ph.equals("done")) d += Math.max(0, Math.round(st().d - rest));
        int hn = 0;
        for (Daten.Schritt s : w.schritte) if (s.ph.equals("work")) hn++;
        uhr.activity.timerGemacht(w, start, fertig, d, arbeit, ex, gehalten, hn);
    }

    private static String tonArt(String ph) { return ph.equals("work") || ph.equals("done") || ph.equals("prep") ? ph : "rest"; }

    private static String label(String ph) {
        switch (ph) { case "work": return Texte.s("LOS!", "GO!"); case "rest": return Texte.s("PAUSE", "REST"); case "prep": return Texte.s("LOS GEHT'S", "GET READY"); default: return Texte.s("FERTIG", "DONE"); }
    }

    @Override void zeichne(Canvas c, long jetzt) {
        Daten.Schritt s = st();
        if (!pause && !s.ph.equals("done")) {
            rest -= (SystemClock.elapsedRealtime() - letzt) / 1000f;   // echte Zeit, auch wenn die Uhr zwischendurch schlief
            boolean geplant = handyKey == null && idx + 1 < w.schritte.size() && tonPlanen(rest, tonArt(w.schritte.get(idx + 1).ph));
            int ganz = (int) Math.ceil(rest);
            if (ganz <= 3 && ganz >= 1 && ganz != letzterPiep) { letzterPiep = ganz; uhr.activity.vibriere(25); if (handyKey == null && !geplant) uhr.activity.ton("tick"); }
            for (int n = 0; rest <= 0 && n < 400 && !st().ph.equals("done"); n++) { float zuviel = rest; weiter(); rest += zuviel; }   // Verpasstes nachholen
            s = st();
        }
        letzt = SystemClock.elapsedRealtime();
        boolean done = s.ph.equals("done");
        float anteil = done || s.d <= 0 ? 0 : rest / s.d;
        boolean ruht = s.ph.endsWith("rest");
        z.aussenBogen(c, anteil, false, s.ph.equals("work") || ruht ? 1f : 0.55f, ruht ? Zeichner.pauseTon() : Zeichner.WEISS);
        z.marke(c, 25);

        Figur fig = mitUebungen && !done ? Figur.hole(s.fig) : null;
        boolean nameOben = mitUebungen && !done && !s.name.isEmpty();
        float ly = nameOben ? 82 : 78;
        if (nameOben) z.mitte(c, s.name, 96, 37, 7.5f, z.normal, 0xE6FFFFFF);

        float blink = pause ? 0.35f + 0.65f * (float) (0.5 + 0.5 * Math.cos(jetzt / 1600.0 * 2 * Math.PI)) : 1f;
        float ein = Math.min(1, (jetzt - wechselZeit) / 350f);
        z.glasKreis(c, 96, ly, 40, 0x52FFFFFF);
        c.save();
        float sk = 0.8f + 0.2f * ein;
        c.scale(sk, sk, 96, ly);
        z.alpha = ein;
        String zeit = done ? "" : mmss((int) Math.ceil(rest));
        if (done) Zeichner.HAKEN.zeichne(z, c, 96, ly - 2, 26, Zeichner.WEISS);
        if (fig != null && s.ph.equals("work")) {
            fig.zeichne(c, z.p, 96, ly - 15, 34, ein, jetzt, !pause);
            z.alpha = ein * blink;
            z.mitte(c, zeit, 96, ly + 20, 21, z.fett, Zeichner.WEISS);
        } else if (fig != null) {
            fig.zeichne(c, z.p, 96, ly - 17, 30, ein * 0.45f, jetzt, false);
            z.text(c, label(s.ph), 96, ly + 3, 5.4f, z.fett, ruht ? Zeichner.pauseText() : 0xA6FFFFFF, 0.22f, android.graphics.Paint.Align.CENTER);
            z.alpha = ein * blink;
            z.mitte(c, zeit, 96, ly + 21, 21, z.fett, Zeichner.WEISS);
        } else {
            z.text(c, label(s.ph), 96, ly - 13, 5.4f, z.fett, ruht ? Zeichner.pauseText() : 0xA6FFFFFF, 0.22f, android.graphics.Paint.Align.CENTER);
            z.alpha = ein * blink;
            z.mitte(c, zeit, 96, ly + 10, 27, z.fett, Zeichner.WEISS);
            z.alpha = ein;
            String unter = done ? Texte.s("gut gemacht", "well done") : s.ph.equals("rest") ? Texte.s("kurz erholen", "recover") : s.block;
            z.mitte(c, unter, 96, ly + 20, 6.2f, s.ph.equals("work") ? z.fett : z.normal, s.ph.equals("work") ? 0xE6FFFFFF : 0xB3FFFFFF);
        }
        c.restore();
        z.alpha = 1f;

        // Seiten
        boolean satz = s.satzN > 0;   // Test 31, 4
        z.mitte(c, satz ? s.satz + "/" + s.satzN : s.r + "/" + s.n, 35, 82, 12, z.fett, Zeichner.WEISS);
        z.text(c, satz ? Texte.s("SATZ", "SET") : Texte.s("RUNDE", "ROUND"), 35, 91, 5.4f, z.fett, 0xA6FFFFFF, 0.18f, android.graphics.Paint.Align.CENTER);
        z.mitte(c, uhr.puls > 0 ? String.valueOf(uhr.puls) : "–", 157, 82, 12, z.fett, Zeichner.WEISS);
        z.text(c, uhr.pulsText(this), 157, 91, 5.4f, z.fett, 0xA6FFFFFF, 0.18f, android.graphics.Paint.Align.CENTER);

        // Übungs-Kreise rechts unten entlang der Kontur
        if (mitUebungen && !done) { int an = uebungen.indexOf(s.name); uebungsPunkte(c, uebungen.size(), an, i -> i < an); }

        // unten: als Nächstes
        float uy = 128;
        if (done) {
            Daten.Workout teil = handyKey == null ? uhr.naechsterTeil(w) : null;
            if (teil != null) {
                z.text(c, Texte.s("WEITER MIT", "NEXT PART"), 96, uy, 5.4f, z.fett, Zeichner.ORANGE, 0.16f, android.graphics.Paint.Align.CENTER);
                z.mitte(c, passt(teil.name, 7.2f, z.fett, 74), 96, uy + 9, 7.2f, z.fett, Zeichner.WEISS);
            } else {
            z.text(c, "WORKOUT", 96, uy, 5.4f, z.fett, 0x99FFFFFF, 0.16f, android.graphics.Paint.Align.CENTER);
            z.mitte(c, Texte.s("geschafft ✓ ", "complete ✓ ") + mmss(dauer), 96, uy + 9, 7.2f, z.fett, Zeichner.WEISS);
            }
        } else if (s.wdhN > 1 || s.seite > 0) {   // welche Wiederholung, welche Seite
            String seite = s.seite == 2 ? Texte.s("rechts", "right") : s.seite == 1 ? Texte.s("links", "left") : "";
            z.text(c, s.wdhN > 1 ? Texte.s("WIEDERHOLUNG", "REP") : Texte.s("SEITE", "SIDE"), 96, uy, 5.4f, z.fett, 0x99FFFFFF, 0.16f, android.graphics.Paint.Align.CENTER);
            z.mitte(c, s.wdhN > 1 ? s.wdh + "/" + s.wdhN + (seite.isEmpty() ? "" : " · " + seite) : seite, 96, uy + 9, 7.2f, z.fett, Zeichner.WEISS);
        } else if (idx + 1 < w.schritte.size()) {
            Daten.Schritt n = w.schritte.get(idx + 1);
            String was = n.ph.equals("done") ? Texte.s("Fertig", "Done") : n.ph.equals("rest") ? Texte.s("Pause", "Rest") : (mitUebungen && !n.name.isEmpty() ? n.name : Texte.s("Los!", "Go!"));
            z.text(c, Texte.s("ALS NÄCHSTES", "UP NEXT"), 96, uy, 5.4f, z.fett, 0x99FFFFFF, 0.16f, android.graphics.Paint.Align.CENTER);
            z.mitte(c, n.d > 0 ? passt(was, 7.2f, z.fett, 40) + " · " + mmss(n.d) : passt(was, 7.2f, z.fett, 72), 96, uy + 9, 7.2f, z.fett, Zeichner.WEISS);
        }

        // Knöpfe
        if (done) {
            if (handyKey == null && uhr.naechsterTeil(w) != null) {   // mit dem nächsten Teil weiter; X = Schluss für jetzt
                z.knopfKlein(c, Zeichner.KL_X, druck(1), Zeichner.KREUZ);
                z.knopfGross(c, druck(2), Zeichner.ORANGE, Zeichner.WEISS, Zeichner.PLAY);
            } else z.knopfGross(c, druck(2), 0xF5FFFFFF, Zeichner.TINTE, Zeichner.HAKEN);
        } else {
            xKnopf(c, jetzt);
            z.knopfGross(c, druck(2), pause ? Zeichner.ORANGE : 0xF5FFFFFF, pause ? Zeichner.WEISS : Zeichner.TINTE, pause ? Zeichner.PLAY : Zeichner.PAUSE);
            z.knopfKlein(c, Zeichner.KR_X, druck(3), Zeichner.WEITER);
        }
    }

    @Override void knopf(int k) {
        if (st().ph.equals("done")) {
            Daten.Workout teil = handyKey == null ? uhr.naechsterTeil(w) : null;
            if (k == 2 && teil != null) uhr.starteTeil(teil); else if (k == 2 || (k == 1 && teil != null)) uhr.menue();
            return;
        }
        if (k == 1) {
            if (!xZweimal()) return;
            tonStopp();
            melden(false);
            anHandy("ende");
            uhr.activity.vibriere(250);
            uhr.hinweis(Texte.s("Abgebrochen", "Cancelled"));
            uhr.menue();
        }
        else if (k == 3) { tonStopp(); weiter(); anHandy("skip"); uhr.hinweis(Texte.s("Übersprungen", "Skipped")); }
        else if (k == 2) { pause = !pause; tonStopp(); anHandy(pause ? "pause" : "weiter"); uhr.activity.vibriere(40); uhr.hinweis(pause ? Texte.s("Pausiert", "Paused") : Texte.s("Weiter geht’s", "Let’s go on")); }
    }

    @Override void krone(float d) { if (!fertig()) kroneLaut(d); }

    /** Wischen beendet den Timer nicht (nur X zweimal) */
    @Override boolean zurueck() {
        if (fertig()) return false;
        uhr.hinweis(Texte.s("X zweimal = abbrechen", "X twice = cancel"));
        return true;
    }
}
