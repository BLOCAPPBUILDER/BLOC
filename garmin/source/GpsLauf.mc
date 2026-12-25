// Lauf oder Fahrt ohne Handy: die Uhr misst mit ihrem eigenen GPS (wie GpsLauf.java der Wear-Uhr, docs/GARMIN-PLAN.md 9.5).
// Filter wie auf dem Handy (runPunkt, runKalman in js/16-lauf.js), damit Strecke und Pace gleich sind. Ans Handy gehen die rohen Messpunkte;
// es rechnet den Lauf daraus mit seiner eigenen Auswertung. Die Punkte landen laufend im Uhr-Speicher (je 20 Punkte ein Stück),
// bricht die App ab, wird der Lauf beim nächsten Start gerettet (LaufPost).
// Garmin meldet keine Genauigkeit in Metern, nur Stufen: gut ≈ 5 m, brauchbar ≈ 12 m, schwach ≈ 40 m (zählt nicht).
import Toybox.Application;
import Toybox.Communications;
import Toybox.Lang;
import Toybox.Math;
import Toybox.Position;
import Toybox.System;

class GpsLauf {
    const GENAU = 35.0, STUECK = 20, KEIN = -999999;

    var rad = false, typ = "frei", art = "lauf", werte = {};
    hidden var melder;
    var laeuft = false, genau = -1.0;
    hidden var genauZeit = 0;
    var start = 0l;
    hidden var pauseAb = 0l, pausenMs = 0l;
    // Auto-Pause wie auf dem Handy (runAutoPruefen, runAutoWeiter)
    hidden var auto = false, lastMove = 0l, letzterFix = 0l, regung = 0, pausePos = null, movePos = null;
    hidden var pausen = [];
    var dist = 0.0;
    hidden var pts = [], letzte = null, letzteTs = 0l, verlauf = [], splits = [], tZ = 0.0;
    // Speicher: Kennung, Puffer (flach: dt, dLat·1e7, dLon·1e7, acc·10, speed·100, alt·10), Stücke
    var pre = "";
    hidden var puffer = [], teile = 0, punkte = 0, lt = 0l, la = 0, lo = 0;
    // Ziel, Intervalle, Pace-Vorgabe, Coach
    hidden var zielM = 0.0, zielMs = 0, zielPace = 0, n100 = 0, t100 = 0.0, halb = false, schluss = false, ziel = false;
    var plan = [];
    hidden var abI = 0, tick = 0, abD0 = 0.0, abT0 = 0, vJetzt = 0.0;
    var grenze = 0;
    hidden var ueber = 0, unter = 0, ruheBis = 0, coachN = 0, hoch = false;
    var puls = 0;
    hidden var kal = null;

    // melder: Methode (text, art) – art 0 Hinweis, 1 Puls zu hoch, 2 Puls passt, 3 Phase, 4 zu langsam, 5 Tick, 6 Auto-Pause, 7 Pause-Phase, 8 Ansage
    function initialize(istRad, t, w, g, m) {
        rad = istRad; typ = t == null ? "frei" : t; werte = w instanceof Dictionary ? w : {}; melder = m;
        grenze = typ.equals("locker") || typ.equals("lang") ? g : 0;
        var gehLauf = typ.equals("gehen") && "gehlauf".equals(werte["art"]);
        art = rad ? "rad" : typ.equals("gehen") && !gehLauf ? "gehen" : "lauf";
        if (typ.equals("tempo") && !rad) { zielM = km(zahl("km")) * 1000; zielPace = zahl("pace"); }
        else if (typ.equals("locker") || typ.equals("lang")) {
            if ("km".equals(werte["art"])) { zielM = km(zahl("km")) * 1000; } else { zielMs = zahl("min") * 60000; }
        } else if (art.equals("gehen")) { zielMs = zahl("min") * 60000; }
        if (werte["zielKm"] != null) { zielM = werte["zielKm"].toFloat() * 1000; }   // Ziel aus dem Kalendertermin
        else if (werte["zielMin"] != null) { zielMs = werte["zielMin"].toNumber() * 60000; }
        if (gehLauf) {
            var lz = zahl("lauf"), gz = zahl("geh");
            for (var i = 0; i < 100; i++) { plan.add([T("Laufen", "Run"), 0, lz < 10 ? 60 : lz, false, false]); plan.add([T("Gehen", "Walk"), 0, gz < 10 ? 60 : gz, false, false]); }
        } else if (werte["n"] != null && werte["wert"] != null) {
            var n = zahl("n"); if (n < 1) { n = 1; }
            ab(rad ? T("Einfahren", "Warm-up") : T("Einlaufen", "Warm-up"), "ein");
            for (var i = 1; i <= n; i++) { ab(T("Intervall ", "Interval ") + i + "/" + n, "wert"); if (i < n) { ab(T("Pause", "Rest"), "pWert"); } }
            ab(rad ? T("Ausfahren", "Cool-down") : T("Auslaufen", "Cool-down"), "aus");
        }
    }

    hidden function zahl(k) { var v = werte[k]; return v == null ? 0 : v.toNumber(); }
    hidden function km(v) { return rad ? v.toFloat() : v >= 42 ? 42.195 : v == 21 ? 21.0975 : v.toFloat(); }
    // „werte“ enthält zu jedem Wert die Einheit unter „…_f“ (m oder zeit)
    hidden function ab(name, k) {
        var v = zahl(k);
        if (v <= 0) { return; }
        var m = "m".equals(werte[k + "_f"]);
        plan.add([name, m ? v : 0, m ? 0 : v, k.equals("pWert"), k.equals("wert")]);
    }

    // ---------- Ablauf ----------
    static function hatGps() { return Toybox has :Position; }

    function suchen() {
        try { Position.enableLocationEvents(Position.LOCATION_CONTINUOUS, method(:ort)); return true; } catch (e) { return false; }
    }

    function los() {
        if (laeuft) { return; }
        laeuft = true;
        start = Tr.jetztMs(); lastMove = start; lt = start; la = 0; lo = 0;
        pre = "L" + start;
        try { Application.Storage.setValue("la", pre); } catch (e) { }
        kopf(false);
        if (plan.size() > 0) { melder.invoke(plan[0][0], 3); }
    }

    function pause() {
        auto = false;
        if (pauseAb > 0) { return; }
        pauseAb = Tr.jetztMs();
        kopf(false);
    }
    function weiter() {
        if (pauseAb == 0) { return; }
        var j = Tr.jetztMs();
        pausen.add([pauseAb, j]);
        pausenMs += j - pauseAb;
        pauseAb = 0l; auto = false; regung = 0; lastMove = j; movePos = null;
        letzte = null; kal = null;
        kopf(false);
    }
    function pausiert() { return pauseAb > 0; }

    hidden function autoPruefen(j) {
        if (!gEinst["ap"] || pauseAb > 0 || letzte == null || j - lastMove < 10000 || j - letzterFix > 3000) { return; }   // ohne frische Messung heißt Stille nicht Stillstand
        if (abI < plan.size() && plan[abI][3]) { return; }   // Trab- oder Gehpause: im Stand läuft sie weiter
        pauseAb = lastMove > start ? lastMove : start; auto = true; regung = 0; pausePos = letzte;
        kopf(false);
        melder.invoke("Auto-Pause", 6);
    }
    hidden function autoWeiter(lat, lon, acc, speed) {
        regung = speed >= 0.6 ? regung + 1 : 0;
        var weg = pausePos != null && acc <= GENAU ? meter(pausePos, [lat, lon]) : 0;
        if (regung < 3 && speed < 1 && weg < (acc > 8 ? acc : 8)) { return; }
        weiter();
        melder.invoke(T("Weiter geht’s", "Let’s go on"), 6);
    }

    function zeit() {
        if (!laeuft) { return 0; }
        return ((pauseAb > 0 ? pauseAb : Tr.jetztMs()) - start - pausenMs).toNumber();
    }

    // GPS aus; speichern = ins Fach „wartet aufs Handy“ (nur ab 50 m), sonst alles weg
    function ende(speichern) {
        try { Position.enableLocationEvents(Position.LOCATION_DISABLE, null); } catch (e) { }
        if (!laeuft) { return false; }
        laeuft = false;
        var ok = speichern && dist >= 50;
        if (ok) {
            if (pauseAb > 0) { pausen.add([pauseAb, lt > pauseAb ? lt : pauseAb]); }
            stueck();
            kopf(true);
            LaufPost.hinzu(pre);
        } else {
            LaufPost.loeschen(pre);
        }
        try { Application.Storage.deleteValue("la"); } catch (e) { }
        return ok;
    }

    // Kopf: alles außer den Punkten; z = zu (fertig oder abgebrochen)
    hidden function kopf(zu) {
        if ("".equals(pre)) { return; }
        try {
            Application.Storage.setValue(pre + "k", {"id" => "uhr" + start, "start" => start, "art" => art, "typ" => typ, "werte" => werte,
                "p" => pausen, "a" => pauseAb, "n" => teile, "e" => lt, "z" => zu, "pt" => punkte});
        } catch (e) { }
    }
    hidden function stueck() {
        if (puffer.size() == 0) { return; }
        try { Application.Storage.setValue(pre + "c" + teile, puffer); teile++; puffer = []; kopf(false); } catch (e) { }
    }

    // ---------- Messpunkte ----------
    function ort(info) {
        var q = info.accuracy;
        genau = q == Position.QUALITY_GOOD ? 5.0 : q == Position.QUALITY_USABLE ? 12.0 : q == Position.QUALITY_POOR ? 40.0 : 99.0;
        genauZeit = System.getTimer();
        if (!laeuft || info.position == null || q == Position.QUALITY_LAST_KNOWN || q == Position.QUALITY_NOT_AVAILABLE) { return; }
        var d = info.position.toDegrees(), lat = d[0].toDouble(), lon = d[1].toDouble();
        var ts = Tr.jetztMs(), sp = info.speed != null ? info.speed.toFloat() : -1.0;
        letzterFix = ts;
        if (pauseAb > 0) { if (auto) { autoWeiter(lat, lon, genau, sp); } return; }
        if (ts <= lt) { return; }
        if (sp >= 0.6 && genau <= GENAU) { lastMove = ts; }
        var ila = rund(lat * 10000000), ilo = rund(lon * 10000000);
        puffer.add((ts - lt).toNumber()); puffer.add(ila - la); puffer.add(ilo - lo);
        puffer.add((genau * 10).toNumber()); puffer.add(sp < 0 ? -1 : rund(sp * 100));
        puffer.add(info.altitude != null ? rund(info.altitude * 10) : KEIN);
        lt = ts; la = ila; lo = ilo; punkte++;
        if (puffer.size() >= STUECK * 6) { stueck(); }
        punkt(ts, lat, lon, genau, sp);
    }
    hidden function rund(v) { return (v >= 0 ? v + 0.5 : v - 0.5).toNumber(); }

    function signal() { return genau >= 0 && System.getTimer() - genauZeit < 8000; }

    hidden function punkt(ts, lat, lon, acc, speed) {
        if (acc > GENAU) { return; }
        vJetzt = speed > 0 ? speed : 0.0;
        var p = kalman(lat, lon, acc, ts);
        if (letzte == null) { letzte = p; letzteTs = ts; if (pts.size() == 0) { pts.add(p); } return; }
        var dt = (ts - letzteTs) / 1000.0;
        if (dt <= 0) { return; }
        var d = meter(letzte, p);
        var still = speed >= 1.2 ? (acc * 0.3 > 2 ? acc * 0.3 : 2) : (acc * 0.5 > 3 ? acc * 0.5 : 3);
        if (d < still) { return; }                         // Rauschen im Stand
        if (d / dt > (rad ? 25 : 12)) { return; }           // Sprung
        var vor = dist, nun = (ts - start - pausenMs).toFloat();
        if (speed < 0 || speed >= 0.5 || (movePos != null && meter(movePos, p) > (acc * 1.5 > 15 ? acc * 1.5 : 15))) { lastMove = Tr.jetztMs(); movePos = p; }
        if (movePos == null) { movePos = p; }
        dist += d; letzte = p; letzteTs = ts;
        while (Math.floor(dist / 1000) > splits.size()) {
            var n = splits.size() + 1, a = (n * 1000 - vor) / (dist - vor);
            var t = (tZ + a * (nun - tZ)), kmMs = t - (n > 1 ? splits[n - 2] : 0);
            splits.add(t);
            melder.invoke("km " + n + " · " + (rad ? komma(3600000.0 / kmMs) + " km/h" : Tr.mmss((kmMs / 1000 + 0.5).toNumber()) + " /km"), 0);
            var je = ansageJe();
            if (je > 0 && n % je == 0) { melder.invoke(ansage(n), 8); }   // gesprochen wie auf dem Handy (übers Handy)
        }
        while (Math.floor(dist / 100) > n100) {   // Zielpace: alle 100 m, wie auf dem Handy
            n100++;
            var a2 = (n100 * 100 - vor) / (dist - vor), tc = tZ + a2 * (nun - tZ), seg = (tc - t100) / 1000 * 10;
            t100 = tc;
            if (zielPace > 0 && plan.size() == 0 && n100 > 1 && (seg - zielPace + 0.5).toNumber() > 5) { melder.invoke(T("Etwas schneller · Ziel ", "A bit faster · target ") + Tr.mmss(zielPace), 4); }
        }
        tZ = nun;
        if (pts.size() == 0 || meter(pts[pts.size() - 1], p) >= 3) {
            pts.add(p);
            if (pts.size() > 360) { var neu = []; for (var i = 0; i < pts.size(); i += 2) { neu.add(pts[i]); } pts = neu; }   // Speicher der Uhr: Strecke ausdünnen
        }
        verlauf.add([nun, dist]);
        while (verlauf.size() > 2 && nun - verlauf[1][0] > 60000) { verlauf = verlauf.slice(1, null); }
    }

    static function meter(a, b) {
        var r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
        var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        var w = Math.sqrt(h); if (w > 1) { w = 1.0; }
        return (2 * 6371000 * Math.asin(w)).toFloat();
    }

    // Kalman-Filter wie runKalman: kal = [lat0, lon0, mx, ts, x(p v a b c), y(p v a b c)]
    hidden function kalman(lat, lon, acc, ts) {
        var my = 111320.0d, mx = my * Math.cos(lat * Math.PI / 180), r2 = (acc > 3 ? acc : 3.0) * (acc > 3 ? acc : 3.0);
        if (kal == null || ts <= kal[3] || ts - kal[3] > 15000) {
            kal = [lat, lon, mx, ts, 0.0d, 0.0d, r2, 0.0d, 4.0d, 0.0d, 0.0d, r2, 0.0d, 4.0d];
            return [lat, lon];
        }
        var dt = (ts - kal[3]) / 1000.0d, q = 2.25d;
        var z = [(lon - kal[1]) * kal[2], (lat - kal[0]) * my];
        for (var i = 0; i < 2; i++) {
            var o = 4 + i * 5;
            kal[o] += kal[o + 1] * dt;
            var a = kal[o + 2] + dt * (2 * kal[o + 3] + dt * kal[o + 4]) + q * dt * dt * dt * dt / 4, b = kal[o + 3] + dt * kal[o + 4] + q * dt * dt * dt / 2, c = kal[o + 4] + q * dt * dt;
            var s = a + r2, k0 = a / s, k1 = b / s, e = z[i] - kal[o];
            kal[o] += k0 * e; kal[o + 1] += k1 * e;
            kal[o + 2] = (1 - k0) * a; kal[o + 3] = (1 - k0) * b; kal[o + 4] = c - k1 * b;
        }
        kal[3] = ts;
        return [kal[0] + kal[9] / my, kal[1] + kal[4] / kal[2]];
    }

    // ---------- jede Sekunde ----------
    function sekunde(p) {
        if (p > 0) { puls = p; }
        if (laeuft) { autoPruefen(Tr.jetztMs()); }
        if (!laeuft || pauseAb > 0) { ueber = 0; return; }
        var z = zeit(), j = System.getTimer();
        // Intervalle
        while (abI < plan.size()) {
            var a = plan[abI];
            var um = a[1] > 0 ? dist - abD0 >= a[1] : z - abT0 >= a[2] * 1000;
            if (!um) {
                var rest = a[1] > 0 ? 99 : a[2] - (z - abT0) / 1000;
                if (rest <= 3 && rest > 0 && tick != rest) { tick = rest; melder.invoke("", 5); }
                break;
            }
            if (a[1] > 0) { abD0 += a[1]; abT0 = z; } else { abT0 += a[2] * 1000; abD0 = dist; }
            abI++; tick = 0; lastMove = Tr.jetztMs();   // nach einer Gehpause im Stand nicht sofort in die Auto-Pause
            melder.invoke(abI < plan.size() ? plan[abI][0] : T("Intervalle fertig ✓", "Intervals done ✓"), abI >= plan.size() || plan[abI][3] ? 7 : 3);
        }
        // Ziel
        var nachKm = zielM > 0;
        if (nachKm || zielMs > 0) {
            var soll = nachKm ? zielM : zielMs.toFloat(), ist = nachKm ? dist : z.toFloat(), rest2 = soll - ist;
            if (rest2 <= 0) { if (!ziel) { ziel = true; halb = true; schluss = true; melder.invoke(T("Ziel erreicht ✓", "Goal reached ✓"), 0); } }
            else if (!schluss && (nachKm ? soll >= 4000 && rest2 <= 1000 : soll >= 1200000 && rest2 <= 300000)) { schluss = true; halb = true; melder.invoke(nachKm ? T("Noch 1 km", "1 km to go") : T("Noch 5 Minuten", "5 minutes to go"), 0); }
            else if (!halb && ist >= soll / 2) { halb = true; if (nachKm ? soll >= 3000 : soll >= 600000) { melder.invoke(T("Hälfte geschafft", "Half way"), 0); } }
        }
        // Coach (wie js/16e-coach.js)
        if (grenze <= 0) { return; }
        if (puls <= 0) { ueber = 0; unter = 0; return; }
        if (puls > grenze + 2) {
            unter = 0;
            if (z < 300000) { ueber = 0; return; }
            if (ueber == 0) { ueber = j; }
            if (j - ueber >= 30000 && j >= ruheBis) {
                ruheBis = j + (coachN == 0 ? 240000 : coachN == 1 ? 480000 : 960000);
                coachN++; ueber = 0; hoch = true;
                melder.invoke(T("Etwas ruhiger · Puls ", "A little easier · HR ") + puls + T(" (bis ", " (up to ") + grenze + ")", 1);
            }
        } else {
            ueber = 0;
            if (hoch && puls <= grenze) {
                if (unter == 0) { unter = j; }
                if (j - unter >= 20000) { hoch = false; unter = 0; melder.invoke(T("Puls passt wieder · ", "Heart rate fits again · ") + puls + " ✓", 2); }
            }
        }
    }

    // ---------- Anzeige ----------
    static function komma(v) { var s = v.format("%.1f"); return "en".equals(gIdx == null ? null : gIdx["lang"]) ? s : Tr.zeichenErsetzen(s, ".", ","); }
    static function km2(m) { var s = (m / 1000.0).format("%.2f"); return "en".equals(gIdx == null ? null : gIdx["lang"]) ? s : Tr.zeichenErsetzen(s, ".", ","); }
    function kmText() { return km2(dist); }
    function tempo() {
        var s, m;
        if (verlauf.size() < 2) { s = zeit() / 1000.0; m = dist; }
        else { var a = verlauf[0], b = verlauf[verlauf.size() - 1]; s = (b[0] - a[0]) / 1000; m = b[1] - a[1]; }
        if (m < 20 || s <= 0) { return "–"; }
        if (rad) { var v = m / 1000 / (s / 3600); return v > 99.9 ? "–" : komma(v); }
        var p = (s / (m / 1000) + 0.5).toNumber();
        return p >= 3600 ? "–" : Tr.mmss(p);
    }
    // Ø-Pace bzw. Ø-Tempo
    static function schnitt(istRad, m, ms) {
        if (m < 20 || ms <= 0) { return "–"; }
        if (istRad) { return komma(m / 1000 / (ms / 3600000.0)); }
        var p = (ms / m + 0.5).toNumber();
        return p >= 3600 ? "–" : Tr.mmss(p);
    }
    function abschnitt() {
        if (abI >= plan.size()) { return ""; }
        var a = plan[abI];
        if (a[1] > 0) { var r = ((a[1] - (dist - abD0)) / 10 + 0.5).toNumber() * 10; return a[0] + " · " + (r < 0 ? 0 : r) + " m"; }
        return a[0] + " · " + Tr.mmss(Math.ceil((a[2] * 1000 - (zeit() - abT0)) / 1000.0).toNumber());
    }
    // Läufer mit der Zielpace (wie laeuferAbstand in js/16f-taktgeber.js): + = Meter voraus, − = zurück, null = gerade keine Zielpace. In Intervallen je Belastung neu ab 0
    function jagd() {
        if (rad || !laeuft) { return null; }
        var p = zielPace, d0 = 0.0, t0 = 0;
        if (plan.size() > 0) {
            if (abI >= plan.size() || !plan[abI][4]) { return null; }
            p = zahl("pace"); d0 = abD0; t0 = abT0;
        } else if (zielM > 0 && dist >= zielM) { return null; }
        if (p <= 0) { return null; }
        var n = zeit(), seit = (n - tZ) / 1000.0;
        var m = dist + (seit > 0 && seit < 4 ? seit * vJetzt : 0.0) - d0 - (n - t0) / p.toFloat();
        return Math.round(m).toNumber();
    }
    // Strecke für die Karte: höchstens 90 Punkte, auf 0–1000 gebracht [x, y, x, y …]
    function weg() {
        var n = pts.size();
        if (n < 2) { return []; }
        var st = Math.ceil(n / 89.0).toNumber(); if (st < 1) { st = 1; }
        var l = [];
        for (var i = 0; i < n; i += st) { l.add(pts[i]); }
        if (l[l.size() - 1] != pts[n - 1]) { l.add(pts[n - 1]); }
        var mx = Math.cos(pts[0][0] * Math.PI / 180), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (var i = 0; i < l.size(); i++) {
            var x = l[i][1] * mx, y = -l[i][0];
            if (x < x0) { x0 = x; } if (x > x1) { x1 = x; } if (y < y0) { y0 = y; } if (y > y1) { y1 = y; }
        }
        var g = x1 - x0 > y1 - y0 ? x1 - x0 : y1 - y0;
        if (g <= 0) { return []; }
        var w = [];
        for (var i = 0; i < l.size(); i++) { w.add(((l[i][1] * mx - x0) / g * 1000).toNumber()); w.add(((-l[i][0] - y0) / g * 1000).toNumber()); }
        return w;
    }

    // ---------- Ansagen (wie runAnsageText auf dem Handy; kcal und Höhenmeter rechnet nur das Handy) ----------
    static function ansageJe() { var a = gIdx == null ? null : gIdx["ansage"]; return a instanceof Dictionary && a["je"] != null ? a["je"].toNumber() : 0; }
    static function ansageHat(k) { var a = gIdx == null ? null : gIdx["ansage"]; return a instanceof Dictionary && a["was"] instanceof Array && a["was"].indexOf(k) >= 0; }
    static function en() { return "en".equals(gIdx == null ? null : gIdx["lang"]); }
    static function sprechPace(sek, m) {
        var p = (sek / (m / 1000) + 0.5).toNumber(), mi = p / 60, s = p % 60;
        return en() ? mi + " minutes" + (s > 0 ? " " + s + " seconds" : "") : mi + " Minuten" + (s > 0 ? " " + s + " Sekunden" : "");
    }
    static function sprechKmh(ms, m) { var z = ((m / 1000) / (ms / 3600000.0)).format("%.1f"); return en() ? z + " kilometres per hour" : Tr.zeichenErsetzen(z, ".", ",") + " Kilometer pro Stunde"; }
    static function sprechZeit(ms) {
        var s = (ms / 1000.0 + 0.5).toNumber(), h = s / 3600, m = s % 3600 / 60, x = s % 60, b = "";
        if (h > 0) { b += h + (en() ? " hours " : " Stunden "); }
        if (m > 0) { b += m + (en() ? " minutes " : " Minuten "); }
        if (x > 0 && h == 0) { b += x + (en() ? " seconds" : " Sekunden"); }
        return b;
    }
    // Ansage nach k Kilometern; leer = nur ein Ton
    function ansage(k) {
        var je = ansageJe(); if (je > k) { je = k; } if (je < 1) { je = 1; }
        var bis = splits[k - 1], seg = bis - (k - je > 0 ? splits[k - je - 1] : 0), l = [];
        if (ansageHat("km")) { l.add(en() ? k + (k == 1 ? " kilometre." : " kilometres.") : k + " Kilometer."); }
        if (ansageHat("pace")) { l.add(rad ? (en() ? "Speed " : "Tempo ") + sprechKmh(seg, je * 1000) + "." : "Pace " + sprechPace(seg / 1000.0, je * 1000) + (en() ? " per kilometre." : " pro Kilometer.")); }
        if (ansageHat("schnitt")) { l.add((en() ? "Average " : "Durchschnitt ") + (rad ? sprechKmh(bis, k * 1000) : sprechPace(bis / 1000.0, k * 1000)) + "."); }
        if (ansageHat("zeit")) { l.add((en() ? "Time " : "Zeit ") + sprechZeit(bis) + "."); }
        if (ansageHat("puls") && puls > 0) { l.add((en() ? "Heart rate " : "Puls ") + puls + "."); }
        var t = "";
        for (var i = 0; i < l.size(); i++) { t += (i > 0 ? " " : "") + l[i]; }
        return t;
    }
    // Am Ende: die Gesamtwerte
    function schlussText() {
        var ms = zeit(), k = kmText();
        var b = en() ? (rad ? "Ride" : "Run") + " finished. " + k + " kilometres. " : (rad ? "Fahrt" : "Lauf") + " beendet. " + k + " Kilometer. ";
        b += (en() ? "Time " : "Zeit ") + sprechZeit(ms) + ". ";
        if (dist >= 100) { b += (en() ? "Average " : "Durchschnitt ") + (rad ? sprechKmh(ms, dist) : sprechPace(ms / 1000.0, dist) + (en() ? " per kilometre" : " pro Kilometer")) + "."; }
        return b;
    }
}

// Läufe der Uhr fürs Handy: liegen im Speicher, bis das Handy „lok“ meldet. Gesendet in Stücken nacheinander (je höchstens 60 Punkte).
// Uhr → Handy { art:"lt", id, i, n, f:[[dt, dLat, dLon, acc·10, speed·100, alt·10?] …], kopf (nur Teil 0) }; Handy → Uhr { art:"lok", id }.
module LaufPost {
    var sendet = null, teil = 0, anzahl = 0, stuecke = 0;

    function liste() { var l = Application.Storage.getValue("lo"); return l instanceof Array ? l : []; }
    function wartend() { return liste().size(); }

    function hinzu(pre) {
        var l = liste();
        if (l.indexOf(pre) < 0) { l.add(pre); }
        while (l.size() > 5) { loeschen(l[0]); l = liste(); }   // höchstens 5 warten, der älteste fällt weg
        try { Application.Storage.setValue("lo", l); } catch (e) { }
        schicken();
    }

    function loeschen(pre) {
        var k = Application.Storage.getValue(pre + "k");
        var n = k instanceof Dictionary && k["n"] != null ? k["n"] : 0;
        for (var i = 0; i <= n + 1; i++) { Application.Storage.deleteValue(pre + "c" + i); }
        Application.Storage.deleteValue(pre + "k");
        var l = liste(), neu = [];
        for (var i = 0; i < l.size(); i++) { if (!pre.equals(l[i])) { neu.add(l[i]); } }
        try { Application.Storage.setValue("lo", neu); } catch (e) { }
    }

    // Beim Start der App: ein Lauf, der nicht zu Ende kam (App beendet, Akku leer), wird gerettet (ab 20 Punkten)
    function pruefen() {
        var pre = Application.Storage.getValue("la");
        if (pre == null) { return false; }
        Application.Storage.deleteValue("la");
        var k = Application.Storage.getValue(pre + "k");
        if (!(k instanceof Dictionary) || k["pt"] == null || k["pt"] < 20) { loeschen(pre); return false; }
        k["z"] = true;
        if (k["a"] != null && k["a"] > 0) { k["p"].add([k["a"], k["e"] > k["a"] ? k["e"] : k["a"]]); }
        try { Application.Storage.setValue(pre + "k", k); } catch (e) { }
        hinzu(pre);
        return true;
    }

    // Erstes wartendes Stück fürs Handy; eins nach dem anderen, Antwort „lok“ löscht
    function schicken() {
        if (sendet != null || !System.getDeviceSettings().phoneConnected) { return; }
        var l = liste();
        if (l.size() == 0) { return; }
        var k = Application.Storage.getValue(l[0] + "k");
        if (!(k instanceof Dictionary)) { loeschen(l[0]); return; }
        sendet = l[0]; teil = 0; stuecke = k["n"]; anzahl = (stuecke + 2) / 3; if (anzahl < 1) { anzahl = 1; }
        naechstes();
    }
    function naechstes() {
        if (sendet == null) { return; }
        if (teil >= anzahl) { sendet = null; return; }   // alles unterwegs: auf „lok“ warten
        var k = Application.Storage.getValue(sendet + "k"), f = [];
        for (var c = teil * 3; c < teil * 3 + 3 && c < stuecke; c++) {
            var p = Application.Storage.getValue(sendet + "c" + c);
            if (!(p instanceof Array)) { continue; }
            for (var i = 0; i + 5 < p.size(); i += 6) {
                f.add(p[i + 5] == GpsLauf.KEIN ? [p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4]] : [p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]]);
            }
        }
        var m = {"art" => "lt", "id" => k["id"], "i" => teil, "n" => anzahl, "f" => f};
        if (teil == 0) { m["kopf"] = {"v" => 1, "id" => k["id"], "start" => k["start"], "ende" => k["e"], "art" => k["art"], "typ" => k["typ"], "werte" => k["werte"], "p" => k["p"]}; }
        teil++;
        try { Communications.transmit(m, null, new PostHoerer()); } catch (e) { sendet = null; }
    }
    function fehler() { sendet = null; }

    // Handy hat den Lauf gespeichert
    function ok(id) {
        var l = liste();
        for (var i = 0; i < l.size(); i++) {
            var k = Application.Storage.getValue(l[i] + "k");
            if (k instanceof Dictionary && id != null && id.equals(k["id"])) { loeschen(l[i]); break; }
        }
        sendet = null;
        schicken();
    }
}

class PostHoerer extends Communications.ConnectionListener {
    function initialize() { ConnectionListener.initialize(); }
    function onComplete() { LaufPost.naechstes(); }
    function onError() { LaufPost.fehler(); }
}
