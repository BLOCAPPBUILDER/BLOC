// BLOC für Garmin (Connect IQ). Vorlage: Wear-App 0.20 (android/wear), Spezifikation: docs/GARMIN-PLAN.md.
// Daten kommen als Verzeichnis vom Handy (js/26-uhr.js garminIndex → BlocGarminPlugin) und bleiben auf der Uhr gespeichert.
import Toybox.Application;
import Toybox.Communications;
import Toybox.Lang;
import Toybox.System;
import Toybox.WatchUi;

var gIdx = null;      // Verzeichnis vom Handy (Dictionary) oder null
var gEinst = null;    // Einstellungen der Uhr
var gTasten = true;   // Bedienung mit Marken neben den Tasten (Gruppe B/C) statt Knöpfen auf dem Display (Gruppe A)
var gStand = 0;       // zählt hoch, wenn neue Daten da sind

// Text in der Sprache der App
function T(de, en) {
    return (gIdx != null && "en".equals(gIdx["lang"])) ? en : de;
}

class BlocApp extends Application.AppBase {
    function initialize() {
        AppBase.initialize();
    }

    function onStart(state) {
        gTasten = !"touch".equals(WatchUi.loadResource(Rez.Strings.Layout));
        R.farben("mip".equals(WatchUi.loadResource(Rez.Strings.Display)));
        try {
            gIdx = Application.Storage.getValue("idx");
            if (gIdx != null) {
                gIdx["wk"] = Application.Storage.getValue("wk");
                gIdx["mk"] = Application.Storage.getValue("mk");
                gIdx["fr"] = Application.Storage.getValue("fr");
            }
        } catch (e) { gIdx = null; }
        if (gIdx == null) { gIdx = WatchUi.loadResource(Rez.JsonData.Beispiel); }   // bis das Handy etwas schickt
        gEinst = Application.Storage.getValue("einst");
        if (!(gEinst instanceof Dictionary)) {
            gEinst = {"ton" => "handy", "vib" => 1, "gps" => "auto", "ap" => true, "akt" => false};
        }
        Communications.registerForPhoneAppMessages(method(:vomHandy));
        Handy.senden({"art" => "stand"});   // das Handy schickt den aktuellen Stand, falls BLOC dort läuft
        Tr.schicken();                        // noch nicht bestätigte Sätze und Timer erneut
        if (LaufPost.pruefen()) { Hinweis.zeigeLang(T("Unterbrochener Lauf gesichert", "Interrupted run saved"), 3500); }
        LaufPost.schicken();                  // Läufe der Uhr, die noch nicht auf dem Handy sind
    }

    function vomHandy(msg) {
        var d = msg.data;
        if (!(d instanceof Dictionary)) { return; }
        var art = d["art"];
        if ("index".equals(art) && d["d"] instanceof Dictionary) {
            var neu = d["d"];   // der Katalog kommt getrennt (art "kat"), bis dahin gilt der alte
            var namen = ["wk", "mk", "fr"];   // fr: Freies Training
            for (var i = 0; i < namen.size(); i++) {
                if (neu[namen[i]] == null) { neu[namen[i]] = gIdx != null && gIdx[namen[i]] != null ? gIdx[namen[i]] : []; }
            }
            gIdx = neu;
            speichern(gIdx);
            gStand++;
            Tr.schicken();   // das Handy ist da: Wartendes übergeben
            LaufPost.schicken();
            WatchUi.requestUpdate();
        } else if ("kat".equals(art) && d["r"] instanceof Array) {
            katalogTeil(d);
        } else if ("lauf".equals(art) && d["d"] instanceof Dictionary) {   // Live-Stand eines Laufs, den das Handy misst
            if (gLauf != null) { gLauf.live(d["d"]); }
            else if (d["d"]["lauf"] == 1 && d["d"]["vor"] == null && gMenueVorn && System.getTimer() > gLaufRuhe) { Lauf.vomHandy(d["d"]); }
        } else if ("lok".equals(art)) {
            LaufPost.ok(d["id"]);   // das Handy hat den Lauf der Uhr gespeichert
            WatchUi.requestUpdate();
        } else if ("workout".equals(art)) {
            Tr.workoutDa(d);
        } else if ("wt".equals(art)) {
            Tr.workoutTeil(d);
        } else if ("ok".equals(art)) {
            Tr.bestaetigt(d["k"]);   // das Handy hat Sätze/Timer gespeichert: von der Uhr löschen
        } else if ("text".equals(art) && d["text"] != null) {
            Hinweis.zeige(d["text"].toString());
        }
    }

    // Katalog in Stücken: { k:"wk"|"mk"|"fr", i, n, r:[[Rubrik, Einträge]] }; erst vollständig übernehmen
    hidden var teile = {};
    hidden function katalogTeil(d) {
        var k = d["k"], i = d["i"], n = d["n"], r = d["r"];
        if (i == 0) { teile[k] = [0, []]; }
        var t = teile[k];
        if (t == null || t[0] != i) { teile[k] = null; return; }   // ein Stück fehlt: beim nächsten Stand neu
        var l = t[1];
        for (var j = 0; j < r.size(); j++) {
            var letzte = l.size() > 0 ? l[l.size() - 1] : null;
            if (letzte != null && letzte[0].equals(r[j][0])) { letzte[1].addAll(r[j][1]); }
            else { l.add(r[j]); }
        }
        t[0] = i + 1;
        if (t[0] < n || gIdx == null) { return; }
        teile[k] = null;
        gIdx[k] = l;
        speichern(gIdx);
        gStand++;
        WatchUi.requestUpdate();
    }

    // Katalog getrennt ablegen: jeder Wert im Speicher darf höchstens 32 KB groß sein
    hidden function speichern(x) {
        try {
            var rest = {}, k = x.keys();
            for (var i = 0; i < k.size(); i++) {
                if (!"wk".equals(k[i]) && !"mk".equals(k[i]) && !"fr".equals(k[i])) { rest[k[i]] = x[k[i]]; }
            }
            Application.Storage.setValue("idx", rest);
            Application.Storage.setValue("wk", x["wk"]);
            Application.Storage.setValue("mk", x["mk"]);
            Application.Storage.setValue("fr", x["fr"]);
        } catch (e) { }
    }

    function getInitialView() {
        var v = new MenueView();
        return [v, new MenueDelegate(v)];
    }
}

function einstSichern() {
    try { Application.Storage.setValue("einst", gEinst); } catch (e) { }
}

// Nachrichten ans Handy; scheitert leise, wenn es nicht erreichbar ist
module Handy {
    function senden(d) {
        if (!System.getDeviceSettings().phoneConnected) { return; }   // kein Handy in Reichweite (auch im Simulator)
        try { Communications.transmit(d, null, new HandyHoerer()); } catch (e) { }
    }
}

class HandyHoerer extends Communications.ConnectionListener {
    function initialize() { ConnectionListener.initialize(); }
    function onComplete() { }
    function onError() { }
}
