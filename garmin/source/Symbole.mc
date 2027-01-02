// Symbole im 24er-Raster wie MenueBildschirm/Zeichner (Wear), nachgebaut mit Linien, Flächen und Kreisen.
// zeichne(dc, name, cx, cy, g, farbe): Mitte und Größe in Rastereinheiten (192er Raster).
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;

module S {
    var k = 1.0, mx = 0.0, my = 0.0;

    function X(v) { return (mx + (v - 12) * k).toNumber(); }
    function Y(v) { return (my + (v - 12) * k).toNumber(); }
    function D(v) { var p = (v * k + 0.5).toNumber(); return p < 1 ? 1 : p; }

    function strich(dc, w) { dc.setPenWidth(D(w)); }
    function linie(dc, x0, y0, x1, y1) { dc.drawLine(X(x0), Y(y0), X(x1), Y(y1)); }
    function zug(dc, p) { for (var i = 0; i + 3 < p.size(); i += 2) { dc.drawLine(X(p[i]), Y(p[i + 1]), X(p[i + 2]), Y(p[i + 3])); } }
    function flaeche(dc, p) {
        var q = [];
        for (var i = 0; i + 1 < p.size(); i += 2) { q.add([X(p[i]), Y(p[i + 1])]); }
        dc.fillPolygon(q);
    }
    // kleine Flächen ohne Rundung: abgerundete Rechtecke unter ~5 px zeichnen manche Uhren gar nicht (Pause-Balken auf der fēnix 5S)
    function rund(dc, x0, y0, x1, y1, rr) {
        var b = D(x1 - x0), h = D(y1 - y0);
        if (b < 6 || h < 6) { dc.fillRectangle(X(x0), Y(y0), b, h); } else { dc.fillRoundedRectangle(X(x0), Y(y0), b, h, D(rr)); }
    }
    function rahmen(dc, x0, y0, x1, y1, rr) { dc.drawRoundedRectangle(X(x0), Y(y0), D(x1 - x0), D(y1 - y0), D(rr)); }
    function punkt(dc, cx, cy, rr) { dc.fillCircle(X(cx), Y(cy), D(rr)); }
    function kreis(dc, cx, cy, rr) { dc.drawCircle(X(cx), Y(cy), D(rr)); }
    // Bezier als Linienzug
    function kurve(dc, x0, y0, x1, y1, x2, y2, x3, y3) {
        var px = x0, py = y0;
        for (var i = 1; i <= 8; i++) {
            var t = i / 8.0, u = 1 - t;
            var nx = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
            var ny = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
            dc.drawLine(X(px), Y(py), X(nx), Y(ny));
            px = nx; py = ny;
        }
    }
    // Bogen im 24er-Raster (Grad wie Android: 0° = 3 Uhr, im Uhrzeigersinn)
    function bogen(dc, cx, cy, rr, start, weite) {
        dc.drawArc(X(cx), Y(cy), D(rr), Graphics.ARC_CLOCKWISE, -start, -(start + weite));
    }

    function zeichne(dc, n, cx, cy, g, farbe) {
        k = g * R.s / 24.0; mx = R.ox + cx * R.s; my = R.oy + cy * R.s;
        dc.setColor(R.h(farbe), Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(1);
        if (n == :play) { flaeche(dc, [8, 4.5, 8, 19.5, 20.5, 12]); }
        else if (n == :pause) { rund(dc, 6, 5, 10, 19, 1); rund(dc, 14, 5, 18, 19, 1); }
        else if (n == :stopp) { rund(dc, 6, 6, 18, 18, 2); }
        else if (n == :x) { strich(dc, 3); linie(dc, 6, 6, 18, 18); linie(dc, 18, 6, 6, 18); }
        else if (n == :haken) { strich(dc, 3); zug(dc, [5, 12.5, 9.5, 17, 19, 7.5]); }
        else if (n == :zurueck) { strich(dc, 3); zug(dc, [15, 5, 8, 12, 15, 19]); }
        else if (n == :weiter) { flaeche(dc, [5, 5, 15, 12, 5, 19]); rund(dc, 16, 5, 19.5, 19, 1); }
        else if (n == :hoch) { strich(dc, 3); zug(dc, [5, 15, 12, 8, 19, 15]); }
        else if (n == :runter) { strich(dc, 3); zug(dc, [5, 9, 12, 16, 19, 9]); }
        else if (n == :plus) { strich(dc, 3.2); linie(dc, 12, 5, 12, 19); linie(dc, 5, 12, 19, 12); }
        else if (n == :minus) { strich(dc, 3.2); linie(dc, 5, 12, 19, 12); }
        else if (n == :stift) { strich(dc, 2.4); zug(dc, [5, 19, 6, 15, 16, 5, 19, 8, 9, 18, 5, 19]); }
        else if (n == :wechsel) { strich(dc, 2.6); zug(dc, [5, 9, 17, 9, 14, 6]); zug(dc, [19, 15, 7, 15, 10, 18]); }
        else if (n == :muell) { strich(dc, 2.3); linie(dc, 6, 8, 18, 8); zug(dc, [9, 8, 9, 5.5, 15, 5.5, 15, 8]); zug(dc, [7.5, 8, 8.5, 19, 15.5, 19, 16.5, 8]); }
        else if (n == :vor) { flaeche(dc, [4, 4.5, 12, 12, 4, 19.5]); flaeche(dc, [12, 4.5, 20, 12, 12, 19.5]); }
        else if (n == :herz) { punkt(dc, 8.3, 9.6, 4.4); punkt(dc, 15.7, 9.6, 4.4); flaeche(dc, [4.1, 11.2, 19.9, 11.2, 12, 20]); }
        else if (n == :figur) { strich(dc, 2.4); linie(dc, 12, 9, 12, 15); zug(dc, [4.5, 4, 8, 9.5, 16, 9.5, 19.5, 4]); zug(dc, [8, 21.5, 12, 15, 16, 21.5]); punkt(dc, 12, 4.6, 2.5); }   // Freies Training
        else if (n == :stern) {
            var p = [];
            for (var i = 0; i < 10; i++) {
                var a = Math.toRadians(-90 + i * 36), rr = i % 2 == 0 ? 9.5 : 4.2;
                p.add(12 + rr * Math.cos(a)); p.add(12.5 + rr * Math.sin(a));
            }
            flaeche(dc, p);
        }
        else if (n == :hantel) { rund(dc, 1.5, 8, 5, 16, 1); rund(dc, 5.5, 5.5, 9, 18.5, 1.2); rund(dc, 15, 5.5, 18.5, 18.5, 1.2); rund(dc, 19, 8, 22.5, 16, 1); rund(dc, 9, 10.8, 15, 13.2, 0); }
        else if (n == :mobil) { strich(dc, 2.6); linie(dc, 12, 8, 12, 14); zug(dc, [5, 9.5, 12, 11, 19, 9.5]); linie(dc, 12, 14, 8, 20.5); linie(dc, 12, 14, 16, 20.5); punkt(dc, 12, 4.5, 2.2); }
        else if (n == :uhr) { strich(dc, 2.6); kreis(dc, 12, 13.5, 7.5); linie(dc, 12, 13.5, 12, 9.5); linie(dc, 10, 2.5, 14, 2.5); }
        else if (n == :run) { strich(dc, 2.6); kurve(dc, 5, 19, 8, 19, 8, 14, 12, 14); kurve(dc, 12, 14, 16, 14, 15, 8, 19, 8); punkt(dc, 5, 19, 2.4); punkt(dc, 19, 8, 2.4); }
        else if (n == :rad) { strich(dc, 1.9); kreis(dc, 5.8, 16, 4.2); kreis(dc, 18.2, 16, 4.2); zug(dc, [5.8, 16, 9.6, 8.6, 16, 8.6, 11.6, 16, 5.8, 16]); zug(dc, [18.2, 16, 15.2, 5.6, 18, 5.6]); linie(dc, 8, 6, 11, 6); }
        else if (n == :zahnrad) {
            strich(dc, 2.6); kreis(dc, 12, 12, 5.4);
            for (var i = 0; i < 8; i++) { var a = Math.toRadians(i * 45); linie(dc, 12 + 7.2 * Math.cos(a), 12 + 7.2 * Math.sin(a), 12 + 9.6 * Math.cos(a), 12 + 9.6 * Math.sin(a)); }
        }
        else if (n == :katalog) { strich(dc, 2.4); rahmen(dc, 3.5, 3.5, 10.5, 10.5, 1.5); rahmen(dc, 13.5, 3.5, 20.5, 10.5, 1.5); rahmen(dc, 3.5, 13.5, 10.5, 20.5, 1.5); rahmen(dc, 13.5, 13.5, 20.5, 20.5, 1.5); }
        else if (n == :ton) { strich(dc, 2.2); zug(dc, [9, 18, 9, 5, 19, 3, 19, 16]); punkt(dc, 6.2, 18, 3); punkt(dc, 16.2, 16, 3); }
        else if (n == :laut || n == :stumm) {
            flaeche(dc, [2.5, 9, 6.5, 9, 12, 4.5, 12, 19.5, 6.5, 15, 2.5, 15]);
            strich(dc, 2.1);
            if (n == :laut) { bogen(dc, 13, 12, 4, -50, 100); bogen(dc, 14.5, 12, 7.5, -45, 90); }
            else { linie(dc, 15.5, 9, 21.5, 15); linie(dc, 21.5, 9, 15.5, 15); }
        }
        else if (n == :vib || n == :vib_aus) {
            strich(dc, 2.1); rahmen(dc, 8, 4, 16, 20, 2);
            if (n == :vib) { linie(dc, 4.5, 9, 4.5, 15); linie(dc, 1.5, 10.5, 1.5, 13.5); linie(dc, 19.5, 9, 19.5, 15); linie(dc, 22.5, 10.5, 22.5, 13.5); }
            else { linie(dc, 3, 3, 21, 21); }
        }
        else if (n == :vib_stark) {
            strich(dc, 1.8); rahmen(dc, 9, 4, 15, 20, 2);
            for (var sd = -1; sd <= 1; sd += 2) { for (var i = 0; i < 3; i++) { var p = 12 + sd * (6 + i * 2.6), h = 5 - i * 1.3; linie(dc, p, 12 - h, p, 12 + h); } }
        }
        else if (n == :phone) { strich(dc, 2.1); rahmen(dc, 6.5, 2, 17.5, 22, 2.6); punkt(dc, 12, 18.6, 1.3); }
        else if (n == :armband) { rund(dc, 8, 1.5, 16, 6.5, 1); rund(dc, 8, 17.5, 16, 22.5, 1); strich(dc, 2.1); kreis(dc, 12, 12, 6.6); zug(dc, [12, 8.8, 12, 12.2, 14.2, 13.4]); }
        else if (n == :sonne) {
            punkt(dc, 12, 12, 4.2); strich(dc, 2.1);
            for (var i = 0; i < 8; i++) { var a = Math.toRadians(i * 45); linie(dc, 12 + 7 * Math.cos(a), 12 + 7 * Math.sin(a), 12 + 9.8 * Math.cos(a), 12 + 9.8 * Math.sin(a)); }
        }
        else if (n == :ort) { punkt(dc, 12, 9.4, 7.2); flaeche(dc, [5.4, 11.5, 18.6, 11.5, 12, 22]); dc.setColor(R.GRUND, Graphics.COLOR_TRANSPARENT); punkt(dc, 12, 9.4, 2.9); }
        else if (n == :autopause) { strich(dc, 2.1); bogen(dc, 12, 12, 9.5, -60, 300); rund(dc, 8, 8, 10.6, 16, 0.8); rund(dc, 13.4, 8, 16, 16, 0.8); }
        else if (n == :flagge) { strich(dc, 2.2); linie(dc, 6, 3, 6, 21); flaeche(dc, [6, 4, 19, 4, 16, 8.5, 19, 13, 6, 13]); }
        else if (n == :welle) { strich(dc, 2.3); for (var i = 0; i < 2; i++) { var o = 9 + i * 6.5; kurve(dc, 2.5, o, 6, o - 5, 8.5, o - 5, 12, o); kurve(dc, 12, o, 15.5, o + 5, 18, o + 5, 21.5, o); } }
        else if (n == :weitweg) { strich(dc, 2.2); linie(dc, 3, 21, 9.5, 4); linie(dc, 21, 21, 14.5, 4); linie(dc, 12, 20, 12, 16.5); linie(dc, 12, 12.5, 12, 10); linie(dc, 12, 6.6, 12, 5.2); }
        else if (n == :blitz) { flaeche(dc, [13.5, 1.5, 4.5, 13.5, 11, 13.5, 9.5, 22.5, 19.5, 9.6, 12.8, 9.6]); }
        else if (n == :stufen) { var h = [7, 16, 7, 16, 7]; for (var i = 0; i < 5; i++) { rund(dc, 2.2 + i * 4.1, 20.5 - h[i], 5.2 + i * 4.1, 20.5, 0.9); } }
        else if (n == :schritte) { punkt(dc, 7, 7.5, 2.6); punkt(dc, 7.3, 15.2, 1.8); punkt(dc, 17, 11.5, 2.6); punkt(dc, 16.7, 19.2, 1.8); }
        else if (n == :berg) { strich(dc, 2.2); zug(dc, [1.5, 20, 8.8, 6.5, 13, 13.6, 15.6, 9.8, 22.5, 20, 1.5, 20]); }
        dc.setPenWidth(1);
    }

    // Lauf- und Fahrtarten
    function art(typ, rad) {
        if ("locker".equals(typ)) { return :welle; }
        if ("lang".equals(typ)) { return :weitweg; }
        if ("tempo".equals(typ)) { return :blitz; }
        if ("intervall".equals(typ)) { return :stufen; }
        if ("gehen".equals(typ)) { return :schritte; }
        if ("huegel".equals(typ)) { return :berg; }
        return rad ? :rad : :run;
    }
}
