// Raster 192 × 192 wie Zeichner.java (Wear), skaliert auf die kürzere Seite und mittig.
// Winkel: 0° = oben, im Uhrzeigersinn (docs/GARMIN-PLAN.md, Abschnitt 2).
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.System;
import Toybox.WatchUi;

module R {
    // Farben: AMOLED/LCD wie Wear; MIP (64 Farben, 2 Bit je Kanal) nur Werte aus 00/55/AA/FF, sonst werden Grautöne türkis
    var ORANGE = 0xFF6B47, WEISS = 0xFFFFFF, TINTE = 0x1C1C1E, GRUND = 0x10161B;
    var PILLE = 0x262E34, PILLE_MITTE = 0x2E3840, RAND = 0x59626B, NEBEN = 0xB8BCC0, BLASS = 0x7E868D, BOGEN_GRUND = 0x3A4046;
    var KREIS = 0x3A4248, GRAU = 0xA9AEB3, CHIP = 0x2B3238;
    var mip = false;
    var glas = false;    // AMOLED mit Alpha-Farben: Look wie Wear (Hintergrundbild, Glas-Pillen, Ausblenden)
    var bild = null;

    function farben(istMip) {
        mip = istMip;
        glas = !istMip && (Graphics has :createColor);   // AMOLED (Display-Wert in den Geräte-Ordnern)
        if (!istMip) { return; }
        ORANGE = 0xFF5500; TINTE = 0x000000; GRUND = 0x000000;
        PILLE = 0x000000; PILLE_MITTE = 0x555555; RAND = 0x555555; NEBEN = 0xAAAAAA; BLASS = 0xAAAAAA; BOGEN_GRUND = 0x555555;
        KREIS = 0x000000; GRAU = 0xAAAAAA; CHIP = 0x555555;
    }

    // Helle Darstellung wie Wear (Zeichner.h): neutrales Hell wird Tinte, dunkle Flächen werden hell, Farben bleiben
    var hell = false, roh = false;   // roh: Farbe unverändert (Zeichen auf Orange)
    function h(c) {
        if (!hell || roh) { return c; }
        var r0 = (c >> 16) & 0xFF, g0 = (c >> 8) & 0xFF, b0 = c & 0xFF;
        var hi = r0 > g0 ? r0 : g0; if (b0 > hi) { hi = b0; }
        var lo = r0 < g0 ? r0 : g0; if (b0 < lo) { lo = b0; }
        if (hi - lo > 40) { return c; }
        var l = (r0 + g0 + b0) / 3;
        if (mip) { var v = ((255 - l + 42) / 85) * 85; return (v << 16) | (v << 8) | v; }
        var t = l / 255.0;
        return ((255 - 212 * t).toNumber() << 16) | ((253 - 211 * t).toNumber() << 8) | (249 - 209 * t).toNumber();
    }
    function pauseTon() { return mip ? (hell ? 0x00AA55 : 0x55FFAA) : (hell ? 0x2FA88A : 0x4FD1AD); }
    function pauseText() { return mip ? (hell ? 0x005555 : 0x55FFAA) : (hell ? 0x24806F : 0x6FDCBD); }

    var s = 1.0, ox = 0.0, oy = 0.0;
    var schriften = null, hoehen = null;
    var fm = null;
    var fk = Graphics.FONT_XTINY;   // Beschriftungen (Wear: 5.4 fett), gesetzt in setzen()

    function setzen(dc) {
        var w = dc.getWidth(), h = dc.getHeight(), m = w < h ? w : h;
        s = m / 192.0; ox = (w - 192 * s) / 2.0; oy = (h - 192 * s) / 2.0;
        if (dc has :setAntiAlias) { dc.setAntiAlias(true); }
        if (schriften == null) {
            schriften = [Graphics.FONT_XTINY, Graphics.FONT_TINY, Graphics.FONT_SMALL, Graphics.FONT_MEDIUM, Graphics.FONT_LARGE,
                         Graphics.FONT_NUMBER_MILD, Graphics.FONT_NUMBER_MEDIUM, Graphics.FONT_NUMBER_HOT,
                         // eigene kleine Schriften (werkzeuge/schriften.py): Garmins kleinste Systemschrift ist für Wear-Proportionen zu groß
                         WatchUi.loadResource(Rez.Fonts.S0), WatchUi.loadResource(Rez.Fonts.S1), WatchUi.loadResource(Rez.Fonts.S2),
                         WatchUi.loadResource(Rez.Fonts.S3), WatchUi.loadResource(Rez.Fonts.S4)];
            fk = schriften[9];
            fm = WatchUi.loadResource(Rez.Fonts.Marke);
            hoehen = [];
            for (var i = 0; i < schriften.size(); i++) { hoehen.add(Graphics.getFontHeight(schriften[i])); }
        }
    }

    function x(v) { return (ox + v * s).toNumber(); }
    function y(v) { return (oy + v * s).toNumber(); }
    function r(v) { var p = (v * s).toNumber(); return p < 1 ? 1 : p; }
    function px(v) { return v * s; }

    // Punkt auf dem Kreis um die Mitte
    function kx(rad, a) { return 96 + rad * Math.sin(Math.toRadians(a)); }
    function ky(rad, a) { return 96 - rad * Math.cos(Math.toRadians(a)); }

    // Schrift, deren Zeilenhöhe am besten zu „g“ Rastereinheiten Schriftgröße passt (Zahlen: nur Ziffern-Schriften)
    function schrift(g, zahl) {
        var ziel = g * s * (zahl ? 1.0 : 1.32), best = Graphics.FONT_XTINY, d = 9999;
        var von = zahl ? 5 : 0, bis = zahl ? 8 : schriften.size();
        for (var i = von; i < bis; i++) {
            if (!zahl && i >= 5 && i < 8) { continue; }
            var e = (hoehen[i] - ziel).abs();
            if (e < d) { d = e; best = schriften[i]; }
        }
        if (zahl && d > ziel * 0.3) { return schrift(g, false); }
        return best;
    }

    // Text mit Mitte der Schrift auf y (Rasterwerte)
    function text(dc, xr, yr, f, t, farbe, ausr) {
        if (hell && !roh && farbe == ORANGE) { farbe = mip ? 0xAA0000 : 0xB8401C; }   // kleine orange Schrift auf Hell dunkler
        dc.setColor(h(farbe), Graphics.COLOR_TRANSPARENT);
        dc.drawText(x(xr), y(yr), f, t, ausr | Graphics.TEXT_JUSTIFY_VCENTER);
    }

    // Text kürzen, bis er in maxR Rastereinheiten passt
    function kuerzen(dc, t, f, maxR) {
        if (t == null) { return ""; }
        var max = maxR * s;
        if (dc.getTextWidthInPixels(t, f) <= max) { return t; }
        var n = t.length();
        while (n > 1 && dc.getTextWidthInPixels(t.substring(0, n) + "…", f) > max) { n--; }
        return t.substring(0, n) + "…";
    }

    // Bogen wie Zeichner.bogen (0° oben, im Uhrzeigersinn); Garmin rechnet ab 3 Uhr gegen den Uhrzeigersinn
    function bogen(dc, rad, a0, a1, dicke, farbe) {
        dc.setColor(h(farbe), Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(r(dicke));
        dc.drawArc(x(96), y(96), r(rad), Graphics.ARC_CLOCKWISE, 90 - a0, 90 - a1);
        dc.setPenWidth(1);
    }

    // Bogen um einen beliebigen Mittelpunkt (Halte-Ring)
    function bogen0(dc, cx, cy, rad, a0, a1, dicke, farbe) {
        if (a1 - a0 < 1) { return; }
        dc.setColor(h(farbe), Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(r(dicke));
        dc.drawArc(x(cx), y(cy), r(rad), Graphics.ARC_CLOCKWISE, 90 - a0, 90 - a1);
        dc.setPenWidth(1);
    }

    function kreis(dc, cx, cy, rad, farbe) {
        dc.setColor(h(farbe), Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(x(cx), y(cy), r(rad));
    }

    function ring(dc, cx, cy, rad, dicke, farbe) {
        dc.setColor(h(farbe), Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(r(dicke));
        dc.drawCircle(x(cx), y(cy), r(rad));
        dc.setPenWidth(1);
    }

    // Glas-Pille (auf MIP flach): Fläche und feiner Rand
    function pille(dc, x0, y0, b, h0, fl, rand) {
        var rr = r(h0 / 2.0);
        dc.setColor(h(fl), Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(x(x0), y(y0), r(b), r(h0), rr);
        if (rand != null) {
            dc.setColor(h(rand), Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(1);
            dc.drawRoundedRectangle(x(x0), y(y0), r(b), r(h0), rr);
        }
    }

    // ---------- Wear-Look (nur wenn glas) ----------
    // Farbe mit Deckkraft a (0–255)
    function argb(a, rgb) {
        var al = a.toNumber(); if (al < 0) { al = 0; } if (al > 255) { al = 255; }
        if (rgb != 0) { rgb = h(rgb); }   // Schatten bleiben schwarz
        return Graphics.createColor(al, (rgb >> 16) & 0xFF, (rgb >> 8) & 0xFF, rgb & 0xFF);
    }
    // Farbe zum Dunklen hin abschwächen (Text blendet beim Blättern aus wie auf Wear)
    function matt(rgb, al) {
        if (al >= 1) { return rgb; }
        var r0 = ((rgb >> 16) & 0xFF) * al, g0 = ((rgb >> 8) & 0xFF) * al, b0 = (rgb & 0xFF) * al;
        return (r0.toNumber() << 16) | (g0.toNumber() << 8) | b0.toNumber();
    }

    // Grund: schwarz, auf AMOLED das Wear-Bild (bg_lauf); im Menü das fertig abgedunkelte (wie Wear: Bild mit Deckkraft 0x96)
    var bildArt = -1;
    function thema() {
        var t = gEinst instanceof Dictionary ? gEinst["thema"] : null;
        return t == null ? "handy" : t;
    }
    function grund(dc, menue) {
        var t = thema();
        hell = "hell".equals(t) || ("handy".equals(t) && gIdx != null && gIdx["hell"] == 1);
        var g = hell ? (mip ? 0xFFFFFF : 0xF5F0E7) : GRUND;
        dc.setColor(g, g);
        dc.clear();
        if (!glas) { return; }
        var art = hell ? 2 : menue ? 1 : 0;
        if (bild == null || bildArt != art) {
            bild = null;   // nur ein Bild im Speicher
            bild = WatchUi.loadResource(art == 2 ? Rez.Drawables.HintergrundHell : art == 1 ? Rez.Drawables.HintergrundMenue : Rez.Drawables.Hintergrund);
            bildArt = art;
        }
        dc.drawBitmap(0, 0, bild);
    }

    // Glas-Pille wie Zeichner.glasPille: Schatten, helle Fläche (dunkler = Info), feiner heller Rand; al = Ausblenden.
    // Uhren ohne Halbdurchsicht (Venu 2S, FR 165): nur der Rand in der Mischfarbe, das Bild bleibt sichtbar.
    function glasPille(dc, x0, y0, b, h0, dunkler, al) {
        var rr = r(h0 / 2.0 > 26 ? 26 : h0 / 2.0);
        if (dc has :setFill && hell) {
            dc.setFill(argb(0x18 * al, 0x000000));
            dc.fillRoundedRectangle(x(x0), y(y0 + 1.5), r(b), r(h0), rr);
            roh = true;
            dc.setFill(argb((dunkler ? 0x66 : 0xB0) * al, 0xFFFDF9));
            dc.fillRoundedRectangle(x(x0), y(y0), r(b), r(h0), rr);
            dc.setStroke(argb(0x60 * al, 0x968264));
            roh = false;
        } else if (dc has :setFill) {
            dc.setFill(argb(0x22 * al, 0x000000));
            dc.fillRoundedRectangle(x(x0), y(y0 + 1.5), r(b), r(h0), rr);
            dc.setFill(argb((dunkler ? 0x14 : 0x22) * al, 0xFFFFFF));
            dc.fillRoundedRectangle(x(x0), y(y0), r(b), r(h0), rr);
            dc.setStroke(argb(0x52 * al, 0xFFFFFF));
        } else {
            dc.setColor(h(matt(0x5C6166, al)), Graphics.COLOR_TRANSPARENT);
        }
        dc.setPenWidth(1);
        dc.drawRoundedRectangle(x(x0), y(y0), r(b), r(h0), rr);
    }

    // Glas-Punkt (Symbol-Hintergrund, auf Wear Weiß mit Deckkraft a)
    function glasPunkt(dc, cx, cy, rad, a, rgb) {
        if (dc has :setFill) { dc.setFill(argb(a, rgb)); }
        else { dc.setColor(h(matt(rgb, a / 255.0 * 1.15)), Graphics.COLOR_TRANSPARENT); }
        dc.fillCircle(x(cx), y(cy), r(rad));
    }

    // Wortmarke „BLOC“ oben wie Zeichner.marke (Wear: 8,5 groß, Buchstabenabstand 0,34 em)
    function marke(dc, yr) {
        var f = fm, sp = 9.5 * 0.3 * s, t = ["B", "L", "O", "C"], b = 0;
        for (var i = 0; i < 4; i++) { b += dc.getTextWidthInPixels(t[i], f); }
        b += sp * 3;
        var xp = x(96) - b / 2.0;
        dc.setColor(hell ? (mip ? 0xAA0000 : 0xB8401C) : ORANGE, Graphics.COLOR_TRANSPARENT);
        for (var i = 0; i < 4; i++) {
            dc.drawText(xp.toNumber(), y(yr), f, t[i], Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER);
            xp += dc.getTextWidthInPixels(t[i], f) + sp;
        }
    }

    function uhrzeit() {
        var c = System.getClockTime();
        return c.hour.format("%d") + ":" + c.min.format("%02d");
    }
}
