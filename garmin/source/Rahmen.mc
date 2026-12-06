// Tasten-Marken (Gruppe B/C) und Hinweis-Pille – gilt für alle Bildschirme.
// Marken: docs/GARMIN-PLAN.md Abschnitt 12, Entwurf docs/Garmin-Tasten-Entwurf.html.
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.System;
import Toybox.Timer;
import Toybox.WatchUi;

module Tasten {
    // Lage der echten Tasten am Gehäuse (0° oben, im Uhrzeigersinn) wie bei fēnix/Forerunner
    function winkel(t) {
        if (t == :start) { return 60; }
        if (t == :back) { return 120; }
        if (t == :down) { return 240; }
        return 270;   // :up
    }

    // liste: [[Taste, Symbol, Hauptaktion?, halten?] …]
    function marken(dc, liste) {
        if (!gTasten) { return; }
        for (var i = 0; i < liste.size(); i++) {
            var m = liste[i], a = winkel(m[0]), haupt = m[2], farbe = haupt ? R.ORANGE : R.WEISS;
            R.bogen(dc, 94.5, a - 7, a + 7, 3.2, farbe);
            if (m[1] == null) { continue; }   // nur Kerbe (z. B. Blättern in Listen)
            var cx = R.kx(81, a), cy = R.ky(81, a);
            R.kreis(dc, cx, cy, 10.6, R.GRUND);
            R.kreis(dc, cx, cy, 9.2, haupt ? R.ORANGE : R.CHIP);
            S.zeichne(dc, m[1], cx, cy, 11, haupt ? R.TINTE : R.WEISS);
            if (m.size() > 3 && m[3]) { R.ring(dc, cx, cy, 11.8, 1.2, R.ORANGE); }
        }
    }
}

// Hinweis-Pille oben (y 24–40), Standard 1,7 s
module Hinweis {
    var text = null, bis = 0, uhr = null;

    function zeige(t) { zeigeLang(t, 1700); }
    function zeigeLang(t, ms) {
        text = t; bis = System.getTimer() + ms;
        if (uhr == null) { uhr = new Timer.Timer(); }
        uhr.stop();
        uhr.start(new Lang.Method(Hinweis, :weg), ms + 50, false);
        WatchUi.requestUpdate();
    }
    function weg() { WatchUi.requestUpdate(); }

    function zeichne(dc) {
        if (text == null || System.getTimer() > bis) { return; }
        var f = R.schrift(8, false), b = dc.getTextWidthInPixels(text, f) / R.s + 18;
        if (b > 150) { b = 150; }
        R.pille(dc, 96 - b / 2, 23, b, 17, 0x141A22, 0x6A7279);
        R.text(dc, 96, 31.5, f, R.kuerzen(dc, text, f, b - 12), R.WEISS, Graphics.TEXT_JUSTIFY_CENTER);
    }
}
