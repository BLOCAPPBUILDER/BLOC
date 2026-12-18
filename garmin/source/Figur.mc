// Strichfiguren der Übungen wie Figur.java (Wear). Das Handy schickt sie fertig als Punktlisten (js/26-uhr.js garminPose):
// je Teil [0 Linie | 1 Kreis, Dicke·10, Deckkraft·100, Zahlen·10 …] im 100er-Raster der App, Pose A und B.
// Garmin kann nicht weich überblenden: die Posen wechseln (A 0–50 %, B 50–100 % von 1,8 s).
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.System;

module Fig {
    var daten = {};

    // Figur id in ein Quadrat der Kantenlänge g um (cx, cy); deck = Deckkraft 0..1, bewegt = Posen wechseln
    function zeichne(dc, id, cx, cy, g, deck, bewegt) {
        if (id == null || daten == null || !(daten[id] instanceof Array)) { return false; }
        var p = daten[id], pose = p[0];
        if (bewegt && p.size() > 1 && p[1] instanceof Array && (System.getTimer() % 1800) >= 900) { pose = p[1]; }
        if (!(pose instanceof Array)) { return false; }
        var k = g / 1000.0, x0 = cx - g / 2.0, y0 = cy - g / 2.0;
        // Boden gepunktet
        var bf = R.matt(R.WEISS, 0.5 * deck);
        for (var bx = 6; bx <= 94; bx += 6) { R.kreis(dc, x0 + bx * g / 100.0, y0 + 91 * g / 100.0, 0.45, bf); }
        for (var i = 0; i < pose.size(); i++) {
            var t = pose[i];
            if (!(t instanceof Array) || t.size() < 4) { continue; }
            var f = R.matt(R.WEISS, t[2] / 100.0 * deck);
            if (t[0] == 1) {
                R.kreis(dc, x0 + t[3] * k, y0 + t[4] * k, t[5] * k, f);
                continue;
            }
            var w = R.r(t[1] / 10.0 * g / 100.0);
            dc.setColor(R.h(f), Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(w < 1 ? 1 : w);
            var ax = R.x(x0 + t[3] * k), ay = R.y(y0 + t[4] * k);
            for (var j = 5; j + 1 < t.size(); j += 2) {
                var bx2 = R.x(x0 + t[j] * k), by = R.y(y0 + t[j + 1] * k);
                dc.drawLine(ax, ay, bx2, by);
                if (w > 2) { dc.fillCircle(bx2, by, w / 2); }   // runde Gelenke
                ax = bx2; ay = by;
            }
            if (w > 2) { dc.fillCircle(R.x(x0 + t[3] * k), R.y(y0 + t[4] * k), w / 2); }
        }
        dc.setPenWidth(1);
        return true;
    }

    function hat(id) { return id != null && daten != null && daten[id] instanceof Array; }
}
