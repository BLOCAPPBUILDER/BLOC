package io.github.blocappbuilder.bloc.wear;

import android.graphics.Canvas;
import android.os.SystemClock;

import org.json.JSONObject;

/**
 * Lauf (Entwurf C2, Variante A): Das Handy misst GPS, Strecke und Pace; die Uhr zeigt alles live und steuert.
 * Glas-Linse mit wählbarer Mitte (Pace, Puls, Distanz, Zeit), rechts Puls, unten Zeit, weisser Puls-Bogen aussen.
 * Linse antippen wechselt die Mitte, nach dem vierten Wert kommt die Strecke gross (Variante D), mit Zielpace danach der Läufer zum Hinterherlaufen, nochmal tippen = Anfang.
 * Knöpfe: X = fragt „Speichern oder Verwerfen“ (vor den ersten 50 m: zweimal tippen = abbrechen), Pause/Weiter, Stopp = speichern (gedrückt halten). Run und Bike.
 * Ist das Handy nicht da, misst die Uhr selbst mit ihrem GPS (GpsLauf) und schickt den Lauf später ans Handy; ohne Standort-Erlaubnis nur Zeit und Puls.
 */
class LaufBildschirm extends Bildschirm {
    private static final String[] REIHE = {"pace", "hr", "km", "zeit"};
    private int mitte = 0;
    private boolean pause = false, fertig = false;
    private long abbrechenSeit = 0, halteStart = 0, wechselZeit = 0;
    private static final int STRECKE = 4, LAEUFER = 5;
    private boolean rad;
    private String typ = "", abschnitt = "";
    private int[] weg = {};
    /** Coach vom Handy: Puls-Grenze (0 = keine) und zuletzt gezeigter Hinweis */
    private int grenze = 0, coachNr = 0, sek = 0;
    /** Puls dieser Aufzeichnung für die Zusammenfassung (nur im Speicher, wird nicht abgelegt) */
    private long pulsSumme = 0;
    private int pulsN = 0, pulsMax = 0;
    private int pulsMittel() { return pulsN >= 10 ? Math.round(pulsSumme / (float) pulsN) : 0; }

    // Uhr allein
    private GpsLauf gps = null;
    private Daten.Laufart laufart;
    private JSONObject laufWerte;
    private boolean gpsGefragt = false;
    private long gestartet = 0, abbruchAm = -10000;
    /** Nachfrage „Fahrt beenden?“ offen; die Aufzeichnung läuft dabei weiter */
    private boolean frage = false;
    private long frageSeit = 0;
    /** Stopp ist unterwegs: bis zur Antwort nichts mehr auslösen */
    private boolean endet = false;
    /** Zurück vor dem Start (Test 20, M9): „Start abbrechen?“, solange steht alles */
    private boolean startFrage = false;
    private long haltRest = 0;
    private boolean vorStart() { return !fertig && (warte || vorBis > 0 || (gps != null && !gps.laeuft)); }
    private void startFragen() {
        startFrage = true;
        frageSeit = SystemClock.uptimeMillis();
        haltRest = vorBis > 0 ? Math.max(1000, vorBis - frageSeit) : 0;
        if (vorBis > 0) uhr.activity.anHandy("/bloc/lauf/befehl", "vor:halt");
        uhr.activity.vibriere(40);
    }
    private void startWeiter() {
        startFrage = false;
        long j = SystemClock.uptimeMillis();
        if (vorBis > 0) { vorBis = j + haltRest; uhr.activity.anHandy("/bloc/lauf/befehl", "vor:weiter"); }
        if (warte) warteSeit = j;
    }
    /** Das Handy ist verstummt: die Uhr misst so lange selbst weiter (Anzeige; gesendet nur, wenn das Handy bis zum Ende wegbleibt) */
    private GpsLauf ersatz = null;
    private boolean ersatzVersucht = false;
    private double ersatzVon = 0;
    /** Läuft gerade eine eigene Aufzeichnung der Uhr? Dann darf nichts vom Handy den Screen wechseln */
    @Override boolean aktiv() { return !fertig; }
    boolean eigeneAufnahme() { return gps != null && !fertig; }
    private long laufMs = 0, letzt = SystemClock.elapsedRealtime();
    // Handy
    private boolean handy = false, warte = false;
    private long handyZeit = 0, handyMs = 0, handyMsZeit = 0, warteSeit = 0, vorBis = 0;
    private String pace = null, km = null, einheit = "/km";

    /** Auf dem Handy gestartet: die Uhr zeigt mit an */
    LaufBildschirm(UhrAnsicht uhr) { super(uhr); uhr.activity.vibriere(60); }

    /** Von der Uhr: bittet das Handy, mit dieser Laufart (und geänderten Werten) zu starten; art null = wie auf dem Handy eingestellt */
    LaufBildschirm(UhrAnsicht uhr, boolean rad, Daten.Laufart art, JSONObject werte) {
        this(uhr);
        this.rad = rad;
        if (rad) einheit = "km/h";
        if (art != null && (!art.typ.equals("frei") || !art.termin.isEmpty())) typ = art.name;
        laufart = art;
        laufWerte = werte != null ? werte : art != null && art.ziel != null ? art.ziel : art != null ? Daten.werte(art.felder) : null;
        warte = true;
        warteSeit = gestartet = SystemClock.uptimeMillis();
        if (Einst.gps.equals("uhr")) { uhr.post(this::allein); return; }   // Einstellung: immer mit dem GPS der Uhr
        String b = "start";
        try {
            JSONObject o = new JSONObject();
            o.put("art", rad ? "rad" : "lauf");
            if (art != null) o.put("typ", art.typ);
            if (art != null && !art.termin.isEmpty()) o.put("termin", art.termin);
            if (werte != null) o.put("v", werte);
            o.put("at", System.currentTimeMillis());   // kommt das erst später an, startet das Handy nicht mehr
            b = "start:" + o;
        } catch (Exception ignored) { }
        uhr.activity.anHandy("/bloc/lauf/befehl", b, this::allein);
        uhr.hinweis(rad ? Texte.s("Starte Fahrt auf dem Handy …", "Starting ride on the phone …") : Texte.s("Starte Lauf auf dem Handy …", "Starting run on the phone …"));
    }

    /** Kein Handy da (oder BLOC dort nicht offen): die Uhr misst selbst */
    private void allein() {
        if (startFrage || !warte || gps != null || gpsGefragt) return;
        warte = false;
        gpsGefragt = true;
        if (!GpsLauf.hatGps(uhr.activity)) { uhr.hinweis(Texte.s("Uhr ohne GPS: nur Zeit und Puls", "No GPS on watch: time and HR only"), 3000); return; }
        uhr.activity.standort(() -> {
            if (fertig) return;
            if (!uhr.activity.standortErlaubt()) { uhr.hinweis(Texte.s("Ohne Standort: nur Zeit und Puls", "No location: time and HR only"), 3000); return; }
            GpsLauf g = new GpsLauf(uhr.activity, rad, laufart != null ? laufart.typ : "frei", laufWerte, uhr.daten.grenze, this::melde);
            uhr.activity.trainingGps();
            if (g.suchen()) { gps = g; grenze = g.grenze(); uhr.hinweis(Texte.s("Ohne Handy: Uhr misst selbst", "Without phone: watch records"), 2500); }
            letzt = SystemClock.elapsedRealtime();
        });
    }

    private void melde(String text, int art) {
        if (art == 8) { if (text.isEmpty()) uhr.activity.ton("work"); else uhr.activity.sprich(text, true); return; }   // Ansage je Kilometer (leer = nur ein Ton)
        if (art != 4) uhr.activity.ton(art == 3 ? "work" : art == 0 || art == 5 ? "tick" : art == 2 ? "tick" : "rest");   // „Etwas schneller“ (4) nur als Text mit Vibration
        if (art == 5) { uhr.activity.vibriere(30); return; }
        if (art == 6) { pause = gps != null && gps.pausiert(); uhr.activity.vibriere(120); uhr.hinweis(text); return; }
        if (art == 1) uhr.activity.vibriereMuster(0, 220, 120, 220, 120, 220);
        else if (art == 4) uhr.activity.vibriereMuster(0, 120, 100, 120);
        else if (art == 3 || art == 7) uhr.activity.vibriereMuster(0, 300, 120, 150);
        else uhr.activity.vibriere(art == 2 ? 60 : 250);
        uhr.hinweis(text, art == 1 ? 6000 : 3500);
    }

    private void gpsLos() {
        if (gps == null || gps.laeuft) return;
        if (gps.plan.isEmpty()) uhr.activity.ton("work");   // Los nur mit Signalton (Kevin 2026-12-23); mit Plan meldet ihn schon der erste Abschnitt
        gps.los();
        uhr.activity.vibriere(300);
    }

    /** Aufzeichnung ohne Speichern beenden */
    private void gpsWeg() {
        if (gps == null) return;
        gps.ende();
        GpsLauf.verwerfen(uhr.activity);
        gps = null;
    }

    /** Live-Stand vom Handy */
    void live(JSONObject o) {
        long j = SystemClock.uptimeMillis();
        if (gps != null) {
            // Die Uhr zeichnet schon auf: ein später gestarteter Lauf am Handy wird dort abgebrochen, sonst messen beide und jeder Kilometer kommt zweimal. Höchstens alle 3 s.
            if (gps.laeuft) { if (o.optInt("lauf") == 1 && j - abbruchAm > 3000) { abbruchAm = j; uhr.activity.anHandy("/bloc/lauf/befehl", "abbrechen"); } return; }
            if (o.optInt("lauf") == 0) return;
            gpsWeg();   // das Handy ist doch da: es misst
        }
        handyZeit = j;
        ersatzWeg();   // das Handy ist wieder da: seine Werte gelten
        if (o.optInt("lauf", 0) == 0) {
            frage = startFrage = false;
            JSONObject su = o.optJSONObject("sum");
            if (handy && !fertig && su != null) {
                fertig = true;
                uhr.activity.vibriere(250);
                uhr.zeige(new AbschlussBildschirm(uhr, su.optInt("rad") == 1, su.optString("km", "–"), su.optLong("ms"), su.optString("schnitt", "–"), pulsMittel(), pulsN >= 10 ? pulsMax : 0, false));
                return;
            }
            if ((handy || warte || vorBis > 0) && !fertig) {
                fertig = true;
                uhr.activity.vibriere(250);
                uhr.hinweis(o.optInt("kurz") == 1 ? Texte.s("Zu kurz · nicht gespeichert", "Too short · not saved") : o.optBoolean("gespeichert") ? (rad ? Texte.s("Fahrt gespeichert ✓", "Ride saved ✓") : Texte.s("Lauf gespeichert ✓", "Run saved ✓")) : Texte.s("Beendet", "Ended"));
                uhr.postDelayed(uhr::menue, 1800);
            }
            return;
        }
        warte = false;
        int vor = o.optInt("vor", 0);
        if (vor > 0) {
            boolean halt = startFrage && vorBis == 0;   // das Handy meldet sich erst, während gefragt wird
            vorBis = j + vor * 1000L;
            if (startFrage) haltRest = vor * 1000L;
            if (halt) uhr.activity.anHandy("/bloc/lauf/befehl", "vor:halt");
            return;
        }
        startFrage = false;   // der Lauf läuft schon
        if (vorBis > 0 || !handy) { vorBis = 0; uhr.activity.vibriere(300); }
        handy = true;
        boolean p = o.optBoolean("pause");
        if (p != pause) { pause = p; uhr.hinweis(pause ? (o.optBoolean("auto") ? Texte.s("Auto-Pause", "Auto pause") : Texte.s("Pausiert", "Paused")) : Texte.s("Weiter geht’s", "Let’s go on")); }
        handyMs = o.optLong("ms", 0);
        handyMsZeit = j;
        km = o.optString("km", null);
        pace = o.optString("pace", null);
        einheit = o.optString("einheit", "/km");
        rad = o.optInt("rad", rad ? 1 : 0) == 1;
        typ = o.optString("typ", typ);
        abschnitt = o.optString("ab", "");
        jagd = o.has("jagd") && !o.isNull("jagd") ? o.optInt("jagd") : null;
        JSONObject co = o.optJSONObject("coach");
        grenze = co != null ? co.optInt("grenze") : 0;
        JSONObject h = co != null ? co.optJSONObject("hinweis") : null;
        if (h != null && h.optInt("nr") > coachNr) {
            coachNr = h.optInt("nr");
            boolean puls = h.optString("art").equals("puls");
            if (puls) uhr.activity.vibriereMuster(0, 220, 120, 220, 120, 220); else uhr.activity.vibriere(h.optString("art").equals("ok") ? 60 : 250);
            uhr.hinweis(h.optString("text"), puls ? 6000 : 4000);
        }
        org.json.JSONArray a = o.optJSONArray("weg");
        if (a != null) { weg = new int[a.length() / 2 * 2]; for (int i = 0; i < weg.length; i++) weg[i] = a.optInt(i); }
    }

    private boolean getrennt(long j) { return handy && j - handyZeit > 8000; }

    private void ersatzWeg() {
        ersatzVersucht = false;
        if (ersatz == null) return;
        ersatz.ende();
        GpsLauf.verwerfen(uhr.activity);
        ersatz = null;
    }

    /** Jede Sekunde: nach 15 s ohne Handy das GPS der Uhr zuschalten, beim ersten guten Signal zählt es los */
    private void ersatzPruefen(long j) {
        if (!handy || fertig || endet || gps != null) return;
        if (ersatz == null) {
            if (ersatzVersucht || pause || j - handyZeit < 15000) return;
            ersatzVersucht = true;
            if (!uhr.activity.standortErlaubt() || !GpsLauf.hatGps(uhr.activity)) return;
            JSONObject w = new JSONObject();
            try { w.put("ersatz", 1); } catch (Exception ignored) { }
            GpsLauf g = new GpsLauf(uhr.activity, rad, "frei", w, 0, (t, a) -> { if (a == 0) { uhr.activity.vibriere(250); uhr.hinweis(t, 3500); } });
            uhr.activity.trainingGps();
            if (!g.suchen()) return;
            ersatz = g;
            try { ersatzVon = Double.parseDouble(String.valueOf(km).replace(',', '.')); } catch (Exception e) { ersatzVon = 0; }
            uhr.hinweis(Texte.s("Handy weg: Uhr misst weiter", "Phone gone: watch records"), 3000);
            return;
        }
        if (!ersatz.laeuft) { if (ersatz.signal() && ersatz.genau <= 20) ersatz.los(); }
        else ersatz.sekunde(0);
    }
    private boolean ersatzZaehlt() { return ersatz != null && ersatz.laeuft; }

    private long zeitMs(long j) {
        if (gps != null) return gps.zeit();
        if (handy) return handyMs + (pause ? 0 : j - handyMsZeit);   // auch ohne Verbindung läuft die Zeit weiter
        return laufMs;
    }

    private String wert(String k, long j) {
        switch (k) {
            case "pace": if (gps != null) return gps.tempo(); if (ersatzZaehlt()) return ersatz.tempo(); return pace != null && !getrennt(j) ? pace : "–";
            case "hr": return uhr.puls > 0 ? String.valueOf(uhr.puls) : "–";
            case "km": if (gps != null) return gps.km(); if (ersatzZaehlt()) return ersatz.km(ersatzVon); return km != null ? km : "–";
            default: return hmmss(zeitMs(j) / 1000);
        }
    }
    private String einheitVon(String k) { return k.equals("pace") ? einheit : k.equals("hr") ? "bpm" : k.equals("km") ? "km" : ""; }
    private String label(String k) {
        switch (k) {
            case "pace": return einheit.equals("km/h") ? Texte.s("TEMPO", "SPEED") : "PACE";
            case "hr": return uhr.pulsText(this);
            case "km": return "KM";
            default: return Texte.s("ZEIT", "TIME");
        }
    }

    @Override void zeichne(Canvas c, long jetzt) {
        if (!handy && !pause && !fertig && vorBis == 0 && !warte) laufMs += SystemClock.elapsedRealtime() - letzt;
        letzt = SystemClock.elapsedRealtime();
        if (warte && jetzt - warteSeit > 5000) allein();
        if (gps != null && !gps.laeuft && !fertig && !startFrage && gps.signal() && gps.genau <= 15) gpsLos();   // Signal gut: los
        z.alpha = 1f;
        float anteil = uhr.puls > 0 ? Math.max(0, Math.min(1, (uhr.puls / (float) uhr.daten.hfMax - 0.5f) / 0.5f)) : 0;
        z.aussenBogen(c, anteil, true, 1f);
        if (grenze > 0) {   // Coach: Strich an der Grenze; darüber wird der Bogen orange
            float ag = -120 + 240 * Math.max(0, Math.min(1, (grenze / (float) uhr.daten.hfMax - 0.5f) / 0.5f));
            if (uhr.puls > grenze) { float ap = -120 + 240 * anteil; z.bogen(c, 88, ag, ap, 2.8f, Zeichner.ORANGE); z.punkt(c, Zeichner.px(88, ap), Zeichner.py(88, ap), 3.4f, Zeichner.ORANGE, true); }
            z.linie(c, Zeichner.px(91.5f, ag), Zeichner.py(91.5f, ag), Zeichner.px(82, ag), Zeichner.py(82, ag), 1.8f, Zeichner.ORANGE);
        }
        z.marke(c, 25);

        if (startFrage) { startFrageZeichnen(c); return; }

        // Ohne Handy: GPS der Uhr sucht
        if (gps != null && !gps.laeuft && !fertig) {
            if (!typ.isEmpty()) z.mitte(c, typ, 96, 35, 8, z.normal, 0xE6FFFFFF);
            float pu = 0.5f + 0.5f * (float) Math.sin(jetzt / 400.0);
            z.glasKreis(c, 96, 78, 40, Zeichner.mitAlpha(Zeichner.ORANGE, 0.35f + 0.65f * pu));
            z.text(c, Texte.s("GPS DER UHR", "WATCH GPS"), 96, 64, 5.4f, z.fett, 0xA6FFFFFF, 0.2f, android.graphics.Paint.Align.CENTER);
            z.mitte(c, gps.signal() ? "±" + Math.round(gps.genau) + " m" : Texte.s("sucht …", "searching"), 96, 86, 15, z.fett, Zeichner.WEISS);
            z.mitte(c, Texte.s("startet von selbst", "starts by itself"), 96, 99, 6.4f, z.normal, 0xB3FFFFFF);
            int ak = uhr.activity.akku();
            z.mitte(c, ak > 0 && ak <= 25 ? Texte.s("Akku nur ", "Battery only ") + ak + " %" : Texte.s("Play = sofort los", "Play = start now"), 96, 130, 7, z.halbfett, ak > 0 && ak <= 25 ? Zeichner.ORANGE : 0xD9FFFFFF);
            xKnopf(c, jetzt);
            z.knopfGross(c, druck(2), Zeichner.ORANGE, Zeichner.WEISS, Zeichner.PLAY);
            return;
        }

        // Vorlauf auf dem Handy (GPS sucht): grosser Countdown
        if (vorBis > 0 || warte) {
            if (!typ.isEmpty()) z.mitte(c, typ, 96, 35, 8, z.normal, 0xE6FFFFFF);
            z.glasKreis(c, 96, 78, 40, 0x52FFFFFF);
            z.text(c, warte ? Texte.s("VERBINDE", "CONNECTING") : "START IN", 96, 64, 5.4f, z.fett, 0xA6FFFFFF, 0.22f, android.graphics.Paint.Align.CENTER);
            String s = warte ? "…" : String.valueOf(Math.max(1, (int) Math.ceil((vorBis - jetzt) / 1000.0)));
            z.mitte(c, s, 96, 90, 30, z.fett, Zeichner.WEISS);
            z.mitte(c, warte ? Texte.s("mit dem Handy", "to the phone") : Texte.s("Handy sucht GPS", "Phone finds GPS"), 96, 100, 6.2f, z.normal, 0xB3FFFFFF);
            xKnopf(c, jetzt);
            return;
        }

        if (frage) { frageZeichnen(c, jetzt); return; }
        if (gps != null) abschnitt = gps.abschnitt();
        if (gps != null) jagd = gps.jagd();
        else if (getrennt(jetzt)) jagd = null;   // ohne Handy kein gültiger Abstand
        if (jagd != null && !jagdGesehen) { jagdGesehen = true; if (mitte == 0) mitte = LAEUFER; }   // mit Zielpace einmal von selbst nach vorn
        if (mitte == STRECKE) { strecke(c, jetzt); unten(c, jetzt); return; }
        if (mitte == LAEUFER && jagd != null) { laeufer(c, jetzt); unten(c, jetzt); return; }
        String oben = abschnitt.isEmpty() ? typ : abschnitt;
        float ly = oben.isEmpty() ? 78 : 82;
        if (!oben.isEmpty()) z.mitte(c, passt(oben, 8, z.normal, 104), 96, 37, 8, z.normal, 0xE6FFFFFF);
        String m = REIHE[mitte == LAEUFER ? 0 : mitte];   // zwischen zwei Intervallen gibt es keinen Läufer: so lange die Pace
        String rechts = m.equals("hr") ? "pace" : "hr", unten = m.equals("zeit") ? "pace" : "zeit";
        String links = "km";
        for (String k : REIHE) if (!k.equals(m) && !k.equals(rechts) && !k.equals(unten)) links = k;

        float blink = pause ? 0.35f + 0.65f * (float) (0.5 + 0.5 * Math.cos(jetzt / 1600.0 * 2 * Math.PI)) : 1f;
        float ein = Math.min(1, (jetzt - wechselZeit) / 300f);

        z.glasKreis(c, 96, ly, 40, 0x52FFFFFF);
        c.save();
        c.translate(0, ly - 78);
        float sk = 0.8f + 0.2f * ein;
        c.scale(sk, sk, 96, 78);
        z.alpha = ein;
        z.text(c, label(m), 96, 64, 5.4f, z.fett, 0xA6FFFFFF, 0.22f, android.graphics.Paint.Align.CENTER);
        z.alpha = ein * blink;
        String w = wert(m, jetzt);
        z.mitte(c, w, 96, 88, w.length() > 5 ? 19 : 27, z.fett, Zeichner.WEISS);
        z.alpha = ein;
        z.mitte(c, einheitVon(m), 96, 98, 6.5f, z.normal, 0xB3FFFFFF);
        c.restore();

        seite(c, links, 35, blink, jetzt);
        seite(c, rechts, 157, blink, jetzt);
        z.alpha = 1f;
        String lu = label(unten), wu = wert(unten, jetzt) + (unten.equals("pace") ? " " + einheit : "");
        float b1 = z.breite(lu, 5.4f, z.fett, 0.15f), b2 = z.breite(wu, 9, z.fett, 0);
        float x0 = 96 - (b1 + 3 + b2) / 2;
        z.text(c, lu, x0, 132, 5.4f, z.fett, 0xB3FFFFFF, 0.15f, android.graphics.Paint.Align.LEFT);
        z.alpha = blink;
        z.text(c, wu, x0 + b1 + 3, 132, 9, z.fett, Zeichner.WEISS, 0, android.graphics.Paint.Align.LEFT);
        unten(c, jetzt);
    }

    /** Variante D: Strecke gross, oben die Zeit, darunter eine Glas-Leiste mit Puls, Pace und km */
    private void strecke(Canvas c, long jetzt) {
        float blink = pause ? 0.35f + 0.65f * (float) (0.5 + 0.5 * Math.cos(jetzt / 1600.0 * 2 * Math.PI)) : 1f;
        float ein = Math.min(1, (jetzt - wechselZeit) / 300f);
        z.alpha = blink;
        z.mitte(c, hmmss(zeitMs(jetzt) / 1000), 96, 36, 9, z.fett, Zeichner.WEISS);
        z.alpha = ein;
        if (weg.length >= 4) {
            int maxX = 1, maxY = 1;
            for (int i = 0; i < weg.length; i += 2) { maxX = Math.max(maxX, weg[i]); maxY = Math.max(maxY, weg[i + 1]); }
            float s = Math.min(112f / maxX, 46f / maxY), x0 = 96 - maxX * s / 2, y0 = 69 - maxY * s / 2;
            android.graphics.Path p = new android.graphics.Path();
            float lx = 0, ly = 0, vx = 0, vy = 0;
            for (int i = 0; i < weg.length; i += 2) {
                float x = x0 + weg[i] * s, y = y0 + weg[i + 1] * s;
                if (i == 0) p.moveTo(x, y); else p.quadTo(vx, vy, (vx + x) / 2, (vy + y) / 2);
                vx = x; vy = y; lx = x; ly = y;
            }
            p.lineTo(lx, ly);
            z.pfad(c, p, 5.5f, 0x2EFFFFFF);
            z.pfad(c, p, 2.4f, Zeichner.WEISS);
            z.punkt(c, x0 + weg[0] * s, y0 + weg[1] * s, 2, 0xB3FFFFFF, false);
            z.punkt(c, lx, ly, 3, Zeichner.ORANGE, true);
        } else {
            z.mitte(c, Texte.s("Deine Strecke", "Your route"), 96, 67, 9, z.fett, Zeichner.WEISS);
            z.mitte(c, Texte.s("erscheint beim Laufen", "appears as you move"), 96, 78, 7, z.normal, 0xB3FFFFFF);
        }
        z.alpha = 1f;
        leiste(c, jetzt, blink);
    }

    /** Glas-Leiste mit Puls, Pace und km */
    private void leiste(Canvas c, long jetzt, float blink) {
        android.graphics.RectF r = new android.graphics.RectF(30, 99, 162, 125);
        z.glasPille(c, r, 13, false);
        z.linie(c, 74, 103, 74, 121, 0.5f, 0x40FFFFFF);
        z.linie(c, 118, 103, 118, 121, 0.5f, 0x40FFFFFF);
        String[] k = {"hr", "pace", "km"};
        for (int i = 0; i < 3; i++) {
            float x = 52 + i * 44;
            z.text(c, label(k[i]), x, 108, 5.4f, z.fett, 0xA6FFFFFF, 0.14f, android.graphics.Paint.Align.CENTER);
            z.alpha = blink;
            z.mitte(c, wert(k[i], jetzt), x, 120, 11.5f, z.fett, Zeichner.WEISS);
            z.alpha = 1f;
        }
    }

    // ---------- Läufer mit der Zielpace (Kevin 25.12.2026): Laufbahn von hinten, links orange die Zielpace, rechts weiss du; wer zurückliegt, läuft gross vorn im Bild ----------
    private Integer jagd = null;
    private float jagdZeig = 0;
    private long jagdZeit = 0;
    private boolean jagdGesehen = false;

    private void laeufer(Canvas c, long jetzt) {
        float blink = pause ? 0.35f + 0.65f * (float) (0.5 + 0.5 * Math.cos(jetzt / 1600.0 * 2 * Math.PI)) : 1f;
        z.alpha = blink;
        if (abschnitt.isEmpty()) z.mitte(c, hmmss(zeitMs(jetzt) / 1000), 96, 36, 9, z.fett, Zeichner.WEISS);
        else z.mitte(c, passt(abschnitt, 8, z.halbfett, 104), 96, 36, 8, z.halbfett, Zeichner.WEISS);
        // Zwischen zwei Meldungen sanft nachführen; grosse Sprünge (neues Intervall) sofort
        float weit = jagd - jagdZeig;
        jagdZeig = Math.abs(weit) > 60 || jetzt - jagdZeit > 3000 ? jagd : jagdZeig + weit * (1 - (float) Math.exp(-(jetzt - jagdZeit) / 700.0));
        jagdZeit = jetzt;
        int ab = Math.round(jagdZeig);
        z.alpha = Math.min(1, (jetzt - wechselZeit) / 300f);
        android.graphics.Path p = new android.graphics.Path();
        p.moveTo(96 - bahnB(0), bahnY(0)); p.lineTo(96 + bahnB(0), bahnY(0)); p.lineTo(96 + bahnB(1), bahnY(1)); p.lineTo(96 - bahnB(1), bahnY(1)); p.close();
        z.flaeche(c, p, 0x24FFFFFF);
        for (int i = -1; i <= 1; i++) z.linie(c, 96 + i * bahnB(0), bahnY(0), 96 + i * bahnB(1), bahnY(1), 0.8f, i == 0 ? 0x40FFFFFF : 0x73FFFFFF);
        float vor = pause ? 0 : jetzt % 2000 / 2000f * 6;   // die Querlinien kommen auf dich zu
        for (int i = 0; i < 9; i++) { float n = bahnN(i * 6 - vor); if (n < 1) z.linie(c, 96 - bahnB(n), bahnY(n), 96 + bahnB(n), bahnY(n), 0.6f, (int) (0x18 + 0x28 * n) << 24 | 0xFFFFFF); }
        float fern = .97f * bahnN(Math.max(0, Math.abs(jagdZeig) - 3)), zl = jagdZeig < 0 ? fern : .97f, du = jagdZeig < 0 ? .97f : fern;
        float schritt = pause ? 0 : (float) Math.sin(jetzt / 740.0 * 2 * Math.PI);
        if (zl <= du) { figur(c, 96 - bahnB(zl) / 2, zl, Zeichner.ORANGE, schritt); figur(c, 96 + bahnB(du) / 2, du, Zeichner.WEISS, -schritt); }
        else { figur(c, 96 + bahnB(du) / 2, du, Zeichner.WEISS, -schritt); figur(c, 96 - bahnB(zl) / 2, zl, Zeichner.ORANGE, schritt); }
        if (Math.abs(ab) <= 3) z.text(c, Texte.s("GLEICHAUF", "LEVEL"), 96, 46.5f, 6.2f, z.fett, 0xD9FFFFFF, 0.14f, android.graphics.Paint.Align.CENTER);
        else {
            z.mitte(c, Math.abs(ab) >= 1000 ? GpsLauf.komma(Math.abs(ab) / 1000.0) + " km" : Math.abs(ab) + " m", 41, 66, 12.5f, z.fett, Zeichner.WEISS);
            z.text(c, ab < 0 ? Texte.s("ZURÜCK", "BEHIND") : Texte.s("VORAUS", "AHEAD"), 41, 73.5f, 5.2f, z.fett, 0xB3FFFFFF, 0.14f, android.graphics.Paint.Align.CENTER);
        }
        z.alpha = 1f;
        leiste(c, jetzt, blink);
    }
    /** Tiefe auf der Bahn: n = 1 vorn, gegen 0 am Horizont; m = Meter vor der vorderen Figur */
    private static float bahnN(float m) { return 1 / (1 + m / 13); }
    private static float bahnB(float n) { return 4 + 42 * n; }
    private static float bahnY(float n) { return 54 + 43 * n; }

    /** Läufer von hinten; schritt −1..1: welches Bein (und welcher Arm) gerade oben ist, 0 = steht. Maße für Höhe 40, Fusspunkt unten */
    private void figur(Canvas c, float x, float n, int f, float schritt) {
        float k = (13 + 27 * n) / 40, y = bahnY(n) - Math.abs(schritt) * 0.9f * k;
        z.punkt(c, x, y - 35.5f * k, 4.3f * k, f, false);
        z.linie(c, x, y - 27 * k, x, y - 18.5f * k, 7.4f * k, f);
        for (int s = -1; s <= 1; s += 2) {
            float h = Math.max(0, s * schritt), sx = s * k;
            android.graphics.Path arm = new android.graphics.Path(), bein = new android.graphics.Path();
            arm.moveTo(x + 4 * sx, y - 28.3f * k); arm.lineTo(x + (8.2f + .4f * h) * sx, y - (22.5f + 1.5f * h) * k); arm.lineTo(x + (5.4f + 1.4f * h) * sx, y - (18.2f + 10.8f * h) * k);
            bein.moveTo(x + 1.9f * sx, y - 16 * k); bein.lineTo(x + (2.4f + .8f * h) * sx, y - (8 + 1.4f * h) * k); bein.lineTo(x + (1.6f + .9f * h) * sx, y - (.8f + 4.8f * h) * k);
            z.pfad(c, arm, 2.9f * k, f);
            z.pfad(c, bein, 3.7f * k, f);
        }
    }

    private void unten(Canvas c, long jetzt) {
        z.alpha = 1f;
        if (gps != null) z.text(c, gps.signal() ? Texte.s("UHR-GPS · ±", "WATCH GPS · ±") + Math.round(gps.genau) + " m" : Texte.s("UHR-GPS · KEIN SIGNAL", "WATCH GPS · NO SIGNAL"), 96, 183, 4.6f, z.halbfett, gps.signal() ? 0x80FFFFFF : Zeichner.ORANGE, 0.1f, android.graphics.Paint.Align.CENTER);
        else if (!handy) z.text(c, Texte.s("NUR UHR · OHNE GPS", "WATCH ONLY · NO GPS"), 96, 183, 4.6f, z.halbfett, 0x80FFFFFF, 0.1f, android.graphics.Paint.Align.CENTER);
        else if (getrennt(jetzt)) z.text(c, ersatz == null ? Texte.s("HANDY GETRENNT", "PHONE DISCONNECTED") : ersatzZaehlt() ? Texte.s("OHNE HANDY · UHR MISST", "NO PHONE · WATCH RECORDS") : Texte.s("OHNE HANDY · GPS SUCHT", "NO PHONE · FINDING GPS"), 96, 183, 4.6f, z.fett, Zeichner.ORANGE, 0.1f, android.graphics.Paint.Align.CENTER);

        xKnopf(c, jetzt);
        z.knopfGross(c, druck(2), pause ? Zeichner.ORANGE : 0xF5FFFFFF, pause ? Zeichner.WEISS : Zeichner.TINTE, pause ? Zeichner.PLAY : Zeichner.PAUSE);
        z.knopfKlein(c, Zeichner.KR_X, druck(3), Zeichner.STOPP);
        if (halteStart > 0) {
            float a = (jetzt - halteStart) / 1200f;
            z.halteRing(c, a);
            if (a >= 1 && !fertig) beenden();
        }
    }

    /** Schon etwas aufgezeichnet, das man nicht verlieren will? */
    private boolean lohnt() {
        if (gps != null) return gps.laeuft && gps.dist >= 50;
        if (!handy || vorBis > 0) return false;
        double m = 0;
        try { m = Double.parseDouble(String.valueOf(km).replace(',', '.')) * 1000; } catch (Exception ignored) { }
        return m >= 50 || ersatzZaehlt() || zeitMs(SystemClock.uptimeMillis()) >= 60000;
    }

    /** X: zwei deutliche Flächen statt stillem Wegwerfen. Tippen daneben oder Wischen = weiter */
    private static final android.graphics.RectF F_JA = new android.graphics.RectF(24, 84, 168, 116), F_NEIN = new android.graphics.RectF(36, 122, 156, 148);
    private void frageZeichnen(Canvas c, long jetzt) {
        z.alpha = 1f;
        z.mitte(c, rad ? Texte.s("Fahrt beenden?", "End ride?") : Texte.s("Lauf beenden?", "End run?"), 96, 54, 12, z.fett, Zeichner.WEISS);
        z.mitte(c, wert("km", jetzt) + " km · " + hmmss(zeitMs(jetzt) / 1000), 96, 70, 8.5f, z.halbfett, 0xD9FFFFFF);
        z.pille(c, F_JA, Zeichner.ORANGE);
        Zeichner.roh = true; z.mitte(c, Texte.s("Speichern", "Save"), 96, 104, 12, z.fett, Zeichner.WEISS); Zeichner.roh = false;
        z.glasPille(c, F_NEIN, 13, false);
        z.mitte(c, Texte.s("Verwerfen", "Discard"), 96, 138, 9, z.halbfett, Zeichner.WEISS);
        z.mitte(c, Texte.s("Daneben tippen = weiter", "Tap elsewhere = keep going"), 96, 165, 6.4f, z.normal, 0xB3FFFFFF);
        if (jetzt - frageSeit > 20000) frage = false;   // vergessen: zurück zu den Werten
    }

    private void startFrageZeichnen(Canvas c) {
        z.alpha = 1f;
        z.mitte(c, Texte.s("Start abbrechen?", "Cancel the start?"), 96, 58, 12, z.fett, Zeichner.WEISS);
        z.mitte(c, Texte.s("Es startet nichts, bis du wählst", "Nothing starts until you choose"), 96, 72, 6.8f, z.normal, 0xB3FFFFFF);
        z.pille(c, F_JA, Zeichner.ORANGE);
        Zeichner.roh = true; z.mitte(c, Texte.s("Weiter", "Continue"), 96, 104, 12, z.fett, Zeichner.WEISS); Zeichner.roh = false;
        z.glasPille(c, F_NEIN, 13, false);
        z.mitte(c, Texte.s("Abbrechen", "Cancel"), 96, 138, 9, z.halbfett, Zeichner.WEISS);
    }

    /** Abbrechen, nicht speichern */
    private void abbrechen() {
        startFrage = false;
        gpsWeg();
        ersatzWeg();
        if (handy || vorBis > 0 || warte) uhr.activity.anHandy("/bloc/lauf/befehl", "abbrechen");
        if (handy) { uhr.activity.laufStopp(true); uhr.laufRuhe = SystemClock.uptimeMillis() + 600000; }
        uhr.activity.vibriere(250);
        uhr.hinweis(Texte.s("Abgebrochen · nicht gespeichert", "Cancelled · not saved"));
        fertig = true;
        uhr.postDelayed(uhr::menue, 1400);
    }

    private void seite(Canvas c, String k, float x, float blink, long j) {
        z.alpha = blink;
        z.mitte(c, wert(k, j), x, 82, 12, z.fett, Zeichner.WEISS);
        z.alpha = 1f;
        z.text(c, label(k), x, 91, 5.4f, z.fett, 0xA6FFFFFF, 0.18f, android.graphics.Paint.Align.CENTER);
    }

    private void beenden() {
        if (endet) return;
        endet = true;
        halteStart = 0;
        uhr.activity.vibriere(250);
        if (gps != null) {
            JSONObject o = gps.paket();
            String k = gps.km(), sch = GpsLauf.schnitt(rad, gps.dist, gps.zeit());
            long ms = gps.zeit();
            if (o != null && Daten.ansageJe > 0) uhr.activity.sprich(gps.schluss(), true);   // Gesamtwerte zum Schluss
            gps.ende();
            fertig = true;
            if (o == null) { GpsLauf.verwerfen(uhr.activity); uhr.hinweis(Texte.s("Zu kurz · nicht gespeichert", "Too short · not saved"), 3000); }
            else uhr.activity.laufSenden(o);
            gps = null;
            if (o == null) uhr.menue();
            else uhr.zeige(new AbschlussBildschirm(uhr, rad, k, ms, sch, pulsMittel(), pulsN >= 10 ? pulsMax : 0, true));
            return;
        }
        if (handy) {
            uhr.activity.anHandy("/bloc/lauf/befehl", "stopp");
            uhr.activity.laufStopp(false);   // bleibt liegen, falls BLOC auf dem Handy gerade schläft
            uhr.hinweis(Texte.s("Speichere auf dem Handy …", "Saving on the phone …"), 5000);
            final String k = wert("km", SystemClock.uptimeMillis());
            final long ms = zeitMs(SystemClock.uptimeMillis());
            final double m = ersatzVon * 1000 + (ersatz != null ? ersatz.dist : 0);
            JSONObject rest = ersatzZaehlt() ? ersatz.paket() : null;
            if (ersatz != null) ersatz.ende();
            if (rest != null) uhr.activity.laufSenden(rest); else if (ersatz != null) GpsLauf.verwerfen(uhr.activity);
            final boolean mitErsatz = ersatz != null;
            ersatz = null;
            // Antwort (lauf:0) schliesst den Screen; ohne Antwort nach 5 s: das Handy speichert, sobald es den Stopp bekommt
            uhr.postDelayed(() -> { if (!fertig) { fertig = true; uhr.laufRuhe = SystemClock.uptimeMillis() + 600000; uhr.zeige(new AbschlussBildschirm(uhr, rad, k, ms, mitErsatz ? GpsLauf.schnitt(rad, m, ms) : "–", pulsMittel(), pulsN >= 10 ? pulsMax : 0, true)); } }, 5000);
        } else {
            fertig = true;
            uhr.hinweis(Texte.s("Beendet ", "Ended ") + hmmss(laufMs / 1000));
            uhr.postDelayed(uhr::menue, 1800);
        }
    }

    /** Nur wenn der Coach läuft: alle 5 s der Puls ans Handy */
    @Override void sekunde() {
        if (startFrage && vorBis > 0 && (SystemClock.uptimeMillis() - frageSeit) / 1000 % 10 == 9) uhr.activity.anHandy("/bloc/lauf/befehl", "vor:halt");   // das Handy wartet weiter
        ersatzPruefen(SystemClock.uptimeMillis());
        if (uhr.puls > 0 && !pause && (handy || (gps != null && gps.laeuft))) { pulsSumme += uhr.puls; pulsN++; pulsMax = Math.max(pulsMax, uhr.puls); }
        if (gps != null) { gps.sekunde(uhr.puls); if (++sek % 5 == 0) weg = gps.weg(); return; }
        if (grenze > 0 && handy && !pause && uhr.puls > 0 && ++sek % 5 == 0 && !getrennt(SystemClock.uptimeMillis())) uhr.activity.anHandy("/bloc/lauf/befehl", "p:" + uhr.puls);
    }

    @Override void runter(float x, float y) {
        if (frage || startFrage || endet) return;
        super.runter(x, y);
        if (gedrueckt == 3 && !fertig && vorBis == 0 && !warte && (gps == null || gps.laeuft)) { halteStart = SystemClock.uptimeMillis(); uhr.activity.vibriere(20); }
    }

    @Override void hoch() {
        if (halteStart > 0 && !fertig) {
            if (SystemClock.uptimeMillis() - halteStart < 400) uhr.hinweis(Texte.s("Zum Beenden gedrückt halten", "Hold to finish"));
            halteStart = 0;
        }
        super.hoch();
    }

    @Override void tippen(float x, float y) {
        if (startFrage) {
            if (SystemClock.uptimeMillis() - frageSeit < 400) return;
            if (F_JA.contains(x, y)) startWeiter();
            else if (F_NEIN.contains(x, y)) abbrechen();
            return;
        }
        if (frage) {
            if (SystemClock.uptimeMillis() - frageSeit < 400) return;   // der zweite schnelle Tipp aufs X löst nichts aus
            frage = false;
            if (F_JA.contains(x, y)) beenden();
            else if (F_NEIN.contains(x, y)) abbrechen();
            else uhr.hinweis(Texte.s("Läuft weiter", "Still recording"));
            return;
        }
        if (vorBis == 0 && !warte && (gps == null || gps.laeuft) && (mitte == STRECKE || (mitte == LAEUFER && jagd != null) ? y > 40 && y < 98 && Math.abs(x - 96) < 66 : Math.hypot(x - 96, y - 80) < 42)) { mitte = mitte == LAEUFER ? (jagd != null ? 0 : 1) : (mitte + 1) % (jagd != null ? 6 : 5); wechselZeit = SystemClock.uptimeMillis(); return; }
        super.tippen(x, y);
    }

    @Override void knopf(int k) {
        if (fertig || endet) return;
        if (k == 1 && lohnt()) { frage = true; frageSeit = SystemClock.uptimeMillis(); uhr.activity.vibriere(40); return; }
        if (k == 1) { if (xZweimal()) abbrechen(); return; }
        if (k == 2 && gps != null && !gps.laeuft) { gpsLos(); return; }
        if (k == 2 && vorBis == 0 && !warte) {
            long jz = SystemClock.uptimeMillis();
            handyMs = zeitMs(jz); handyMsZeit = jz;   // Zeit hier festhalten, auch wenn das Handy gerade nicht antwortet
            pause = !pause;
            if (ersatzZaehlt()) { if (pause) ersatz.pause(); else ersatz.weiter(); }
            if (gps != null) { if (pause) gps.pause(); else gps.weiter(); }
            if (handy) uhr.activity.anHandy("/bloc/lauf/befehl", pause ? "pause" : "weiter");
            uhr.activity.vibriere(40);
            uhr.hinweis(pause ? Texte.s("Pausiert", "Paused") : Texte.s("Weiter geht’s", "Let’s go on"));
        }
    }

    @Override void krone(float d) { if (!fertig) kroneLaut(d); }

    @Override boolean zurueck() {
        if (frage) { frage = false; return true; }
        if (startFrage) { startWeiter(); return true; }
        if (vorStart()) { startFragen(); return true; }
        if (eigeneAufnahme()) { uhr.hinweis(Texte.s("Stopp halten = speichern", "Hold stop = save")); return true; }   // nie aus Versehen verlieren
        long j = SystemClock.uptimeMillis();
        if (j - abbrechenSeit < 2500) {
            if (handy) uhr.laufVerlassen = true;   // läuft auf dem Handy weiter, nicht gleich wieder öffnen
            return false;
        }
        abbrechenSeit = j;
        uhr.hinweis(handy ? Texte.s("Läuft auf dem Handy weiter · nochmal", "Continues on phone · again") : Texte.s("Nochmal wischen = abbrechen", "Swipe again = cancel"));
        return true;
    }
}
