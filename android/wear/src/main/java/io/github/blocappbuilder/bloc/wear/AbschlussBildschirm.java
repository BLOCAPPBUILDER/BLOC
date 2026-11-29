package io.github.blocappbuilder.bloc.wear;

import android.graphics.Canvas;
import android.os.SystemClock;

/** Zusammenfassung nach Lauf oder Fahrt: Strecke in der Linse, links Ø-Pace bzw. Tempo, rechts Ø-Puls, unten die Zeit und ob der Lauf schon auf dem Handy ist. */
class AbschlussBildschirm extends Bildschirm {
    private final boolean rad, wartet;
    private final String km, zeit, schnitt, einheit;
    private final int pulsMittel, pulsMax;
    private final long seit = SystemClock.uptimeMillis();

    AbschlussBildschirm(UhrAnsicht uhr, boolean rad, String km, long ms, String schnitt, int pulsMittel, int pulsMax, boolean wartet) {
        super(uhr);
        this.rad = rad; this.km = km; this.zeit = hmmss(ms / 1000); this.schnitt = schnitt; this.einheit = rad ? "km/h" : "/km";
        this.pulsMittel = pulsMittel; this.pulsMax = pulsMax; this.wartet = wartet;
    }

    @Override void zeichne(Canvas c, long jetzt) {
        float ein = Math.min(1, (jetzt - seit) / 900f), weich = 1 - (1 - ein) * (1 - ein);
        z.bogen(c, 88, -120, 120, 2.2f, 0x2EFFFFFF);
        z.bogen(c, 88, -120, -120 + 240 * weich, 2.8f, Zeichner.ORANGE);
        z.marke(c, 25);
        z.mitte(c, rad ? Texte.s("Fahrt geschafft", "Ride done") : Texte.s("Lauf geschafft", "Run done"), 96, 37, 8, z.normal, 0xE6FFFFFF);
        z.glasKreis(c, 96, 82, 40, 0x52FFFFFF);
        z.alpha = ein;
        z.text(c, "KM", 96, 66, 5.8f, z.fett, 0xA6FFFFFF, 0.22f, android.graphics.Paint.Align.CENTER);
        float g = 27, b = z.breite(km, g, z.fett, 0);
        if (b > 64) g = g * 64 / b;
        z.mitte(c, km, 96, 91, g, z.fett, Zeichner.WEISS);
        z.mitte(c, zeit, 96, 104, 9, z.fett, 0xE6FFFFFF);
        z.mitte(c, schnitt, 35, 82, 12, z.fett, Zeichner.WEISS);
        z.mitte(c, pulsMittel > 0 ? String.valueOf(pulsMittel) : "–", 157, 82, 12, z.fett, Zeichner.WEISS);
        z.alpha = 1f;
        z.text(c, "Ø " + einheit, 35, 91, 5.4f, z.fett, 0xA6FFFFFF, 0.1f, android.graphics.Paint.Align.CENTER);
        z.text(c, Texte.s("Ø PULS", "AVG HR"), 157, 91, 5.4f, z.fett, 0xA6FFFFFF, 0.14f, android.graphics.Paint.Align.CENTER);
        if (pulsMax > 0) z.text(c, "MAX " + pulsMax, 157, 99, 5.2f, z.halbfett, 0x8CFFFFFF, 0.08f, android.graphics.Paint.Align.CENTER);
        z.mitte(c, wartet ? Texte.s("Kommt aufs Handy,", "Goes to your phone") : Texte.s("Auf dem Handy", "On your phone"), 96, 130, 6.6f, z.halbfett, wartet ? Zeichner.ORANGE : 0xD9FFFFFF);
        z.mitte(c, wartet ? Texte.s("sobald es da ist", "once it is near") : Texte.s("gespeichert ✓", "saved ✓"), 96, 138.5f, 6.6f, z.halbfett, wartet ? Zeichner.ORANGE : 0xD9FFFFFF);
        z.knopfGross(c, druck(2), 0xF5FFFFFF, Zeichner.TINTE, Zeichner.HAKEN);
    }

    @Override void knopf(int k) { if (k == 2) uhr.menue(); }
}
