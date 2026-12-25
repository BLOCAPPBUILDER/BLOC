// Run und Bike wie LaufBildschirm (Wear 0.20), docs/GARMIN-PLAN.md Abschnitt 9.
// Start von der Uhr: das Handy misst (Befehl „start“), kommt nach 5 s nichts (oder GPS = Immer Uhr), misst die Uhr selbst (GpsLauf).
// Linse mit wählbarer Mitte Pace → Puls → km → Zeit → Strecke; außen der Puls-Bogen. Pause, X fragt „Speichern oder Verwerfen“, Stopp halten = speichern.
// Tasten: START = Pause/Weiter, BACK = X, DOWN halten 1,2 s = speichern, UP = Mitte wechseln. Touch: drei Knöpfe wie Wear, Linse antippen.
import Toybox.ActivityRecording;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.System;
import Toybox.Timer;
import Toybox.WatchUi;

var gLauf = null;          // offener Lauf-Bildschirm (für Nachrichten vom Handy)
var gMenueVorn = false;    // das Menü ist vorn: ein Lauf vom Handy darf sich öffnen
var gLaufRuhe = 0;         // bis dahin öffnet sich ein Lauf vom Handy nicht von selbst (System.getTimer)

module Lauf {
    // Von der Uhr: art = Laufart {typ, n, f} oder null; werte = auf der Uhr geänderte Werte (null = wie am Handy eingestellt); termin = Kalender-Kennung
    function starten(rad, art, werte, termin, ersetzen) {
        Tr.warteEnde();
        var v = new LaufView(rad, art, werte, termin, false);
        if (ersetzen) { WatchUi.switchToView(v, new LaufDelegate(v), WatchUi.SLIDE_LEFT); }
        else { WatchUi.pushView(v, new LaufDelegate(v), WatchUi.SLIDE_LEFT); }
    }
    // Auf dem Handy gestartet: die Uhr zeigt mit an
    function vomHandy(d) {
        Tr.warteEnde();
        var v = new LaufView(false, null, null, null, true);
        WatchUi.pushView(v, new LaufDelegate(v), WatchUi.SLIDE_UP);
        v.live(d);
    }

    // Felder, die zur Wahl passen (Zeit oder Strecke)
    function sichtbar(felder) {
        var l = [];
        for (var i = 0; i < felder.size(); i++) {
            var f = felder[i], w = f["w"], ok = !(w instanceof Array);
            if (!ok) { for (var k = 0; k < felder.size(); k++) { if (w[0].equals(felder[k]["k"]) && w[1].equals(felder[k]["v"])) { ok = true; } } }
            if (ok) { l.add(f); }
        }
        return l;
    }
    // Werte der sichtbaren Felder, dazu je Wert die Einheit unter „…_f“ (wie Daten.werte auf Wear)
    function werte(felder) {
        var v = {}, l = sichtbar(felder);
        for (var i = 0; i < l.size(); i++) {
            var f = l[i];
            if ("wahl".equals(f["f"])) { v[f["k"]] = f["v"]; } else { v[f["k"]] = f["v"]; v[f["k"] + "_f"] = f["f"]; }
        }
        return v;
    }
    // Ziffern-Schrift nur, wenn der Wert nur aus Ziffern besteht (Garmins Zahlenschriften haben kein „–“)
    function zahlSchrift(w, g) {
        for (var i = 0; i < w.length(); i++) { if ("0123456789:".find(w.substring(i, i + 1)) == null) { return R.schrift(g * 0.75, false); } }
        return R.schrift(g, true);
    }
    function felder(art) { return art != null && art["f"] instanceof Array ? art["f"] : []; }
}

class LaufView extends WatchUi.View {
    hidden const REIHE = ["pace", "hr", "km", "zeit"], STRECKE = 4, LAEUFER = 5;
    hidden var mitte = 0, pause = false, fertig = false, abbrechenSeit = 0, halteStart = 0, wechselZeit = 0;
    hidden var rad = false, typ = "", abschnitt = "", weg = [];
    hidden var grenze = 0, coachNr = 0, sek = 0;
    hidden var pulsSumme = 0, pulsN = 0, pulsMax = 0;
    // Uhr allein
    hidden var gps = null, laufart = null, laufWerte = null, gpsGefragt = false, gestartet = 0;
    hidden var frage = false, frageSeit = 0, endet = false, startFrage = false, haltRest = 0;
    // Handy verstummt: die Uhr misst so lange selbst weiter
    hidden var ersatz = null, ersatzVersucht = false, ersatzVon = 0.0, abbruchAm = -10000;
    hidden var laufMs = 0, letzt = 0;
    // Handy
    hidden var handy = false, warte = false, handyZeit = 0, handyMs = 0, handyMsZeit = 0, warteSeit = 0, vorBis = 0;
    hidden var pace = null, km = null, einheit = "/km";
    hidden var uhr = null, naechsteSek = 0, sitzung = null, zuUhr = null;

    function initialize(istRad, art, werte, termin, vomHandy) {
        View.initialize();
        gLauf = self;
        letzt = System.getTimer();
        naechsteSek = letzt + 1000;
        Tr.vib(60);
        Tr.pulsStart();
        uhr = new Timer.Timer();
        uhr.start(method(:tick), 250, true);
        if (vomHandy) { return; }
        rad = istRad;
        if (rad) { einheit = "km/h"; }
        if (art != null && (!"frei".equals(art["typ"]) || termin != null)) { typ = art["n"] == null ? "" : art["n"]; }
        laufart = art;
        laufWerte = werte != null ? werte : Lauf.werte(Lauf.felder(art));
        warte = true;
        warteSeit = letzt; gestartet = letzt;
        if ("uhr".equals(gEinst["gps"]) || (gIdx != null && gIdx["beispiel"] != null)) { warteSeit = letzt - 5000; return; }   // Immer Uhr (oder Beispieldaten): gleich das eigene GPS
        var o = {"art" => rad ? "rad" : "lauf", "at" => Tr.jetztMs()};   // kommt das zu spät an, startet das Handy nicht mehr
        if (art != null && art["typ"] != null) { o["typ"] = art["typ"]; }
        if (termin != null) { o["termin"] = termin; }
        if (werte != null) { o["v"] = werte; }
        Handy.senden({"art" => "b", "b" => "start", "o" => o});
        Hinweis.zeige(rad ? T("Starte Fahrt auf dem Handy …", "Starting ride on the phone …") : T("Starte Lauf auf dem Handy …", "Starting run on the phone …"));
    }

    hidden function befehl(b) { Handy.senden({"art" => "b", "b" => b}); }

    // ---------- Ablauf ----------
    hidden function vorStart() { return !fertig && (warte || vorBis > 0 || (gps != null && !gps.laeuft)); }
    hidden function startFragen() {
        startFrage = true;
        frageSeit = System.getTimer();
        haltRest = vorBis > 0 ? (vorBis - frageSeit > 1000 ? vorBis - frageSeit : 1000) : 0;
        if (vorBis > 0) { befehl("vor:halt"); }
        Tr.vib(40);
    }
    hidden function startWeiter() {
        startFrage = false;
        var j = System.getTimer();
        if (vorBis > 0) { vorBis = j + haltRest; befehl("vor:weiter"); }
        if (warte) { warteSeit = j; }
    }

    // Kein Handy da (oder BLOC dort nicht offen): die Uhr misst selbst
    hidden function allein() {
        if (startFrage || !warte || gps != null || gpsGefragt) { return; }
        warte = false;
        gpsGefragt = true;
        if (!GpsLauf.hatGps()) { Hinweis.zeigeLang(T("Uhr ohne GPS: nur Zeit und Puls", "No GPS on watch: time and HR only"), 3000); return; }
        var g = new GpsLauf(rad, laufart != null ? laufart["typ"] : "frei", laufWerte, gIdx != null && gIdx["grenze"] != null ? gIdx["grenze"] : 0, method(:melde));
        if (g.suchen()) { gps = g; grenze = g.grenze; Hinweis.zeigeLang(T("Ohne Handy: Uhr misst selbst", "Without phone: watch records"), 2500); }
        else { Hinweis.zeigeLang(T("Ohne Standort: nur Zeit und Puls", "No location: time and HR only"), 3000); }
        letzt = System.getTimer();
    }

    function melde(text, art) {
        if (art == 8) { Tr.sag(text); return; }   // Ansage je Kilometer (leer = nur ein Ton)
        if (art != 4) { Tr.ton(art == 3 ? "work" : art == 0 || art == 5 || art == 2 ? "tick" : "rest"); }   // „Etwas schneller“ nur als Text mit Vibration
        if (art == 5) { Tr.vib(30); return; }
        if (art == 6) { pause = gps != null && gps.pausiert(); if (sitzung != null) { if (pause) { sitzungStopp(); } else { sitzungWeiter(); } } Tr.vib(120); Hinweis.zeige(text); return; }
        if (art == 1) { Tr.vibMuster([220, 120, 220, 120, 220]); }
        else if (art == 4) { Tr.vibMuster([120, 100, 120]); }
        else if (art == 3 || art == 7) { Tr.vibMuster([300, 120, 150]); }
        else { Tr.vib(art == 2 ? 60 : 250); }
        Hinweis.zeigeLang(text, art == 1 ? 6000 : 3500);
    }

    hidden function gpsLos() {
        if (gps == null || gps.laeuft) { return; }
        if (gps.plan.size() == 0) { Tr.ton("work"); }   // Los nur mit Signalton; mit Plan meldet ihn schon der erste Abschnitt
        gps.los();
        Tr.vib(300);
        sitzungStart();
    }
    // Aufzeichnung ohne Speichern beenden
    hidden function gpsWeg() {
        if (gps == null) { return; }
        gps.ende(false);
        sitzungEnde(false);
        gps = null;
    }

    // ---------- Garmin-Aktivität (Einstellung, aus ab Werk): der Lauf liegt dann auch in Garmin Connect ----------
    hidden function sitzungStart() {
        if (!gEinst["akt"] || sitzung != null || !(Toybox has :ActivityRecording)) { return; }
        try {
            sitzung = ActivityRecording.createSession({:name => rad ? "BLOC Bike" : "BLOC Run", :sport => rad ? ActivityRecording.SPORT_CYCLING : ActivityRecording.SPORT_RUNNING});
            sitzung.start();
        } catch (e) { sitzung = null; }
    }
    hidden function sitzungStopp() { try { if (sitzung != null && sitzung.isRecording()) { sitzung.stop(); } } catch (e) { } }
    hidden function sitzungWeiter() { try { if (sitzung != null && !sitzung.isRecording()) { sitzung.start(); } } catch (e) { } }
    hidden function sitzungEnde(speichern) {
        if (sitzung == null) { return; }
        try { if (sitzung.isRecording()) { sitzung.stop(); } if (speichern) { sitzung.save(); } else { sitzung.discard(); } } catch (e) { }
        sitzung = null;
    }

    // ---------- Live-Stand vom Handy ----------
    function live(o) {
        var j = System.getTimer();
        if (gps != null) {
            // Die Uhr zeichnet schon auf: ein später gestarteter Lauf am Handy (Befehl kam spät an, Hinweis „Tippen“) wird dort abgebrochen,
            // sonst messen beide und jeder Kilometer wird zweimal angesagt. Höchstens alle 3 s nachfragen.
            if (gps.laeuft) { if (zahl(o, "lauf") == 1 && j - abbruchAm > 3000) { abbruchAm = j; befehl("abbrechen"); } return; }
            if (zahl(o, "lauf") == 0) { return; }
            gpsWeg();   // das Handy ist doch da: es misst
        }
        handyZeit = j;
        ersatzWeg();   // das Handy ist wieder da: seine Werte gelten
        if (zahl(o, "lauf") == 0) {
            frage = false; startFrage = false;
            var su = o["sum"];
            if (handy && !fertig && su instanceof Dictionary) {
                fertig = true;
                Tr.vib(250);
                abschluss(zahl(su, "rad") == 1, text(su, "km"), zahl(su, "ms"), text(su, "schnitt"), false);
                return;
            }
            if ((handy || warte || vorBis > 0) && !fertig) {
                fertig = true;
                Tr.vib(250);
                Hinweis.zeige(zahl(o, "kurz") == 1 ? T("Zu kurz · nicht gespeichert", "Too short · not saved") : o["gespeichert"] == true ? (rad ? T("Fahrt gespeichert ✓", "Ride saved ✓") : T("Lauf gespeichert ✓", "Run saved ✓")) : T("Beendet", "Ended"));
                spaeterZu(1800);
            }
            return;
        }
        warte = false;
        var vor = zahl(o, "vor");
        if (vor > 0) {
            var halt = startFrage && vorBis == 0;   // das Handy meldet sich erst, während gefragt wird
            vorBis = j + vor * 1000;
            if (startFrage) { haltRest = vor * 1000; }
            if (halt) { befehl("vor:halt"); }
            return;
        }
        startFrage = false;   // der Lauf läuft schon
        if (vorBis > 0 || !handy) { vorBis = 0; Tr.vib(300); }
        handy = true;
        var p = o["pause"] == true;
        if (p != pause) { pause = p; Hinweis.zeige(pause ? (o["auto"] == true ? "Auto-Pause" : T("Pausiert", "Paused")) : T("Weiter geht’s", "Let’s go on")); }
        handyMs = zahl(o, "ms");
        handyMsZeit = j;
        km = o["km"] != null ? o["km"].toString() : null;
        pace = o["pace"] != null ? o["pace"].toString() : null;
        einheit = o["einheit"] != null ? o["einheit"].toString() : "/km";
        if (o["rad"] != null) { rad = zahl(o, "rad") == 1; }
        if (o["typ"] != null) { typ = o["typ"].toString(); }
        abschnitt = o["ab"] != null ? o["ab"].toString() : "";
        jagd = o["jagd"] != null ? o["jagd"].toNumber() : null;
        var co = o["coach"];
        grenze = co instanceof Dictionary ? zahl(co, "grenze") : 0;
        var h = co instanceof Dictionary ? co["hinweis"] : null;
        if (h instanceof Dictionary && zahl(h, "nr") > coachNr) {
            coachNr = zahl(h, "nr");
            var puls = "puls".equals(h["art"]);
            if (puls) { Tr.vibMuster([220, 120, 220, 120, 220]); } else { Tr.vib("ok".equals(h["art"]) ? 60 : 250); }
            Hinweis.zeigeLang(text(h, "text"), puls ? 6000 : 4000);
        }
        if (o["weg"] instanceof Array) { weg = o["weg"]; }
    }
    hidden function zahl(o, k) { var v = o[k]; return v == null ? 0 : v instanceof Boolean ? (v ? 1 : 0) : v.toNumber(); }
    hidden function text(o, k) { var v = o[k]; return v == null ? "–" : v.toString(); }

    hidden function getrennt(j) { return handy && j - handyZeit > 8000; }

    hidden function ersatzWeg() {
        ersatzVersucht = false;
        if (ersatz == null) { return; }
        ersatz.ende(false);
        ersatz = null;
    }
    // Jede Sekunde: nach 15 s ohne Handy das GPS der Uhr zuschalten, beim ersten guten Signal zählt es los
    hidden function ersatzPruefen(j) {
        if (!handy || fertig || endet || gps != null) { return; }
        if (ersatz == null) {
            if (ersatzVersucht || pause || j - handyZeit < 15000) { return; }
            ersatzVersucht = true;
            if (!GpsLauf.hatGps()) { return; }
            var g = new GpsLauf(rad, "frei", {"ersatz" => 1}, 0, method(:ersatzMeldung));
            if (!g.suchen()) { return; }
            ersatz = g;
            ersatzVon = zahlAus(km);
            Hinweis.zeigeLang(T("Handy weg: Uhr misst weiter", "Phone gone: watch records"), 3000);
            return;
        }
        if (!ersatz.laeuft) { if (ersatz.signal() && ersatz.genau <= 20) { ersatz.los(); } }
        else { ersatz.sekunde(0); }
    }
    function ersatzMeldung(t, a) { if (a == 0) { Tr.vib(250); Hinweis.zeigeLang(t, 3500); } }
    hidden function ersatzZaehlt() { return ersatz != null && ersatz.laeuft; }
    hidden function zahlAus(t) {
        if (t == null) { return 0.0; }
        var z = Tr.zeichenErsetzen(t.toString(), ",", ".").toFloat();
        return z == null ? 0.0 : z;
    }

    hidden function zeitMs(j) {
        if (gps != null) { return gps.zeit(); }
        if (handy) { return handyMs + (pause ? 0 : j - handyMsZeit); }   // auch ohne Verbindung läuft die Zeit weiter
        return laufMs;
    }
    hidden function hmmss(s) {
        if (s < 0) { s = 0; }
        return s >= 3600 ? (s / 3600) + ":" + (s % 3600 / 60).format("%02d") + ":" + (s % 60).format("%02d") : Tr.mmss(s);
    }

    hidden function wert(k, j) {
        if (k.equals("pace")) { if (gps != null) { return gps.tempo(); } if (ersatzZaehlt()) { return ersatz.tempo(); } return pace != null && !getrennt(j) ? pace : "–"; }
        if (k.equals("hr")) { var p = Tr.pulsJetzt(); return p > 0 ? p.toString() : "–"; }
        if (k.equals("km")) { if (gps != null) { return gps.kmText(); } if (ersatzZaehlt()) { return GpsLauf.km2(ersatzVon * 1000 + ersatz.dist); } return km != null ? km : "–"; }
        return hmmss(zeitMs(j) / 1000);
    }
    hidden function einheitVon(k) { return k.equals("pace") ? einheit : k.equals("hr") ? "bpm" : k.equals("km") ? "km" : ""; }
    hidden function label(k) {
        if (k.equals("pace")) { return einheit.equals("km/h") ? T("TEMPO", "SPEED") : "PACE"; }
        if (k.equals("hr")) { return Tr.pulsText(); }
        if (k.equals("km")) { return "KM"; }
        return T("ZEIT", "TIME");
    }

    // ---------- Takt (4/s), jede Sekunde die Messung ----------
    function tick() {
        var j = System.getTimer();
        if (!handy && !pause && !fertig && vorBis == 0 && !warte && gps == null) { laufMs += j - letzt; }
        letzt = j;
        if (warte && j - warteSeit > 5000) { allein(); }
        if (gps != null && !gps.laeuft && !fertig && !startFrage && gps.signal() && gps.genau <= 15) { gpsLos(); }   // Signal gut: los
        if (halteStart > 0 && j - halteStart >= 1200) {
            halteStart = 0;
            if (frage) { frage = false; abbrechen(); } else if (!fertig) { beenden(); }
        }
        if (frage && j - frageSeit > 20000) { frage = false; }   // vergessen: zurück zu den Werten
        if (j >= naechsteSek) { naechsteSek = j + 1000; sekunde(); }
        WatchUi.requestUpdate();
    }

    hidden function sekunde() {
        var j = System.getTimer(), p = Tr.pulsJetzt();
        if (startFrage && vorBis > 0 && (j - frageSeit) / 1000 % 10 == 9) { befehl("vor:halt"); }   // das Handy wartet weiter
        ersatzPruefen(j);
        if (p > 0 && !pause && (handy || (gps != null && gps.laeuft))) { pulsSumme += p; pulsN++; if (p > pulsMax) { pulsMax = p; } }
        if (gps != null) { gps.sekunde(p); sek++; if (sek % 5 == 0) { weg = gps.weg(); } return; }
        sek++;
        if (grenze > 0 && handy && !pause && p > 0 && sek % 5 == 0 && !getrennt(j)) { befehl("p:" + p); }   // Coach: alle 5 s der Puls ans Handy
    }
    hidden function pulsMittel() { return pulsN >= 10 ? (pulsSumme.toFloat() / pulsN + 0.5).toNumber() : 0; }

    // ---------- Zeichnen ----------
    function onUpdate(dc) {
        var j = System.getTimer();
        R.setzen(dc);
        R.grund(dc, false);
        var hf = gIdx != null && gIdx["hfmax"] instanceof Number && gIdx["hfmax"] > 0 ? gIdx["hfmax"] : 190, p = Tr.pulsJetzt();
        var anteil = p > 0 ? (p.toFloat() / hf - 0.5) / 0.5 : 0.0;
        Tr.aussenBogen(dc, anteil, 1.0, R.WEISS);
        for (var z = 0; z < 4; z++) { var a = [-72, -24, 24, 72][z]; R.bogen(dc, 82.2, a - 0.8, a + 0.8, 3.5, R.BOGEN_GRUND); }   // Zonenstriche
        if (grenze > 0) {   // Coach: Strich an der Grenze; darüber wird der Bogen orange
            var g = (grenze.toFloat() / hf - 0.5) / 0.5; if (g < 0) { g = 0.0; } if (g > 1) { g = 1.0; }
            var ag = -120 + 240 * g;
            if (p > grenze) { var an = anteil > 1 ? 1.0 : anteil, ap = -120 + 240 * an; R.bogen(dc, 88, ag, ap, 2.8, R.ORANGE); R.kreis(dc, R.kx(88, ap), R.ky(88, ap), 3.4, R.ORANGE); }
            R.bogen(dc, 86.8, ag - 1, ag + 1, 9.5, R.ORANGE);
        }
        R.marke(dc, 22);

        if (startFrage) { startFrageZeichnen(dc); Hinweis.zeichne(dc); return; }

        // Ohne Handy: GPS der Uhr sucht
        if (gps != null && !gps.laeuft && !fertig) {
            if (!"".equals(typ)) { kopf(dc, typ, 35); }
            var pu = 0.5 + 0.5 * Math.sin(j / 400.0);
            Tr.linse(dc, 78, pu > 0.5);
            R.text(dc, 96, 64, R.fk, T("GPS DER UHR", "WATCH GPS"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 82, R.schrift(13, false), gps.signal() ? qualitaet(gps.genau) : T("sucht …", "searching"), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 99, R.fk, T("startet von selbst", "starts by itself"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            var ak = System.getSystemStats().battery;
            var tief = ak != null && ak > 0 && ak <= 25;
            R.text(dc, 96, 130, R.schrift(7, false), tief ? T("Akku nur ", "Battery only ") + ak.toNumber() + " %" : (gTasten ? T("START = sofort los", "START = go now") : T("Play = sofort los", "Play = start now")), tief ? R.ORANGE : R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            if (gTasten) { Tasten.marken(dc, [[:start, :play, true], [:back, :x, false]]); Tr.xRing(dc, Tr.xAnteil()); }
            else { Tr.knopfKlein(dc, Tr.KL_X, :x); Tr.xRing(dc, Tr.xAnteil()); Tr.knopfGross(dc, R.ORANGE, R.WEISS, :play); }
            Hinweis.zeichne(dc);
            return;
        }

        // Vorlauf auf dem Handy (GPS sucht): großer Countdown
        if (vorBis > 0 || warte) {
            if (!"".equals(typ)) { kopf(dc, typ, 35); }
            Tr.linse(dc, 78, false);
            R.text(dc, 96, 64, R.fk, warte ? T("VERBINDE", "CONNECTING") : "START IN", R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            var s = warte ? "…" : Math.ceil((vorBis - j) / 1000.0).toNumber().toString();
            if (!warte && s.toNumber() < 1) { s = "1"; }
            R.text(dc, 96, 83, warte ? R.schrift(24, false) : R.schrift(28, true), s, R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 101, R.fk, warte ? T("mit dem Handy", "to the phone") : T("Handy sucht GPS", "Phone finds GPS"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            if (gTasten) { Tasten.marken(dc, [[:back, :x, false]]); } else { Tr.knopfKlein(dc, Tr.KL_X, :x); }
            Tr.xRing(dc, Tr.xAnteil());
            Hinweis.zeichne(dc);
            return;
        }

        if (frage) { frageZeichnen(dc, j); Hinweis.zeichne(dc); return; }
        if (gps != null) { abschnitt = gps.abschnitt(); }
        var blink = pause ? 0.35 + 0.65 * (0.5 + 0.5 * Math.cos(j / 1600.0 * 2 * Math.PI)) : 1.0;
        if (gps != null) { jagd = gps.jagd(); }
        else if (getrennt(j)) { jagd = null; }   // ohne Handy kein gültiger Abstand
        if (jagd != null && !jagdGesehen) { jagdGesehen = true; if (mitte == 0) { mitte = LAEUFER; } }   // mit Zielpace einmal von selbst nach vorn
        if (mitte == STRECKE) { strecke(dc, j, blink); unten(dc, j); Hinweis.zeichne(dc); return; }
        if (mitte == LAEUFER && jagd != null) { laeufer(dc, j, blink); unten(dc, j); Hinweis.zeichne(dc); return; }
        var oben = "".equals(abschnitt) ? typ : abschnitt;
        var ly = "".equals(oben) ? 78 : 82;
        if (!"".equals(oben)) { kopf(dc, oben, 37); }
        var m = REIHE[mitte == LAEUFER ? 0 : mitte];   // zwischen zwei Intervallen gibt es keinen Läufer: so lange die Pace
        var rechts = m.equals("hr") ? "pace" : "hr", unt = m.equals("zeit") ? "pace" : "zeit", links = "km";
        for (var i = 0; i < 4; i++) { var k = REIHE[i]; if (!k.equals(m) && !k.equals(rechts) && !k.equals(unt)) { links = k; } }

        Tr.linse(dc, ly, false);
        R.text(dc, 96, ly - 15, R.fk, label(m), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        var w = wert(m, j);
        R.text(dc, 96, ly + 4, Lauf.zahlSchrift(w, w.length() > 5 ? 19 : 25), w, R.matt(R.WEISS, blink), Graphics.TEXT_JUSTIFY_CENTER);
        var e = einheitVon(m);
        if (!"".equals(e)) { R.text(dc, 96, ly + 22, R.fk, e, R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER); }

        Tr.seiteGr(dc, true, wert(links, j), label(links), null, 15);
        Tr.seiteGr(dc, false, wert(rechts, j), label(rechts), null, 15);
        var wu = wert(unt, j) + (unt.equals("pace") ? " " + einheit : "");
        if (gTasten) {   // wie Tr.unten, nur mit größerer Zahl
            var fu = R.schrift(10.5, false);
            R.text(dc, 96, 131, R.fk, label(unt), R.BLASS, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 145, fu, R.kuerzen(dc, wu, fu, 110), R.matt(R.WEISS, blink), Graphics.TEXT_JUSTIFY_CENTER);
        }
        else {   // Touch: eine Zeile wie Wear (y 130), die Knöpfe darunter bleiben frei
            var lu = label(unt), fw = R.schrift(11.5, false), b1 = dc.getTextWidthInPixels(lu, R.fk) / R.s, b2 = dc.getTextWidthInPixels(wu, fw) / R.s, x0 = 96 - (b1 + 3 + b2) / 2;
            R.text(dc, x0, 130, R.fk, lu, R.NEBEN, Graphics.TEXT_JUSTIFY_LEFT);
            R.text(dc, x0 + b1 + 3, 130, fw, wu, R.matt(R.WEISS, blink), Graphics.TEXT_JUSTIFY_LEFT);
        }
        unten(dc, j);
        Hinweis.zeichne(dc);
    }

    hidden function kopf(dc, t, yr) {
        var f = R.schrift(9, false);
        R.text(dc, 96, yr, f, R.kuerzen(dc, t, f, 108), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
    }
    hidden function qualitaet(g) { return g <= 5 ? T("GPS gut", "GPS good") : g <= 15 ? T("GPS ok", "GPS ok") : T("GPS schwach", "GPS weak"); }

    // Variante D: Strecke groß, oben die Zeit, darunter eine Leiste mit Puls, Pace und km
    hidden function strecke(dc, j, blink) {
        R.text(dc, 96, 36, R.schrift(9, false), hmmss(zeitMs(j) / 1000), R.matt(R.WEISS, blink), Graphics.TEXT_JUSTIFY_CENTER);
        if (weg.size() >= 4) {
            var maxX = 1, maxY = 1;
            for (var i = 0; i + 1 < weg.size(); i += 2) { if (weg[i] > maxX) { maxX = weg[i]; } if (weg[i + 1] > maxY) { maxY = weg[i + 1]; } }
            var sk = 112.0 / maxX < 46.0 / maxY ? 112.0 / maxX : 46.0 / maxY, x0 = 96 - maxX * sk / 2, y0 = 69 - maxY * sk / 2;
            dc.setColor(R.h(R.WEISS), Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(R.r(2.4));
            for (var i = 2; i + 1 < weg.size(); i += 2) {
                dc.drawLine(R.x(x0 + weg[i - 2] * sk), R.y(y0 + weg[i - 1] * sk), R.x(x0 + weg[i] * sk), R.y(y0 + weg[i + 1] * sk));
            }
            dc.setPenWidth(1);
            R.kreis(dc, x0 + weg[0] * sk, y0 + weg[1] * sk, 2, R.NEBEN);
            R.kreis(dc, x0 + weg[weg.size() - 2] * sk, y0 + weg[weg.size() - 1] * sk, 3, R.ORANGE);
        } else {
            R.text(dc, 96, 64, R.schrift(9, false), T("Deine Strecke", "Your route"), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 77, R.fk, T("erscheint beim Laufen", "appears as you move"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        }
        leiste(dc, j, blink);
    }

    // Leiste mit Puls, Pace und km
    hidden function leiste(dc, j, blink) {
        if (R.glas) { R.glasPille(dc, 30, 97, 132, 28, false, 1.0); } else { R.pille(dc, 30, 97, 132, 28, R.PILLE_MITTE, R.RAND); }
        var k = ["hr", "pace", "km"];
        for (var i = 0; i < 3; i++) {
            var x = 52 + i * 44;
            R.text(dc, x, 104.5, R.schrift(5.5, false), label(k[i]), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, x, 116, R.schrift(10, false), wert(k[i], j), R.matt(R.WEISS, blink), Graphics.TEXT_JUSTIFY_CENTER);
        }
    }

    // ---------- Läufer mit der Zielpace (wie Wear, LaufBildschirm.laeufer): Laufbahn von hinten, links orange die Zielpace, rechts weiß du; wer zurückliegt, läuft groß vorn im Bild ----------
    hidden var jagd = null, jagdZeig = 0.0, jagdZeit = 0, jagdGesehen = false;

    hidden function laeufer(dc, j, blink) {
        if ("".equals(abschnitt)) { R.text(dc, 96, 36, R.schrift(9, false), hmmss(zeitMs(j) / 1000), R.matt(R.WEISS, blink), Graphics.TEXT_JUSTIFY_CENTER); }
        else { kopf(dc, abschnitt, 36); }
        // zwischen zwei Meldungen sanft nachführen; große Sprünge (neues Intervall) sofort
        var weit = jagd - jagdZeig;
        if (weit.abs() > 60 || j - jagdZeit > 3000) { jagdZeig = jagd.toFloat(); } else { jagdZeig += weit * (1 - Math.pow(Math.E, -(j - jagdZeit) / 700.0)); }
        jagdZeit = j;
        var ab = Math.round(jagdZeig).toNumber();
        if (!R.mip) {
            dc.setColor(R.h(0x232A30), Graphics.COLOR_TRANSPARENT);
            dc.fillPolygon([[R.x(96 - bahnB(0)), R.y(bahnY(0))], [R.x(96 + bahnB(0)), R.y(bahnY(0))], [R.x(96 + bahnB(1)), R.y(bahnY(1))], [R.x(96 - bahnB(1)), R.y(bahnY(1))]]);
        }
        dc.setPenWidth(1);
        dc.setColor(R.h(R.RAND), Graphics.COLOR_TRANSPARENT);
        var vor = pause ? 0.0 : (j % 2000) / 2000.0 * 6;   // die Querlinien kommen auf dich zu
        for (var i = 0; i < 7; i++) { var n = bahnN(i * 6 - vor); if (n < 1) { dc.drawLine(R.x(96 - bahnB(n)), R.y(bahnY(n)), R.x(96 + bahnB(n)), R.y(bahnY(n))); } }
        dc.setColor(R.h(R.BLASS), Graphics.COLOR_TRANSPARENT);
        for (var i = -1; i <= 1; i++) { dc.drawLine(R.x(96 + i * bahnB(0)), R.y(bahnY(0)), R.x(96 + i * bahnB(1)), R.y(bahnY(1))); }
        var w = jagdZeig.abs() - 3, fern = 0.97 * bahnN(w > 0 ? w : 0.0), zl = jagdZeig < 0 ? fern : 0.97, du = jagdZeig < 0 ? 0.97 : fern;
        var schritt = pause ? 0 : (j / 500) % 2 == 0 ? 1 : -1;
        if (zl <= du) { figur(dc, 96 - bahnB(zl) / 2, zl, R.ORANGE, schritt); figur(dc, 96 + bahnB(du) / 2, du, R.WEISS, -schritt); }
        else { figur(dc, 96 + bahnB(du) / 2, du, R.WEISS, -schritt); figur(dc, 96 - bahnB(zl) / 2, zl, R.ORANGE, schritt); }
        if (ab.abs() <= 3) { R.text(dc, 96, 46, R.fk, T("GLEICHAUF", "LEVEL"), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER); }
        else {
            var m = ab.abs() >= 1000 ? GpsLauf.komma(ab.abs() / 1000.0) + " km" : ab.abs() + " m";
            R.text(dc, 42, 62, R.schrift(12, false), m, R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 42, 74, R.fk, ab < 0 ? T("ZURÜCK", "BEHIND") : T("VORAUS", "AHEAD"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        }
        leiste(dc, j, blink);
    }
    // Tiefe auf der Bahn: n = 1 vorn, gegen 0 am Horizont; m = Meter vor der vorderen Figur
    hidden function bahnN(m) { return 1.0 / (1 + m / 13.0); }
    hidden function bahnB(n) { return 4 + 42.0 * n; }
    hidden function bahnY(n) { return 54 + 41.0 * n; }

    // Läufer von hinten; schritt −1/1: welches Bein (und welcher Arm) gerade oben ist, 0 = steht. Maße für Höhe 40, Fußpunkt unten
    hidden function figur(dc, x, n, farbe, schritt) {
        var k = (13 + 27.0 * n) / 40, y = bahnY(n) - 0.9 * k * schritt.abs();
        dc.setColor(R.h(farbe), Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(R.x(x), R.y(y - 35.5 * k), R.r(4.3 * k));
        strich(dc, x, y - 27 * k, x, y - 18.5 * k, 7.4 * k);
        for (var s = -1; s <= 1; s += 2) {
            var h = s * schritt > 0 ? 1.0 : 0.0, sx = s * k;
            var ax = x + (8.2 + 0.4 * h) * sx, ay = y - (22.5 + 1.5 * h) * k, bx = x + (2.4 + 0.8 * h) * sx, by = y - (8 + 1.4 * h) * k;
            strich(dc, x + 4 * sx, y - 28.3 * k, ax, ay, 2.9 * k);
            strich(dc, ax, ay, x + (5.4 + 1.4 * h) * sx, y - (18.2 + 10.8 * h) * k, 2.9 * k);
            strich(dc, x + 1.9 * sx, y - 16 * k, bx, by, 3.7 * k);
            strich(dc, bx, by, x + (1.6 + 0.9 * h) * sx, y - (0.8 + 4.8 * h) * k, 3.7 * k);
        }
        dc.setPenWidth(1);
    }
    // Linie mit runden Enden
    hidden function strich(dc, x0, y0, x1, y1, w) {
        var b = R.r(w);
        dc.setPenWidth(b);
        dc.drawLine(R.x(x0), R.y(y0), R.x(x1), R.y(y1));
        if (b > 2) { dc.fillCircle(R.x(x0), R.y(y0), b / 2); dc.fillCircle(R.x(x1), R.y(y1), b / 2); }
    }

    hidden function unten(dc, j) {
        var f = R.schrift(5, false), t = null, farbe = R.BLASS;
        if (gps != null) { t = gps.signal() ? T("UHR-GPS · ", "WATCH GPS · ") + qualitaet(gps.genau).toUpper() : T("UHR-GPS · KEIN SIGNAL", "WATCH GPS · NO SIGNAL"); if (!gps.signal()) { farbe = R.ORANGE; } }
        else if (!handy) { t = T("NUR UHR · OHNE GPS", "WATCH ONLY · NO GPS"); }
        else if (getrennt(j)) { t = ersatz == null ? T("HANDY GETRENNT", "PHONE DISCONNECTED") : ersatzZaehlt() ? T("OHNE HANDY · UHR MISST", "NO PHONE · WATCH RECORDS") : T("OHNE HANDY · GPS SUCHT", "NO PHONE · FINDING GPS"); farbe = R.ORANGE; }
        if (t != null) { R.text(dc, 96, gTasten ? 168 : 180, f, R.kuerzen(dc, t, f, gTasten ? 104 : 80), farbe, Graphics.TEXT_JUSTIFY_CENTER); }

        var ha = halteStart > 0 ? (System.getTimer() - halteStart) / 1200.0 : 0.0;
        if (gTasten) {
            Tasten.marken(dc, [[:start, pause ? :play : :pause, true], [:back, :x, false], [:down, :stopp, false], [:up, :wechsel, false]]);
            if (ha > 0) { R.bogen0(dc, R.kx(81, 240), R.ky(81, 240), 12, 0, 360 * (ha > 1 ? 1 : ha), 1.8, R.ORANGE); }
        } else {
            Tr.knopfKlein(dc, Tr.KL_X, :x);
            Tr.knopfGross(dc, pause ? R.ORANGE : R.WEISS, pause ? R.WEISS : R.TINTE, pause ? :play : :pause);
            Tr.knopfKlein(dc, Tr.KR_X, :stopp);
            if (ha > 0) { R.bogen0(dc, Tr.KR_X, Tr.KS_Y, 20.5, 0, 360 * (ha > 1 ? 1 : ha), 2.2, R.ORANGE); }
        }
        Tr.xRing(dc, Tr.xAnteil());
    }

    // X: zwei deutliche Flächen statt stillem Wegwerfen
    hidden function frageZeichnen(dc, j) {
        R.text(dc, 96, 52, R.schrift(12, false), rad ? T("Fahrt beenden?", "End ride?") : T("Lauf beenden?", "End run?"), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
        R.text(dc, 96, 68, R.schrift(8.5, false), wert("km", j) + " km · " + hmmss(zeitMs(j) / 1000), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        zweiPillen(dc, T("Speichern", "Save"), T("Verwerfen", "Discard"));
        R.text(dc, 96, 160, R.fk, gTasten ? T("DOWN halten = verwerfen", "Hold DOWN = discard") : T("Daneben tippen = weiter", "Tap elsewhere = keep going"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        if (gTasten) {
            Tasten.marken(dc, [[:start, :haken, true], [:back, :play, false], [:down, :muell, false]]);
            var ha = halteStart > 0 ? (System.getTimer() - halteStart) / 1200.0 : 0.0;
            if (ha > 0) { R.bogen0(dc, R.kx(81, 240), R.ky(81, 240), 12, 0, 360 * (ha > 1 ? 1 : ha), 1.8, R.ORANGE); }
        }
    }
    hidden function startFrageZeichnen(dc) {
        R.text(dc, 96, 56, R.schrift(12, false), T("Start abbrechen?", "Cancel the start?"), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
        R.text(dc, 96, 71, R.fk, T("Es startet nichts, bis du wählst", "Nothing starts until you choose"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        zweiPillen(dc, T("Weiter", "Continue"), T("Abbrechen", "Cancel"));
        if (gTasten) { Tasten.marken(dc, [[:start, :play, true], [:back, :play, false], [:down, :x, false]]); }
    }
    // oben orange (24–168 × 84–116), unten Glas (36–156 × 122–148); auf Tasten-Uhren schmaler, damit die Marken frei bleiben
    hidden function zweiPillen(dc, a, b) {
        var x1 = gTasten ? 32 : 24, x2 = gTasten ? 48 : 36;
        R.pille(dc, x1, 84, 192 - 2 * x1, 32, R.ORANGE, null);
        R.roh = true;
        R.text(dc, 96, 100, R.schrift(12, false), a, R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
        R.roh = false;
        if (R.glas) { R.glasPille(dc, x2, 122, 192 - 2 * x2, 26, false, 1.0); } else { R.pille(dc, x2, 122, 192 - 2 * x2, 26, R.PILLE_MITTE, R.RAND); }
        R.text(dc, 96, 135, R.schrift(9, false), b, R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
    }

    // ---------- Ende ----------
    // Schon etwas aufgezeichnet, das man nicht verlieren will?
    hidden function lohnt() {
        if (gps != null) { return gps.laeuft && gps.dist >= 50; }
        if (!handy || vorBis > 0) { return false; }
        return zahlAus(km) * 1000 >= 50 || ersatzZaehlt() || zeitMs(System.getTimer()) >= 60000;
    }

    // Abbrechen, nicht speichern
    hidden function abbrechen() {
        startFrage = false;
        gpsWeg();
        ersatzWeg();
        if (handy || vorBis > 0 || warte) { befehl("abbrechen"); }
        if (handy) { Tr.eintrag("laufstopp-" + Tr.jetztMs(), {"art" => "laufstopp", "at" => Tr.jetztMs(), "weg" => 1}); gLaufRuhe = System.getTimer() + 600000; }
        Tr.vib(250);
        Hinweis.zeige(T("Abgebrochen · nicht gespeichert", "Cancelled · not saved"));
        fertig = true;
        spaeterZu(1400);
    }

    hidden function beenden() {
        if (endet) { return; }
        endet = true;
        halteStart = 0;
        Tr.vib(250);
        var j = System.getTimer();
        if (gps != null) {
            var k = gps.kmText(), ms = gps.zeit(), sch = GpsLauf.schnitt(rad, gps.dist, ms), schluss = gps.schlussText();
            var ok = gps.ende(true);
            sitzungEnde(ok);
            fertig = true;
            gps = null;
            if (!ok) { Hinweis.zeigeLang(T("Zu kurz · nicht gespeichert", "Too short · not saved"), 3000); spaeterZu(1500); return; }
            if (GpsLauf.ansageJe() > 0) { Tr.sag(schluss); }   // Gesamtwerte zum Schluss
            abschluss(rad, k, ms, sch, true);
            return;
        }
        if (handy) {
            befehl("stopp");
            Tr.eintrag("laufstopp-" + Tr.jetztMs(), {"art" => "laufstopp", "at" => Tr.jetztMs()});   // bleibt liegen, falls BLOC auf dem Handy gerade schläft
            Hinweis.zeigeLang(T("Speichere auf dem Handy …", "Saving on the phone …"), 5000);
            var mitErsatz = ersatz != null, m = ersatzVon * 1000 + (ersatz != null ? ersatz.dist : 0);
            if (ersatz != null) { ersatz.ende(ersatz.laeuft); }   // der Rest der Uhr geht ans Handy, das verbindet ihn
            ersatz = null;
            var kk = wert("km", j), ms2 = zeitMs(j);
            ende = [kk, ms2, mitErsatz ? GpsLauf.schnitt(rad, m, ms2) : "–"];
            // Antwort (lauf:0) schließt den Bildschirm; ohne Antwort nach 5 s: das Handy speichert, sobald es den Stopp bekommt
            zuUhr = new Timer.Timer();
            zuUhr.start(method(:ohneAntwort), 5000, false);
        } else {
            fertig = true;
            Hinweis.zeige(T("Beendet ", "Ended ") + hmmss(laufMs / 1000));
            spaeterZu(1800);
        }
    }
    hidden var ende = null;
    function ohneAntwort() {
        if (fertig || ende == null) { return; }
        fertig = true;
        gLaufRuhe = System.getTimer() + 600000;
        abschluss(rad, ende[0], ende[1], ende[2], true);
    }

    hidden function abschluss(istRad, k, ms, sch, wartet) {
        aus();
        var v = new AbschlussView(istRad, k, ms, sch, pulsMittel(), pulsN >= 10 ? pulsMax : 0, wartet);
        WatchUi.switchToView(v, new AbschlussDelegate(), WatchUi.SLIDE_LEFT);
    }
    hidden function spaeterZu(ms) {
        zuUhr = new Timer.Timer();
        zuUhr.start(method(:zu), ms, false);
    }
    function zu() { aus(); WatchUi.popView(WatchUi.SLIDE_RIGHT); }
    hidden function aus() {
        if (uhr != null) { uhr.stop(); }
        if (gps != null) { gps.ende(false); gps = null; }
        if (ersatz != null) { ersatz.ende(false); ersatz = null; }
        sitzungEnde(false);
        Tr.pulsStopp();
        if (gLauf == self) { gLauf = null; }
    }

    // ---------- Bedienung ----------
    // k: 1 X (links), 2 Mitte, 3 rechts (Stopp: nur halten)
    function knopf(k) {
        if (fertig || endet) { return; }
        if (startFrage) { if (k == 2) { startWeiter(); } else if (k == 3) { abbrechen(); } return; }
        if (frage) { if (k == 2) { frage = false; beenden(); } else { frage = false; Hinweis.zeige(T("Läuft weiter", "Still recording")); } return; }
        if (k == 1 && lohnt()) { frage = true; frageSeit = System.getTimer(); Tr.vib(40); return; }
        if (k == 1) { if (Tr.xZweimal(null)) { abbrechen(); } return; }
        if (k == 2 && gps != null && !gps.laeuft) { gpsLos(); return; }
        if (k == 2 && vorBis == 0 && !warte) {
            var jz = System.getTimer();
            handyMs = zeitMs(jz); handyMsZeit = jz;   // Zeit hier festhalten, auch wenn das Handy gerade nicht antwortet
            pause = !pause;
            if (ersatzZaehlt()) { if (pause) { ersatz.pause(); } else { ersatz.weiter(); } }
            if (gps != null) { if (pause) { gps.pause(); sitzungStopp(); } else { gps.weiter(); sitzungWeiter(); } }
            if (handy) { befehl(pause ? "pause" : "weiter"); }
            Tr.vib(40);
            Hinweis.zeige(pause ? T("Pausiert", "Paused") : T("Weiter geht’s", "Let’s go on"));
        }
    }

    // BACK auf Tasten-Uhren: vor dem Start „Start abbrechen?“, in einer Frage = weiter, sonst X
    function back() {
        if (fertig || endet) { return; }
        if (frage) { frage = false; Hinweis.zeige(T("Läuft weiter", "Still recording")); return; }
        if (startFrage) { startWeiter(); return; }
        if (vorStart()) { startFragen(); return; }
        knopf(1);
    }
    // Zurück auf Touch-Uhren (Wischen, Taste) wie Wear
    function zurueck() {
        if (frage) { frage = false; return true; }
        if (startFrage) { startWeiter(); return true; }
        if (fertig || endet) { return true; }
        if (vorStart()) { startFragen(); return true; }
        if (gps != null) { Hinweis.zeige(T("Stopp halten = speichern", "Hold stop = save")); return true; }   // nie aus Versehen verlieren
        var j = System.getTimer();
        if (j - abbrechenSeit < 2500) {
            if (handy) { gLaufRuhe = j + 600000; }   // läuft auf dem Handy weiter, nicht gleich wieder öffnen
            zu();
            return true;
        }
        abbrechenSeit = j;
        Hinweis.zeige(handy ? T("Läuft auf dem Handy weiter · nochmal", "Continues on phone · again") : T("Nochmal = abbrechen", "Again = cancel"));
        return true;
    }

    // Mitte wechseln (UP bzw. Linse antippen)
    function wechseln() {
        if (fertig || frage || startFrage || vorBis > 0 || warte || (gps != null && !gps.laeuft)) { return; }
        mitte = mitte == LAEUFER ? (jagd != null ? 0 : 1) : (mitte + 1) % (jagd != null ? 6 : 5);
        wechselZeit = System.getTimer();
    }

    // Stopp halten (DOWN bzw. rechter Knopf); in „Lauf beenden?“ halten = verwerfen
    function halten(an) {
        if (fertig || endet) { return; }
        if (!an) {
            if (halteStart > 0 && System.getTimer() - halteStart < 400 && !frage) { Hinweis.zeige(T("Zum Beenden gedrückt halten", "Hold to finish")); }
            halteStart = 0;
            return;
        }
        if (startFrage) { abbrechen(); return; }
        if (frage || (vorBis == 0 && !warte && (gps == null || gps.laeuft))) { halteStart = System.getTimer(); Tr.vib(20); }
    }

    // Touch: Pillen der Fragen, Knöpfe, Linse
    function tippen(px, py) {
        var x = Tr.rasterX(px), y = Tr.rasterY(py);
        if (startFrage || frage) {
            if (System.getTimer() - frageSeit < 400) { return; }   // der zweite schnelle Tipp aufs X löst nichts aus
            if (x >= 24 && x <= 168 && y >= 84 && y <= 116) { knopf(2); }
            else if (x >= 36 && x <= 156 && y >= 122 && y <= 148) { if (frage) { frage = false; abbrechen(); } else { abbrechen(); } }
            else if (frage) { knopf(1); }
            return;
        }
        var k = Tr.knopfBei(px, py);
        if (k == 1 || k == 2) { knopf(k); return; }
        if (k == 3) { Hinweis.zeige(T("Zum Beenden gedrückt halten", "Hold to finish")); return; }
        if (mitte == STRECKE || (mitte == LAEUFER && jagd != null) ? y > 40 && y < 98 && (x - 96).abs() < 66 : Tr.abstand(x, y, 96, 80) < 42) { wechseln(); }
    }
    function aufStopp(px, py) { return Tr.knopfBei(px, py) == 3; }
}

class LaufDelegate extends WatchUi.BehaviorDelegate {
    hidden var v;
    function initialize(view) { BehaviorDelegate.initialize(); v = view; }
    function onSelect() { v.knopf(2); return true; }
    function onBack() { if (gTasten) { v.back(); return true; } return v.zurueck(); }
    function onNextPage() { return true; }   // DOWN: nur halten (onKeyPressed)
    function onPreviousPage() { if (gTasten) { v.wechseln(); } return true; }
    function onKeyPressed(e) { if (gTasten && e.getKey() == WatchUi.KEY_DOWN) { v.halten(true); return true; } return false; }
    function onKeyReleased(e) { if (gTasten && e.getKey() == WatchUi.KEY_DOWN) { v.halten(false); return true; } return false; }
    function onTap(e) { if (gTasten) { return true; } var p = e.getCoordinates(); v.tippen(p[0], p[1]); return true; }
    function onHold(e) { if (gTasten) { return false; } var p = e.getCoordinates(); if (v.aufStopp(p[0], p[1])) { v.halten(true); } return true; }
    function onRelease(e) { if (!gTasten) { v.halten(false); } return true; }
}

// ---------- Lauf oder Fahrt einstellen (EinstellBildschirm, Abschnitt 8) ----------
// Je Wert eine Seite; Tasten: UP = +, DOWN = −, START = nächster Wert (beim letzten: starten), BACK = zurück zur Auswahl.
// Touch: − / + neben der Linse, Linse = nächster Wert (Auswahl: nächste Option), Play = starten, Pfeil = nächster Wert.
class EinstellView extends WatchUi.View {
    hidden var rad, art, alle = [], nr = 0;

    function initialize(istRad, a) {
        View.initialize();
        rad = istRad; art = a;
        var f = Lauf.felder(a);
        for (var i = 0; i < f.size(); i++) {
            var x = {}, k = f[i].keys();
            for (var j = 0; j < k.size(); j++) { x[k[j]] = f[i][k[j]]; }
            alle.add(x);
        }
        Tr.vib(20);
    }

    hidden function feld() {
        var l = Lauf.sichtbar(alle);
        if (nr >= l.size()) { nr = l.size() - 1; } if (nr < 0) { nr = 0; }
        return l[nr];
    }
    hidden function zahl(f, k, std) { var v = f[k]; return v == null ? std : v.toNumber(); }

    // [Wert, Einheit, Zahl?]
    hidden function anzeige(f) {
        var t = f["f"], v = f["v"];
        if ("wahl".equals(t)) {
            var o = f["o"] instanceof Array ? f["o"] : [];
            for (var i = 0; i < o.size(); i++) { if (o[i][0].equals(v)) { return [o[i][1], "", false]; } }
            return ["–", "", false];
        }
        v = v == null ? 0 : v.toNumber();
        if ("pace".equals(t)) { return v > 0 ? [Tr.mmss(v), "/km", true] : [T("frei", "free"), "", false]; }
        if ("zeit".equals(t)) { return v > 0 ? [Tr.mmss(v), "min", true] : [T("aus", "off"), "", false]; }
        if ("m".equals(t)) { return v <= 0 ? [T("aus", "off"), "", false] : v >= 1000 ? [Tr.kg(v / 1000.0), "km", true] : [v.toString(), "m", true]; }
        if ("km".equals(t)) { return [v.toString(), "km", true]; }
        if ("min".equals(t)) { return [v.toString(), "min", true]; }
        return [v + " ×", "", true];
    }

    function aendern(r) {
        var f = feld(), t = f["f"];
        if ("wahl".equals(t)) {
            var o = f["o"] instanceof Array ? f["o"] : [], i = 0;
            if (o.size() == 0) { return; }
            for (var k = 0; k < o.size(); k++) { if (o[k][0].equals(f["v"])) { i = k; } }
            f["v"] = o[(i + r + o.size()) % o.size()][0];
        } else {
            var v = zahl(f, "v", 0), lo = zahl(f, "lo", 0), hi = zahl(f, "hi", 999), st = zahl(f, "st", 1);
            if (st < 1) { st = 1; }
            if ("pace".equals(t)) { v = v <= 0 ? (r > 0 ? (lo > 360 ? lo : 360) : 0) : v + r * st < lo ? 0 : (v + r * st > hi ? hi : v + r * st); }   // unter der Grenze: ohne Pace
            else { v = Math.round((v + r * st).toFloat() / st).toNumber() * st; if (v < lo) { v = lo; } if (v > hi) { v = hi; } }
            f["v"] = v;
        }
        Tr.vib(10);
        WatchUi.requestUpdate();
    }
    function naechstes(r) {
        var n = Lauf.sichtbar(alle).size();
        if (n < 1) { return; }
        nr = (nr + r + n) % n;
        Tr.vib(20);
        WatchUi.requestUpdate();
    }
    function letztes() { return nr >= Lauf.sichtbar(alle).size() - 1; }
    function start() { Lauf.starten(rad, art, Lauf.werte(alle), null, true); }
    // START auf Tasten-Uhren: nächster Wert, beim letzten starten
    function weiterOderStart() { if (letztes()) { start(); } else { naechstes(1); } }

    function onUpdate(dc) {
        R.setzen(dc);
        R.grund(dc, false);
        var l = Lauf.sichtbar(alle), f = feld(), t = f["f"];
        R.bogen(dc, 88, -120, 120, 2.2, R.BOGEN_GRUND);
        var lo = zahl(f, "lo", 0), hi = zahl(f, "hi", 0);
        if (!"wahl".equals(t) && hi > lo) {
            var a = (zahl(f, "v", 0) - lo).toFloat() / (hi - lo); if (a < 0) { a = 0.0; } if (a > 1) { a = 1.0; }
            if (a > 0.002) { R.bogen(dc, 88, -120, -120 + 240 * a, 2.6, R.WEISS); }
        }
        R.marke(dc, 22);
        var fn = R.schrift(9, false);
        R.text(dc, 96, 37, fn, R.kuerzen(dc, art["n"] == null ? "" : art["n"], fn, 108), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
        Tr.linse(dc, 82, true);
        var name = f["l"] == null ? "" : f["l"].toString().toUpper();
        R.text(dc, 96, 66, R.fk, R.kuerzen(dc, name, R.fk, 62), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        var a2 = anzeige(f), fw = a2[2] ? Lauf.zahlSchrift(a2[0], a2[0].length() > 5 ? 19 : 24) : R.schrift(14, false);
        R.text(dc, 96, 85, fw, a2[0], R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
        if (!"".equals(a2[1])) { R.text(dc, 96, 103, R.fk, a2[1], R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER); }
        if (!gTasten) {
            for (var s = 0; s < 2; s++) {
                var x = s == 0 ? 30 : 162;
                if (R.glas) { R.glasPunkt(dc, x, 82, 15, 0x2B, 0xFFFFFF); } else { R.kreis(dc, x, 82, 15, R.PILLE_MITTE); }
                S.zeichne(dc, s == 0 ? :minus : :plus, x, 82, 14, R.WEISS);
            }
        }
        if (l.size() > 1) {
            var n = l[(nr + 1) % l.size()], na = anzeige(n);
            R.text(dc, 96, gTasten ? 128 : 126, R.fk, (nr + 1) + " / " + l.size(), R.BLASS, Graphics.TEXT_JUSTIFY_CENTER);
            var fz = R.schrift(7, false), z = (n["l"] == null ? "" : n["l"]) + " · " + na[0] + ("".equals(na[1]) ? "" : " " + na[1]);
            R.text(dc, 96, gTasten ? 140 : 137, fz, R.kuerzen(dc, z, fz, 120), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        }
        if (gTasten) {
            Tasten.marken(dc, [[:start, letztes() ? :play : :weiter, true], [:back, :x, false], [:up, :plus, false], [:down, :minus, false]]);
        } else {
            Tr.knopfKlein(dc, Tr.KL_X, :x);
            Tr.knopfGross(dc, R.ORANGE, R.WEISS, :play);
            if (l.size() > 1) { Tr.knopfKlein(dc, Tr.KR_X, :weiter); }
        }
        Hinweis.zeichne(dc);
    }

    function tippen(px, py) {
        var x = Tr.rasterX(px), y = Tr.rasterY(py);
        if (Tr.abstand(x, y, 30, 82) < 21) { aendern(-1); return; }
        if (Tr.abstand(x, y, 162, 82) < 21) { aendern(1); return; }
        if (Tr.abstand(x, y, 96, 82) < 41) { if ("wahl".equals(feld()["f"])) { aendern(1); } else { naechstes(1); } return; }
        var k = Tr.knopfBei(px, py);
        if (k == 1) { WatchUi.popView(WatchUi.SLIDE_RIGHT); }
        else if (k == 2) { start(); }
        else if (k == 3) { naechstes(1); }
    }
}

class EinstellDelegate extends WatchUi.BehaviorDelegate {
    hidden var v;
    function initialize(view) { BehaviorDelegate.initialize(); v = view; }
    function onSelect() { if (gTasten) { v.weiterOderStart(); } else { v.start(); } return true; }
    function onNextPage() { v.aendern(-1); return true; }
    function onPreviousPage() { v.aendern(1); return true; }
    function onBack() { WatchUi.popView(WatchUi.SLIDE_RIGHT); return true; }
    function onTap(e) { if (gTasten) { return true; } var p = e.getCoordinates(); v.tippen(p[0], p[1]); return true; }
    function onSwipe(e) {
        var d = e.getDirection();
        if (d == WatchUi.SWIPE_LEFT) { v.naechstes(1); return true; }
        if (d == WatchUi.SWIPE_RIGHT) { v.naechstes(-1); return true; }
        return false;
    }
}

// ---------- Abschluss nach Lauf/Fahrt (AbschlussBildschirm, Abschnitt 10) ----------
class AbschlussView extends WatchUi.View {
    hidden var rad, km, zeit, schnitt, einheit, pulsM, pulsMax, wartet, seit, uhr;

    function initialize(istRad, k, ms, sch, pm, pmax, w) {
        View.initialize();
        rad = istRad; km = k; schnitt = sch; pulsM = pm; pulsMax = pmax; wartet = w;
        einheit = rad ? "km/h" : "/km";
        var s = ms / 1000;
        zeit = s >= 3600 ? (s / 3600) + ":" + (s % 3600 / 60).format("%02d") + ":" + (s % 60).format("%02d") : Tr.mmss(s);
        seit = System.getTimer();
        uhr = new Timer.Timer();
        uhr.start(method(:takt), 60, true);
    }
    function takt() { if (System.getTimer() - seit > 1000) { uhr.stop(); } WatchUi.requestUpdate(); }
    function onHide() { uhr.stop(); }

    function onUpdate(dc) {
        R.setzen(dc);
        R.grund(dc, false);
        var ein = (System.getTimer() - seit) / 900.0; if (ein > 1) { ein = 1.0; }
        var weich = 1 - (1 - ein) * (1 - ein);
        R.bogen(dc, 88, -120, 120, 2.2, R.BOGEN_GRUND);
        if (weich > 0.01) { R.bogen(dc, 88, -120, -120 + 240 * weich, 2.8, R.ORANGE); }
        R.marke(dc, 22);
        var fk = R.schrift(9, false);
        R.text(dc, 96, 37, fk, rad ? T("Fahrt geschafft", "Ride done") : T("Lauf geschafft", "Run done"), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
        Tr.linse(dc, 82, false);
        R.text(dc, 96, 66, R.fk, "KM", R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        R.text(dc, 96, 85, Lauf.zahlSchrift(km, km.length() > 5 ? 19 : 24), km, R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
        R.text(dc, 96, 104, R.schrift(9, false), zeit, R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
        Tr.seiteMit(dc, true, schnitt, "Ø " + einheit, null);
        Tr.seiteMit(dc, false, pulsM > 0 ? pulsM.toString() : "–", T("Ø PULS", "AVG HR"), :herz);
        if (pulsMax > 0) { R.text(dc, gTasten ? 152 : 161, (gTasten ? 76 : 82) + 23, R.schrift(5.2, false), "MAX " + pulsMax, R.BLASS, Graphics.TEXT_JUSTIFY_CENTER); }
        var f = R.schrift(6.6, false);
        R.text(dc, 96, 130, f, wartet ? T("Kommt aufs Handy,", "Goes to your phone") : T("Auf dem Handy", "On your phone"), wartet ? R.ORANGE : R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        R.text(dc, 96, 139.5, f, wartet ? T("sobald es da ist", "once it is near") : T("gespeichert ✓", "saved ✓"), wartet ? R.ORANGE : R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        if (gTasten) { Tasten.marken(dc, [[:start, :haken, true]]); } else { Tr.knopfGross(dc, R.WEISS, R.TINTE, :haken); }
        Hinweis.zeichne(dc);
    }
}

class AbschlussDelegate extends WatchUi.BehaviorDelegate {
    function initialize() { BehaviorDelegate.initialize(); }
    function onSelect() { WatchUi.popView(WatchUi.SLIDE_RIGHT); return true; }
    function onBack() { WatchUi.popView(WatchUi.SLIDE_RIGHT); return true; }
    function onTap(e) {
        if (gTasten) { return true; }
        var p = e.getCoordinates();
        if (Tr.knopfBei(p[0], p[1]) == 2) { WatchUi.popView(WatchUi.SLIDE_RIGHT); }
        return true;
    }
}
