// Machbarkeit: Raster 192 × 192 wie auf Wear (Zeichner.java), skaliert auf die kürzere Seite.
// Zeigt den BLOC-Rahmen (Marke, Außenbogen, Glas-Linse, drei Knöpfe) und was die Uhr kann.
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Position;
import Toybox.System;
import Toybox.WatchUi;

class BlocView extends WatchUi.View {
    const ORANGE = 0xFF6B47;
    const WEISS = 0xFFFFFF;
    var eingabe as String = "–";
    var handy as String = "START drücken";
    var puls as Number or Null = null;
    var gps as Number or Null = null;
    hidden var s as Float = 1.0f, ox as Float = 0.0f, oy as Float = 0.0f;

    function initialize() {
        View.initialize();
    }

    // Rasterpunkt in Pixel
    hidden function x(v as Numeric) as Number { return (ox + v * s).toNumber(); }
    hidden function y(v as Numeric) as Number { return (oy + v * s).toNumber(); }
    hidden function r(v as Numeric) as Number { return (v * s).toNumber(); }

    // Bogen wie Zeichner.bogen: 0° = oben, im Uhrzeigersinn; Garmin rechnet ab 3 Uhr gegen den Uhrzeigersinn
    hidden function bogen(dc as Graphics.Dc, rad as Numeric, a0 as Numeric, a1 as Numeric, dicke as Numeric, farbe as Number) as Void {
        dc.setColor(farbe, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(r(dicke) > 0 ? r(dicke) : 1);
        dc.drawArc(x(96), y(96), r(rad), Graphics.ARC_CLOCKWISE, 90 - a0, 90 - a1);
    }

    hidden function knopf(dc as Graphics.Dc, cx as Numeric, cy as Numeric, haupt as Boolean) as Void {
        dc.setColor(haupt ? WEISS : 0x3A4046, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(x(cx), y(cy), r(haupt ? 9 : 18));
        if (!haupt) {
            dc.setColor(0x70767C, Graphics.COLOR_TRANSPARENT);
            dc.setPenWidth(1);
            dc.drawCircle(x(cx), y(cy), r(18));
        }
    }

    function onUpdate(dc as Graphics.Dc) as Void {
        var w = dc.getWidth(), h = dc.getHeight(), m = w < h ? w : h;
        s = m / 192.0f; ox = (w - 192 * s) / 2.0f; oy = (h - 192 * s) / 2.0f;
        var ein = System.getDeviceSettings(), st = System.getSystemStats();

        dc.setColor(0x10161B, 0x10161B);
        dc.clear();
        bogen(dc, 88, -120, 120, 2.2, 0x3A4046);
        bogen(dc, 88, -120, 40, 2.6, WEISS);

        dc.setColor(ORANGE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x(96), y(14), Graphics.FONT_XTINY, "B L O C", Graphics.TEXT_JUSTIFY_CENTER);

        // Glas-Linse
        dc.setColor(0x2A3339, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(x(96), y(78), r(40));
        dc.setColor(0x8A9096, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(1);
        dc.drawCircle(x(96), y(78), r(40));
        dc.setColor(WEISS, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x(96), y(56), Graphics.FONT_XTINY, "MACHBARKEIT", Graphics.TEXT_JUSTIFY_CENTER);
        dc.drawText(x(96), y(66), Graphics.FONT_MEDIUM, w + "×" + h, Graphics.TEXT_JUSTIFY_CENTER);

        var touch = ein.isTouchScreen ? "Touch" : "Tasten";
        var api = ein.monkeyVersion;
        dc.setColor(0xC8CCD0, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x(96), y(92), Graphics.FONT_XTINY, touch + " · API " + api[0] + "." + api[1] + " · " + (st.usedMemory / 1024) + " KB", Graphics.TEXT_JUSTIFY_CENTER);
        var g = gps == null || gps == Position.QUALITY_NOT_AVAILABLE ? "aus" : gps == Position.QUALITY_LAST_KNOWN ? "alt" : gps == Position.QUALITY_POOR ? "sucht" : gps == Position.QUALITY_USABLE ? "ok" : "gut";
        dc.drawText(x(96), y(106), Graphics.FONT_XTINY, "Puls " + (puls == null ? "–" : puls.toString()) + " · GPS " + g, Graphics.TEXT_JUSTIFY_CENTER);
        dc.setColor(ORANGE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x(96), y(120), Graphics.FONT_XTINY, eingabe, Graphics.TEXT_JUSTIFY_CENTER);
        dc.setColor(WEISS, Graphics.COLOR_TRANSPARENT);
        dc.drawText(x(96), y(136), Graphics.FONT_XTINY, handy, Graphics.TEXT_JUSTIFY_CENTER);

        // Testbild: nur der Hauptknopf, klein, damit die Statuszeilen frei bleiben
        knopf(dc, 96, 172, true);
    }
}
