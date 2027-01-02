// Satz für Satz wie SatzBildschirm und Sitzung (Wear), docs/GARMIN-PLAN.md Abschnitt 7, Tasten nach Abschnitt 12:
// START = Satz eintragen (in der Pause: anhalten/weiter), BACK = X, DOWN = nächste Übung mit offenen Sätzen bzw. Pause beenden, UP = ändern bzw. letzten Satz korrigieren.
// Übung nach Zeit (Test 30): START = Los – 5 s Vorlauf, Countdown über alle Wiederholungen und beide Seiten, der Satz trägt sich selbst ein, nach der Pause läuft der
// nächste von allein. Im Countdown: START anhalten, DOWN überspringen, BACK zweimal = Satz abbrechen. Supersatz: Pause erst nach der Runde.
// Beim Ändern: UP +, DOWN −, START nächstes Feld bzw. fertig, BACK zurück. Touch: Knöpfe und Linse wie Wear, waagerecht wischen = Übung wechseln, auch zu einer fertigen
// (ein Satz mehr als geplant ist erlaubt und steht dann als „3/2“ da).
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
    // Satz nach Zeit: Phase 0 = nicht unterwegs, 1 Vorlauf, 2 Arbeit, 3 Pause zwischen Wiederholungen, 4 Seitenwechsel; ivIst = gehaltene Sekunden dieses Satzes
    hidden var ivPh = 0, ivWdh = 1, ivSeite = 0, ivRest = 0.0, ivD = 1.0, ivIst = 0.0, ivHalt = false, ivWeiter = false, lSoll = 0, lX = false;
    // Sitzung: Kennung fürs Handy und Sätze je Übung; bleibt 4 Stunden nach dem letzten Satz offen
    hidden var sid = "", saetze = {}, letzteMs = 0l, geoeffnet = 0l;
    hidden var takt;

    hidden var frei = false;   // Freies Training: Übungen einzeln aus der Liste, es endet nie von selbst

    // ab: mit dieser Übung beginnen (Freies Training), -1 = die erste offene; schluss: gleich „Training fertig?“ zeigen
    function initialize(workout, ab, schluss) {
        View.initialize();
        w = workout;
        frei = w["frei"] == 1;
        ue = w["uebungen"] instanceof Array ? w["uebungen"] : [];
        leicht = w["leicht"] instanceof Array && w["leicht"].indexOf(heuteTag()) >= 0;
        geoeffnet = Tr.jetztMs();
        sitzungLaden();
        for (var k = 0; k < ue.size(); k++) { if (!fertig(k)) { i = k; break; } }   // nach einer Unterbrechung dort weiter
        if (ab >= 0 && ab < ue.size()) { i = ab; }
        if (ue.size() > 0) { laden(); }
        letzt = System.getTimer(); wechsel = letzt;
        ende = schluss && gesamt() > 0;
        takt = new Takt();
        if (frei) { takt.vorher = method(:rausPruefen); }
        Tr.vib(60);
        if (ende) { return; }
        if (frei ? satz > 1 : gesamt() > 0) { Hinweis.zeige(T("Weiter bei Satz ", "Continue at set ") + satz); }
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
            verfehlt = o["verfehlt"] instanceof Dictionary ? o["verfehlt"] : {};
        } else {
            sid = "u" + geoeffnet; saetze = {}; verfehlt = {}; letzteMs = 0l;
        }
    }
    hidden function sitzungSichern() {
        try { Application.Storage.setValue("sitzung", {"workout" => w["id"], "sid" => sid, "letzte" => letzteMs, "saetze" => saetze, "verfehlt" => verfehlt}); } catch (e) { }
    }
    hidden var verfehlt = {};   // Test 31, 5: je Übung nicht bestandene Sätze, für den Abschluss „3 von 4 Sätzen“
    hidden function verfehltPlus(id, d) { var a = verfehlt[id] == null ? 0 : verfehlt[id]; verfehlt[id] = a + d > 0 ? a + d : 0; }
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
    hidden function geuebt() { var k = saetze.keys(), s = 0; for (var j = 0; j < k.size(); j++) { if (saetze[k[j]] > 0) { s++; } } return s; }
    hidden function allesFertig() { if (frei) { return false; } for (var k = 0; k < ue.size(); k++) { if (!fertig(k)) { return false; } } return true; }
    hidden function naechsteOffene() {
        if (frei) { return i; }
        for (var k = 1; k <= ue.size(); k++) { var j = (i + k) % ue.size(); if (!fertig(j)) { return j; } }
        return i;
    }
    // Test 30, 15: Supersatz oder Zirkel = benachbarte Übungen mit derselben Kennung bl; [erste, letzte]
    hidden function block(k) {
        var b = ue[k]["bl"], a = k, e = k;
        if (b != null && !"".equals(b)) {
            while (a > 0 && b.equals(ue[a - 1]["bl"])) { a--; }
            while (e < ue.size() - 1 && b.equals(ue[e + 1]["bl"])) { e++; }
        }
        return [a, e];
    }
    // im Block ohne Pause weiter: die nächste offene Übung der Runde, -1 = die Runde ist zu Ende
    hidden function rundeWeiter() {
        var e = block(i)[1];
        for (var k = i + 1; k <= e; k++) { if (!fertig(k)) { return k; } }
        return -1;
    }
    // nach der Pause: im Block wieder von vorn, sonst dieselbe Übung bzw. die nächste offene
    hidden function danach() {
        var b = block(i);
        if (b[1] > b[0]) { for (var k = b[0]; k <= b[1]; k++) { if (!fertig(k)) { return k; } } }
        return fertig(i) ? naechsteOffene() : i;
    }

    // ---------- Satz nach Zeit ----------
    hidden function wdhN(x) { var a = zahl(x["n"], 1); return a < 1 ? 1 : a; }
    hidden function jeSeite(x) { return zahl(x["seite"], 0) == 1; }
    hidden function ivStart(vorlauf) {
        if (zuSchwer(u(), zahl(u()["kg"], 0).toFloat())) { return; }
        mod = 0; ivWdh = 1; ivSeite = 0; ivIst = 0.0; ivHalt = false; ivWeiter = false;
        if (vorlauf > 0) { ivPhase(1, vorlauf); } else { ivPhase(2, wdh); }
    }
    hidden function ivPhase(ph, sek) {
        ivPh = ph; ivD = (sek < 1 ? 1 : sek).toFloat(); ivRest = ivD; piep = 0;
        wechsel = System.getTimer();
        Tr.vib(ph == 2 ? 300 : 120);
        Tr.tonWechsel(ph == 2 ? "work" : ph == 1 ? "prep" : "rest");
    }
    // Phase zu Ende oder übersprungen: wie der Timer des Handys erst alle Wiederholungen links, kurz wechseln, dann rechts
    hidden function ivNaechste() {
        var x = u(), np = zahl(x["np"], 5);
        if (ivPh == 2) {
            ivIst += ivD - (ivRest > 0 ? ivRest : 0);
            if (ivWdh < wdhN(x)) { if (np > 0) { ivPhase(3, np); } else { ivWdh++; ivPhase(2, wdh); } }
            else if (jeSeite(x) && ivSeite == 0) { ivPhase(4, 5); }
            else { ivFertig(); }
            return;
        }
        if (ivPh == 3) { ivWdh++; }
        else if (ivPh == 4) { ivSeite = 1; ivWdh = 1; }
        ivPhase(2, wdh);
    }
    // wie zeitSatzWert auf dem Handy: ganz gehalten (bis 0,5 s Rest) = bestanden, ab der Hälfte = nicht bestanden mit der echten Zeit, darunter kein Satz
    hidden function ivFertig() {
        var x = u(), seiten = jeSeite(x) ? 2 : 1, soll = wdh * wdhN(x);
        ivPh = 0;
        if (ivIst < soll * seiten / 2.0) {
            Tr.tonStopp(); wechsel = System.getTimer();
            Tr.vib(200);
            Hinweis.zeigeLang(T("Unter der Hälfte: kein Satz", "Less than half: no set"), 2500);
            return;
        }
        var voll = ivIst >= soll * seiten - 0.5, sek = voll ? soll : (ivIst / seiten).toNumber();
        ivWeiter = true;
        satzDrin(sek < 1 ? 1 : sek, soll, !voll);
    }
    hidden function ivAbbruch() {
        ivPh = 0; ivWeiter = false; Tr.tonStopp(); wechsel = System.getTimer();
        Tr.vib(200);
        Hinweis.zeige(T("Satz abgebrochen", "Set cancelled"));
    }
    // „5×10 s“ bei ganzen Wiederholungen, sonst die Sekunden des Satzes; x = nicht bestanden (die Schrift der Uhr hat kein ✕)
    hidden function zeitText(x, sek, k, verfehlt) {
        var a = wdhN(x), s = (verfehlt ? "× " : "") + (!verfehlt && a > 1 && sek % a == 0 ? a + "×" + (sek / a) : sek.toString()) + " s";
        return mitKg(x) && k > 0 ? s + " × " + Tr.kg(k) + " kg" : s;
    }
    hidden function satzText(x, wd, k, verfehlt) { return zeit(x) ? zeitText(x, wd, k, verfehlt) : werte(x, wd, k); }

    hidden function laden() { var x = u(); satz = n(x["id"]) + 1; wdh = zahl(x["wdh"], 10); kg = zahl(x["kg"], 0).toFloat(); mod = 0; schwerBis = 0; }
    hidden function merken() { var x = u(); x["wdh"] = wdh; x["kg"] = kg; }
    hidden function zu(j) { merken(); i = j; laden(); wechsel = System.getTimer(); Tr.vib(20); }
    hidden function wechsle(r) { if (ue.size() < 2) { return; } zu((i + r + ue.size()) % ue.size()); }
    // Test 32, 3: der Pfeil geht nur zu Übungen mit offenen Sätzen; gibt es keine andere, bleibt die Uhr stehen und sagt es
    hidden function ueberspringen() {
        if (frei) { zurListe(); return; }
        var k = naechsteOffene();
        if (k != i) { zu(k); Hinweis.zeige(T("Nächste Übung", "Next exercise")); return; }
        Tr.vib(20);
        Hinweis.zeige(fertig(i) ? T("Alle Sätze sind drin", "All sets are done") : T("Nur noch diese offen", "Only this one left"));
    }
    // Freies Training: zurück zu den Stern-Übungen, das Training bleibt offen
    hidden function zurListe() {
        Tr.tonStopp();
        pauseLaeuft = false; ivWeiter = false; ende = false;
        Tr.vib(20);
        merken();
        Tr.freiMerken(w);
        Hinweis.zeige(T("Übung wählen", "Choose an exercise"));
        if (imBild) { raus = true; } else { schliessen(); }   // nie mitten im Zeichnen schließen: der nächste Takt macht es
    }
    hidden var imBild = false, raus = false;
    function rausPruefen() { if (!raus) { return false; } raus = false; schliessen(); return true; }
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
            var kl = z && !korr ? 5 : 1, gr = z ? (korr ? 3600 : 600) : 100;   // beim Korrigieren steht hier der ganze Satz
            if (wdh < kl) { wdh = kl; } if (wdh > gr) { wdh = gr; }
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
        if (zeit(x)) {
            o["zeit"] = 1;
            if (wdhN(x) > 1) { o["n"] = wdhN(x); }
            if (lSoll > 0) { o["soll"] = lSoll; }
            if (lX) { o["x"] = 1; }
        }
        Tr.eintrag("satz-" + at, o);
    }
    hidden function eintragen() {
        if (zuSchwer(u(), zahl(u()["kg"], 0).toFloat())) { return; }
        ivWeiter = false;
        satzDrin(wdh, 0, false);
    }
    // anzahl: Wiederholungen bzw. Sekunden des ganzen Satzes je Seite; soll, verfehlt: nur nach Zeit
    hidden function satzDrin(anzahl, soll, verfehlt) {
        var x = u();
        x["zuletzt"] = satzText(x, anzahl, kg, verfehlt);
        merken();
        lUe = i; lSatz = satz; lWdh = anzahl; lKg = kg; lSoll = soll; lX = verfehlt; lAt = Tr.jetztMs();
        saetze[x["id"]] = n(x["id"]) + 1; letzteMs = lAt; if (lX) { verfehltPlus(x["id"], 1); } sitzungSichern();
        Tr.vib(80);
        satzSenden(x, lSatz, lWdh, lKg, lAt);
        Hinweis.zeige(T("Satz ", "Set ") + lSatz + (lX ? " × " + lWdh + " s" : T(" eingetragen ✓", " logged ✓")));
        satz++;
        mod = 0; angehalten = false; schwerBis = 0;
        wechsel = System.getTimer();
        if (soll > 0) { Tr.tonWechsel("rest"); }
        if (allesFertig()) { pauseLaeuft = false; ende = true; return; }   // letzter Satz: gleich der Abschluss
        var gleich = rundeWeiter();
        if (gleich >= 0) { pauseLaeuft = false; ivWeiter = false; zu(gleich); return; }   // Supersatz: ohne Pause zur nächsten Übung
        if (zahl(x["pause"], 90) <= 0) {   // Test 30, 6: Pause 0 = gleich weiter
            pauseLaeuft = false;
            if (frei && fertig(i)) { zurListe(); return; }
            if (danach() != i) { zu(danach()); }
            if (ivWeiter && zeit(u()) && i == lUe && !fertig(i)) { ivStart(0); } else { ivWeiter = false; }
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
            if (lX && wdh >= lSoll) { lX = false; verfehltPlus(x["id"], -1); sitzungSichern(); }   // mit der vollen Zeit bestanden
            if (!zeit(x)) { x["wdh"] = wdh; }          // nach Zeit steht hier der ganze Satz, x["wdh"] ist eine Wiederholung
            x["kg"] = kg; x["zuletzt"] = satzText(x, wdh, kg, lX);
            satzSenden(x, lSatz, lWdh, lKg, lAt);   // gleiches at = Korrektur
            Hinweis.zeige(T("Satz ", "Set ") + lSatz + T(" geändert ✓", " changed ✓"));
            Tr.vib(80);
        }
        korr = false; mod = 0;
        i = vorUe;
        if (speichern && vorUe == lUe) { wdh = zeit(x) ? vorWdh : lWdh; kg = lKg; } else { wdh = vorWdh; kg = vorKg; }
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
        if (frei && fertig(i)) {   // alle geplanten Sätze dieser Übung sind drin: die nächste wählt man selbst (oder dieselbe noch einmal)
            if (selbst) { Tr.tonStopp(); } else { Tr.tonWechsel("work"); }
            Tr.vib(300);
            zurListe();
            return;
        }
        if (danach() != i) { zu(danach()); }
        wechsel = System.getTimer();
        if (ivWeiter && zeit(u()) && i == lUe && !fertig(i)) {   // derselbe Satz nach Zeit läuft von allein weiter; Pause übersprungen: mit Vorlauf
            if (selbst) { Tr.tonStopp(); }
            Hinweis.zeige(T("Los, Satz ", "Go, set ") + satz + "!");
            ivStart(selbst ? 5 : 0);
            return;
        }
        ivWeiter = false;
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
    hidden function schliessen() { takt.aus(); takt.vorher = null; Tr.pulsStopp(); WatchUi.popView(WatchUi.SLIDE_RIGHT); }
    hidden function dauer() {
        var ab = geoeffnet;
        if (sid.length() > 1) { var z = sid.substring(1, sid.length()).toLong(); if (z != null) { ab = z; } }
        var bis = letzteMs > ab ? letzteMs : ab, min = ((bis - ab) / 60000.0 + 0.5).toNumber();
        return (min < 1 ? 1 : min) + " min";
    }

    // ---------- Bedienung (k: 1 X, 2 Mitte, 3 rechts; wie Wear) ----------
    function knopf(k) {
        if (raus) { return; }
        if (ue.size() == 0) { if (k == 1 || k == 2) { schliessen(); } return; }
        if (korr) { if (k == 1) { korrEnde(false); } else if (k == 2) { korrEnde(true); } else if (k == 3) { modWeiter(); } }
        else if (ende) {
            if (k == 2) { fertigMelden(); }
            else if (k == 3 && !gesendet && frei) { zurListe(); }
            else if (k == 3 && !gesendet) { ende = false; wechsel = System.getTimer(); if (!pauseLaeuft && fertig(i) && naechsteOffene() != i) { zu(naechsteOffene()); } }
            else if (k == 1 && gesendet) { schliessen(); }
            else if (k == 1 && Tr.xZweimal(T("Nochmal = nicht speichern", "Again = don’t save"))) { verwerfen(); }
        } else if (ivPh > 0) {
            if (k == 2) { ivHalt = !ivHalt; Tr.tonStopp(); Tr.vib(40); Hinweis.zeige(ivHalt ? T("Pausiert", "Paused") : T("Weiter geht’s", "Let’s go on")); }
            else if (k == 3) { Tr.tonStopp(); ivNaechste(); }
            else if (k == 1 && Tr.xZweimal(T("Nochmal = Satz abbrechen", "Again = cancel set"))) { ivAbbruch(); }
        } else if (k < 3 && tippOffen()) { tippAntworten(k == 2); }
        else if (k == 2) {
            if (!pauseLaeuft && zeit(u())) { ivStart(5); }
            else if (!pauseLaeuft) { eintragen(); }
            else { angehalten = !angehalten; Tr.tonStopp(); Hinweis.zeige(angehalten ? T("Pause angehalten", "Rest paused") : T("Weiter", "Resumed")); }
        } else if (k == 1) {
            Tr.tonStopp();
            if (gesamt() > 0) { ende = true; mod = 0; Tr.vib(20); }   // schon Sätze drin: speichern, weiter oder ohne Speichern raus
            else if (frei) { zurListe(); }   // noch kein Satz: nichts zu verlieren
            else if (Tr.xZweimal(null)) { Tr.vib(200); Hinweis.zeige(T("Abgebrochen", "Cancelled")); schliessen(); }
        } else if (k == 3) {
            if (pauseLaeuft) { Hinweis.zeige(T("Pause beendet", "Rest ended")); selbst = true; satzLos(); selbst = false; }
            else { ueberspringen(); }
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
        else if (t == :down) { if (tippOffen()) { tippSpaeter = i; ueberspringen(); } else { knopf(3); } }
        else if (t == :up) {
            if (ivPh > 0) { }
            else if (tippOffen()) { tippSpaeter = i; Tr.vib(20); }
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
        if (linse && ivPh > 0) { return; }   // der Countdown läuft: nur die Knöpfe
        if (linse && tippOffen()) { tippSpaeter = i; Tr.vib(20); }
        else if (linse) { if (pauseLaeuft && !korr) { korrigieren(); } else { modWeiter(); } }
        else { var k = Tr.knopfBei(px, py); if (k > 0) { knopf(k); } }
        WatchUi.requestUpdate();
    }
    function wischen(r) { if (!pauseLaeuft && !ende && !korr && ivPh == 0) { wechsle(r); WatchUi.requestUpdate(); } }

    // Touch-Zurück: erst der Abschluss; nochmal zurück verlässt das Training (bleibt offen)
    function zurueck() {
        if (korr) { korrEnde(false); WatchUi.requestUpdate(); return; }
        if (ivPh > 0) { Hinweis.zeige(T("X zweimal = Satz abbrechen", "X twice = cancel set")); WatchUi.requestUpdate(); return; }
        if (frei && !gesendet) { zurListe(); return; }
        if (gesendet || gesamt() == 0) { schliessen(); return; }
        if (!ende) { ende = true; Tr.vib(20); WatchUi.requestUpdate(); return; }
        Hinweis.zeige(T("Offen: auf dem Handy weiter", "Open: continue on phone"));
        schliessen();
    }

    // ---------- Zeichnen ----------
    function onUpdate(dc) { imBild = true; zeichne(dc); imBild = false; }
    hidden function zeichne(dc) {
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
        } else if (ivPh > 0 && !ivHalt) {
            ivRest -= (j - letzt) / 1000.0;
            var ix = u(), satzEnde = ivPh == 2 && ivWdh >= wdhN(ix) && (!jeSeite(ix) || ivSeite == 1);
            var gepl = Tr.tonPlanen(ivRest, ivPh == 2 && (satzEnde || zahl(ix["np"], 5) > 0 || ivWdh >= wdhN(ix)) ? "rest" : "work");
            var gz = Math.ceil(ivRest).toNumber();
            if (gz <= 3 && gz >= 1 && gz != piep) { piep = gz; Tr.vib(25); if (!gepl) { Tr.ton("tick"); } } else if (gz > 3) { piep = 0; }
            for (var q = 0; ivRest <= 0 && ivPh > 0 && q < 200; q++) { var zuviel = ivRest; ivNaechste(); ivRest += zuviel; }   // Verpasstes nachholen
        }
        letzt = j;
        if (ende && !korr) { zeichneEnde(dc); Hinweis.zeichne(dc); return; }

        var x = u(), pauseSicht = pauseLaeuft && !korr, soll = ziel(x), tippSicht = tippOffen(), ivSicht = ivPh > 0 && !korr;
        if (ivSicht) { Tr.aussenBogen(dc, ivRest / ivD, ivPh == 1 ? 0.55 : 1, ivPh > 2 ? R.pauseTon() : R.WEISS); }
        else if (pauseSicht) { Tr.aussenBogen(dc, rest / restD, 1, R.pauseTon()); } else { Tr.stueckBogen(dc, soll, korr ? lSatz : satz); }

        // in der Pause nach dem letzten Satz schon die nächste Übung
        var zeigeI = pauseSicht ? danach() : i, zeig = ue[zeigeI];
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
        } else if (ivSicht) {   // Countdown wie im Timer: Figur, Phase und Restzeit
            var arbeit = ivPh == 2;
            Fig.zeichne(dc, zeig["fig"], 96, 61, arbeit ? 30 : 24, arbeit ? 1.0 : 0.45, arbeit && !ivHalt);
            if (!arbeit) { R.text(dc, 96, 79, R.fk, ivPh == 1 ? T("LOS GEHT'S", "GET READY") : ivPh == 3 ? T("PAUSE", "REST") : T("SEITE", "SWITCH"), ivPh == 1 ? R.NEBEN : R.pauseText(), Graphics.TEXT_JUSTIFY_CENTER); }
            var bl2 = ivHalt ? 0.35 + 0.65 * (0.5 + 0.5 * Math.cos(j / 1600.0 * 2 * Math.PI)) : 1.0;
            R.text(dc, 96, 96.5, R.schrift(19, true), Tr.mmss(Math.ceil(ivRest).toNumber()), R.matt(R.WEISS, bl2), Graphics.TEXT_JUSTIFY_CENTER);
        } else if (!pauseSicht) {
            Fig.zeichne(dc, zeig["fig"], 96, 63, 30, 1.0, true);
            var vf2 = R.schrift(14, false), was = zeit(x) ? zeitText(x, wdh * wdhN(x), kg, false) : werte(x, wdh, kg);
            R.text(dc, 96, Fig.hat(zeig["fig"]) ? 96 : 84, vf2, R.kuerzen(dc, was, vf2, 74), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            if (zeit(x) && jeSeite(x)) { R.text(dc, 96, Fig.hat(zeig["fig"]) ? 110 : 100, R.fk, T("je Seite", "per side"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER); }
            if (!Fig.hat(zeig["fig"])) { R.text(dc, 96, 66, R.fk, T("SATZ ", "SET ") + satz, R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER); }
        } else {
            Fig.zeichne(dc, zeig["fig"], 96, 61, 24, 0.45, false);
            R.text(dc, 96, 79, R.fk, T("SATZPAUSE", "REST"), R.pauseText(), Graphics.TEXT_JUSTIFY_CENTER);
            var blink = angehalten ? 0.35 + 0.65 * (0.5 + 0.5 * Math.cos(j / 1600.0 * 2 * Math.PI)) : 1.0;
            R.text(dc, 96, 96.5, R.schrift(19, true), Tr.mmss(Math.ceil(rest).toNumber()), R.matt(R.WEISS, blink), Graphics.TEXT_JUSTIFY_CENTER);
            if (lUe >= 0) { R.text(dc, 96, 114.5, R.fk, gTasten ? T("UP = ÄNDERN", "UP = EDIT") : T("TIPPEN = ÄNDERN", "TAP = EDIT"), R.BLASS, Graphics.TEXT_JUSTIFY_CENTER); }
        }

        // Seiten
        // Test 31, 3: steht in der Pause schon die nächste Übung, gehört auch der Zähler zu ihr
        // Test 32, 3: ein Satz über den Plan hinaus steht so da („3/2“)
        var sSoll = ziel(zeig), gez = korr ? lSatz : frei && pauseSicht && fertig(i) ? satz - 1 : zeigeI != i ? n(zeig["id"]) + 1 : satz;
        Tr.seiteMit(dc, true, gez + "/" + sSoll, T("SATZ", "SET"), :hantel);
        var p = Tr.pulsJetzt();
        Tr.seiteMit(dc, false, p > 0 ? p.toString() : "--", Tr.pulsText(), :herz);

        var f = [];
        for (var k = 0; k < ue.size(); k++) { f.add(fertig(k)); }
        if (!frei) { Tr.punkte(dc, ue.size(), zeigeI, f); }

        // unten
        if (korr) { Tr.unten(dc, T("SATZ ", "SET ") + lSatz + T(" KORRIGIEREN", " · EDIT"), T("bisher ", "was ") + satzText(x, lWdh, lKg, lX), true); }
        else if (tippSicht) { Tr.unten(dc, null, gTasten ? T("✓ ja · X bleibt so · UP später", "✓ yes · X keep · UP later") : T("✓ ja · X bleibt so", "✓ yes · X keep"), false); }
        else if (ivSicht && (wdhN(x) > 1 || jeSeite(x))) {   // welche Wiederholung, welche Seite
            var wNr = ivPh == 3 ? ivWdh + 1 : ivPh == 4 ? 1 : ivWdh, sT = !jeSeite(x) ? "" : ivSeite == 1 || ivPh == 4 ? T("rechts", "right") : T("links", "left");
            Tr.unten(dc, wdhN(x) > 1 ? T("WIEDERHOLUNG", "REP") : T("SEITE", "SIDE"), wdhN(x) > 1 ? wNr + "/" + wdhN(x) + ("".equals(sT) ? "" : " · " + sT) : sT, false);
        }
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
            else if (ivSicht) { Tasten.marken(dc, [[:start, ivHalt ? :play : :pause, true], [:back, :x, false], [:down, :weiter, false]]); }
            else if (pauseSicht) { Tasten.marken(dc, [[:start, angehalten ? :play : :pause, true], [:back, :x, false], [:up, :stift, false], [:down, :weiter, false]]); }
            else { Tasten.marken(dc, [[:start, zeit(x) ? :play : :haken, true], [:back, :x, false], [:up, :stift, false], [:down, :weiter, false]]); }
            Tr.xRing(dc, Tr.xAnteil());
        } else {
            Tr.knopfKlein(dc, Tr.KL_X, :x);
            Tr.xRing(dc, Tr.xAnteil());
            if (korr || tippSicht) { Tr.knopfGross(dc, R.ORANGE, R.WEISS, :haken); }
            else if (ivSicht) { Tr.knopfGross(dc, ivHalt ? R.ORANGE : R.WEISS, ivHalt ? R.WEISS : R.TINTE, ivHalt ? :play : :pause); }
            else if (!pauseSicht && zeit(x)) { Tr.knopfGross(dc, R.ORANGE, R.WEISS, :play); }   // Los: der Countdown trägt den Satz selbst ein
            else if (pauseSicht) { Tr.knopfGross(dc, angehalten ? R.ORANGE : R.WEISS, angehalten ? R.WEISS : R.TINTE, angehalten ? :play : :pause); }
            else { Tr.knopfGross(dc, R.WEISS, R.TINTE, :haken); }
            Tr.knopfKlein(dc, Tr.KR_X, :weiter);
        }
        Hinweis.zeichne(dc);
    }

    // Abschluss: Bogen = erledigt/geplant, Linse orange „TRAINING FERTIG?“, danach „GESPEICHERT“
    hidden function zeichneEnde(dc) {
        var ist = 0, soll = 0, nicht = 0, drin = 0;   // drin: alle gemachten Sätze, auch über den Plan hinaus
        for (var k = 0; k < ue.size(); k++) { var x = ue[k], z = ziel(x), m = n(x["id"]); soll += z; drin += m; ist += m < z ? m : z; nicht += verfehlt[x["id"]] == null ? 0 : verfehlt[x["id"]]; }
        if (frei) { soll = drin > 0 ? drin : 1; ist = soll; }   // es gibt keinen Plan: jeder Satz zählt, nichts ist offen
        var alles = ist >= soll, gez = drin > nicht ? drin - nicht : 0;   // gez: vor und nach dem Speichern dieselbe Zahl, wie auf dem Handy (Test 32, 3)
        R.bogen(dc, 88, -120, 120, 2.2, R.BOGEN_GRUND);
        if (soll > 0 && ist > 0) { R.bogen(dc, 88, -120, -120 + 240.0 * ist / soll, 2.8, alles ? R.WEISS : R.ORANGE); }
        Tr.kopf(dc, w["name"]);
        Tr.linse(dc, 82, !gesendet);
        if (gesendet) {
            R.text(dc, 96, 66, R.fk, w["id"] == null || "".equals(w["id"]) ? T("FERTIG", "DONE") : T("GESPEICHERT", "SAVED"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            // Test 31, 5: ist ein Satz nicht bestanden, zählt ihn das Handy nicht mit – dann „3 von 4 Sätzen“
            var ft = nicht > 0 ? gez + T(" von ", " of ") + drin + (drin == 1 ? T(" Satz", " set") : T(" Sätzen", " sets")) : gez + (drin == 1 ? T(" Satz", " set") : T(" Sätze", " sets"));
            var fs = R.schrift(15, false);
            if (dc.getTextWidthInPixels(ft, fs) > 72 * R.s) { fs = R.schrift(10, false); }
            R.text(dc, 96, 85, fs, ft, R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 103, R.fk, dauer(), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            Tr.unten(dc, w["id"] == null || "".equals(w["id"]) ? T("NUR BEISPIELDATEN", "SAMPLE DATA ONLY") : T("DAS HANDY ÜBERNIMMT ES", "YOUR PHONE TAKES OVER"), null, false);
            if (gTasten) { Tasten.marken(dc, [[:start, :haken, true]]); } else { Tr.knopfGross(dc, R.WEISS, R.TINTE, :haken); }
        } else {
            R.text(dc, 96, 64, R.fk, alles ? T("TRAINING FERTIG?", "WORKOUT DONE?") : T("SCHON FERTIG?", "DONE ALREADY?"), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
            var mehr = frei || drin > ist, gu = geuebt();   // Zusatzsätze: ohne „/4“, sonst sähe 3 + 1 nach allen vier geplanten aus; dafür steht da, was offen ist
            R.text(dc, 96, 86, R.schrift(21, true), mehr ? gez.toString() : gez + "/" + soll, R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
            R.text(dc, 96, 104, R.fk, (mehr && gez == 1 ? T("Satz", "set") : T("Sätze", "sets")) + (frei ? " · " + gu + (gu == 1 ? T(" Übung", " exercise") : T(" Übungen", " exercises")) : mehr && !alles ? " · " + (soll - ist) + T(" offen", " open") : nicht > 0 ? " · " + nicht + " ×" : ""), R.NEBEN, Graphics.TEXT_JUSTIFY_CENTER);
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
