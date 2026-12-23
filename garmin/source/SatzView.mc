// Satz für Satz wie SatzBildschirm und Sitzung (Wear), docs/GARMIN-PLAN.md Abschnitt 7, Tasten nach Abschnitt 12:
// START = Satz eintragen (in der Pause: anhalten/weiter), BACK = X, DOWN = nächste Übung bzw. Pause beenden, UP = ändern bzw. letzten Satz korrigieren.
// Beim Ändern: UP +, DOWN −, START nächstes Feld bzw. fertig, BACK zurück. Touch: Knöpfe und Linse wie Wear, waagerecht wischen = Übung wechseln.
import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.System;
import Toybox.Time;
import Toybox.Time.Gregorian;
import Toybox.WatchUi;

class SatzView extends WatchUi.View {
    hidden var w, ue = [], i = 0, mod = 0, satz = 1, wdh = 10, kg = 0.0;
    hidden var pauseLaeuft = false, angehalten = false, ende = false, gesendet = false, rest = 0.0, restD = 90.0;
    hidden var letzt = 0, wechsel = 0, piep = 0, selbst = false;
    hidden var schwerBis = 0, schwerKg = 0.0;
    hidden var lUe = -1, lSatz = 0, lWdh = 0, lKg = 0.0, lAt = 0l, korr = false, vorWdh = 0, vorUe = 0, vorKg = 0.0;
    hidden var tippSpaeter = -1, leicht = false;
    // Sitzung: Kennung fürs Handy und Sätze je Übung; bleibt 4 Stunden nach dem letzten Satz offen
    hidden var sid = "", saetze = {}, letzteMs = 0l, geoeffnet = 0l;
    hidden var takt;

    function initialize(workout) {
        View.initialize();
        w = workout;
        ue = w["uebungen"] instanceof Array ? w["uebungen"] : [];
        leicht = w["leicht"] instanceof Array && w["leicht"].indexOf(heuteTag()) >= 0;
        geoeffnet = Tr.jetztMs();
        sitzungLaden();
        for (var k = 0; k < ue.size(); k++) { if (!fertig(k)) { i = k; break; } }   // nach einer Unterbrechung dort weiter
        if (ue.size() > 0) { laden(); }
        letzt = System.getTimer(); wechsel = letzt;
        takt = new Takt();
        Tr.vib(60);
        if (gesamt() > 0) { Hinweis.zeige(T("Weiter bei Satz ", "Continue at set ") + satz); }
        else if (leicht) { Hinweis.zeige(T("Leichtwoche: weniger Sätze", "Easy week: fewer sets")); }
    }

    function onShow() { takt.an(250); Tr.pulsStart(); }
    function onHide() { takt.aus(); Tr.pulsStopp(); }

    hidden function heuteTag() {
        var d = Gregorian.info(Time.now(), Time.FORMAT_SHORT);
        return d.year.format("%04d") + "-" + d.month.format("%02d") + "-" + d.day.format("%02d");
    }

    // ---------- Sitzung ----------
    hidden function sitzungLaden() {
        var o = Application.Storage.getValue("sitzung");
        var id = w["id"] == null ? "" : w["id"];
        if (o instanceof Dictionary && id.equals(o["workout"]) && o["letzte"] != null && geoeffnet - o["letzte"] < 4 * 3600000l) {
            sid = o["sid"]; letzteMs = o["letzte"]; saetze = o["saetze"] instanceof Dictionary ? o["saetze"] : {};
        } else {
            sid = "u" + geoeffnet; saetze = {}; letzteMs = 0l;
        }
    }
    hidden function sitzungSichern() {
        try { Application.Storage.setValue("sitzung", {"workout" => w["id"], "sid" => sid, "letzte" => letzteMs, "saetze" => saetze}); } catch (e) { }
    }
    hidden function sitzungEnde() { try { Application.Storage.deleteValue("sitzung"); } catch (e) { } }
    hidden function n(id) { var x = saetze[id]; return x == null ? 0 : x; }
    hidden function gesamt() { var k = saetze.keys(), s = 0; for (var j = 0; j < k.size(); j++) { s += saetze[k[j]]; } return s; }

    // ---------- Übungen ----------
    hidden function u() { return ue[i]; }
    hidden function zahl(x, d) { return x == null ? d : x; }
    hidden function ziel(x) { var l = zahl(x["saetzeLeicht"], 0); return l > 0 && leicht ? l : zahl(x["saetze"], 3); }
    hidden function mitKg(x) { return zahl(x["mitKg"], 0) == 1; }
    hidden function zeit(x) { return zahl(x["zeit"], 0) == 1; }
    hidden function einheit(x) { return zeit(x) ? "s" : T("Wdh.", "reps"); }
    hidden function fertig(k) { var x = ue[k]; return n(x["id"]) >= ziel(x); }
    hidden function allesFertig() { for (var k = 0; k < ue.size(); k++) { if (!fertig(k)) { return false; } } return true; }
    hidden function naechsteOffene() {
        for (var k = 1; k <= ue.size(); k++) { var j = (i + k) % ue.size(); if (!fertig(j)) { return j; } }
        return i;
    }
    hidden function laden() { var x = u(); satz = n(x["id"]) + 1; wdh = zahl(x["wdh"], 10); kg = zahl(x["kg"], 0).toFloat(); mod = 0; schwerBis = 0; }
    hidden function merken() { var x = u(); x["wdh"] = wdh; x["kg"] = kg; }
    hidden function zu(j) { merken(); i = j; laden(); wechsel = System.getTimer(); Tr.vib(20); }
    hidden function wechsle(r) { if (ue.size() < 2) { return; } zu((i + r + ue.size()) % ue.size()); }
    hidden function werte(x, wd, k) { return mitKg(x) && k > 0 ? wd + (zeit(x) ? " s" : "") + " × " + Tr.kg(k) + " kg" : wd + " " + einheit(x); }

    // Vorschlag vor Satz 1 (Test 20, L): erst annehmen oder ablehnen; UP = später, DOWN = nächste Übung
    hidden function tippOffen() { var x = u(); return x["tippKg"] != null && tippSpaeter != i && !pauseLaeuft && !korr && !ende && mod == 0 && n(x["id"]) == 0; }
    hidden function tippAntworten(ja) {
        var x = u(), tk = x["tippKg"].toFloat(), at = Tr.jetztMs();
        x["tippKg"] = null; x["tipp"] = 0;
        if (w["id"] != null && !"".equals(w["id"])) {
            Tr.eintrag("tipp-" + at, {"art" => "tipp", "workout" => w["id"], "uebung" => x["id"], "kg" => tk, "ja" => ja ? 1 : 0, "at" => at, "id" => "tipp" + at});
        }
        if (ja) { x["kg"] = tk; kg = tk; x["wdh"] = zahl(x["tippWdh"], wdh); wdh = x["wdh"]; x["saetze"] = zahl(x["tippSaetze"], x["saetze"]); }
        Tr.vib(60);
        wechsel = System.getTimer();
        Hinweis.zeige(ja ? Tr.kg(tk) + T(" kg übernommen ✓", " kg applied ✓") : T("Es bleibt bei ", "Staying at ") + Tr.kg(zahl(x["kg"], 0).toFloat()) + " kg");
    }

    // ---------- Ändern ----------
    hidden function aendern(r) {
        var x = u();
        if (mod == 1) {
            var st = zahl(x["schritt"], 2.5).toFloat();
            kg = Math.round((kg + st * r) * 100) / 100.0;
            if (kg < 0) { kg = 0.0; } if (kg > 500) { kg = 500.0; }
            schwerBis = 0;
        } else if (mod == 2) {
            var z = zeit(x);
            wdh += (z ? 5 : 1) * r;
            if (wdh < (z ? 5 : 1)) { wdh = z ? 5 : 1; } if (wdh > (z ? 600 : 100)) { wdh = z ? 600 : 100; }
        }
        Tr.vib(10);
    }
    hidden function modWeiter() { mod = mitKg(u()) ? (mod + 1) % 3 : (mod == 0 ? 2 : 0); if (korr && mod == 0) { mod = mitKg(u()) ? 1 : 2; } }
    hidden function letztesFeld() { return mod == 2; }

    // ---------- Sätze ----------
    // Deutlich mehr als das Arbeitsgewicht (über 30 % und über 5 kg) braucht einen zweiten Haken
    hidden function zuSchwer(x, ref) {
        if (!mitKg(x) || ref <= 0 || x["id"].find("assisted-") == 0 || kg <= ref * 1.3 || kg - ref <= 5) { return false; }
        var j = System.getTimer();
        if (j < schwerBis && schwerKg == kg) { return false; }
        schwerBis = j + 5000; schwerKg = kg;
        Hinweis.zeigeLang(T("Wirklich ", "Really ") + Tr.kg(kg) + T(" kg? Nochmal ✓", " kg? ✓ again"), 3000);
        Tr.vib(120);
        return true;
    }
    hidden function satzSenden(x, s, wd, k, at) {
        if (w["id"] == null || "".equals(w["id"])) { return; }
        var o = {"workout" => w["id"], "uebung" => x["id"], "name" => x["name"], "satz" => s, "wdh" => wd, "kg" => Math.round(k * 100) / 100.0, "at" => at, "sid" => sid};
        if (zeit(x)) { o["zeit"] = 1; }
        Tr.eintrag("satz-" + at, o);
    }
    hidden function eintragen() {
        var x = u();
        if (zuSchwer(x, zahl(x["kg"], 0).toFloat())) { return; }
        x["zuletzt"] = werte(x, wdh, kg);
        merken();
        lUe = i; lSatz = satz; lWdh = wdh; lKg = kg; lAt = Tr.jetztMs();
        saetze[x["id"]] = n(x["id"]) + 1; letzteMs = lAt; sitzungSichern();
        Tr.vib(80);
        satzSenden(x, lSatz, lWdh, lKg, lAt);
        Hinweis.zeige(T("Satz ", "Set ") + lSatz + T(" eingetragen ✓", " logged ✓"));
        satz++;
        mod = 0; angehalten = false; schwerBis = 0;
        wechsel = System.getTimer();
        if (allesFertig()) { pauseLaeuft = false; ende = true; return; }   // letzter Satz: gleich der Abschluss
        if (zahl(x["pause"], 90) <= 0) {   // Test 30, 6: Pause 0 = gleich weiter
            pauseLaeuft = false;
            if (fertig(i) && naechsteOffene() != i) { zu(naechsteOffene()); }
            return;
        }
        pauseLaeuft = true; restD = zahl(x["pause"], 90).toFloat(); rest = restD;
    }
    hidden function korrigieren() {
        if (lUe < 0) { return; }
        korr = true; vorUe = i; vorWdh = wdh; vorKg = kg;
        i = lUe; wdh = lWdh; kg = lKg;
        mod = mitKg(u()) ? 1 : 2;
        schwerBis = 0;
        Tr.vib(20);
    }
    hidden function korrEnde(speichern) {
        var x = u();
        if (speichern) {
            if (zuSchwer(x, lKg)) { return; }
            lWdh = wdh; lKg = kg;
            x["wdh"] = wdh; x["kg"] = kg; x["zuletzt"] = werte(x, wdh, kg);
            satzSenden(x, lSatz, lWdh, lKg, lAt);   // gleiches at = Korrektur
            Hinweis.zeige(T("Satz ", "Set ") + lSatz + T(" geändert ✓", " changed ✓"));
            Tr.vib(80);
        }
        korr = false; mod = 0;
        i = vorUe;
        if (speichern && vorUe == lUe) { wdh = lWdh; kg = lKg; } else { wdh = vorWdh; kg = vorKg; }
        satz = n(u()["id"]) + 1;
        if (!ende && !pauseLaeuft) { satzLos(); }
    }
    hidden function pauseVorbei() {
        if (ende) { pauseLaeuft = false; return; }
        if (korr) { pauseLaeuft = false; Tr.vib(300); return; }
        satzLos();
    }
    hidden function satzLos() {
        pauseLaeuft = false; angehalten = false; mod = 0;
        if (fertig(i) && naechsteOffene() != i) { zu(naechsteOffene()); }
        wechsel = System.getTimer();
        Tr.vib(300);
        if (selbst) { Tr.tonStopp(); } else { Tr.tonWechsel("work"); }
        Hinweis.zeige(T("Los, Satz ", "Go, set ") + satz + "!");
    }
    hidden function fertigMelden() {
        if (gesendet) { schliessen(); return; }
        gesendet = true; pauseLaeuft = false;
        if (w["id"] != null && !"".equals(w["id"])) { Tr.eintrag("fertig-" + sid, {"art" => "fertig", "workout" => w["id"], "sid" => sid, "at" => Tr.jetztMs()}); }
        sitzungEnde();
        Tr.vib(200);
    }
    hidden function verwerfen() {
        if (w["id"] != null && !"".equals(w["id"])) { Tr.eintrag("verwerfen-" + sid, {"art" => "verwerfen", "workout" => w["id"], "sid" => sid, "at" => Tr.jetztMs()}); }
        sitzungEnde();
        Tr.vib(250);
        Hinweis.zeige(T("Nicht gespeichert", "Not saved"));
        schliessen();
    }
    hidden function schliessen() { takt.aus(); Tr.pulsStopp(); WatchUi.popView(WatchUi.SLIDE_RIGHT); }
    hidden function dauer() {
        var ab = geoeffnet;
        if (sid.length() > 1) { var z = sid.substring(1, sid.length()).toLong(); if (z != null) { ab = z; } }
        var bis = letzteMs > ab ? letzteMs : ab, min = ((bis - ab) / 60000.0 + 0.5).toNumber();
        return (min < 1 ? 1 : min) + " min";
    }

    // ---------- Bedienung (k: 1 X, 2 Mitte, 3 rechts; wie Wear) ----------
    function knopf(k) {
        if (ue.size() == 0) { if (k == 1 || k == 2) { schliessen(); } return; }
        if (korr) { if (k == 1) { korrEnde(false); } else if (k == 2) { korrEnde(true); } else if (k == 3) { modWeiter(); } }
        else if (ende) {
            if (k == 2) { fertigMelden(); }
            else if (k == 3 && !gesendet) { ende = false; wechsel = System.getTimer(); if (!pauseLaeuft && fertig(i) && naechsteOffene() != i) { zu(naechsteOffene()); } }
            else if (k == 1 && gesendet) { schliessen(); }
            else if (k == 1 && Tr.xZweimal(T("Nochmal = nicht speichern", "Again = don’t save"))) { verwerfen(); }
        } else if (k < 3 && tippOffen()) { tippAntworten(k == 2); }
        else if (k == 2) {
            if (!pauseLaeuft) { eintragen(); }
            else { angehalten = !angehalten; Tr.tonStopp(); Hinweis.zeige(angehalten ? T("Pause angehalten", "Rest paused") : T("Weiter", "Resumed")); }
        } else if (k == 1) {
            Tr.tonStopp();
            if (gesamt() > 0) { ende = true; mod = 0; Tr.vib(20); }   // schon Sätze drin: speichern, weiter oder ohne Speichern raus
            else if (Tr.xZweimal(null)) { Tr.vib(200); Hinweis.zeige(T("Abgebrochen", "Cancelled")); schliessen(); }
        } else if (k == 3) {
            if (pauseLaeuft) { Hinweis.zeige(T("Pause beendet", "Rest ended")); selbst = true; satzLos(); selbst = false; }
            else { wechsle(1); Hinweis.zeige(T("Nächste Übung", "Next exercise")); }
        }
        WatchUi.requestUpdate();
    }

    // Tasten-Uhren: START, BACK, DOWN, UP
    function taste(t) {
        if (ue.size() == 0) { knopf(t == :up || t == :down ? 0 : (t == :start ? 2 : 1)); return; }
        var aendert = mod > 0 && (!pauseLaeuft || korr) && !(ende && !korr);
        if (aendert) {
            if (t == :up) { aendern(1); }
            else if (t == :down) { aendern(-1); }
            else if (t == :start) { if (korr) { if (letztesFeld()) { korrEnde(true); } else { modWeiter(); } } else { modWeiter(); } }
            else if (t == :back) { if (korr) { korrEnde(false); } else { mod = 0; } }
            WatchUi.requestUpdate();
            return;
        }
        if (t == :start) { knopf(2); }
        else if (t == :back) { knopf(1); }
        else if (t == :down) { if (tippOffen()) { tippSpaeter = i; wechsle(1); } else { knopf(3); } }
        else if (t == :up) {
            if (tippOffen()) { tippSpaeter = i; Tr.vib(20); }
            else if ((pauseLaeuft || ende) && !gesendet) { korrigieren(); }
            else if (!pauseLaeuft && !ende) { modWeiter(); }
        }
        WatchUi.requestUpdate();
    }

    // Touch: Linse antippen = ändern / korrigieren / später, − und + daneben
    function tippen(px, py) {
        if (ue.size() == 0) { return; }
        var x = Tr.rasterX(px), y = Tr.rasterY(py), linse = Tr.abstand(x, y, 96, 82) < 40;
        if (ende && !korr) { if (linse && !gesendet && lUe >= 0) { korrigieren(); } else { var k0 = Tr.knopfBei(px, py); if (k0 > 0) { knopf(k0); } } WatchUi.requestUpdate(); return; }
        if (mod > 0 && (!pauseLaeuft || korr)) {
            if (Tr.abstand(x, y, 62, 82) < 11) { aendern(-1); WatchUi.requestUpdate(); return; }
            if (Tr.abstand(x, y, 130, 82) < 11) { aendern(1); WatchUi.requestUpdate(); return; }
        }
        if (linse && tippOffen()) { tippSpaeter = i; Tr.vib(20); }
        else if (linse) { if (pauseLaeuft && !korr) { korrigieren(); } else { modWeiter(); } }
        else { var k = Tr.knopfBei(px, py); if (k > 0) { knopf(k); } }
        WatchUi.requestUpdate();
    }
    function wischen(r) { if (!pauseLaeuft && !ende && !korr) { wechsle(r); WatchUi.requestUpdate(); } }

    // Touch-Zurück: erst der Abschluss; nochmal zurück verlässt das Training (bleibt offen)
    function zurueck() {
        if (korr) { korrEnde(false); WatchUi.requestUpdate(); return; }
        if (gesendet || gesamt() == 0) { schliessen(); return; }
        if (!ende) { ende = true; Tr.vib(20); WatchUi.requestUpdate(); return; }
        Hinweis.zeige(T("Offen: auf dem Handy weiter", "Open: continue on phone"));
        schliessen();
    }

    // ---------- Zeichnen ----------
    function onUpdate(dc) {
        var j = System.getTimer();
        R.setzen(dc);
        R.grund(dc, false);
        if (ue.size() == 0) { R.text(dc, 96, 96, R.schrift(9, false), T("Keine Übungen", "No exercises"), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER); return; }
        if (pauseLaeuft && !angehalten) {
            rest -= (j - letzt) / 1000.0;
            var geplant = !ende && !korr && Tr.tonPlanen(rest, "work");
            var ganz = Math.ceil(rest).toNumber();
            if (ganz <= 3 && ganz >= 1 && ganz != piep) { piep = ganz; if (!ende && !geplant) { Tr.ton("tick"); } } else if (ganz > 3) { piep = 0; }
            if (rest <= 0) { pauseVorbei(); }
        }
        letzt = j;
        if (ende && !korr) { zeichneEnde(dc); Hinweis.zeichne(dc); return; }

        var x = u(), pauseSicht = pauseLaeuft && !korr, soll = ziel(x), tippSicht = tippOffen();
        if (pauseSicht) { Tr.aussenBogen(dc, rest / restD, 1, R.pauseTon()); } else { Tr.stueckBogen(dc, soll, korr ? lSatz : satz); }

        // in der Pause nach dem letzten Satz schon die nächste Übung
        var zeigeI = pauseSicht && fertig(i) && naechsteOffene() != i ? naechsteOffene() : i, zeig = ue[zeigeI];
        Tr.kopf(dc, zeig["name"]);
        var aendert = (mod > 0 || korr) && !pauseSicht;
        Tr.linse(dc, 82, aendert || tippSicht);

        if (tippSicht) {
            R.text(dc, 96, 64, R.fk, T("VORSCHLAG", "SUGGESTION"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            var tk = Tr.kg(x["tippKg"].toFloat()) + " kg?", tf = R.schrift(17, false);
            R.text(dc, 96, 86, tf, R.kuerzen(dc, tk, tf, 70), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 104, R.fk, T("bisher ", "now ") + Tr.kg(zahl(x["kg"], 0).toFloat()) + " kg", R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        } else if (aendert) {
            var feldTxt = mod == 1 ? T("GEWICHT", "WEIGHT") : zeit(x) ? T("SEKUNDEN", "SECONDS") : T("WDH.", "REPS");
            R.text(dc, 96, 64, R.fk, feldTxt, R.ORANGE, Graphics.TEXT_JUSTIFY_CENTER);
            var wert = mod == 1 ? Tr.kg(kg) : wdh.toString(), vf = R.schrift(22, true);
            R.text(dc, 96, 85, vf, wert, R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            var info = mod == 1 ? "kg · " + wdh + " " + einheit(x) : einheit(x) + (mitKg(x) && kg > 0 ? " · " + Tr.kg(kg) + " kg" : "");   // Test 22, G: ohne Gewicht nur die Wiederholungen
            R.text(dc, 96, 105, R.fk, info, R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            if (!gTasten) {
                R.kreis(dc, 62, 82, 7, R.PILLE_MITTE); R.kreis(dc, 130, 82, 7, R.PILLE_MITTE);
                S.zeichne(dc, :minus, 62, 82, 9, R.WEISS); S.zeichne(dc, :plus, 130, 82, 9, R.WEISS);
            }
        } else if (!pauseSicht) {
            Fig.zeichne(dc, zeig["fig"], 96, 63, 30, 1.0, true);
            var vf2 = R.schrift(14, false);
            R.text(dc, 96, Fig.hat(zeig["fig"]) ? 96 : 84, vf2, R.kuerzen(dc, werte(x, wdh, kg), vf2, 74), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            if (!Fig.hat(zeig["fig"])) { R.text(dc, 96, 66, R.fk, T("SATZ ", "SET ") + satz, R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER); }
        } else {
            Fig.zeichne(dc, zeig["fig"], 96, 61, 24, 0.45, false);
            R.text(dc, 96, 79, R.fk, T("SATZPAUSE", "REST"), R.pauseText(), Graphics.TEXT_JUSTIFY_CENTER);
            var blink = angehalten ? 0.35 + 0.65 * (0.5 + 0.5 * Math.cos(j / 1600.0 * 2 * Math.PI)) : 1.0;
            R.text(dc, 96, 96.5, R.schrift(19, true), Tr.mmss(Math.ceil(rest).toNumber()), R.matt(R.WEISS, blink), Graphics.TEXT_JUSTIFY_CENTER);
            if (lUe >= 0) { R.text(dc, 96, 114.5, R.fk, gTasten ? T("UP = ÄNDERN", "UP = EDIT") : T("TIPPEN = ÄNDERN", "TAP = EDIT"), R.BLASS, Graphics.TEXT_JUSTIFY_CENTER); }
        }

        // Seiten
        var gez = korr ? lSatz : (satz < (soll > n(x["id"]) ? soll : n(x["id"])) ? satz : (soll > n(x["id"]) ? soll : n(x["id"])));
        Tr.seiteMit(dc, true, gez + "/" + soll, T("SATZ", "SET"), :hantel);
        var p = Tr.pulsJetzt();
        Tr.seiteMit(dc, false, p > 0 ? p.toString() : "--", Tr.pulsText(), :herz);

        var f = [];
        for (var k = 0; k < ue.size(); k++) { f.add(fertig(k)); }
        Tr.punkte(dc, ue.size(), zeigeI, f);

        // unten
        if (korr) { Tr.unten(dc, T("SATZ ", "SET ") + lSatz + T(" KORRIGIEREN", " · EDIT"), T("bisher ", "was ") + werte(x, lWdh, lKg), true); }
        else if (tippSicht) { Tr.unten(dc, null, gTasten ? T("✓ ja · X bleibt so · UP später", "✓ yes · X keep · UP later") : T("✓ ja · X bleibt so", "✓ yes · X keep"), false); }
        else if (!pauseSicht) {
            var tp = zahl(x["tipp"], 0) == 1 && x["tippKg"] == null && n(x["id"]) == 0;
            var zl = x["zuletzt"];
            Tr.unten(dc, tp ? T("VORSCHLAG AUF DEM HANDY", "TIP ON YOUR PHONE") : T("ZULETZT", "LAST TIME"), zl == null || "".equals(zl) ? "–" : zl, tp);
        }

        // Bedienung
        if (gTasten) {
            if (korr) { Tasten.marken(dc, [[:start, letztesFeld() ? :haken : :weiter, true], [:back, :x, false], [:up, :plus, false], [:down, :minus, false]]); }
            else if (aendert) { Tasten.marken(dc, [[:start, letztesFeld() ? :haken : :weiter, true], [:back, :zurueck, false], [:up, :plus, false], [:down, :minus, false]]); }
            else if (tippSicht) { Tasten.marken(dc, [[:start, :haken, true], [:back, :x, false], [:up, :uhr, false], [:down, :weiter, false]]); }
            else if (pauseSicht) { Tasten.marken(dc, [[:start, angehalten ? :play : :pause, true], [:back, :x, false], [:up, :stift, false], [:down, :weiter, false]]); }
            else { Tasten.marken(dc, [[:start, :haken, true], [:back, :x, false], [:up, :stift, false], [:down, :weiter, false]]); }
            Tr.xRing(dc, Tr.xAnteil());
        } else {
            Tr.knopfKlein(dc, Tr.KL_X, :x);
            Tr.xRing(dc, Tr.xAnteil());
            if (korr || tippSicht) { Tr.knopfGross(dc, R.ORANGE, R.WEISS, :haken); }
            else if (pauseSicht) { Tr.knopfGross(dc, angehalten ? R.ORANGE : R.WEISS, angehalten ? R.WEISS : R.TINTE, angehalten ? :play : :pause); }
            else { Tr.knopfGross(dc, R.WEISS, R.TINTE, :haken); }
            Tr.knopfKlein(dc, Tr.KR_X, :weiter);
        }
        Hinweis.zeichne(dc);
    }

    // Abschluss: Bogen = erledigt/geplant, Linse orange „TRAINING FERTIG?“, danach „GESPEICHERT“
    hidden function zeichneEnde(dc) {
        var ist = 0, soll = 0;
        for (var k = 0; k < ue.size(); k++) { var x = ue[k], z = ziel(x), m = n(x["id"]); soll += z; ist += m < z ? m : z; }
        var alles = ist >= soll;
        R.bogen(dc, 88, -120, 120, 2.2, R.BOGEN_GRUND);
        if (soll > 0 && ist > 0) { R.bogen(dc, 88, -120, -120 + 240.0 * ist / soll, 2.8, alles ? R.WEISS : R.ORANGE); }
        Tr.kopf(dc, w["name"]);
        Tr.linse(dc, 82, !gesendet);
        if (gesendet) {
            R.text(dc, 96, 66, R.fk, w["id"] == null || "".equals(w["id"]) ? T("FERTIG", "DONE") : T("GESPEICHERT", "SAVED"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 85, R.schrift(15, false), ist + (ist == 1 ? T(" Satz", " set") : T(" Sätze", " sets")), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 103, R.fk, dauer(), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            Tr.unten(dc, w["id"] == null || "".equals(w["id"]) ? T("NUR BEISPIELDATEN", "SAMPLE DATA ONLY") : T("DAS HANDY ÜBERNIMMT ES", "YOUR PHONE TAKES OVER"), null, false);
            if (gTasten) { Tasten.marken(dc, [[:start, :haken, true]]); } else { Tr.knopfGross(dc, R.WEISS, R.TINTE, :haken); }
        } else {
            R.text(dc, 96, 64, R.fk, alles ? T("TRAINING FERTIG?", "WORKOUT DONE?") : T("SCHON FERTIG?", "DONE ALREADY?"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 86, R.schrift(21, true), ist + "/" + soll, R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 104, R.fk, T("Sätze", "sets"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            Tr.unten(dc, T("HAKEN = SPEICHERN", "CHECK = SAVE"), T("X = ohne Speichern", "X = don’t save"), false);
            if (gTasten) {
                Tasten.marken(dc, lUe >= 0 ? [[:start, :haken, true], [:back, :x, false], [:down, :weiter, false], [:up, :stift, false]]
                                          : [[:start, :haken, true], [:back, :x, false], [:down, :weiter, false]]);
                Tr.xRing(dc, Tr.xAnteil());
            } else {
                Tr.knopfKlein(dc, Tr.KL_X, :x);
                Tr.xRing(dc, Tr.xAnteil());
                Tr.knopfGross(dc, R.ORANGE, R.WEISS, :haken);
                Tr.knopfKlein(dc, Tr.KR_X, :weiter);
            }
        }
    }
}

class SatzDelegate extends WatchUi.BehaviorDelegate {
    hidden var v;
    function initialize(view) { BehaviorDelegate.initialize(); v = view; }
    function onSelect() { if (gTasten) { v.taste(:start); } else { v.knopf(2); } return true; }
    function onBack() { if (gTasten) { v.taste(:back); } else { v.zurueck(); } return true; }
    function onNextPage() { if (gTasten) { v.taste(:down); } return true; }
    function onPreviousPage() { if (gTasten) { v.taste(:up); } return true; }
    function onTap(e) { if (!gTasten) { var p = e.getCoordinates(); v.tippen(p[0], p[1]); } return true; }
    function onSwipe(e) {
        if (gTasten) { return true; }
        var d = e.getDirection();
        if (d == WatchUi.SWIPE_LEFT) { v.wischen(1); } else if (d == WatchUi.SWIPE_RIGHT) { v.wischen(-1); }
        return true;
    }
}
