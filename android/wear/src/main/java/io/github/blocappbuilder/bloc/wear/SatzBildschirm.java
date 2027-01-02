package io.github.blocappbuilder.bloc.wear;

import android.graphics.Canvas;
import android.os.SystemClock;

/**
 * Satz für Satz (Fitnessbereich): Ring aussen = Sätze der Übung, Kreise rechts unten = Übungen.
 * Knöpfe immer gleich: links X, rechts der Pfeil (nächste Übung mit offenen Sätzen, in der Pause: Pause überspringen).
 * Linse antippen = ändern (erst Gewicht, dann Wiederholungen; Krone oder − / +).
 * X: ohne Sätze zweimal tippen = raus, sonst der Abschluss; dort X zweimal tippen = raus ohne Speichern. Krone in der Pause = ± 10 s. Läuft das Training auf dem Handy, zeigt die Uhr denselben Stand.
 * Haken = Satz eintragen, danach Satzpause (Länge je Übung, wie auf dem Handy). Waagerecht wischen wechselt die Übung,
 * auch zu einer fertigen: ein Satz mehr als geplant ist erlaubt und steht dann als „3/2“ da.
 * Übung nach Zeit (Test 30): der mittlere Knopf ist „Los“ – 5 s Vorlauf, Countdown über alle Wiederholungen und beide Seiten, der Satz trägt sich selbst ein,
 * nach der Pause läuft der nächste Satz von allein. Supersatz: nach jedem Satz die nächste Übung, Pause erst nach der Runde.
 * In der Pause die Linse antippen = letzten Satz korrigieren. Sind alle Sätze drin oder wischt man zurück, kommt der Abschluss:
 * Haken = Training fertig (das Handy speichert es), X = ohne Speichern, Pfeil = weiter trainieren, Linse = letzten Satz korrigieren.
 */
class SatzBildschirm extends Bildschirm {
    private final Daten.Workout w;
    private final Sitzung sitzung;
    private int ue = 0, mod = 0;          // mod: 0 nichts, 1 Gewicht, 2 Wiederholungen
    private int satz, wdh;                // satz: der nächste einzutragende Satz
    private float kg;
    private boolean pauseLaeuft = false, angehalten = false, ende = false, gesendet = false;
    private float rest = 0, restD = 90;
    private long letzt = SystemClock.elapsedRealtime(), wechselZeit = SystemClock.uptimeMillis();
    private int richtung = 0;
    /** Rückfrage bei ungewöhnlich schwerem Gewicht: bis wann ein zweiter Haken gilt */
    private long schwerBis = 0;
    private float schwerKg = 0;
    /** Letzter Satz (zum Korrigieren) */
    private int lUe = -1, lSatz, lWdh;
    private float lKg;
    private long lAt;
    private boolean korr = false;
    /** Satz nach Zeit: Phase 0 = nicht unterwegs, 1 Vorlauf, 2 Arbeit, 3 Pause zwischen Wiederholungen, 4 Seitenwechsel; ivIst = gehaltene Sekunden dieses Satzes */
    private int ivPh = 0, ivWdh = 1, ivSeite = 0;
    private float ivRest = 0, ivD = 1, ivIst = 0;
    private boolean ivHalt = false, ivWeiter = false;
    private static final int VORLAUF = 5, WECHSEL = 5;
    private int lSoll = 0;
    private boolean lX = false;
    private int vorWdh, vorUe;
    private float vorKg;
    /** Kennung des Trainings auf dem Handy (null = nur auf der Uhr) */
    String handyKey = null;
    private String handyUe = "";
    private boolean handyPause = false;
    private long eigenBis = 0;   // gerade selbst geändert: erst danach gilt wieder die Pause vom Handy
    /** Restpause ans Handy (0 = beendet), damit beide gleich laufen */
    private void pauseAnHandy() {
        eigenBis = SystemClock.uptimeMillis() + 3000;
        if (handyKey != null) uhr.activity.anHandy("/bloc/lauf/befehl", "s:pause:" + (pauseLaeuft ? Math.round(rest) : 0));
    }

    /** Nach 45 Minuten ohne Satz ruht der Dienst (Akku); das Training bleibt gespeichert */
    private final long geoeffnet = System.currentTimeMillis();
    @Override boolean aktiv() { return !gesendet && System.currentTimeMillis() - Math.max(geoeffnet, sitzung.letzte) < 45 * 60_000L; }

    final Daten.Workout workout() { return w; }

    /** Stand vom Handy: Sätze je Übung, aktuelle Übung, Restpause in Sekunden */
    void abgleich(org.json.JSONObject o, String key) {
        boolean erst = handyKey == null;
        handyKey = key;
        if (w.uebungen.isEmpty() || gesendet) return;
        org.json.JSONObject n = o.optJSONObject("n");
        boolean frisch = System.currentTimeMillis() - sitzung.letzte < 20000;   // eben auf der Uhr eingetragen: das Handy kommt gleich nach
        if (n != null) for (Daten.Uebung x : w.uebungen) {
            int s = n.optInt(x.id, sitzung.saetze(x.id)), alt = sitzung.saetze(x.id);
            if (s > alt || (s < alt && !frisch)) sitzung.setze(x.id, s);
            if (o.has("x") && !frisch) sitzung.setzeVerfehlt(x.id, o.optJSONObject("x") == null ? 0 : o.optJSONObject("x").optInt(x.id));
        }
        if (korr || mod > 0 || ivPh > 0) return;   // gerade wird geändert oder ein Satz nach Zeit läuft
        if (ende) return;   // Abschluss bleibt stehen
        int vorher = satz;
        String u = o.optString("ue");
        if (!u.isEmpty() && !u.equals(handyUe)) {
            handyUe = u;
            for (int i = 0; i < w.uebungen.size(); i++) if (w.uebungen.get(i).id.equals(u) && i != ue) { zu(i, erst ? 0 : 1); break; }
        }
        satz = sitzung.saetze(u().id) + 1;
        if (SystemClock.uptimeMillis() < eigenBis) return;
        int r = o.optInt("rest");
        if (r > 0 && (!pauseLaeuft || handyPause || Math.abs(rest - r) > 2)) {
            if (!pauseLaeuft) { wechselZeit = SystemClock.uptimeMillis(); restD = Math.max(u().pause, r); }
            pauseLaeuft = true; handyPause = true; angehalten = false; rest = r; restD = Math.max(restD, r);
        } else if (r == 0 && pauseLaeuft && handyPause && !frisch) { handyPause = false; satzLos(); }
        if (allesFertig() && sitzung.gesamt() > 0 && satz > vorher) { pauseLaeuft = false; ende = true; }
    }

    /** Auf dem Handy gespeichert: hier ist dann auch Schluss (kein zweites Training) */
    void handyGespeichert(String sid) {
        if (gesendet || !sitzung.sid.equals(sid)) return;
        handyKey = null;
        uhr.hinweis(Texte.s("Auf dem Handy gespeichert ✓", "Saved on the phone ✓"), 3000);
        uhr.menue();
    }

    /** Auf dem Handy gespeichert oder verworfen (offen = es geht dort noch weiter) */
    void handyAus(boolean offen) {
        handyKey = null;
        if (offen || gesendet) return;
        sitzung.beenden(uhr.activity);
        uhr.hinweis(Texte.s("Auf dem Handy beendet", "Ended on the phone"));
        uhr.menue();
    }

    SatzBildschirm(UhrAnsicht uhr, Daten.Workout w) { this(uhr, w, -1, false); }

    /** ab: mit dieser Übung beginnen (Freies Training), -1 = die erste offene; abschluss: gleich „Training fertig?“ zeigen */
    SatzBildschirm(UhrAnsicht uhr, Daten.Workout w, int ab, boolean abschluss) {
        super(uhr);
        this.w = w;
        sitzung = Sitzung.fuer(uhr.activity, w.id);
        for (int i = 0; i < w.uebungen.size(); i++) if (!fertig(i)) { ue = i; break; }   // nach einer Unterbrechung dort weiter
        if (ab >= 0 && ab < w.uebungen.size()) ue = ab;
        if (!w.uebungen.isEmpty()) laden();
        uhr.activity.vibriere(60);
        ende = abschluss && sitzung.gesamt() > 0;
        if (ende) return;
        if (w.frei ? satz > 1 : sitzung.gesamt() > 0) uhr.hinweis(Texte.s("Weiter bei Satz ", "Continue at set ") + satz);
        else if (w.leichtHeute()) uhr.hinweis(Texte.s("Leichtwoche: weniger Sätze", "Easy week: fewer sets"));
    }

    private Daten.Uebung u() { return w.uebungen.get(ue); }
    private int ziel(Daten.Uebung u) { return w.saetze(u); }
    private void laden() { Daten.Uebung u = u(); satz = sitzung.saetze(u.id) + 1; wdh = u.wdh; kg = u.kg; mod = 0; schwerBis = 0; }
    private void merken() { Daten.Uebung u = u(); u.wdh = wdh; u.kg = kg; }
    private boolean fertig(int i) { Daten.Uebung x = w.uebungen.get(i); return sitzung.saetze(x.id) >= ziel(x); }
    private boolean allesFertig() { if (w.frei) return false; for (int i = 0; i < w.uebungen.size(); i++) if (!fertig(i)) return false; return true; }
    /** Nächste Übung mit offenen Sätzen (reihum), sonst die eigene */
    private int naechsteOffene() {
        if (w.frei) return ue;
        for (int k = 1; k <= w.uebungen.size(); k++) { int i = (ue + k) % w.uebungen.size(); if (!fertig(i)) return i; }
        return ue;
    }

    /** Test 30, 15: erste und letzte Übung des Supersatzes oder Zirkels, zu dem Übung i gehört (allein: i, i) */
    private int[] block(int i) {
        String b = w.uebungen.get(i).bl;
        int a = i, e = i;
        if (!b.isEmpty()) {
            while (a > 0 && b.equals(w.uebungen.get(a - 1).bl)) a--;
            while (e < w.uebungen.size() - 1 && b.equals(w.uebungen.get(e + 1).bl)) e++;
        }
        return new int[]{a, e};
    }
    /** Im Block ohne Pause weiter: die nächste offene Übung der Runde, -1 = die Runde ist zu Ende */
    private int rundeWeiter() {
        for (int i = ue + 1; i <= block(ue)[1]; i++) if (!fertig(i)) return i;
        return -1;
    }
    /** Nach der Pause: im Block wieder von vorn, sonst dieselbe Übung bzw. die nächste offene */
    private int danach() {
        int[] b = block(ue);
        if (b[1] > b[0]) for (int i = b[0]; i <= b[1]; i++) if (!fertig(i)) return i;
        return fertig(ue) ? naechsteOffene() : ue;
    }

    // ---------- Satz nach Zeit ----------
    private void ivStart(int vorlauf) {
        if (zuSchwer(u(), u().kg)) return;
        mod = 0; ivWdh = 1; ivSeite = 0; ivIst = 0; ivHalt = false; ivWeiter = false; piep = 0;
        if (vorlauf > 0) ivPhase(1, vorlauf); else ivPhase(2, wdh);
    }
    private void ivPhase(int ph, int sek) {
        ivPh = ph; ivD = Math.max(1, sek); ivRest = ivD; piep = 0;
        richtung = 0; wechselZeit = SystemClock.uptimeMillis();
        uhr.activity.vibriere(ph == 2 ? 300 : 120);
        tonWechsel(ph == 2 ? "work" : ph == 1 ? "prep" : "rest");
    }
    /** Phase zu Ende oder übersprungen: wie der Timer des Handys erst alle Wiederholungen links, kurz wechseln, dann rechts */
    private void ivNaechste() {
        Daten.Uebung u = u();
        if (ivPh == 2) {
            ivIst += ivD - Math.max(0, ivRest);
            if (ivWdh < u.n) { if (u.np > 0) ivPhase(3, u.np); else { ivWdh++; ivPhase(2, wdh); } }
            else if (u.seite && ivSeite == 0) ivPhase(4, WECHSEL);
            else ivFertig();
            return;
        }
        if (ivPh == 3) ivWdh++;
        else if (ivPh == 4) { ivSeite = 1; ivWdh = 1; }
        ivPhase(2, wdh);
    }
    /** Wie zeitSatzWert auf dem Handy: ganz gehalten (bis 0,5 s Rest) = bestanden, ab der Hälfte = nicht bestanden mit der echten Zeit, darunter kein Satz */
    private void ivFertig() {
        Daten.Uebung u = u();
        int seiten = u.seite ? 2 : 1, soll = wdh * u.n;
        ivPh = 0;
        if (ivIst < soll * seiten / 2f) {
            tonStopp(); wechselZeit = SystemClock.uptimeMillis();
            uhr.activity.vibriere(200);
            uhr.hinweis(Texte.s("Unter der Hälfte: kein Satz", "Less than half: no set"), 2500);
            return;
        }
        boolean voll = ivIst >= soll * seiten - 0.5f;
        ivWeiter = true;
        satzDrin(voll ? soll : Math.max(1, (int) Math.floor(ivIst / seiten)), soll, !voll);
    }
    private void ivAbbruch() {
        ivPh = 0; ivWeiter = false; tonStopp(); wechselZeit = SystemClock.uptimeMillis();
        uhr.activity.vibriere(200);
        uhr.hinweis(Texte.s("Satz abgebrochen", "Set cancelled"));
    }
    /** „5×10 s“ bei ganzen Wiederholungen, sonst die Sekunden des Satzes; ✕ = nicht bestanden */
    private String zeitText(Daten.Uebung u, int sek, float k, boolean x) {
        String s = (x ? "✕ " : "") + (!x && u.n > 1 && sek % u.n == 0 ? u.n + "×" + sek / u.n : String.valueOf(sek)) + " s";
        return u.mitKg && k > 0 ? s + " × " + kg(k) + " kg" : s;
    }

    /** Vorschlag vor Satz 1 (Test 20, L): erst annehmen oder ablehnen; Linse = später, Pfeil = nächste Übung */
    private Daten.Uebung tippSpaeter = null;
    private boolean tippOffen() { Daten.Uebung x = u(); return x.hatTipp && x != tippSpaeter && !pauseLaeuft && !korr && !ende && mod == 0 && sitzung.saetze(x.id) == 0; }
    private void tippAntworten(boolean ja) {
        Daten.Uebung x = u();
        x.hatTipp = false; x.tipp = false;
        uhr.activity.tippAntwort(w, x, x.tippKg, ja);
        if (ja) { x.kg = kg = x.tippKg; x.wdh = wdh = x.tippWdh; x.saetze = x.tippSaetze; }
        uhr.activity.vibriere(60);
        wechselZeit = SystemClock.uptimeMillis();
        uhr.hinweis(ja ? kg(x.tippKg) + Texte.s(" kg übernommen ✓", " kg applied ✓") : Texte.s("Es bleibt bei ", "Staying at ") + kg(x.kg) + " kg");
    }

    private void zu(int i, int r) {
        merken();
        ue = i;
        laden();
        richtung = r;
        wechselZeit = SystemClock.uptimeMillis();
        uhr.activity.vibriere(20);
    }

    private void wechsle(int r) {
        if (w.uebungen.size() < 2) return;
        zu((ue + r + w.uebungen.size()) % w.uebungen.size(), r);
    }
    /** Test 32, 3: der Pfeil geht nur zu Übungen mit offenen Sätzen; gibt es keine andere, bleibt die Uhr stehen und sagt es */
    private void ueberspringen() {
        if (w.frei) { zurListe(); return; }
        int n = naechsteOffene();
        if (n != ue) { zu(n, 1); uhr.hinweis(Texte.s("Nächste Übung", "Next exercise")); return; }
        uhr.activity.vibriere(20);
        uhr.hinweis(fertig(ue) ? Texte.s("Alle Sätze sind drin", "All sets are done") : Texte.s("Nur noch diese offen", "Only this one left"));
    }

    /** Freies Training: zurück zu den Stern-Übungen, das Training bleibt offen */
    private void zurListe() {
        tonStopp(); merken();
        pauseLaeuft = false; ivWeiter = false; ende = false;
        uhr.activity.vibriere(20);
        uhr.hinweis(Texte.s("Übung wählen", "Choose an exercise"));
        uhr.menue();
    }

    private String werte(Daten.Uebung u, int wd, float k) { return u.mitKg && k > 0 ? wd + (u.zeit ? " s" : "") + " × " + kg(k) + " kg" : wd + " " + u.einheit(); }

    @Override void zeichne(Canvas c, long jetzt) {
        if (w.uebungen.isEmpty()) { z.mitte(c, Texte.s("Keine Übungen", "No exercises"), 96, 96, 9, z.fett, Zeichner.WEISS); return; }
        if (pauseLaeuft && !angehalten) {
            rest -= (SystemClock.elapsedRealtime() - letzt) / 1000f;
            boolean geplant = !ende && !korr && handyKey == null && tonPlanen(rest, "work");
            int ganz = (int) Math.ceil(rest);
            if (ganz <= 3 && ganz >= 1 && ganz != piep) { piep = ganz; if (!ende && handyKey == null && !geplant) uhr.activity.ton("tick"); } else if (ganz > 3) piep = 0;
            if (rest <= 0) pauseVorbei();
        } else if (ivPh > 0 && !ivHalt) {
            ivRest -= (SystemClock.elapsedRealtime() - letzt) / 1000f;
            Daten.Uebung iu = u();
            boolean satzEnde = ivPh == 2 && ivWdh >= iu.n && (!iu.seite || ivSeite == 1);
            boolean geplant = tonPlanen(ivRest, ivPh == 2 && (satzEnde || iu.np > 0 || ivWdh >= iu.n) ? "rest" : "work");
            int ganz = (int) Math.ceil(ivRest);
            if (ganz <= 3 && ganz >= 1 && ganz != piep) { piep = ganz; uhr.activity.vibriere(25); if (!geplant) uhr.activity.ton("tick"); } else if (ganz > 3) piep = 0;
            for (int n = 0; ivRest <= 0 && ivPh > 0 && n < 200; n++) { float zuviel = ivRest; ivNaechste(); ivRest += zuviel; }   // Verpasstes nachholen
        }
        letzt = SystemClock.elapsedRealtime();
        if (ende && !korr) { zeichneEnde(c, jetzt); return; }
        Daten.Uebung u = u();
        boolean pauseSicht = pauseLaeuft && !korr, ivSicht = ivPh > 0 && !korr;
        int soll = ziel(u);

        boolean tippSicht = tippOffen();

        // Ring aussen
        if (ivSicht) z.aussenBogen(c, ivRest / ivD, false, ivPh == 1 ? 0.55f : 1f, ivPh > 2 ? Zeichner.pauseTon() : Zeichner.WEISS);
        else if (!pauseSicht) {
            z.bogen(c, 88, -120, 120, 2.2f, 0x2EFFFFFF);
            int n = Math.max(soll, 1), jetztS = korr ? lSatz : satz; float g = 4, b = (240 - g * (n - 1)) / n;
            for (int i = 0; i < n; i++) {
                float a0 = -120 + i * (b + g);
                int f = i + 1 == jetztS ? Zeichner.ORANGE : i + 1 < jetztS ? Zeichner.WEISS : 0x38FFFFFF;
                z.bogen(c, 88, a0, a0 + b, 2.8f, f);
            }
        } else z.aussenBogen(c, rest / restD, false, 1f, Zeichner.pauseTon());
        z.marke(c, 25);

        // Was gezeigt wird: in der Pause nach dem letzten Satz schon die nächste Übung
        int zeigeI = pauseSicht ? danach() : ue;
        Daten.Uebung zeig = w.uebungen.get(zeigeI);

        float ein = Math.min(1, (jetzt - wechselZeit) / 320f);
        float verschub = richtung == 0 ? 0 : (1 - ein) * 16 * richtung;
        z.alpha = ein;
        z.mitte(c, zeig.name, 96 + verschub, 37, 7.5f, z.normal, 0xE6FFFFFF);
        z.alpha = 1f;

        z.glasKreis(c, 96, 82, 40, ((mod > 0 || korr) && !pauseSicht) || tippSicht ? Zeichner.ORANGE : 0x52FFFFFF);
        c.save();
        c.translate(verschub, 0);
        z.alpha = ein;
        Figur fig = Figur.hole(zeig.fig);
        if (tippSicht) {
            z.text(c, Texte.s("VORSCHLAG", "SUGGESTION"), 96, 66, 5.4f, z.fett, 0xB3FFFFFF, 0.16f, android.graphics.Paint.Align.CENTER);
            String tk = kg(u.tippKg) + " kg?";
            float tg = 21, tb = z.breite(tk, tg, z.fett, 0);
            if (tb > 66) tg = tg * 66 / tb;
            z.mitte(c, tk, 96, 90, tg, z.fett, Zeichner.WEISS);
            z.mitte(c, passt(Texte.s("bisher ", "now ") + kg(u.kg) + " kg", 6.6f, z.normal, 62), 96, 103, 6.6f, z.normal, 0xBFFFFFFF);
        } else if (ivSicht) {   // Countdown wie im Timer: Figur, Phase und Restzeit
            boolean arbeit = ivPh == 2;
            if (fig != null) fig.zeichne(c, z.p, 96, arbeit ? 67 : 65, arbeit ? 34 : 30, arbeit ? ein : ein * 0.45f, jetzt, arbeit && !ivHalt);
            z.alpha = ein;
            if (!arbeit) z.text(c, ivPh == 1 ? Texte.s("LOS GEHT'S", "GET READY") : ivPh == 3 ? Texte.s("PAUSE", "REST") : Texte.s("SEITE WECHSELN", "SWITCH SIDES"), 96, 85, 5.4f, z.fett, ivPh == 1 ? 0xA6FFFFFF : Zeichner.pauseText(), ivPh == 4 ? 0.1f : 0.22f, android.graphics.Paint.Align.CENTER);
            z.alpha = ivHalt ? 0.35f + 0.65f * (float) (0.5 + 0.5 * Math.cos(jetzt / 1600.0 * 2 * Math.PI)) : ein;
            z.mitte(c, mmss((int) Math.ceil(ivRest)), 96, arbeit ? 102 : 104, 21, z.fett, Zeichner.WEISS);
            z.alpha = ein;
        } else if (!pauseSicht) {
            if (fig != null) fig.zeichne(c, z.p, 96, 64, 34, ein, jetzt, true);
            // 10 × 60 kg
            boolean mk = u.mitKg && (kg > 0 || mod == 1);   // Test 22, G: ohne Gewicht „6 Wdh.“ statt „6 × 0 kg“ (beim Einstellen des Gewichts steht es da)
            String sw = (u.zeit && !korr && u.n > 1 ? u.n + "×" : "") + wdh, sk = kg(kg), eh = mk ? "kg" : u.einheit();
            float gz = 17, ge = 7;
            {   // zwischen − und + bleibt weniger Platz: lange Zahlen (112,5 kg, 5×10 s × 24 kg) kleiner
                float voll = z.breite(sw, gz, z.fett, -0.03f) + (mk ? z.breite("×" + sk, gz, z.fett, -0.03f) : 0) + z.breite(eh, ge, z.normal, 0) + 2, platz = mod > 0 ? 56 : 74;
                if (voll > platz) gz = Math.max(10, gz * platz / voll);
            }
            float bw = z.breite(sw, gz, z.fett, -0.03f), bx = z.breite(u.zeit ? "s ×" : "×", ge, z.normal, 0),
                  bk = mk ? z.breite(sk, gz, z.fett, -0.03f) : 0, be = z.breite(eh, ge, z.normal, 0);
            float tot = bw + (mk ? bx + bk + 3 : 0) + be + 3, x0 = 96 - tot / 2, y = 94;
            z.text(c, sw, x0, y, gz, z.fett, mod == 2 ? Zeichner.ORANGE : Zeichner.WEISS, -0.03f, android.graphics.Paint.Align.LEFT);
            float x = x0 + bw + 1.5f;
            if (mk) {
                z.text(c, u.zeit ? "s ×" : "×", x, y, ge, z.normal, 0xBFFFFFFF, 0, android.graphics.Paint.Align.LEFT); x += bx + 1.5f;
                z.text(c, sk, x, y, gz, z.fett, mod == 1 ? Zeichner.ORANGE : Zeichner.WEISS, -0.03f, android.graphics.Paint.Align.LEFT); x += bk + 1.5f;
            }
            z.text(c, eh, x, y, ge, z.normal, 0xBFFFFFFF, 0, android.graphics.Paint.Align.LEFT);
            if (mod == 0 && u.zeit && u.seite) z.text(c, Texte.s("JE SEITE", "PER SIDE"), 96, 104, 5, z.fett, 0xB3FFFFFF, 0.12f, android.graphics.Paint.Align.CENTER);
            if (mod > 0) {
                z.text(c, mod == 1 ? Texte.s("GEWICHT · KRONE", "WEIGHT · CROWN") : u.zeit ? Texte.s("SEKUNDEN · KRONE", "SECONDS · CROWN") : Texte.s("WDH. · KRONE", "REPS · CROWN"), 96, 104, 5, z.fett, 0xB3FFFFFF, 0.12f, android.graphics.Paint.Align.CENTER);
                minusPlus(c);
            }
        } else {
            if (fig != null) fig.zeichne(c, z.p, 96, 65, 30, ein * 0.45f, jetzt, false);
            z.text(c, Texte.s("SATZPAUSE", "REST"), 96, 85, 5.4f, z.fett, Zeichner.pauseText(), 0.22f, android.graphics.Paint.Align.CENTER);
            z.alpha = angehalten ? 0.35f + 0.65f * (float) (0.5 + 0.5 * Math.cos(jetzt / 1600.0 * 2 * Math.PI)) : 1f;
            z.mitte(c, mmss((int) Math.ceil(rest)), 96, 104, 21, z.fett, Zeichner.WEISS);
            z.alpha = ein;
            if (lUe >= 0) z.text(c, Texte.s("TIPPEN = ÄNDERN", "TAP = EDIT"), 96, 113.5f, 4.6f, z.fett, 0x99FFFFFF, 0.1f, android.graphics.Paint.Align.CENTER);
        }
        c.restore();
        z.alpha = 1f;

        // Seiten
        // Test 31, 3: steht in der Pause schon die nächste Übung, gehört auch der Zähler zu ihr
        // Test 32, 3: ein Satz über den Plan hinaus steht so da („3/2“)
        int sSoll = ziel(zeig), sZeig = korr ? lSatz : w.frei && pauseSicht && fertig(ue) ? satz - 1 : zeigeI != ue ? sitzung.saetze(zeig.id) + 1 : satz;
        z.mitte(c, sZeig + "/" + sSoll, 35, 82, 12, z.fett, Zeichner.WEISS);
        z.text(c, Texte.s("SATZ", "SET"), 35, 91, 5.4f, z.fett, 0xA6FFFFFF, 0.18f, android.graphics.Paint.Align.CENTER);
        z.mitte(c, uhr.puls > 0 ? String.valueOf(uhr.puls) : "–", 157, 82, 12, z.fett, Zeichner.WEISS);
        z.text(c, uhr.pulsText(this), 157, 91, 5.4f, z.fett, 0xA6FFFFFF, 0.18f, android.graphics.Paint.Align.CENTER);

        // Übungs-Kreise
        if (!w.frei) uebungsPunkte(c, w.uebungen.size(), zeigeI, this::fertig);

        // unten
        if (korr) {
            z.text(c, Texte.s("SATZ ", "SET ") + lSatz + Texte.s(" KORRIGIEREN", " · EDIT"), 96, 128.5f, 5.4f, z.fett, Zeichner.ORANGE, 0.16f, android.graphics.Paint.Align.CENTER);
            z.mitte(c, passt(Texte.s("bisher ", "was ") + (u.zeit ? zeitText(u, lWdh, lKg, lX) : werte(u, lWdh, lKg)), 6.8f, z.fett, 74), 96, 137, 6.8f, z.fett, Zeichner.WEISS);
        } else if (ivSicht && (u.n > 1 || u.seite)) {   // welche Wiederholung, welche Seite
            int wNr = ivPh == 3 ? ivWdh + 1 : ivPh == 4 ? 1 : ivWdh;
            String seite = u.seite ? (ivSeite == 1 || ivPh == 4 ? Texte.s("rechts", "right") : Texte.s("links", "left")) : "";
            z.text(c, u.n > 1 ? Texte.s("WIEDERHOLUNG", "REP") : Texte.s("SEITE", "SIDE"), 96, 128.5f, 5.4f, z.fett, 0x99FFFFFF, 0.16f, android.graphics.Paint.Align.CENTER);
            z.mitte(c, u.n > 1 ? wNr + "/" + u.n + (seite.isEmpty() ? "" : " · " + seite) : seite, 96, 137, 7.2f, z.fett, Zeichner.WEISS);
        } else if (!pauseSicht) {   // in der Pause bleibt es unten leer
            boolean tipp = u.tipp && !u.hatTipp && sitzung.saetze(u.id) == 0;
            if (!tippSicht) z.text(c, tipp ? Texte.s("VORSCHLAG AUF DEM HANDY", "TIP ON YOUR PHONE") : Texte.s("ZULETZT", "LAST TIME"), 96, 128.5f, 5.4f, z.fett, tipp ? Zeichner.ORANGE : 0x99FFFFFF, 0.16f, android.graphics.Paint.Align.CENTER);
            if (tippSicht) z.mitte(c, Texte.s("✓ ja · X bleibt so", "✓ yes · X keep"), 96, 133, 6.6f, z.halbfett, Zeichner.WEISS);
            else z.mitte(c, u.zuletzt.isEmpty() ? "–" : kurz(u.zuletzt, 6.8f, 74), 96, 137, 6.8f, z.fett, Zeichner.WEISS);
        }

        // Knöpfe
        if (korr) {
            z.knopfKlein(c, Zeichner.KL_X, druck(1), Zeichner.KREUZ);
            z.knopfGross(c, druck(2), Zeichner.ORANGE, Zeichner.WEISS, Zeichner.HAKEN);
            z.knopfKlein(c, Zeichner.KR_X, druck(3), Zeichner.WEITER);
            return;
        }
        if (tippSicht) {
            z.knopfKlein(c, Zeichner.KL_X, druck(1), Zeichner.KREUZ);
            z.knopfGross(c, druck(2), Zeichner.ORANGE, Zeichner.WEISS, Zeichner.HAKEN);
            z.knopfKlein(c, Zeichner.KR_X, druck(3), Zeichner.WEITER);
            return;
        }
        xKnopf(c, jetzt);
        if (ivSicht) z.knopfGross(c, druck(2), ivHalt ? Zeichner.ORANGE : 0xF5FFFFFF, ivHalt ? Zeichner.WEISS : Zeichner.TINTE, ivHalt ? Zeichner.PLAY : Zeichner.PAUSE);
        else if (!pauseSicht && u.zeit) z.knopfGross(c, druck(2), Zeichner.ORANGE, Zeichner.WEISS, Zeichner.PLAY);   // Los: der Countdown trägt den Satz selbst ein
        else if (pauseSicht) z.knopfGross(c, druck(2), angehalten ? Zeichner.ORANGE : 0xF5FFFFFF, angehalten ? Zeichner.WEISS : Zeichner.TINTE, angehalten ? Zeichner.PLAY : Zeichner.PAUSE);
        else z.knopfGross(c, druck(2), 0xF5FFFFFF, Zeichner.TINTE, Zeichner.HAKEN);
        z.knopfKlein(c, Zeichner.KR_X, druck(3), Zeichner.WEITER);
    }

    /** Abschluss: Haken = fertig (ans Handy), links = weiter trainieren, rechts = letzten Satz korrigieren */
    private void zeichneEnde(Canvas c, long jetzt) {
        int ist = 0, soll = 0, verfehlt = 0, drin = 0;   // drin: alle gemachten Sätze, auch über den Plan hinaus
        for (Daten.Uebung x : w.uebungen) { soll += ziel(x); drin += sitzung.saetze(x.id); ist += Math.min(sitzung.saetze(x.id), ziel(x)); verfehlt += sitzung.verfehlt(x.id); }
        if (w.frei) soll = ist = Math.max(1, drin);   // es gibt keinen Plan: jeder Satz zählt, nichts ist offen
        boolean alles = ist >= soll;
        int zahl = Math.max(0, drin - verfehlt);   // Test 32, 3: vor und nach dem Speichern dieselbe Zahl, wie auf dem Handy (ohne ✕)
        z.bogen(c, 88, -120, 120, 2.2f, 0x2EFFFFFF);
        if (soll > 0 && ist > 0) z.bogen(c, 88, -120, -120 + 240f * ist / soll, 2.8f, alles ? Zeichner.WEISS : Zeichner.ORANGE);
        z.marke(c, 25);
        z.mitte(c, kurz(w.name, 7.5f, 110), 96, 37, 7.5f, z.normal, 0xE6FFFFFF);
        z.glasKreis(c, 96, 82, 40, gesendet ? 0x52FFFFFF : Zeichner.ORANGE);
        if (gesendet) {
            z.text(c, w.id.isEmpty() ? Texte.s("FERTIG", "DONE") : Texte.s("GESPEICHERT", "SAVED"), 96, 78, 5.4f, z.fett, 0xA6FFFFFF, 0.2f, android.graphics.Paint.Align.CENTER);
            // Test 31, 5: ist ein Satz nicht bestanden (✕), zählt ihn das Handy nicht mit – dann „3 von 4 Sätzen“
            String fertigText = verfehlt > 0 ? zahl + Texte.s(" von ", " of ") + drin + Texte.s(drin == 1 ? " Satz" : " Sätzen", drin == 1 ? " set" : " sets")
                    : zahl + Texte.s(drin == 1 ? " Satz" : " Sätze", drin == 1 ? " set" : " sets");
            float fg = 15, fb = z.breite(fertigText, fg, z.fett, 0);
            if (fb > 70) fg = fg * 70 / fb;
            z.mitte(c, fertigText, 96, 95, fg, z.fett, Zeichner.WEISS);
            z.mitte(c, dauer(), 96, 106, 8, z.halbfett, 0xD9FFFFFF);
            Daten.Workout teil = uhr.naechsterTeil(w);
            if (teil != null) {
                z.text(c, Texte.s("WEITER MIT", "NEXT PART"), 96, 128.5f, 5.4f, z.fett, Zeichner.ORANGE, 0.16f, android.graphics.Paint.Align.CENTER);
                z.mitte(c, passt(teil.name, 7.2f, z.fett, 74), 96, 137.5f, 7.2f, z.fett, Zeichner.WEISS);
                z.knopfKlein(c, Zeichner.KL_X, druck(1), Zeichner.KREUZ);
            } else z.text(c, w.id.isEmpty() ? Texte.s("NUR BEISPIELDATEN", "SAMPLE DATA ONLY") : Texte.s("DAS HANDY ÜBERNIMMT ES", "YOUR PHONE TAKES OVER"), 96, 135, 5.4f, z.fett, 0x99FFFFFF, 0.14f, android.graphics.Paint.Align.CENTER);
        } else {
            z.text(c, alles ? Texte.s("TRAINING FERTIG?", "WORKOUT DONE?") : Texte.s("SCHON FERTIG?", "DONE ALREADY?"), 96, 68, 5.4f, z.fett, 0xA6FFFFFF, 0.16f, android.graphics.Paint.Align.CENTER);
            boolean mehr = w.frei || drin > ist;   // Zusatzsätze: ohne „/4“, sonst sähe 3 + 1 nach allen vier geplanten aus; dafür steht da, was offen ist
            z.mitte(c, mehr ? String.valueOf(zahl) : zahl + "/" + soll, 96, 91, 21, z.fett, Zeichner.WEISS);
            z.mitte(c, (mehr && zahl == 1 ? Texte.s("Satz", "set") : Texte.s("Sätze", "sets")) + (w.frei ? " · " + sitzung.uebungen() + Texte.s(sitzung.uebungen() == 1 ? " Übung" : " Übungen", sitzung.uebungen() == 1 ? " exercise" : " exercises") : mehr && !alles ? " · " + (soll - ist) + Texte.s(" offen", " open") : verfehlt > 0 ? " · " + verfehlt + " ✕" : ""), 96, 103, 7, z.normal, 0xBFFFFFFF);
            z.text(c, Texte.s("HAKEN = SPEICHERN", "CHECK = SAVE"), 96, 128.5f, 5.4f, z.fett, 0x99FFFFFF, 0.14f, android.graphics.Paint.Align.CENTER);
            z.mitte(c, Texte.s("X = ohne Speichern", "X = don’t save"), 96, 137, 6.4f, z.halbfett, Zeichner.WEISS);
            xKnopf(c, jetzt);
            z.knopfKlein(c, Zeichner.KR_X, druck(3), Zeichner.WEITER);
        }
        boolean nochTeil = gesendet && uhr.naechsterTeil(w) != null;
        z.knopfGross(c, druck(2), gesendet && !nochTeil ? 0xF5FFFFFF : Zeichner.ORANGE, gesendet && !nochTeil ? Zeichner.TINTE : Zeichner.WEISS, nochTeil ? Zeichner.PLAY : Zeichner.HAKEN);
    }

    /** Dauer des Trainings: vom Öffnen bzw. ersten Satz bis zum letzten */
    private String dauer() {
        long ab = geoeffnet;
        try { ab = Long.parseLong(sitzung.sid.substring(1)); } catch (Exception ignored) { }
        long min = Math.round((Math.max(sitzung.letzte, ab) - ab) / 60000.0);
        return Math.max(1, min) + " min";
    }

    private String kurz(String t, float g, float max) {
        if (z.breite(t, g, z.fett, 0) <= max) return t;
        String s = t;
        while (s.length() > 1 && z.breite(s + "…", g, z.fett, 0) > max) s = s.substring(0, s.length() - 1);
        return s + "…";
    }

    private void minusPlus(Canvas c) {
        z.punkt(c, 62, 82, 6.5f, 0x33FFFFFF, false);
        z.punkt(c, 130, 82, 6.5f, 0x33FFFFFF, false);
        z.mitte(c, "−", 62, 85.5f, 10, z.fett, Zeichner.WEISS);
        z.mitte(c, "+", 130, 85.5f, 10, z.fett, Zeichner.WEISS);
    }

    private void aendern(int s) {
        Daten.Uebung u = u();
        if (mod == 1) { kg = Math.max(0, Math.min(500, Math.round((kg + u.schritt * s) * 100) / 100f)); schwerBis = 0; }
        else if (mod == 2) wdh = Math.max(u.zeit && !korr ? 5 : 1, Math.min(u.zeit ? (korr ? 3600 : 600) : 100, wdh + (u.zeit ? 5 : 1) * s));
        uhr.activity.vibriere(10);
    }

    private void modWeiter() { mod = u().mitKg ? (mod + 1) % 3 : (mod == 0 ? 2 : 0); if (korr && mod == 0) mod = u().mitKg ? 1 : 2; }

    private boolean selbst = false;   // Pause selbst beendet: kein Signalton
    private int piep = 0;
    private void pauseVorbei() {
        if (ende) { pauseLaeuft = false; return; }   // Abschluss bleibt stehen
        if (korr) { pauseLaeuft = false; uhr.activity.vibriere(300); return; }   // gerade wird korrigiert: danach geht es weiter
        satzLos();
    }

    private void satzLos() {
        pauseLaeuft = false; angehalten = false; mod = 0;
        if (w.frei && fertig(ue)) {   // alle geplanten Sätze dieser Übung sind drin: die nächste wählt man selbst (oder dieselbe noch einmal)
            if (selbst) tonStopp(); else tonWechsel("work");
            uhr.activity.vibriere(300);
            zurListe();
            return;
        }
        if (danach() != ue) zu(danach(), 1);
        wechselZeit = SystemClock.uptimeMillis();
        if (ivWeiter && u().zeit && ue == lUe && !fertig(ue)) {   // derselbe Satz nach Zeit läuft von allein weiter; Pause übersprungen: mit Vorlauf
            if (selbst) tonStopp();
            uhr.hinweis(Texte.s("Los, Satz ", "Go, set ") + satz + "!");
            ivStart(selbst ? VORLAUF : 0);
            return;
        }
        ivWeiter = false;
        uhr.activity.vibriere(300);
        if (selbst) tonStopp(); else if (handyKey == null) tonWechsel("work");
        uhr.hinweis(Texte.s("Los, Satz ", "Go, set ") + satz + "!");
    }

    /** Wie auf dem Handy: deutlich mehr als das Arbeitsgewicht (über 30 % und über 5 kg) braucht einen zweiten Haken */
    private boolean zuSchwer(Daten.Uebung u, float ref) {
        if (!u.mitKg || ref <= 0 || u.id.startsWith("assisted-") || kg <= ref * 1.3f || kg - ref <= 5) return false;
        long j = SystemClock.uptimeMillis();
        if (j < schwerBis && schwerKg == kg) return false;
        schwerBis = j + 5000; schwerKg = kg;
        uhr.hinweis(Texte.s("Wirklich ", "Really ") + kg(kg) + Texte.s(" kg? Nochmal ✓", " kg? ✓ again"));
        uhr.activity.vibriere(120);
        return true;
    }

    private void eintragen() {
        if (zuSchwer(u(), u().kg)) return;
        ivWeiter = false;
        satzDrin(wdh, 0, false);
    }

    /** anzahl: Wiederholungen bzw. Sekunden des ganzen Satzes je Seite; soll, verfehlt: nur nach Zeit */
    private void satzDrin(int anzahl, int soll, boolean verfehlt) {
        Daten.Uebung u = u();
        u.zuletzt = u.zeit ? zeitText(u, anzahl, kg, verfehlt) : werte(u, anzahl, kg);
        merken();
        lUe = ue; lSatz = satz; lWdh = anzahl; lKg = kg; lSoll = soll; lX = verfehlt; lAt = System.currentTimeMillis();
        sitzung.satz(uhr.activity, u.id, lAt, lX);
        uhr.activity.vibriere(80);
        uhr.activity.satzEingetragen(w, u, lSatz, lWdh, lKg, lAt, sitzung.sid, lSoll, lX);
        uhr.hinweis(Texte.s("Satz ", "Set ") + lSatz + (lX ? " ✕ " + lWdh + " s" : Texte.s(" eingetragen ✓", " logged ✓")));
        satz++;
        mod = 0; angehalten = false; handyPause = false; richtung = 0; schwerBis = 0;
        wechselZeit = SystemClock.uptimeMillis();
        if (soll > 0) tonWechsel("rest");
        if (allesFertig()) { pauseLaeuft = false; ende = true; return; }   // letzter Satz: keine Pause mehr, gleich der Abschluss
        int gleich = rundeWeiter();
        if (gleich >= 0) { pauseLaeuft = false; ivWeiter = false; zu(gleich, 1); return; }   // Supersatz: ohne Pause zur nächsten Übung
        if (u.pause <= 0) { ohnePause(); return; }   // Test 30, 6: Pause 0 = gleich weiter
        pauseLaeuft = true; restD = u.pause; rest = restD;
    }

    private void ohnePause() {
        pauseLaeuft = false;
        if (w.frei && fertig(ue)) { zurListe(); return; }
        if (danach() != ue) zu(danach(), 1);
        if (ivWeiter && u().zeit && ue == lUe && !fertig(ue)) ivStart(0); else ivWeiter = false;
    }

    private void korrigieren() {
        if (lUe < 0) return;
        korr = true; vorUe = ue; vorWdh = wdh; vorKg = kg;
        ue = lUe; wdh = lWdh; kg = lKg;
        mod = u().mitKg ? 1 : 2;
        schwerBis = 0; richtung = 0;
        uhr.activity.vibriere(20);
    }

    private void korrEnde(boolean speichern) {
        Daten.Uebung u = u();
        if (speichern) {
            if (zuSchwer(u, lKg)) return;
            lWdh = wdh; lKg = kg;
            if (lX && wdh >= lSoll) { lX = false; sitzung.bestanden(uhr.activity, u.id); }   // mit der vollen Zeit bestanden
            if (!u.zeit) u.wdh = wdh;             // nach Zeit steht hier der ganze Satz, u.wdh ist eine Wiederholung
            u.kg = kg; u.zuletzt = u.zeit ? zeitText(u, wdh, kg, lX) : werte(u, wdh, kg);
            uhr.activity.satzEingetragen(w, u, lSatz, lWdh, lKg, lAt, sitzung.sid, lSoll, lX);
            uhr.hinweis(Texte.s("Satz ", "Set ") + lSatz + Texte.s(" geändert ✓", " changed ✓"));
            uhr.activity.vibriere(80);
        }
        korr = false; mod = 0;
        ue = vorUe;
        if (speichern && vorUe == lUe) { wdh = u.zeit ? vorWdh : lWdh; kg = lKg; } else { wdh = vorWdh; kg = vorKg; }
        if (!ende && !pauseLaeuft) satzLos();
    }

    private void fertigMelden() {
        if (gesendet) { Daten.Workout teil = uhr.naechsterTeil(w); if (teil != null) uhr.starteTeil(teil); else uhr.menue(); return; }
        gesendet = true; pauseLaeuft = false;
        uhr.activity.trainingFertig(w, sitzung.sid, System.currentTimeMillis());
        uhr.teilGemacht(w);
        sitzung.beenden(uhr.activity);
        uhr.activity.vibriere(200);
    }

    /** Raus ohne Speichern: die Sätze von der Uhr werden auf dem Handy wieder entfernt */
    private void verwerfen() {
        uhr.activity.trainingVerwerfen(w, sitzung.sid);
        sitzung.beenden(uhr.activity);
        uhr.activity.vibriere(250);
        uhr.hinweis(Texte.s("Nicht gespeichert", "Not saved"));
        uhr.menue();
    }

    @Override void tippen(float x, float y) {
        if (w.uebungen.isEmpty()) return;
        boolean linse = Math.hypot(x - 96, y - 82) < 40;
        if (ende && !korr) { if (linse && !gesendet && lUe >= 0) korrigieren(); else super.tippen(x, y); return; }
        if (mod > 0 && (!pauseLaeuft || korr)) {
            if (Math.hypot(x - 62, y - 82) < 10) { aendern(-1); return; }
            if (Math.hypot(x - 130, y - 82) < 10) { aendern(1); return; }
        }
        if (ivPh > 0) { super.tippen(x, y); return; }   // der Countdown läuft: nur die Knöpfe
        if (linse && tippOffen()) { tippSpaeter = u(); uhr.activity.vibriere(20); return; }
        if (linse) { if (pauseLaeuft && !korr) korrigieren(); else modWeiter(); return; }
        super.tippen(x, y);
    }

    @Override void knopf(int k) {
        if (w.uebungen.isEmpty()) return;
        if (korr) {
            if (k == 1) korrEnde(false); else if (k == 2) korrEnde(true); else if (k == 3) modWeiter();
            return;
        }
        if (ende) {
            if (k == 2) fertigMelden();
            else if (k == 1 && gesendet && uhr.naechsterTeil(w) != null) uhr.menue();
            else if (k == 3 && !gesendet && w.frei) zurListe();
            else if (k == 3 && !gesendet) { ende = false; wechselZeit = SystemClock.uptimeMillis(); if (!pauseLaeuft && fertig(ue) && naechsteOffene() != ue) zu(naechsteOffene(), 1); }
            else if (k == 1 && !gesendet && xZweimal(Texte.s("Nochmal = nicht speichern", "Again = don’t save"))) verwerfen();
            return;
        }
        if (ivPh > 0) {
            if (k == 2) { ivHalt = !ivHalt; tonStopp(); uhr.activity.vibriere(40); uhr.hinweis(ivHalt ? Texte.s("Pausiert", "Paused") : Texte.s("Weiter geht’s", "Let’s go on")); }
            else if (k == 3) { tonStopp(); ivNaechste(); }
            else if (k == 1 && xZweimal(Texte.s("Nochmal = Satz abbrechen", "Again = cancel set"))) ivAbbruch();
            return;
        }
        if (k < 3 && tippOffen()) { tippAntworten(k == 2); return; }
        if (k == 2) {
            if (!pauseLaeuft && u().zeit) ivStart(VORLAUF);
            else if (!pauseLaeuft) eintragen();
            else { angehalten = !angehalten; tonStopp(); uhr.hinweis(angehalten ? Texte.s("Pause angehalten", "Rest paused") : Texte.s("Weiter", "Resumed")); }
        } else if (k == 1) {
            tonStopp();
            if (sitzung.gesamt() > 0) { ende = true; mod = 0; uhr.activity.vibriere(20); }   // schon Sätze drin: speichern, weiter oder ohne Speichern raus
            else if (w.frei) zurListe();   // noch kein Satz: nichts zu verlieren
            else if (xZweimal()) { uhr.activity.vibriere(200); uhr.hinweis(Texte.s("Abgebrochen", "Cancelled")); uhr.menue(); }
        } else if (k == 3) {
            if (pauseLaeuft) { uhr.hinweis(Texte.s("Pause beendet", "Rest ended")); handyPause = false; selbst = true; satzLos(); selbst = false; pauseAnHandy(); }
            else ueberspringen();
        }
    }

    @Override void wischen(float dx) { if (!pauseLaeuft && !ende && !korr && ivPh == 0) wechsle(dx < 0 ? 1 : -1); }

    private float kroneSumme = 0;
    /** Krone im Uhrzeigersinn = mehr; kleine Drehungen werden gesammelt */
    @Override void krone(float d) {
        if (ivPh > 0) { kroneLaut(d); return; }
        if (pauseLaeuft && !korr && !ende) {   // Pause verlängern oder verkürzen
            kroneSumme += d;
            while (Math.abs(kroneSumme) >= 0.5f) {
                float s = Math.signum(kroneSumme);
                rest = Math.max(1, Math.min(900, rest + 10 * s));
                restD = Math.max(restD, rest);
                handyPause = false;
                tonStopp();
                kroneSumme -= s * 0.5f;
                uhr.activity.vibriere(10);
                pauseAnHandy();
            }
            return;
        }
        if (mod == 0 || ende) return;
        kroneSumme += d;
        while (Math.abs(kroneSumme) >= 0.5f) { aendern(kroneSumme > 0 ? 1 : -1); kroneSumme -= Math.signum(kroneSumme) * 0.5f; }
    }

    /** Zurück: erst der Abschluss; nochmal zurück verlässt das Training, es bleibt auf dem Handy offen */
    @Override boolean zurueck() {
        if (korr) { korrEnde(false); return true; }
        if (ivPh > 0) { uhr.hinweis(Texte.s("X zweimal = Satz abbrechen", "X twice = cancel set")); return true; }
        if (w.frei && !gesendet) { zurListe(); return true; }
        if (gesendet || sitzung.gesamt() == 0) return false;
        if (!ende) { ende = true; uhr.activity.vibriere(20); return true; }
        uhr.hinweis(Texte.s("Offen: auf dem Handy weiter", "Open: continue on phone"));
        return false;
    }
}
