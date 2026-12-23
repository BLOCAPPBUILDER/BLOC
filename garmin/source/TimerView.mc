// Timer und Intervall wie TimerBildschirm (Wear), docs/GARMIN-PLAN.md Abschnitt 6.
// Außen der Bogen = Restzeit der Phase, Linse mit Phase und Countdown (mit Übungen: Strichfigur), links Runde, rechts Puls, unten „als Nächstes“.
// Tasten: START = Pause/weiter, BACK = X (zweimal = abbrechen), DOWN = überspringen. Touch: drei Knöpfe wie Wear.
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.System;
import Toybox.WatchUi;

class TimerView extends WatchUi.View {
    hidden var w, s, idx = 0, rest = 0.0, pause = false, letzt = 0, wechsel = 0, piep = -1;
    hidden var anfang = 0, dauer = 0, gemeldet = false, startMs = 0l, mitUeb = false, ueb = [];
    hidden var takt;

    function initialize(workout) {
        View.initialize();
        w = workout;
        s = w["s"] instanceof Array ? w["s"] : [];
        if (s.size() == 0 || !"done".equals(s[s.size() - 1][0])) { s.add(["done", 0, "", "", "", 1, 1]); }   // ohne „done“ am Ende fügt die Uhr es an
        for (var i = 0; i < s.size(); i++) {
            var n = s[i][2];
            if (n != null && !"".equals(n)) { mitUeb = true; if (ueb.indexOf(n) < 0) { ueb.add(n); } }
        }
        rest = s[0][1].toFloat();
        letzt = System.getTimer(); wechsel = letzt; anfang = letzt;
        startMs = Tr.jetztMs();
        takt = new Takt();
        Tr.vib(60);
        Tr.ton(tonArt(s[0][0]));
    }

    function onShow() { takt.an(200); Tr.pulsStart(); }
    function onHide() { takt.aus(); Tr.pulsStopp(); }

    hidden function st() { return s[idx < s.size() ? idx : s.size() - 1]; }
    function fertig() { return "done".equals(st()[0]); }
    hidden function tonArt(ph) { return ph.equals("work") || ph.equals("done") || ph.equals("prep") ? ph : "rest"; }
    hidden function label(ph) {
        return ph.equals("work") ? T("LOS!", "GO!") : ph.equals("rest") ? T("PAUSE", "REST") : ph.equals("prep") ? T("LOS GEHT'S", "GET READY") : T("FERTIG", "DONE");
    }

    hidden var gehalten = [];   // Zehntelsekunden je beendetem Arbeits-Schritt: daraus trägt das Handy die Sätze eines BLOCs ein (Test 30, 1)
    hidden function weiter() {
        if ("work".equals(st()[0])) { gehalten.add(((st()[1] - (rest > 0 ? rest : 0)) * 10 + 0.5).toNumber()); }
        if (idx < s.size() - 1) { idx++; }
        rest = st()[1].toFloat();
        wechsel = System.getTimer();
        piep = -1;
        if (fertig()) { melden(true); Tr.vib(400); dauer = (System.getTimer() - anfang) / 1000; }
        else { Tr.vib("work".equals(st()[0]) ? 180 : 90); }
        Tr.tonWechsel(tonArt(st()[0]));
    }

    // Wie timerGemacht (Wear): durchlaufene Schritte ans Handy (Warteschlange, bis es bestätigt)
    hidden function melden(ganz) {
        if (gemeldet || w["id"] == null || "".equals(w["id"])) { return; }
        gemeldet = true;
        var d = 0, arbeit = 0, ex = [];
        for (var i = 0; i <= idx && i < s.size(); i++) {
            var x = s[i];
            if (i < idx) { d += x[1]; }
            if (!"work".equals(x[0]) || x[3] == null || "".equals(x[3]) || (i == idx && !ganz && x[1] - rest < 5)) { continue; }
            arbeit += i < idx ? x[1] : (x[1] - rest > 0 ? (x[1] - rest + 0.5).toNumber() : 0);
            if (ex.indexOf(x[3]) < 0) { ex.add(x[3]); }
        }
        if (!fertig()) { d += st()[1] - rest > 0 ? (st()[1] - rest + 0.5).toNumber() : 0; }
        var k = "timer-" + startMs;
        var o = {"art" => "timer", "workout" => w["id"], "id" => "t" + startMs, "at" => Tr.jetztMs(), "fertig" => ganz ? 1 : 0, "dauer" => d, "arbeit" => arbeit, "ex" => ex};
        if (w["id"].find("plan:") == 0) {
            var hn = 0;
            for (var i = 0; i < s.size(); i++) { if ("work".equals(s[i][0])) { hn++; } }
            o["h"] = gehalten; o["hn"] = hn;
        }
        Tr.eintrag(k, o);
    }

    // ---------- Zeichnen ----------
    function onUpdate(dc) {
        var j = System.getTimer();
        if (!pause && !fertig()) {
            rest -= (j - letzt) / 1000.0;   // echte Zeit, auch wenn die Uhr zwischendurch schlief
            var geplant = idx + 1 < s.size() && Tr.tonPlanen(rest, tonArt(s[idx + 1][0]));
            var ganz = Math.ceil(rest).toNumber();
            if (ganz <= 3 && ganz >= 1 && ganz != piep) { piep = ganz; Tr.vib(25); if (!geplant) { Tr.ton("tick"); } }
            for (var n = 0; rest <= 0 && n < 400 && !fertig(); n++) { var zuviel = rest; weiter(); rest += zuviel; }   // Verpasstes nachholen
        }
        letzt = j;
        var x = st(), done = fertig();
        R.setzen(dc);
        R.grund(dc, false);
        var ruht = !done && x[0].find("rest") != null;
        Tr.aussenBogen(dc, done || x[1] <= 0 ? 0 : rest / x[1], "work".equals(x[0]) || ruht ? 1 : 0.55, ruht ? R.pauseTon() : R.WEISS);

        var nameOben = mitUeb && !done && x[2] != null && !"".equals(x[2]);
        Tr.kopf(dc, nameOben ? x[2] : (done ? w["name"] : null));
        var ly = nameOben || done ? 82 : 78;
        Tr.linse(dc, ly, false);
        var blink = pause ? 0.35 + 0.65 * (0.5 + 0.5 * Math.cos(j / 1600.0 * 2 * Math.PI)) : 1.0;
        var zeit = done ? "" : Tr.mmss(Math.ceil(rest).toNumber()), zf = R.matt(R.WEISS, blink);
        var fig = mitUeb && !done && Fig.hat(x[3]);
        if (done) {
            S.zeichne(dc, :haken, 96, ly - 6, 30, R.WEISS);
            R.text(dc, 96, ly + 18, R.fk, T("gut gemacht", "well done"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
        } else if (fig && "work".equals(x[0])) {
            Fig.zeichne(dc, x[3], 96, ly - 12, 38, 1.0, !pause);
            R.text(dc, 96, ly + 20, R.schrift(21, true), zeit, zf, Graphics.TEXT_JUSTIFY_CENTER);
        } else if (fig) {
            Fig.zeichne(dc, x[3], 96, ly - 16, 28, 0.45, false);
            R.text(dc, 96, ly + 4, R.fk, label(x[0]), ruht ? R.pauseText() : R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, ly + 21, R.schrift(19, true), zeit, zf, Graphics.TEXT_JUSTIFY_CENTER);
        } else {
            R.text(dc, 96, ly - 15, R.fk, label(x[0]), "work".equals(x[0]) ? R.ORANGE : ruht ? R.pauseText() : R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, ly + 5, R.schrift(27, true), zeit, zf, Graphics.TEXT_JUSTIFY_CENTER);
            var unter = "rest".equals(x[0]) ? T("kurz erholen", "recover") : x[4];
            if (unter != null && !"".equals(unter) && dc.getTextWidthInPixels(unter, R.fk) <= 64 * R.s) { R.text(dc, 96, ly + 24, R.fk, unter, R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER); }
        }

        // Seiten: Runde und Puls
        // Test 31, 4: Zeit-Übungen aus einem BLOC bringen z = [Satz, von, Wiederholung, von, Seite] mit; eigene Timer zeigen weiter die Runde
        var sz = x.size() > 7 && x[7] instanceof Array && x[7].size() > 1 ? x[7] : null;
        if (sz != null) { Tr.seiteMit(dc, true, sz[0] + "/" + sz[1], T("SATZ", "SET"), :hantel); }
        else { Tr.seiteMit(dc, true, x[5] + "/" + x[6], T("RUNDE", "ROUND"), :wechsel); }
        var p = Tr.pulsJetzt();
        Tr.seiteMit(dc, false, p > 0 ? p.toString() : "--", Tr.pulsText(), :herz);

        if (mitUeb && !done) {
            var an = ueb.indexOf(x[2]), f = [];
            for (var i = 0; i < ueb.size(); i++) { f.add(i < an); }
            Tr.punkte(dc, ueb.size(), an, f);
        }

        // unten: als Nächstes bzw. geschafft
        if (done) {
            Tr.unten(dc, "WORKOUT", T("geschafft ✓ ", "complete ✓ ") + Tr.mmss(dauer), false);
        } else if (sz != null && sz.size() > 4) {   // welche Wiederholung, welche Seite
            var seite = sz[4] == 2 ? T("rechts", "right") : sz[4] == 1 ? T("links", "left") : "";
            Tr.unten(dc, sz[3] > 1 ? T("WIEDERHOLUNG", "REP") : T("SEITE", "SIDE"), sz[3] > 1 ? sz[2] + "/" + sz[3] + ("".equals(seite) ? "" : " · " + seite) : seite, false);
        } else if (idx + 1 < s.size()) {
            var n2 = s[idx + 1], ph = n2[0];
            var was = ph.equals("done") ? T("Fertig", "Done") : ph.equals("rest") ? T("Pause", "Rest") : (mitUeb && n2[2] != null && !"".equals(n2[2]) ? n2[2] : T("Los!", "Go!"));
            Tr.unten(dc, gTasten ? null : T("ALS NÄCHSTES", "UP NEXT"), n2[1] > 0 ? was + " · " + Tr.mmss(n2[1]) : was, false);
        }

        // Bedienung
        if (gTasten) {
            Tasten.marken(dc, done ? [[:start, :haken, true]] : [[:start, pause ? :play : :pause, true], [:back, :x, false], [:down, :weiter, false]]);
            if (!done) { Tr.xRing(dc, Tr.xAnteil()); }
        } else if (done) {
            Tr.knopfGross(dc, R.WEISS, R.TINTE, :haken);
        } else {
            Tr.knopfKlein(dc, Tr.KL_X, :x);
            Tr.xRing(dc, Tr.xAnteil());
            Tr.knopfGross(dc, pause ? R.ORANGE : R.WEISS, pause ? R.WEISS : R.TINTE, pause ? :play : :pause);
            Tr.knopfKlein(dc, Tr.KR_X, :weiter);
        }
        Hinweis.zeichne(dc);
    }

    // ---------- Bedienung: k = 1 X, 2 Mitte, 3 rechts ----------
    function knopf(k) {
        if (fertig()) { if (k == 2 || k == 1) { schliessen(); } return; }
        if (k == 1) {
            if (!Tr.xZweimal(null)) { return; }
            Tr.tonStopp();
            melden(false);
            Tr.vib(250);
            Hinweis.zeige(T("Abgebrochen", "Cancelled"));
            schliessen();
        } else if (k == 3) {
            Tr.tonStopp(); weiter(); Hinweis.zeige(T("Übersprungen", "Skipped"));
        } else if (k == 2) {
            pause = !pause; Tr.tonStopp(); Tr.vib(40);
            Hinweis.zeige(pause ? T("Pausiert", "Paused") : T("Weiter geht’s", "Let’s go on"));
        }
        WatchUi.requestUpdate();
    }
    hidden function schliessen() { takt.aus(); Tr.pulsStopp(); WatchUi.popView(WatchUi.SLIDE_RIGHT); }
}

class TimerDelegate extends WatchUi.BehaviorDelegate {
    hidden var v;
    function initialize(view) { BehaviorDelegate.initialize(); v = view; }
    function onSelect() { v.knopf(2); return true; }
    function onBack() { v.knopf(1); return true; }
    function onNextPage() { if (gTasten) { v.knopf(3); } return true; }
    function onPreviousPage() { return true; }
    function onTap(e) {
        if (gTasten) { return true; }
        var p = e.getCoordinates(), k = Tr.knopfBei(p[0], p[1]);
        if (k > 0) { v.knopf(k); }
        return true;
    }
}
