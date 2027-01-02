// Menü wie MenueBildschirm (Wear): senkrechte Liste aus Glas-Pillen, der Eintrag in der Mitte ist gewählt.
// Seiten: start, play, tage, fav, frei, workout, wblocs, wkat, wkat:n, mob, mblocs, mkat, mkat:n, timer, run, bike, einst (GARMIN-PLAN Abschnitt 5).
// Tasten: UP/DOWN = Liste, START = öffnen, BACK = eine Ebene hoch (oben: App schließen). Touch: Eintrag antippen.
import Toybox.Application;
import Toybox.Attention;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Time;
import Toybox.Time.Gregorian;
import Toybox.Timer;
import Toybox.WatchUi;

class MenueView extends WatchUi.View {
    // Eintrag: [Titel, Unterzeile, Symbol oder null, Haupteintrag?, Art (0 normal, 1 Info, 2 Zurück), Aktion oder null]
    var liste = [], mitten = [];
    var seite = "start", kopf = "";
    var pos = 0.0, ziel = 0.0;
    hidden var stapel = [], stellen = {}, stand = -1, lauf = null;

    function initialize() {
        View.initialize();
    }

    function onShow() {
        gMenueVorn = true;
        if (seite.equals("frei")) { oeffne(seite, false); }   // zurück aus einer Übung: neue Haken, die Liste steht wieder bei ihr
        else if (seite.equals("start") && stand == gStand) { var alt = ziel; oeffne(seite, false); ziel = grenze(alt); pos = ziel; }   // „Offen · 3 Sätze“ kann sich geändert haben
        else if (stand != gStand) { neuAufbauen(); }
    }
    function onHide() {
        gMenueVorn = false;
        if (lauf != null) { lauf.stop(); pos = ziel; }   // Timer freigeben: die Uhr erlaubt nur wenige
    }

    // ---------- Daten ----------
    hidden function heuteTag() {
        var i = Gregorian.info(Time.now(), Time.FORMAT_SHORT);
        return i.year.format("%04d") + "-" + i.month.format("%02d") + "-" + i.day.format("%02d");
    }
    hidden function feld(k) { return gIdx == null ? null : gIdx[k]; }
    hidden function l(k) { var x = feld(k); return x instanceof Array ? x : []; }
    hidden function heute() {
        var p = feld("p");
        if (!(p instanceof Dictionary)) { return null; }
        var t = heuteTag();
        if (t.equals(p["tag"]) && p["h"] != null) { return p["h"]; }
        var tm = p["tm"] instanceof Array ? p["tm"] : [];
        for (var i = 0; i < tm.size(); i++) { if (t.equals(tm[i][0])) { return tm[i][1]; } }
        return null;
    }
    hidden function laufHeute() {
        var lt = l("lt"), t = heuteTag();
        for (var i = 0; i < lt.size(); i++) { if (t.equals(lt[i]["tag"])) { return lt[i]; } }
        return null;
    }
    hidden function laufText(a) {
        var n = a["n"], u = a["u"];
        return (u == null || "".equals(u) || n.find(u) != null) ? n : n + " · " + u;
    }
    hidden function aktiveArt(arten) {
        for (var i = 0; i < arten.size(); i++) { if (arten[i]["akt"] == 1) { return arten[i]["n"]; } }
        return T("GPS übers Handy", "GPS via phone");
    }
    hidden function typText(w) { return "s".equals(w[3]) ? T("Sätze", "Sets") : "Timer"; }

    // ---------- Liste aufbauen ----------
    hidden function add(titel, unter, ic, haupt, akt) {
        var e = [titel, unter, ic, haupt, 0, akt];
        liste.add(e);
        return e;
    }
    hidden function info(titel, unter) { var e = add(titel, unter, null, false, null); e[4] = 1; }

    hidden function workouts(ws, ic, quelle) {
        if (ws.size() == 0) { info(T("Noch nichts da", "Nothing here yet"), T("In der BLOC-App anlegen", "Create it in the BLOC app")); return; }
        for (var i = 0; i < ws.size(); i++) {
            var w = ws[i];
            add(w[1], typText(w) + " · " + w[2], ic, false, "w:" + quelle + ":" + i);
        }
    }

    hidden function katalog(id, rub) {
        if (rub.size() == 1) { workouts(rub[0][1], :katalog, id + ":0"); return; }
        if (rub.size() == 0) { workouts([], :katalog, id); return; }
        for (var i = 0; i < rub.size(); i++) {
            var n = rub[i][1].size();
            add("".equals(rub[i][0]) ? T("Weitere", "More") : rub[i][0], n + (n == 1 ? " Workout" : " Workouts"), :katalog, false, "s:" + id + ":" + i);
        }
    }

    hidden function laufarten(arten, rad) {
        var w = rad ? "rad" : "lauf";
        for (var i = 0; i < arten.size(); i++) {
            if (arten[i]["akt"] == 1) { add(T("Starten", "Start"), Lauf.felder(arten[i]).size() == 0 ? arten[i]["n"] : laufText(arten[i]), :play, true, "x" + w + ":" + i); }
        }
        for (var i = 0; i < arten.size(); i++) { add(arten[i]["n"], arten[i]["u"], S.art(arten[i]["typ"], rad), false, w + ":" + i); }
    }

    // Freies Training: Übungen mit Stern [Kennung, Name, Angaben] (kommt wie eine Rubrik des Katalogs) und die Sätze des offenen Trainings
    hidden var freiUe = "", freiBei = -1;
    hidden function freiListe() { var r = l("fr"); return r.size() > 0 && r[0][1] instanceof Array ? freiAlle(r) : []; }
    hidden function freiAlle(r) { var a = []; for (var i = 0; i < r.size(); i++) { a.addAll(r[i][1]); } return a; }
    hidden function freiSitzung() {
        var o = Application.Storage.getValue("sitzung");
        if (o instanceof Dictionary && "frei".equals(o["workout"]) && o["letzte"] != null && Tr.jetztMs() - o["letzte"] < 4 * 3600000l && o["saetze"] instanceof Dictionary) { return o["saetze"]; }
        return {};
    }
    hidden function freiSaetze() { var s = freiSitzung(), k = s.keys(), n = 0; for (var i = 0; i < k.size(); i++) { n += s[k[i]]; } return n; }
    hidden function satzWort(n) { return n + (n == 1 ? T(" Satz", " set") : T(" Sätze", " sets")); }

    // Workouts einer Liste (für „w:quelle:i“)
    hidden function quelle(q) {
        if (q.equals("fav")) { return l("fav"); }
        if (q.equals("wb")) { return l("wb"); }
        if (q.equals("mb")) { return l("mb"); }
        if (q.equals("tm")) { return l("tm"); }
        if (q.equals("tage")) { var p = feld("p"); return p instanceof Dictionary && p["t"] instanceof Array ? p["t"] : []; }
        if (q.equals("heute")) { var h = heute(); return h == null ? [] : [h]; }
        var d = q.find(":");
        if (d != null) {
            var rub = l(q.substring(0, d).equals("wkat") ? "wk" : "mk"), n = q.substring(d + 1, q.length()).toNumber();
            if (n != null && n < rub.size()) { return rub[n][1]; }
        }
        return [];
    }

    function oeffne(id, merken) {
        if (merken) { stapel.add(seite); stellen[seite] = ziel; }
        seite = id;
        liste = [];
        stand = gStand;
        var h = heute(), lh = laufHeute(), p = feld("p");
        var tp = id.find(":");
        if (tp != null) {   // Rubrik des Katalogs
            var rub = l(id.substring(0, tp).equals("wkat") ? "wk" : "mk"), n = id.substring(tp + 1, id.length()).toNumber();
            if (n != null && n < rub.size()) { kopf = rub[n][0].toUpper(); workouts(rub[n][1], :katalog, id); }
        } else if (id.equals("start")) {
            kopf = "";
            var heuteText;
            if (h != null || lh != null) {
                heuteText = T("Heute: ", "Today: ") + (h == null ? laufText(lh) : lh == null ? h[1] : h[1] + " & " + (lh["rad"] == 1 ? "Bike" : "Run"));
            } else if (p instanceof Dictionary) { heuteText = T("Heute nichts geplant", "Nothing planned today"); }
            else { heuteText = T("Kein Programm aktiv", "No programme active"); }
            add("Play", heuteText, :play, true, "s:play");
            add(T("Favoriten", "Favourites"), (l("fav").size() + l("lfav").size()) + T(" gespeichert", " saved"), :stern, false, "s:fav");
            var fl = freiListe();   // feste Rubrik, auch ohne Stern-Übungen
            add(T("Freies Training", "Free training"), freiSaetze() > 0 ? T("Offen · ", "Open · ") + satzWort(freiSaetze()) : fl.size() + (fl.size() == 1 ? T(" Übung", " exercise") : T(" Übungen", " exercises")), :figur, false, "s:frei");
            add("Workout", T("BLOCs & Katalog", "BLOCs & catalogue"), :hantel, false, "s:workout");
            add("Mobility & Stretch", T("BLOCs & Katalog", "BLOCs & catalogue"), :mobil, false, "s:mob");
            add("Timer", T("Gespeicherte Timer", "Saved timers"), :uhr, false, "s:timer");
            add("Run", aktiveArt(l("lauf")), :run, false, "s:run");
            add("Bike", aktiveArt(l("rad")), :rad, false, "s:bike");
            add(T("Einstellungen", "Settings"), T("Ton, Vibration, GPS", "Sound, vibration, GPS"), :zahnrad, false, "s:einst");
        } else if (id.equals("play")) {
            kopf = "PLAY";
            info(p instanceof Dictionary ? p["n"] : T("Kein Programm", "No programme"), p instanceof Dictionary ? p["i"] : "");
            if (h != null) { add(T("Starten", "Start"), h[1] + " · " + h[2], :play, true, "w:heute:0"); }
            if (lh != null) { add(h != null ? (lh["rad"] == 1 ? "Bike" : "Run") : T("Starten", "Start"), laufText(lh), h != null ? (lh["rad"] == 1 ? :rad : :run) : :play, h == null, "lt"); }
            var tage = quelle("tage");
            if (tage.size() > 0) { add(h != null ? T("Anderer Tag", "Other day") : T("Tag wählen", "Choose a day"), tage.size() + (h != null ? T(" weitere", " more") : T(" Trainings", " workouts")), :hantel, false, "s:tage"); }
        } else if (id.equals("tage")) { kopf = T("PROGRAMM", "PROGRAMME"); workouts(quelle("tage"), :hantel, "tage"); }
        else if (id.equals("fav")) {
            kopf = T("FAVORITEN", "FAVOURITES");
            var lf = l("lfav");
            for (var i = 0; i < lf.size(); i++) { add(lf[i]["n"], (lf[i]["rad"] == 1 ? "Bike · " : "Run · ") + lf[i]["u"], S.art(lf[i]["typ"], lf[i]["rad"] == 1), false, "lfav:" + i); }
            if (l("fav").size() > 0 || lf.size() == 0) { workouts(l("fav"), :stern, "fav"); }
        } else if (id.equals("frei")) {
            kopf = T("FREIES TRAINING", "FREE TRAINING");
            var fr = freiListe(), so = freiSitzung(), ges = freiSaetze();
            if (fr.size() == 0) { info(T("Noch nichts da", "Nothing here yet"), T("In BLOC mit Stern merken", "Mark with a star in BLOC")); }
            if (ges > 0) { add(T("Training speichern", "Save workout"), satzWort(ges), :haken, true, "fr:"); }
            freiBei = -1;
            for (var i = 0; i < fr.size(); i++) {
                var n = so[fr[i][0]];
                if (fr[i][0].equals(freiUe)) { freiBei = liste.size() + (gTasten ? 0 : 1); }
                add(fr[i][1], (n != null && n > 0 ? "✓ " + n + " · " : "") + fr[i][2], :hantel, false, "fr:" + fr[i][0]);
            }
        } else if (id.equals("workout")) {
            kopf = "WORKOUT";
            add(T("Meine BLOCs", "My BLOCs"), l("wb").size() + " BLOCs", :hantel, false, "s:wblocs");
            add(T("Katalog", "Catalogue"), T("Fertige Workouts", "Ready-made workouts"), :katalog, false, "s:wkat");
        } else if (id.equals("wblocs")) { kopf = T("WORKOUT · MEINE BLOCS", "WORKOUT · MY BLOCS"); workouts(l("wb"), :hantel, "wb"); }
        else if (id.equals("wkat")) { kopf = T("WORKOUT · KATALOG", "WORKOUT · CATALOGUE"); katalog("wkat", l("wk")); }
        else if (id.equals("mob")) {
            kopf = "MOBILITY & STRETCH";
            add(T("Meine BLOCs", "My BLOCs"), l("mb").size() + " BLOCs", :mobil, false, "s:mblocs");
            add(T("Katalog", "Catalogue"), T("Fertige Routinen", "Ready-made routines"), :katalog, false, "s:mkat");
        } else if (id.equals("mblocs")) { kopf = T("MOBILITY · MEINE BLOCS", "MOBILITY · MY BLOCS"); workouts(l("mb"), :mobil, "mb"); }
        else if (id.equals("mkat")) { kopf = T("MOBILITY · KATALOG", "MOBILITY · CATALOGUE"); katalog("mkat", l("mk")); }
        else if (id.equals("timer")) { kopf = "TIMER"; workouts(l("tm"), :uhr, "tm"); }
        else if (id.equals("run")) { kopf = "RUN"; laufarten(l("lauf"), false); if (liste.size() == 0) { add(T("Starten", "Start"), T("GPS übers Handy", "GPS via phone"), :play, true, "xlauf:-1"); } }
        else if (id.equals("bike")) { kopf = "BIKE"; laufarten(l("rad"), true); if (liste.size() == 0) { add(T("Starten", "Start"), T("GPS übers Handy", "GPS via phone"), :play, true, "xrad:-1"); } }
        else if (id.equals("einst")) { kopf = T("EINSTELLUNGEN", "SETTINGS"); einstellungen(); }

        if (!id.equals("start") && !gTasten) {   // auf Tasten-Uhren ist BACK das Zurück (Kevin 2026-12-06)
            var zu = [T("‹ Zurück", "‹ Back"), "", null, false, 2, "zur"];
            liste = [zu].addAll(liste);
        }
        mitten = [];
        var yy = 0.0;
        for (var i = 0; i < liste.size(); i++) { var hh = hoehe(liste[i]); mitten.add(yy + hh / 2); yy += hh + 5; }
        var vorn = (id.equals("start") || gTasten) ? 0 : 1;   // ohne Zurück-Zeile beginnt die Liste beim ersten Eintrag
        var erst = liste.size() > vorn ? vorn : 0;
        if (id.equals("play") && (h != null || lh != null)) { erst = vorn + 1; }
        if (id.equals("frei") && freiBei >= 0 && freiBei < liste.size()) { erst = freiBei; }
        pos = mitten.size() == 0 ? 0.0 : mitten[erst];
        ziel = pos;
        WatchUi.requestUpdate();
    }

    hidden function einstellungen() {
        var ton = gEinst["ton"], vib = gEinst["vib"];
        add(T("Tonausgabe", "Audio output"), "aus".equals(ton) ? T("Nur Vibration", "Vibration only") : "uhr".equals(ton) ? T("Uhr · nur Töne", "Watch · tones only") : "Smartphone", "aus".equals(ton) ? :stumm : "uhr".equals(ton) ? :armband : :phone, false, "e:ton");
        add("Vibration", vib == 0 ? T("Aus", "Off") : vib == 1 ? "Normal" : T("Stark", "Strong"), vib == 0 ? :vib_aus : vib == 1 ? :vib : :vib_stark, false, "e:vib");
        var th = R.thema();
        add("Design", "hell".equals(th) ? T("Hell", "Light") : "dunkel".equals(th) ? T("Dunkel", "Dark") : T("Wie Handy", "Same as phone"), :sonne, false, "e:thema");
        add("GPS", "uhr".equals(gEinst["gps"]) ? T("Immer Uhr", "Always watch") : T("Automatisch", "Automatic"), :ort, false, "e:gps");
        add("Auto-Pause", (gEinst["ap"] ? T("An", "On") : T("Aus", "Off")) + T(" · Uhr-GPS", " · watch GPS"), :autopause, false, "e:ap");
        add(T("Garmin-Aktivität", "Garmin activity"), gEinst["akt"] ? T("An · auch in Garmin Connect", "On · also in Garmin Connect") : T("Aus · nur in BLOC", "Off · BLOC only"), :flagge, false, "e:akt");
    }

    // Daten neu: an derselben Stelle neu zeichnen
    function neuAufbauen() {
        var alt = ziel, sp = seite;
        if (sp.find(":") != null && feld("wk") == null) { sp = "start"; }
        oeffne(sp, false);
        if (!sp.equals("play") && mitten.size() > 0) { ziel = grenze(alt); pos = ziel; }
    }

    hidden function hoehe(e) { return e[4] == 1 ? 48 : e[4] == 2 ? 32 : 52; }
    hidden function grenze(v) {
        if (mitten.size() == 0) { return 0.0; }
        var lo = mitten[0], hi = mitten[mitten.size() - 1];
        return v < lo ? lo : v > hi ? hi : v;
    }
    hidden function index() {
        var b = 0, d = 99999.0;
        for (var i = 0; i < mitten.size(); i++) { var e = (mitten[i] - ziel).abs(); if (e < d) { d = e; b = i; } }
        return b;
    }

    // ---------- Bedienung ----------
    function schritt(n) {
        if (mitten.size() == 0) { return; }
        var i = index() + n;
        if (i < 0 || i >= mitten.size()) { return; }
        ziel = mitten[i];
        bewegen();
    }

    function waehle() {
        if (liste.size() == 0) { return; }
        var e = liste[index()];
        if (e[5] != null) { aktion(e[5]); }
    }

    // Antippen: Eintrag in der Mitte öffnen, sonst erst in die Mitte holen
    function tippen(px, py) {
        var yr = (py - R.oy) / R.s;
        for (var i = 0; i < liste.size(); i++) {
            var cy = 96 + mitten[i] - pos, h = hoehe(liste[i]) / 2;
            if (yr >= cy - h && yr <= cy + h) {
                if ((cy - 96).abs() < 20) { ziel = mitten[i]; waehle(); }
                else { ziel = mitten[i]; bewegen(); }
                return;
            }
        }
    }

    // false = oben angekommen, die App darf schließen
    function zurueck() {
        if (stapel.size() == 0) { return false; }
        var alt = stapel[stapel.size() - 1];
        stapel = stapel.slice(0, stapel.size() - 1);
        oeffne(alt, false);
        if (stellen.hasKey(alt)) { ziel = grenze(stellen[alt]); pos = ziel; }
        return true;
    }

    hidden function aktion(a) {
        if (a.equals("zur")) { zurueck(); return; }
        if (a.find("s:") == 0) { oeffne(a.substring(2, a.length()), true); return; }
        if (a.find("fr:") == 0) {   // Freies Training: „fr:Kennung“, ohne Kennung = Training speichern
            var fu = a.substring(3, a.length());
            if (!"".equals(fu)) { freiUe = fu; }
            Tr.starteFrei(fu);
            return;
        }
        if (a.find("e:") == 0) { einstellen(a.substring(2, a.length())); return; }
        if (a.find("w:") == 0) {   // Workout: „w:quelle:i“ (die Quelle kann selbst „:“ enthalten)
            var r = a.substring(2, a.length()), k = r.length() - 1;
            while (k > 0 && !r.substring(k, k + 1).equals(":")) { k--; }
            var ws = quelle(r.substring(0, k)), n = r.substring(k + 1, r.length()).toNumber();
            if (n != null && n < ws.size() && ws[n] != null) { Tr.starte(ws[n]); }
            return;
        }
        // Lauf und Fahrt: „xlauf:i“ = Starten wie am Handy eingestellt, „lauf:i“ = Art wählen (mit Werten: erst einstellen), „lfav:i“, „lt“ = Termin von heute
        if (a.equals("lt")) {
            var lh = laufHeute();
            if (lh != null) { Lauf.starten(lh["rad"] == 1, {"typ" => lh["typ"], "n" => lh["n"], "f" => []}, lh["w"] instanceof Dictionary ? lh["w"] : {}, lh["id"], false); }
            return;
        }
        var fav = a.find("lfav:") == 0, sofort = a.find("x") == 0, r = sofort ? a.substring(1, a.length()) : a;
        var rad = !fav && r.find("rad:") == 0, n = r.substring(r.find(":") + 1, r.length()).toNumber();
        var arten = fav ? l("lfav") : l(rad ? "rad" : "lauf");
        if (fav && n != null && n < arten.size()) { rad = arten[n]["rad"] == 1; }
        var art = n != null && n >= 0 && n < arten.size() ? arten[n] : null;
        if (art == null) { Lauf.starten(rad, null, null, null, false); return; }
        if (sofort) { Lauf.starten(rad, art, null, null, false); return; }   // wie auf dem Handy eingestellt
        if (Lauf.felder(art).size() == 0) { Lauf.starten(rad, art, fav ? {} : null, null, false); return; }
        var ev = new EinstellView(rad, art);
        WatchUi.pushView(ev, new EinstellDelegate(ev), WatchUi.SLIDE_LEFT);
    }

    hidden function einstellen(k) {
        if (k.equals("ton")) {
            var t = gEinst["ton"];
            gEinst["ton"] = "aus".equals(t) ? "handy" : "handy".equals(t) ? "uhr" : "aus";
            if ("uhr".equals(gEinst["ton"]) && Attention has :playTone) { Attention.playTone(Attention.TONE_LOUD_BEEP); }
            if ("handy".equals(gEinst["ton"])) { Handy.senden({"art" => "ton", "t" => "work"}); }
        } else if (k.equals("vib")) {
            gEinst["vib"] = (gEinst["vib"] + 1) % 3;
            if (gEinst["vib"] > 0 && Attention has :vibrate) { Attention.vibrate([new Attention.VibeProfile(gEinst["vib"] == 2 ? 100 : 60, gEinst["vib"] == 2 ? 375 : 250)]); }
        } else if (k.equals("thema")) {
            var th = R.thema();
            gEinst["thema"] = "handy".equals(th) ? "hell" : "hell".equals(th) ? "dunkel" : "handy";
        } else if (k.equals("gps")) { gEinst["gps"] = "auto".equals(gEinst["gps"]) ? "uhr" : "auto"; }
        else if (k.equals("ap")) { gEinst["ap"] = !gEinst["ap"]; }
        else if (k.equals("akt")) { gEinst["akt"] = !gEinst["akt"]; }
        einstSichern();
        var alt = ziel;
        oeffne(seite, false);
        ziel = grenze(alt); pos = ziel;
    }

    // weiches Gleiten zur nächsten Stelle (etwa 30 Bilder/s)
    hidden function bewegen() {
        if (lauf == null) { lauf = new Timer.Timer(); }
        lauf.stop();
        lauf.start(method(:takt), 33, true);
    }
    function takt() {
        var d = ziel - pos;
        if (d.abs() < 0.6) { pos = ziel; lauf.stop(); }
        else { pos += d * 0.38; }
        WatchUi.requestUpdate();
    }

    // ---------- Zeichnen ----------
    function onUpdate(dc) {
        if (stand != gStand) { neuAufbauen(); }
        R.setzen(dc);
        R.grund(dc, true);
        var w = dc.getWidth();
        if (R.glas) {   // wie MenueBildschirm (Wear): alles unter der Kopfzeile, Einträge schrumpfen und blenden nach außen aus
            dc.setClip(0, R.y(34), w, dc.getHeight() - R.y(34));
            for (var i = 0; i < liste.size(); i++) {
                var cy = 96 + mitten[i] - pos;
                if (cy < -30 || cy > 222) { continue; }
                var d = (cy - 96).abs() / 192.0;
                var sk = 1 - d * 0.55, al = 1 - d * 0.9;
                if (sk < 0.72) { sk = 0.72; }
                if (al > 1) { al = 1.0; }
                if (cy < 60) { var k = (cy - 14) / 46.0; al *= k < 0 ? 0 : k; }
                if (cy > 162) { var k2 = (192 - cy) / 30.0; al *= k2 < 0 ? 0 : k2; }
                if (al > 0.02) { eintragGlas(dc, liste[i], cy, sk, al); }
            }
        } else {
            dc.setClip(0, R.y(40), w, R.y(168) - R.y(40));
            for (var i = 0; i < liste.size(); i++) {
                var cy = 96 + mitten[i] - pos;
                if (cy > 10 && cy < 182) { eintrag(dc, liste[i], cy); }
            }
        }
        dc.clearClip();

        R.marke(dc, 16);
        if ("".equals(kopf)) { R.text(dc, 96, 29, R.schrift(7.5, false), R.uhrzeit(), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER); }
        else { R.text(dc, 96, 29, R.fk, R.kuerzen(dc, kopf, R.fk, 100), 0xE6E6E6, Graphics.TEXT_JUSTIFY_CENTER); }
        var lw = LaufPost.wartend();
        if (lw > 0 && seite.equals("start")) { R.text(dc, 96, R.glas ? 183 : 177, R.fk, lw == 1 ? T("1 LAUF WARTET AUFS HANDY", "1 RUN WAITS FOR PHONE") : lw + T(" LÄUFE WARTEN AUFS HANDY", " RUNS WAIT FOR PHONE"), R.ORANGE, Graphics.TEXT_JUSTIFY_CENTER); }
        else if (gIdx == null || gIdx["beispiel"] != null) { R.text(dc, 96, R.glas ? 183 : 177, R.fk, T("BEISPIEL", "SAMPLE"), R.BLASS, Graphics.TEXT_JUSTIFY_CENTER); }

        Tasten.marken(dc, seite.equals("start")
            ? [[:start, :haken, true], [:up, null, false], [:down, null, false]]
            : [[:start, :haken, true], [:back, :zurueck, false], [:up, null, false], [:down, null, false]]);
        Hinweis.zeichne(dc);
    }

    hidden function eintrag(dc, e, cy) {
        var d = (cy - 96).abs(), mitte = d < 20;
        var f = 1 - d / 192.0 * 0.9;
        if (f < 0.72) { f = 0.72; }
        var b = e[4] == 2 ? 96.0 : (mitte ? 168.0 : 150.0 * f), h = mitte ? hoehe(e) : 30.0;
        var x0 = 96 - b / 2;
        R.pille(dc, x0, cy - h / 2, b, h, mitte ? R.PILLE_MITTE : R.PILLE, mitte ? (R.mip ? null : R.RAND) : R.RAND);
        if (e[4] == 2) { R.text(dc, 96, cy, R.fk, e[0], mitte ? R.WEISS : R.GRAU, Graphics.TEXT_JUSTIFY_CENTER); return; }
        if (!mitte) {   // über und unter der Mitte: nur Symbol und Name, eine Zeile (MIP hat wenig Schriftgrößen)
            var tx2 = x0 + 10;
            if (e[2] != null) {
                var ir2 = 9.5, ix2 = x0 + 5 + ir2;
                S.zeichne(dc, e[2], ix2, cy, ir2 * 1.2, e[3] ? R.ORANGE : R.GRAU);
                tx2 = ix2 + ir2 + 5;
            }
            R.text(dc, tx2, cy, R.fk, R.kuerzen(dc, e[0], R.fk, x0 + b - 8 - tx2), R.GRAU, Graphics.TEXT_JUSTIFY_LEFT);
            return;
        }
        var tx = x0 + 11;
        if (e[2] != null) {
            var ir = 13.0, ix = x0 + 5 + ir;
            R.kreis(dc, ix, cy, ir, e[3] ? R.ORANGE : R.KREIS);
            S.zeichne(dc, e[2], ix, cy, ir * 1.1, e[3] ? R.TINTE : R.WEISS);
            tx = ix + ir + 5;
        }
        var maxB = x0 + b - 9 - tx;
        var ft = passend(dc, e[0], e[4] == 1 ? 10 : 12, maxB);
        R.text(dc, tx, cy - 7, ft, R.kuerzen(dc, e[0], ft, maxB), R.WEISS, Graphics.TEXT_JUSTIFY_LEFT);
        if (e[1] != null && !"".equals(e[1])) {
            R.text(dc, tx, cy + 8.5, R.fk, R.kuerzen(dc, e[1], R.fk, maxB), R.NEBEN, Graphics.TEXT_JUSTIFY_LEFT);
        }
    }

    // AMOLED: Eintrag wie MenueBildschirm.eintrag (Wear) – Glas-Pille 164 breit, Symbol im Glas-Punkt, Name und Angaben, um sk verkleinert
    hidden function eintragGlas(dc, e, cy, sk, al) {
        var b = (e[4] == 2 ? 96.0 : 164.0) * sk, h = hoehe(e) * sk;
        var x0 = 96 - b / 2;
        R.glasPille(dc, x0, cy - h / 2, b, h, e[4] == 1, al);
        if (e[4] == 2) { R.text(dc, 96, cy, R.schrift(9.5 * sk, false), e[0], R.matt(R.WEISS, al), Graphics.TEXT_JUSTIFY_CENTER); return; }
        var tx = x0 + 14 * sk;
        if (e[2] != null) {
            var ir = 19 * sk, ix = x0 + (7 + 19) * sk;
            if (e[3]) { R.kreis(dc, ix, cy, ir, R.matt(R.ORANGE, al)); }
            else { R.glasPunkt(dc, ix, cy, ir, 0x2E * al, 0xFFFFFF); }
            R.roh = e[3];
            S.zeichne(dc, e[2], ix, cy, ir, R.matt(R.WEISS, al));
            R.roh = false;
            tx = ix + ir + 8 * sk;
        }
        var maxB = x0 + b - 12 * sk - tx;
        var ft = passend(dc, e[0], (e[4] == 1 ? 10 : 12.5) * sk, maxB);
        var zwei = e[1] != null && !"".equals(e[1]);
        R.text(dc, tx, zwei ? cy - 7 * sk : cy, ft, R.kuerzen(dc, e[0], ft, maxB), R.matt(R.WEISS, al), Graphics.TEXT_JUSTIFY_LEFT);
        if (zwei) {
            var fu = R.schrift(8 * sk, false);
            R.text(dc, tx, cy + 9 * sk, fu, R.kuerzen(dc, e[1], fu, maxB), R.matt(0xB8B8B8, al), Graphics.TEXT_JUSTIFY_LEFT);
        }
    }

    // Lange Namen erst kleiner (bis zur kleinsten Schrift), dann gekürzt – wie „schrift()“ auf Wear
    hidden function passend(dc, t, g, maxR) {
        var vorher = null;
        for (var k = 1.0; k > 0.6; k -= 0.12) {
            var f = R.schrift(g * k, false);
            if (f == vorher) { continue; }
            vorher = f;
            if (dc.getTextWidthInPixels(t, f) <= maxR * R.s) { return f; }
        }
        return R.fk;
    }
}

class MenueDelegate extends WatchUi.BehaviorDelegate {
    hidden var v;
    function initialize(view) { BehaviorDelegate.initialize(); v = view; }
    function onNextPage() { v.schritt(1); return true; }
    function onPreviousPage() { v.schritt(-1); return true; }
    function onSelect() { v.waehle(); return true; }
    function onBack() { return v.zurueck(); }
    function onTap(e) { var p = e.getCoordinates(); v.tippen(p[0], p[1]); return true; }
}
