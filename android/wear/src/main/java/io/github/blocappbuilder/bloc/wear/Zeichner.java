package io.github.blocappbuilder.bloc.wear;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;

/**
 * Zeichenhilfen im BLOC-Uhr-Look (Entwurf „Uhr-Glas-Varianten“, 2026-11-28).
 * Alle Masse in dp einer gedachten 192 x 192-Flaeche; Winkel: 0° = oben, im Uhrzeigersinn.
 */
final class Zeichner {
    static final int WEISS = Color.WHITE;
    static final int ORANGE = 0xFFFF6B47;
    static final int TINTE = 0xFF1C1C1E;
    static final int[] ZONEN = {0xFF9AA5B1, 0xFF6F92FF, 0xFF3FCF8E, 0xFFFF9F40, 0xFFFF4F45};

    final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG | Paint.LINEAR_TEXT_FLAG | Paint.SUBPIXEL_TEXT_FLAG);   // stufenlose Schrift: gezeichnet wird klein und dann skaliert
    final Typeface schwarz = Typeface.create(Typeface.DEFAULT, 900, false);
    final Typeface fett = Typeface.create(Typeface.DEFAULT, 800, false);
    final Typeface halbfett = Typeface.create(Typeface.DEFAULT, 600, false);
    final Typeface normal = Typeface.create(Typeface.DEFAULT, 500, false);
    final Typeface leicht = Typeface.create(Typeface.DEFAULT, 400, false);
    private final RectF r = new RectF();
    private final Path pfad = new Path();
    /** Gesamt-Deckkraft (z. B. zum Blinken in der Pause), 0..1 */
    float alpha = 1f;

    static int mitAlpha(int farbe, float a) {
        int al = Math.round(Color.alpha(farbe) * Math.max(0, Math.min(1, a)));
        return (farbe & 0x00FFFFFF) | (al << 24);
    }

    /** Helle Darstellung (je Bild in UhrAnsicht gesetzt); roh = Farben unverändert lassen (Zeichen auf Orange) */
    static boolean hell, roh;
    static final int ELFENBEIN = 0xFFF5F0E7;

    /** Gleiches Layout, andere Farbsprache: neutrales Hell wird Tinte, Tinte wird Weiß, Farben (Orange, Zonen) bleiben */
    static int h(int f) {
        if (!hell || roh || f == ZONEN[0]) return f;
        int r = (f >> 16) & 255, g = (f >> 8) & 255, b = f & 255, a = f & 0xFF000000;
        if (Math.max(r, Math.max(g, b)) - Math.min(r, Math.min(g, b)) > 40) return f;
        if (r + g + b > 660) return a | 0x2B2A28;
        if (r + g + b > 330) return a | 0x6A6255;
        return (f & 0xFFFFFF) == (TINTE & 0xFFFFFF) ? a | 0xFFFFFF : f;
    }
    private void farbe(int f) { p.setColor(mitAlpha(h(f), alpha)); }

    // ---------- Text ----------
    float text(Canvas c, String t, float x, float y, float groesse, Typeface schrift, int f, float abstand, Paint.Align a) {
        if (t == null || t.isEmpty()) return 0;
        p.setStyle(Paint.Style.FILL);
        p.setTypeface(schrift);
        p.setTextSize(groesse);
        p.setLetterSpacing(abstand);
        p.setFontFeatureSettings("tnum");
        p.setTextAlign(a);
        p.setShader(null);
        farbe(hell && !roh && (f & 0xFFFFFF) == (ORANGE & 0xFFFFFF) ? (f & 0xFF000000) | 0xB8401C : f);   // kleine orange Schrift auf Hell dunkler
        c.drawText(t, x, y, p);
        return p.measureText(t);
    }

    float mitte(Canvas c, String t, float x, float y, float groesse, Typeface schrift, int f) {
        return text(c, t, x, y, groesse, schrift, f, 0, Paint.Align.CENTER);
    }

    float breite(String t, float groesse, Typeface schrift, float abstand) {
        p.setTypeface(schrift); p.setTextSize(groesse); p.setLetterSpacing(abstand); p.setFontFeatureSettings("tnum");
        return p.measureText(t);
    }

    /** Zahl mit kleiner Einheit, gemeinsam mittig */
    void zahlEinheit(Canvas c, String zahl, String einheit, float x, float y, float gz, float ge, int f) {
        float w1 = breite(zahl, gz, fett, -0.03f), w2 = einheit.isEmpty() ? 0 : breite(einheit, ge, normal, 0) + 1.5f;
        float x0 = x - (w1 + w2) / 2f;
        text(c, zahl, x0, y, gz, fett, f, -0.03f, Paint.Align.LEFT);
        if (!einheit.isEmpty()) text(c, einheit, x0 + w1 + 1.5f, y, ge, normal, mitAlpha(f, 0.75f), 0, Paint.Align.LEFT);
    }

    /** BLOC-Wortmarke oben */
    void marke(Canvas c, float y) {
        text(c, "BLOC", 96 + 1.4f, y, 8.5f, schwarz, ORANGE, 0.34f, Paint.Align.CENTER);
    }

    // ---------- Glas ----------
    private void glasFuellung(float x0, float y0, float x1, float y1) {
        p.setShader(new LinearGradient(x0, y0, x1, y1,
                hell ? new int[]{mitAlpha(0xD0FFFDF9, alpha), mitAlpha(0x90FFFDF9, alpha), mitAlpha(0xA8FFFDF9, alpha)}
                        : new int[]{mitAlpha(0x38FFFFFF, alpha), mitAlpha(0x10FFFFFF, alpha), mitAlpha(0x1AFFFFFF, alpha)},
                new float[]{0f, 0.6f, 1f}, Shader.TileMode.CLAMP));
        if (hell) p.setColor(0xFF000000);   // sonst erbt der Verlauf die Deckkraft des Schattens und wirkt grau
    }

    void glasKreis(Canvas c, float cx, float cy, float rad, int rand) {
        p.setStyle(Paint.Style.FILL);
        p.setColor(mitAlpha(0x22000000, alpha));
        c.drawCircle(cx, cy + 1.5f, rad + 0.5f, p);
        glasFuellung(cx - rad, cy - rad, cx + rad, cy + rad);
        c.drawCircle(cx, cy, rad, p);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(rand == ORANGE ? 1.2f : 0.6f);
        farbe(rand);
        c.drawCircle(cx, cy, rad, p);
        p.setStyle(Paint.Style.FILL);
    }

    void glasPille(Canvas c, RectF b, float rad, boolean dunkler) {
        p.setStyle(Paint.Style.FILL);
        p.setColor(mitAlpha(0x22000000, alpha));
        r.set(b.left, b.top + 1.5f, b.right, b.bottom + 1.5f);
        c.drawRoundRect(r, rad, rad, p);
        if (dunkler) { if (hell) p.setColor(mitAlpha(0x66FFFDF9, alpha)); else farbe(0x14FFFFFF); } else glasFuellung(b.left, b.top, b.right, b.bottom);
        c.drawRoundRect(b, rad, rad, p);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(0.6f);
        farbe(0x52FFFFFF);
        c.drawRoundRect(b, rad, rad, p);
        p.setStyle(Paint.Style.FILL);
    }

    /** Volle Fläche in einer Farbe (Hauptknopf) */
    void pille(Canvas c, RectF b, int f) {
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        farbe(f);
        c.drawRoundRect(b, b.height() / 2, b.height() / 2, p);
    }

    // ---------- Bögen und Kreise ----------
    static float px(float rad, float grad) { return 96 + rad * (float) Math.sin(Math.toRadians(grad)); }
    static float py(float rad, float grad) { return 96 - rad * (float) Math.cos(Math.toRadians(grad)); }

    void bogen(Canvas c, float rad, float a0, float a1, float dicke, int f) {
        if (a1 - a0 < 0.2f) return;
        r.set(96 - rad, 96 - rad, 96 + rad, 96 + rad);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(dicke);
        p.setStrokeCap(Paint.Cap.ROUND);
        farbe(f);
        c.drawArc(r, a0 - 90, a1 - a0, false, p);
        p.setStrokeCap(Paint.Cap.BUTT);
        p.setStyle(Paint.Style.FILL);
    }

    void punkt(Canvas c, float x, float y, float rad, int f, boolean leuchten) {
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        if (leuchten) { farbe(mitAlpha(f, 0.35f)); c.drawCircle(x, y, rad + 1.6f, p); }
        farbe(f);
        c.drawCircle(x, y, rad, p);
    }

    void linie(Canvas c, float x0, float y0, float x1, float y1, float dicke, int f) {
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(dicke);
        p.setStrokeCap(Paint.Cap.ROUND);
        farbe(f);
        c.drawLine(x0, y0, x1, y1, p);
        p.setStrokeCap(Paint.Cap.BUTT);
        p.setStyle(Paint.Style.FILL);
    }

    void pfad(Canvas c, Path pa, float dicke, int f) {
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(dicke);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        farbe(f);
        c.drawPath(pa, p);
        p.setStrokeCap(Paint.Cap.BUTT);
        p.setStyle(Paint.Style.FILL);
    }

    void flaeche(Canvas c, Path pa, int f) {
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        farbe(f);
        c.drawPath(pa, p);
    }

    /** Weisser Bogen aussen, -120° bis +120° (unten frei für die Knöpfe); Anteil 0..1 */
    /** Pause wie in der Handy-App: Ring und Beschriftung in Türkis (hell tiefer wegen Kontrast, dunkel leuchtend) */
    static int pauseTon() { return hell ? 0xFF2FA88A : 0xFF4FD1AD; }
    static int pauseText() { return hell ? 0xFF24806F : 0xFF6FDCBD; }

    void aussenBogen(Canvas c, float anteil, boolean zonenStriche, float deckkraft) { aussenBogen(c, anteil, zonenStriche, deckkraft, WEISS); }
    void aussenBogen(Canvas c, float anteil, boolean zonenStriche, float deckkraft, int ton) {
        bogen(c, 88, -120, 120, 2.2f, 0x2EFFFFFF);
        if (zonenStriche) for (int i = 1; i < 5; i++) {
            float a = -120 + i * 48;
            linie(c, px(84, a), py(84, a), px(80.5f, a), py(80.5f, a), 1f, 0x8CFFFFFF);
        }
        float a = -120 + 240 * Math.max(0, Math.min(1, anteil));
        bogen(c, 88, -120, a, 2.6f, mitAlpha(ton, deckkraft));
        if (anteil > 0.002f) punkt(c, px(88, a), py(88, a), 3.4f, ton, true);
    }

    // ---------- Knöpfe ----------
    /** Drei gleich grosse Knöpfe: Mitte unten, links und rechts weiter aussen und etwas höher, entlang der Kontur */
    static final float KNOPF_Y = 160, KS_Y = 147, KL_X = 45, KR_X = 147, KM_X = 96, KNOPF_R = 18;

    void knopfKlein(Canvas c, float cx, float gedrueckt, Icon icon) {
        c.save();
        c.scale(gedrueckt, gedrueckt, cx, KS_Y);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        farbe(0x2BFFFFFF);
        c.drawCircle(cx, KS_Y, KNOPF_R, p);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(0.6f);
        farbe(0x52FFFFFF);
        c.drawCircle(cx, KS_Y, KNOPF_R, p);
        icon.zeichne(this, c, cx, KS_Y, 14, WEISS);
        c.restore();
    }

    void knopfGross(Canvas c, float gedrueckt, int grund, int vorne, Icon icon) {
        c.save();
        c.scale(gedrueckt, gedrueckt, KM_X, KNOPF_Y);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        farbe(0x55000000);
        c.drawCircle(KM_X, KNOPF_Y + 2.5f, 18.5f, p);
        farbe(grund);
        c.drawCircle(KM_X, KNOPF_Y, 18, p);
        roh = grund == ORANGE;
        icon.zeichne(this, c, KM_X, KNOPF_Y, 14, vorne);
        roh = false;
        c.restore();
    }

    /** Orangener Halte-Ring um den rechten Knopf (Stopp gedrückt halten) */
    void halteRing(Canvas c, float anteil) { halteRing(c, anteil, KR_X); }

    /** Halte-Ring um einen kleinen Knopf an Position cx */
    void halteRing(Canvas c, float anteil, float cx) {
        if (anteil <= 0) return;
        r.set(cx - 20, KS_Y - 20, cx + 20, KS_Y + 20);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(2f);
        p.setStrokeCap(Paint.Cap.ROUND);
        farbe(ORANGE);
        c.drawArc(r, -90, 360 * Math.min(1, anteil), false, p);
        p.setStrokeCap(Paint.Cap.BUTT);
        p.setStyle(Paint.Style.FILL);
    }

    // ---------- Icons (24er-Raster, auf Grösse g skaliert) ----------
    interface Icon { void zeichne(Zeichner z, Canvas c, float cx, float cy, float g, int f); }

    private Path icon24(float cx, float cy, float g) {
        pfad.reset();
        return pfad;
    }

    private void fuellePfad(Canvas c, Path pa, float cx, float cy, float g, int f) {
        c.save();
        c.translate(cx - g / 2, cy - g / 2);
        c.scale(g / 24f, g / 24f);
        p.setShader(null);
        p.setStyle(Paint.Style.FILL);
        farbe(f);
        c.drawPath(pa, p);
        c.restore();
    }

    private void strichPfad(Canvas c, Path pa, float cx, float cy, float g, int f, float dicke) {
        c.save();
        c.translate(cx - g / 2, cy - g / 2);
        c.scale(g / 24f, g / 24f);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(dicke);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        farbe(f);
        c.drawPath(pa, p);
        c.restore();
        p.setStyle(Paint.Style.FILL);
    }

    /** Oranger Ring um einen Punkt, Anteil 0..1 */
    void ring(Canvas c, float cx, float cy, float rad, float anteil) {
        r.set(cx - rad, cy - rad, cx + rad, cy + rad);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(2f);
        p.setStrokeCap(Paint.Cap.ROUND);
        farbe(ORANGE);
        c.drawArc(r, -90, 360 * Math.max(0, Math.min(1, anteil)), false, p);
        p.setStrokeCap(Paint.Cap.BUTT);
        p.setStyle(Paint.Style.FILL);
    }

    static final Icon SCHLOSS = (z, c, x, y, g, f) -> {
        Path a = z.icon24(x, y, g);
        a.addRoundRect(new RectF(4.5f, 10.5f, 19.5f, 21), 2.5f, 2.5f, Path.Direction.CW);
        z.fuellePfad(c, a, x, y, g, f);
        Path b = new Path();
        b.moveTo(8, 11); b.lineTo(8, 7.5f); b.cubicTo(8, 2, 16, 2, 16, 7.5f); b.lineTo(16, 11);
        z.strichPfad(c, b, x, y, g, f, 2.6f);
    };
    static final Icon PAUSE = (z, c, x, y, g, f) -> {
        Path a = z.icon24(x, y, g);
        a.addRoundRect(new RectF(5, 3.5f, 9.6f, 20.5f), 1.6f, 1.6f, Path.Direction.CW);
        a.addRoundRect(new RectF(14.4f, 3.5f, 19, 20.5f), 1.6f, 1.6f, Path.Direction.CW);
        z.fuellePfad(c, a, x, y, g, f);
    };
    static final Icon PLAY = (z, c, x, y, g, f) -> {
        Path a = z.icon24(x, y, g);
        a.moveTo(7, 3.8f); a.lineTo(7, 20.2f); a.lineTo(21, 12); a.close();
        z.fuellePfad(c, a, x, y, g, f);
    };
    static final Icon STOPP = (z, c, x, y, g, f) -> {
        Path a = z.icon24(x, y, g);
        a.addRoundRect(new RectF(4, 4, 20, 20), 3.5f, 3.5f, Path.Direction.CW);
        z.fuellePfad(c, a, x, y, g, f);
    };
    static final Icon KREUZ = (z, c, x, y, g, f) -> {
        Path a = z.icon24(x, y, g);
        a.moveTo(6, 6); a.lineTo(18, 18); a.moveTo(18, 6); a.lineTo(6, 18);
        z.strichPfad(c, a, x, y, g, f, 3.4f);
    };
    static final Icon WEITER = (z, c, x, y, g, f) -> {
        Path a = z.icon24(x, y, g);
        a.moveTo(5, 4.5f); a.lineTo(5, 19.5f); a.lineTo(16.6f, 12); a.close();
        a.addRoundRect(new RectF(17.5f, 4, 20.5f, 20), 1.2f, 1.2f, Path.Direction.CW);
        z.fuellePfad(c, a, x, y, g, f);
    };
    static final Icon NEU = (z, c, x, y, g, f) -> {
        Path a = z.icon24(x, y, g);
        a.addArc(new RectF(4.5f, 4.5f, 19.5f, 19.5f), -40, 310);
        z.strichPfad(c, a, x, y, g, f, 2.8f);
        Path b = new Path();
        b.moveTo(14.5f, 2.5f); b.lineTo(20, 6.1f); b.lineTo(14.7f, 9.7f); b.close();
        z.fuellePfad(c, b, x, y, g, f);
    };
    static final Icon HAKEN = (z, c, x, y, g, f) -> {
        Path a = z.icon24(x, y, g);
        a.moveTo(4.5f, 12.5f); a.lineTo(9.5f, 17.5f); a.lineTo(19.5f, 7);
        z.strichPfad(c, a, x, y, g, f, 3.4f);
    };
    static final Icon STIFT = (z, c, x, y, g, f) -> {
        Path a = z.icon24(x, y, g);
        a.moveTo(4, 20); a.lineTo(5, 15.5f); a.lineTo(15.5f, 5); a.lineTo(19, 8.5f); a.lineTo(8.5f, 19); a.close();
        z.fuellePfad(c, a, x, y, g, f);
    };
    static final Icon PLUS30 = (z, c, x, y, g, f) -> z.mitte(c, "+30", x, y + 3.4f, 9.5f, z.fett, f);
}
