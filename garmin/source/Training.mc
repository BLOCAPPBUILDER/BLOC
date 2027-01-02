// Gemeinsames für Timer und Satz für Satz (Wear: Bildschirm, Zeichner, BlocUhrActivity): Vibration, Töne, Puls,
// Zeichenbausteine des Trainings, Laden eines Workouts vom Handy und die Warteschlange der Einträge fürs Handy.
// docs/GARMIN-PLAN.md Abschnitte 3, 4, 6, 7, 11 und 12 (Tasten-Layout).
import Toybox.Application;
import Toybox.Attention;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.Sensor;
import Toybox.System;
import Toybox.Time;
import Toybox.Timer;
import Toybox.WatchUi;

module Tr {
    // ---------- Vibration und Töne ----------
    function vib(ms) {
        var st = gEinst["vib"];
        if (st == 0 || !(Attention has :vibrate)) { return; }
        try { Attention.vibrate([new Attention.VibeProfile(st == 2 ? 100 : 70, st == 2 ? (ms * 3 / 2) : ms)]); } catch (e) { }
    }

    // Muster wie Wear (an, aus, an …): Puls zu hoch 220-120-220-120-220, zu langsam 120-100-120, Phase 300-120-150
    function vibMuster(l) {
        var st = gEinst["vib"];
        if (st == 0 || !(Attention has :vibrate)) { return; }
        var p = [];
        for (var i = 0; i < l.size(); i++) { p.add(new Attention.VibeProfile(i % 2 == 1 ? 0 : (st == 2 ? 100 : 70), st == 2 && i % 2 == 0 ? l[i] * 3 / 2 : l[i])); }
        try { Attention.vibrate(p); } catch (e) { }
    }
    // Ansage: die Garmin kann nicht sprechen – mit „Smartphone“ spricht das Handy (BlocGarminPlugin, Sprecher), sonst nur ein Ton
    function sag(text) {
        if ("handy".equals(gEinst["ton"]) && amHandy() && text != null && !"".equals(text)) { Handy.senden({"art" => "sag", "text" => text}); return; }
        ton("work");
    }

    // Art: work, rest, prep, done, tick. „Smartphone“: das Handy spielt die App-Klänge (über Box/Kopfhörer), ohne Handy die Uhr.
    function ton(art) {
        var t = gEinst["ton"];
        if ("aus".equals(t)) { return; }
        if ("handy".equals(t) && amHandy()) { Handy.senden({"art" => "ton", "t" => art}); return; }
        uhrTon(art);
    }
    function uhrTon(art) {
        if (!(Attention has :playTone)) { return; }
        try {
            if (Attention has :ToneProfile) {
                var p = art.equals("work") ? [new Attention.ToneProfile(880, 140), new Attention.ToneProfile(1175, 260)]
                      : art.equals("done") ? [new Attention.ToneProfile(784, 160), new Attention.ToneProfile(988, 160), new Attention.ToneProfile(1319, 320)]
                      : art.equals("tick") ? [new Attention.ToneProfile(1000, 60)]
                      : [new Attention.ToneProfile(660, 160), new Attention.ToneProfile(523, 240)];
                Attention.playTone({:toneProfile => p});
            } else {
                Attention.playTone(art.equals("tick") ? Attention.TONE_KEY : art.equals("done") ? Attention.TONE_SUCCESS : Attention.TONE_LOUD_BEEP);
            }
        } catch (e) { }
    }

    // 5 s vor einem Wechsel: dem Handy 3-2-1 und den Ton des Wechsels ankündigen (relativ, die Garmin kennt keine Millisekunden der Uhrzeit)
    var geplant = false;
    function tonPlanen(rest, endArt) {
        if (geplant) { return true; }
        if (rest > 5.2 || rest <= 0.3 || !"handy".equals(gEinst["ton"]) || !amHandy()) { return false; }
        var s = "rel";
        for (var k = 3; k >= 1; k--) { if (rest > k + 0.15) { s += "|tick@" + ((rest - k) * 1000).toNumber(); } }
        s += "|" + endArt + "@" + (rest * 1000).toNumber();
        Handy.senden({"art" => "ton", "t" => s});
        geplant = true;
        return true;
    }
    // Töne übers Handy nur, wenn es verbunden ist und schon Daten geschickt hat (mit Beispieldaten, z. B. im Simulator, tönt die Uhr selbst)
    function amHandy() { return System.getDeviceSettings().phoneConnected && gIdx != null && gIdx["beispiel"] == null; }
    function tonStopp() { if (geplant) { geplant = false; Handy.senden({"art" => "ton", "t" => "stopp"}); } }
    function tonWechsel(art) { if (geplant) { geplant = false; } else { ton(art); } }

    // ---------- Puls ----------
    var puls = 0, pulsZeit = 0, pulsAn = 0;
    function pulsStart() {
        pulsAn = System.getTimer();
        try { Sensor.setEnabledSensors([Sensor.SENSOR_HEARTRATE]); Sensor.enableSensorEvents(new Lang.Method(Tr, :sensor)); } catch (e) { }
    }
    function pulsStopp() { try { Sensor.enableSensorEvents(null); Sensor.setEnabledSensors([]); } catch (e) { } }
    function sensor(info) {
        if (info != null && info.heartRate != null && info.heartRate > 0) { puls = info.heartRate; pulsZeit = System.getTimer(); }
    }
    function pulsJetzt() { return (puls > 0 && System.getTimer() - pulsZeit < 60000) ? puls : 0; }
    function zone(bpm) {
        var hf = gIdx != null && gIdx["hfmax"] instanceof Number && gIdx["hfmax"] > 0 ? gIdx["hfmax"] : 190;
        var p = bpm.toFloat() / hf;
        return p < 0.6 ? 1 : p < 0.7 ? 2 : p < 0.8 ? 3 : p < 0.9 ? 4 : 5;
    }
    function pulsText() {
        var b = pulsJetzt();
        if (b > 0) { return T("PULS Z", "HR Z") + zone(b); }
        return System.getTimer() - pulsAn > 20000 ? T("KEIN PULS", "NO HR") : T("PULS", "HR");
    }

    // ---------- Zeit und Zahlen ----------
    function jetztMs() { return Time.now().value().toLong() * 1000l + (System.getTimer() % 1000); }
    function mmss(s) { if (s < 0) { s = 0; } return (s / 60) + ":" + (s % 60).format("%02d"); }
    function kg(k) {
        var t = (k == Math.floor(k)) ? k.toNumber().toString() : ((k * 100).toNumber() % 10 == 0 ? k.format("%.1f") : k.format("%.2f"));
        return "en".equals(gIdx == null ? null : gIdx["lang"]) ? t : zeichenErsetzen(t, ".", ",");
    }
    function zeichenErsetzen(t, a, b) {
        var i = t.find(a);
        return i == null ? t : t.substring(0, i) + b + t.substring(i + 1, t.length());
    }

    // ---------- Zeichnen (Raster 192, wie Zeichner.java) ----------
    // Bogen außen −120° bis +120°, Anteil 0..1; deck = Deckkraft des Wertes (Arbeit 1, sonst 0,55)
    function aussenBogen(dc, anteil, deck, ton) {
        R.bogen(dc, 88, -120, 120, 2.2, R.BOGEN_GRUND);
        if (anteil > 1) { anteil = 1.0; } if (anteil < 0) { anteil = 0.0; }
        var a = -120 + 240 * anteil, f = deck >= 1 ? ton : R.matt(ton, deck);
        if (anteil > 0.002) {
            R.bogen(dc, 88, -120, a, 2.6, f);
            R.kreis(dc, R.kx(88, a), R.ky(88, a), 3.4, ton);
        }
    }
    // Bogen in Stücken (je Satz eines), Lücke 4°
    function stueckBogen(dc, n, jetzt) {
        R.bogen(dc, 88, -120, 120, 2.2, R.BOGEN_GRUND);
        if (n < 1) { n = 1; }
        var g = 4.0, b = (240 - g * (n - 1)) / n;
        for (var i = 0; i < n; i++) {
            var a0 = -120 + i * (b + g);
            R.bogen(dc, 88, a0, a0 + b, 2.8, i + 1 == jetzt ? R.ORANGE : i + 1 < jetzt ? R.WEISS : R.BOGEN_GRUND);
        }
    }

    // Linse (Glaskreis r 40); akt = orange (Ändern, Vorschlag, Abschluss)
    function linse(dc, cy, akt) {
        if (R.glas) {
            R.glasPunkt(dc, 96, cy, 40, akt ? 0x30 : 0x22, akt ? 0xFF6B47 : 0xFFFFFF);
        } else {
            R.kreis(dc, 96, cy, 40, akt ? (R.mip ? 0x550000 : 0x3A2A26) : R.KREIS);
        }
        R.ring(dc, 96, cy, 40, akt ? 1.6 : 1.2, akt ? R.ORANGE : (R.mip ? R.PILLE_MITTE : 0x7E868D));
    }

    // Kopf: Marke und Name (y 37)
    function kopf(dc, name) {
        R.marke(dc, 22);
        if (name != null && !"".equals(name)) {
            var f = R.schrift(9, false);
            R.text(dc, 96, 37, f, R.kuerzen(dc, name, f, 112), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
        }
    }

    // Seitenwerte: links und rechts der Linse (Tasten: x 43/150, y 95/106; Touch wie Wear: x 35/157, y 82/91)
    function seite(dc, links, wert, label) { seiteMit(dc, links, wert, label, null); }
    // sym: Symbol statt des Worts, wenn das Wort nicht passt (kleine Uhren: Garmins kleinste Schrift ist dort zu groß für „RUNDE“)
    function seiteMit(dc, links, wert, label, sym) { seiteGr(dc, links, wert, label, sym, 11); }
    // g: Größe der Zahl (Run/Bike größer); das Label bleibt gleich und rückt mit nach unten
    function seiteGr(dc, links, wert, label, sym, g) {
        var x = gTasten ? (links ? 40 : 152) : (links ? 31 : 161), y = gTasten ? 76 : 82, fl = R.fk, fw = R.schrift(g, false), d = g > 11 ? (g - 11) * 0.5 : 0;
        R.text(dc, x, y - d, fw, R.kuerzen(dc, wert, fw, 40), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
        if (sym != null && dc.getTextWidthInPixels(label, fl) > 40 * R.s) { S.zeichne(dc, sym, x, y + 14 + d, 11, R.NEBEN); }
        else { R.text(dc, x, y + 12 + d, fl, label, R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER); }
    }
    // Übungs-Kreise: Tasten unten mittig um 180° (6,2° Abstand), Touch rechts unten über dem Knopf (Wear)
    function punkte(dc, n, an, fertig) {
        if (n > 18) { n = 18; }
        for (var i = 0; i < n; i++) {
            var rr, a;
            if (gTasten) { rr = 84; a = 180 - (i - (n - 1) / 2.0) * 6.2; }
            else { var reihe = i / 6, k = i % 6, inReihe = n - reihe * 6 < 6 ? n - reihe * 6 : 6; rr = 82.5 - reihe * 6; a = 119 - (inReihe - 1 - k) * 5.6; }
            R.kreis(dc, R.kx(rr, a), R.ky(rr, a), i == an ? 2.3 : 1.7, i == an ? R.ORANGE : fertig[i] ? R.WEISS : R.PILLE_MITTE);
        }
    }

    // Zwei Zeilen unten: Label (klein, Versalien) und Wert
    function unten(dc, label, wert, orange) {
        var y = gTasten ? 132 : 128;
        if (label != null) { R.text(dc, 96, y, R.fk, label, orange ? R.ORANGE : R.BLASS, Graphics.TEXT_JUSTIFY_CENTER); }
        if (wert != null) { var f = R.schrift(7.2, false); R.text(dc, 96, y + (gTasten ? 12 : 10), f, R.kuerzen(dc, wert, f, 124), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER); }
    }

    // ---------- Knöpfe auf dem Display (Touch-Uhren, Gruppe A) wie Zeichner.knopfKlein/knopfGross ----------
    const KNOPF_Y = 160, KS_Y = 147, KL_X = 45, KR_X = 147, KM_X = 96;
    function knopfKlein(dc, cx, sym) {
        if (R.glas) { R.glasPunkt(dc, cx, KS_Y, 18, 0x2B, 0xFFFFFF); } else { R.kreis(dc, cx, KS_Y, 18, R.PILLE_MITTE); }
        R.ring(dc, cx, KS_Y, 18, 0.6, R.mip ? R.GRAU : 0x6A7279);
        S.zeichne(dc, sym, cx, KS_Y, 14, R.WEISS);
    }
    function knopfGross(dc, grund, vorne, sym) {
        R.kreis(dc, KM_X, KNOPF_Y, 18, grund);
        R.roh = grund == R.ORANGE;
        S.zeichne(dc, sym, KM_X, KNOPF_Y, 14, vorne);
        R.roh = false;
    }
    // Touch: welcher Knopf getroffen wurde (1 links, 2 Mitte, 3 rechts, 0 keiner); px, py in Pixeln
    function knopfBei(px, py) {
        var x = (px - R.ox) / R.s, y = (py - R.oy) / R.s;
        if (abstand(x, y, KM_X, KNOPF_Y) < 22) { return 2; }
        if (abstand(x, y, KL_X, KS_Y) < 23) { return 1; }
        if (abstand(x, y, KR_X, KS_Y) < 23) { return 3; }
        return 0;
    }
    function abstand(x0, y0, x1, y1) { return Math.sqrt((x0 - x1) * (x0 - x1) + (y0 - y1) * (y0 - y1)); }
    function rasterX(px) { return (px - R.ox) / R.s; }
    function rasterY(py) { return (py - R.oy) / R.s; }

    // Halte-Ring um X nach dem ersten Druck (2 s)
    function xRing(dc, anteil) {
        if (anteil <= 0) { return; }
        if (gTasten) {
            var a = 120;
            R.ring(dc, R.kx(81, a), R.ky(81, a), 11.8, 1.2, R.ORANGE);
        } else {
            R.bogen0(dc, KL_X, KS_Y, 20, 0, 360 * anteil, 2, R.ORANGE);
        }
    }

    // ---------- X zweimal ----------
    var xSeit = 0;
    function xZweimal(hinweis) {
        var j = System.getTimer();
        if (xSeit > 0 && j - xSeit < 2000) { xSeit = 0; return true; }
        xSeit = j;
        vib(30);
        Hinweis.zeige(hinweis == null ? (gTasten ? T("Nochmal = abbrechen", "Again = cancel") : T("Nochmal tippen = abbrechen", "Tap again = cancel")) : hinweis);
        return false;
    }
    function xAnteil() { var d = System.getTimer() - xSeit; return xSeit > 0 && d < 2000 ? 1 - d / 2000.0 : 0; }

    // ---------- Workout vom Handy holen und starten ----------
    // Test 30, 16: ist das Handy da, bis zu 3 s auf den frischen Stand warten, sonst den gespeicherten nehmen (wartAb)
    var wartetAuf = null, wartAb = null, wartUhr = null;
    // Freies Training (Übungen mit Stern, workout "frei"): mit welcher Übung es losgeht, "" = gleich der Abschluss, null = kein freies Training.
    // Ist die Übung schon auf der Uhr, geht es ohne Warten los: geänderte Werte schickt das Handy von selbst (garminWorkoutsSchicken).
    var freiUe = null;
    function starteFrei(ue) {
        freiUe = ue;
        var ab = geladen("frei");
        if (ab != null && ("".equals(ue) || freiNr(ab["w"], ue) >= 0)) { warteEnde(); loslegen(ab); return; }
        starte(["frei", T("Freies Training", "Free training"), "", "s"]);
    }
    // geänderte Werte (Gewicht, zuletzt) gelten beim nächsten Öffnen der Übung, auch bevor das Handy den neuen Stand schickt
    function freiMerken(w) {
        var alt = Application.Storage.getValue("w_frei");
        if (!"frei".equals(w["id"]) || !(alt instanceof Dictionary)) { return; }
        alt["w"] = w;
        try { Application.Storage.setValue("w_frei", alt); } catch (e) { }
    }
    function freiNr(w, ue) {
        var l = w["uebungen"] instanceof Array ? w["uebungen"] : [];
        for (var i = 0; i < l.size(); i++) { if (ue.equals(l[i]["id"])) { return i; } }
        return -1;
    }
    // Gespeichertes Workout; die Figuren des freien Trainings liegen in eigenen Stücken (je Wert höchstens 32 KB)
    function geladen(id) {
        var ab = Application.Storage.getValue("w_" + id);
        if (!(ab instanceof Dictionary) || !(ab["w"] instanceof Dictionary)) { return null; }
        if (ab["fn"] != null) {
            var fig = {};
            for (var i = 0; i < ab["fn"]; i++) {
                var t = Application.Storage.getValue("f_" + id + i);
                if (t instanceof Dictionary) { var k = t.keys(); for (var j = 0; j < k.size(); j++) { fig[k[j]] = t[k[j]]; } }
            }
            ab["fig"] = fig;
        }
        return ab;
    }
    function starte(e) {
        var id = e[0], ab = geladen(id), da = ab != null;
        if (!"frei".equals(id)) { freiUe = null; }
        if (!da && gIdx != null && gIdx["beispiel"] != null) { loslegen(beispiel(e)); return; }
        if (!System.getDeviceSettings().phoneConnected || (gIdx != null && gIdx["beispiel"] != null)) {
            if (da) { loslegen(ab); } else { Hinweis.zeige(T("Handy nicht verbunden", "Phone not connected")); }
            return;
        }
        wartetAuf = id; wartAb = da ? ab : null;
        Handy.senden({"art" => "w", "id" => id});
        Hinweis.zeige(T("Lade vom Handy …", "Loading from phone …"));
        if (wartUhr == null) { wartUhr = new Timer.Timer(); }
        wartUhr.stop();
        wartUhr.start(new Lang.Method(Tr, :zuLange), da ? 3000 : 9000, false);
    }
    // nicht mehr auf das Workout warten (ein Lauf öffnet sich): der Timer zählt sonst zum Limit der Uhr („Too Many Timers“)
    function warteEnde() {
        wartetAuf = null; wartAb = null;
        if (wartUhr != null) { wartUhr.stop(); }
    }
    function zuLange() {
        if (wartetAuf == null) { return; }
        wartetAuf = null;
        if (wartAb != null) { var ab = wartAb; wartAb = null; loslegen(ab); return; }
        Hinweis.zeigeLang(T("BLOC auf dem Handy öffnen", "Open BLOC on your phone"), 3500);
    }

    // Antwort des Handys: { art:"workout", id, w, fig } oder { fehlt:1 }; mit text: es gibt das Workout, aber es kam nicht durch (dann gilt der gespeicherte Stand)
    function workoutDa(d) {
        var id = d["id"], dran = id != null && id.equals(wartetAuf);
        if (d["fehlt"] != null) {
            if (d["text"] == null && id != null) { try { Application.Storage.deleteValue("w_" + id); } catch (e) { } }
            if (dran) {
                var alt = d["text"] != null ? wartAb : null;
                warteEnde();
                if (alt != null) { loslegen(alt); }
                else { Hinweis.zeigeLang(d["text"] != null ? d["text"].toString() : T("Workout nicht gefunden", "Workout not found"), 3000); }
            }
            return;
        }
        if (!(d["w"] instanceof Dictionary)) { return; }
        var ab = {"w" => d["w"], "fig" => d["fig"] instanceof Dictionary ? d["fig"] : {}};
        if (d["nm"] instanceof Array) { ab["nm"] = d["nm"]; }
        merken(id, ab);
        if (dran) { warteEnde(); loslegen(ab); }
    }

    // Test 30, 17: großes Workout in Stücken { art:"wt", id, i, n }: Teil 0 mit w und nm (Texte), danach Schritte s (Nummern statt Texte) und Figuren fig
    var teile = null;
    function workoutTeil(d) {
        var i = d["i"], id = d["id"];
        if (i == null || id == null) { return; }
        if (i == 0 && d["w"] instanceof Dictionary) { teile = {"id" => id, "i" => 0, "w" => d["w"], "nm" => d["nm"], "s" => [], "fig" => {}}; }
        else if (teile == null || !id.equals(teile["id"]) || teile["i"] != i - 1) { teile = null; return; }   // ein Stück fehlt: die Uhr fragt beim nächsten Start neu
        else {
            teile["i"] = i;
            if (d["s"] instanceof Array) { teile["s"].addAll(d["s"]); }
            if (d["fig"] instanceof Dictionary) { var k = d["fig"].keys(); for (var j = 0; j < k.size(); j++) { teile["fig"][k[j]] = d["fig"][k[j]]; } }
        }
        if (id.equals(wartetAuf) && wartUhr != null) { wartUhr.stop(); wartUhr.start(new Lang.Method(Tr, :zuLange), wartAb != null ? 4000 : 9000, false); }   // es kommt noch etwas
        if (i < d["n"] - 1) { return; }
        var t = teile; teile = null;
        if (t["s"].size() > 0) { t["w"]["s"] = t["s"]; }
        workoutDa({"id" => id, "w" => t["w"], "fig" => t["fig"], "nm" => t["nm"]});
    }
    // Zuletzt geladene Workouts bleiben auf der Uhr (je Wert höchstens 32 KB), damit sie auch ohne Handy starten
    function merken(id, ab) {
        try {
            if ("frei".equals(id)) {   // viele Übungen: Figuren zu je 15 getrennt; zählt nicht zu den zehn zuletzt geladenen
                var fig = ab["fig"], k = fig.keys(), n = 0;
                for (var a = 0; a < k.size(); a += 15) {
                    var t = {};
                    for (var b = a; b < a + 15 && b < k.size(); b++) { t[k[b]] = fig[k[b]]; }
                    Application.Storage.setValue("f_frei" + n, t);
                    n++;
                }
                Application.Storage.setValue("w_frei", {"w" => ab["w"], "fn" => n});
                return;
            }
            Application.Storage.setValue("w_" + id, ab);
            var l = Application.Storage.getValue("wl");
            if (!(l instanceof Array)) { l = []; }
            var neu = [id];
            for (var i = 0; i < l.size() && neu.size() < 10; i++) { if (!id.equals(l[i])) { neu.add(l[i]); } }
            for (var i = 10; i < l.size(); i++) { Application.Storage.deleteValue("w_" + l[i]); }
            Application.Storage.setValue("wl", neu);
        } catch (e) { }
    }

    function loslegen(ab) {
        var w = ab["w"], fig = ab["fig"];
        if (ab["nm"] instanceof Array && w["s"] instanceof Array) {   // Nummern wieder zu Texten (gespeichert bleiben die Nummern, das spart Platz)
            var nm = ab["nm"], l = w["s"];
            for (var i = 0; i < l.size(); i++) { for (var k = 2; k <= 4; k++) { if (l[i][k] instanceof Number) { l[i][k] = nm[l[i][k]]; } } }
        }
        Fig.daten = fig;
        if ("saetze".equals(w["art"])) {
            var ab0 = -1, schluss = false;
            if (w["frei"] == 1 && freiUe != null) { schluss = "".equals(freiUe); ab0 = freiNr(w, freiUe); }
            var v = new SatzView(w, ab0, schluss);
            WatchUi.pushView(v, new SatzDelegate(v), WatchUi.SLIDE_LEFT);
        } else {
            var v2 = new TimerView(w);
            WatchUi.pushView(v2, new TimerDelegate(v2), WatchUi.SLIDE_LEFT);
        }
    }

    // Beispieldaten (Simulator, ohne Handy): kleines Workout aus dem Eintrag
    function beispiel(e) {
        if ("s".equals(e[3])) {
            return {"w" => {"id" => "", "name" => e[1], "art" => "saetze", "frei" => "frei".equals(e[0]) ? 1 : 0, "uebungen" => [
                {"id" => "bench-press", "name" => T("Bankdrücken", "Bench press"), "fig" => "bench-press", "saetze" => 3, "wdh" => 10, "kg" => 60, "zuletzt" => "10 × 57,5 kg", "schritt" => 2.5, "pause" => 90, "mitKg" => 1},
                {"id" => "barbell-squat", "name" => T("Kniebeuge", "Squat"), "fig" => "barbell-squat", "saetze" => 3, "wdh" => 8, "kg" => 80, "zuletzt" => "", "schritt" => 2.5, "pause" => 120, "mitKg" => 1, "tippKg" => 82.5, "tippWdh" => 8, "tippSaetze" => 3},
                {"id" => "push-ups", "name" => T("Liegestütze", "Push-ups"), "fig" => "push-ups", "saetze" => 2, "wdh" => 15, "kg" => 0, "zuletzt" => "15 Wdh.", "schritt" => 1, "pause" => 60, "mitKg" => 0}]},
                "fig" => WatchUi.loadResource(Rez.JsonData.BeispielFig)};
        }
        var s = [["prep", 10, "", "", "", 1, 1]];
        var ue = [[T("Kniebeuge", "Squats"), "air-squats"], [T("Liegestütze", "Push-ups"), "push-ups"], ["Burpees", "burpees"]];
        for (var r = 1; r <= 2; r++) {
            for (var i = 0; i < ue.size(); i++) {
                s.add(["work", 30, ue[i][0], ue[i][1], "Block A", r, 2]);
                if (!(r == 2 && i == ue.size() - 1)) { s.add(["rest", 10, "", "", "Block A", r, 2]); }
            }
        }
        return {"w" => {"id" => "", "name" => e[1], "art" => "timer", "s" => s}, "fig" => WatchUi.loadResource(Rez.JsonData.BeispielFig)};
    }

    // ---------- Warteschlange fürs Handy: erst löschen, wenn das Handy „ok“ meldet ----------
    function eintrag(k, o) {
        var l = Application.Storage.getValue("warte");
        if (!(l instanceof Array)) { l = []; }
        var neu = [];
        for (var i = 0; i < l.size(); i++) { if (!k.equals(l[i]["k"])) { neu.add(l[i]); } }   // gleicher Schlüssel = Korrektur ersetzt
        neu.add({"k" => k, "o" => o});
        if (neu.size() > 120) { neu = neu.slice(neu.size() - 120, null); }
        try { Application.Storage.setValue("warte", neu); } catch (e) { }
        schicken();
    }
    function schicken() {
        var l = Application.Storage.getValue("warte");
        if (!(l instanceof Array) || l.size() == 0) { return; }
        Handy.senden({"art" => "ein", "l" => l.size() > 20 ? l.slice(0, 20) : l});
    }
    function bestaetigt(ks) {
        if (!(ks instanceof Array)) { return; }
        var l = Application.Storage.getValue("warte");
        if (!(l instanceof Array)) { return; }
        var neu = [];
        for (var i = 0; i < l.size(); i++) { if (ks.indexOf(l[i]["k"]) < 0) { neu.add(l[i]); } }
        try { Application.Storage.setValue("warte", neu); } catch (e) { }
        if (neu.size() > 0) { schicken(); }
    }
    function wartend() { var l = Application.Storage.getValue("warte"); return l instanceof Array ? l.size() : 0; }
}

// Ein Takt für Trainingsbildschirme (Anzeige ~4/s, Animation solange nötig)
class Takt {
    hidden var uhr;
    var vorher = null;   // vor dem Bild aufrufen; true = Ansicht wird geschlossen
    function initialize() { uhr = new Timer.Timer(); }
    function an(ms) { uhr.stop(); uhr.start(method(:tick), ms, true); }
    function aus() { uhr.stop(); }
    function tick() { if (vorher != null && vorher.invoke()) { return; } WatchUi.requestUpdate(); }
}
