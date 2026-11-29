package io.github.blocappbuilder.bloc.wear;

import android.graphics.Canvas;
import android.media.AudioManager;
import android.os.SystemClock;

/** Lautstärke mit Krone oder − / +: Medien auf dem Handy (bzw. der verbundenen Box) oder die Uhr selbst. Haken = zurück, Pfeil = Probeton. */
class LautBildschirm extends Bildschirm {
    private final boolean handy;
    private final MenueBildschirm zurueckZu;
    private final long seit = SystemClock.uptimeMillis();
    private float summe = 0;

    LautBildschirm(UhrAnsicht uhr, boolean handy, MenueBildschirm zurueckZu) {
        super(uhr);
        this.handy = handy; this.zurueckZu = zurueckZu;
        if (handy) { uhr.lautMax = 0; uhr.activity.anHandy("/bloc/ton/laut", "?"); uhr.activity.anHandy("/bloc/ton", "bereit"); }
    }

    private int stufe() { return handy ? uhr.lautStufe : uhr.activity.audio().getStreamVolume(AudioManager.STREAM_MUSIC); }
    private int max() { return handy ? uhr.lautMax : uhr.activity.audio().getStreamMaxVolume(AudioManager.STREAM_MUSIC); }

    private void aendern(int r) {
        if (handy) uhr.activity.anHandy("/bloc/ton/laut", r > 0 ? "+1" : "-1");
        else uhr.activity.audio().adjustStreamVolume(AudioManager.STREAM_MUSIC, r > 0 ? AudioManager.ADJUST_RAISE : AudioManager.ADJUST_LOWER, 0);
        uhr.activity.vibriere(10);
    }

    @Override void zeichne(Canvas c, long jetzt) {
        int s = stufe(), m = max();
        z.bogen(c, 88, -120, 120, 2.2f, 0x2EFFFFFF);
        if (m > 0 && s > 0) z.bogen(c, 88, -120, -120 + 240f * s / m, 2.8f, Zeichner.WEISS);
        z.marke(c, 25);
        z.mitte(c, handy ? Texte.s("Medienlautstärke", "Media volume") : Texte.s("Lautstärke der Uhr", "Watch volume"), 96, 37, 8, z.normal, 0xE6FFFFFF);
        z.glasKreis(c, 96, 82, 40, Zeichner.ORANGE);
        boolean da = m > 0;
        z.text(c, !handy ? Texte.s("UHR", "WATCH") : !da ? Texte.s("HANDY", "PHONE") : uhr.lautAus.equals("box") ? "BLUETOOTH" : uhr.lautAus.equals("kabel") ? Texte.s("KOPFHÖRER", "HEADPHONES") : Texte.s("HANDY", "PHONE"), 96, 66, 5.8f, z.fett, 0xB3FFFFFF, 0.14f, android.graphics.Paint.Align.CENTER);
        z.mitte(c, da ? String.valueOf(s) : jetzt - seit < 4000 ? "…" : "–", 96, 91, 27, z.fett, Zeichner.WEISS);
        z.mitte(c, da ? Texte.s("von ", "of ") + m : jetzt - seit < 4000 ? "" : Texte.s("nicht erreichbar", "not reachable"), 96, 103, 7, z.normal, 0xB3FFFFFF);
        knopfRund(c, 30, "−");
        knopfRund(c, 162, "+");
        z.mitte(c, Texte.s("Play = Probeton", "Play = test tone"), 96, 133, 6.8f, z.halbfett, 0xD9FFFFFF);
        z.knopfKlein(c, Zeichner.KL_X, druck(1), Zeichner.KREUZ);
        z.knopfGross(c, druck(2), 0xF5FFFFFF, Zeichner.TINTE, Zeichner.PLAY);
    }

    private void knopfRund(Canvas c, float x, String t) {
        z.punkt(c, x, 82, 15, 0x2BFFFFFF, false);
        z.mitte(c, t, x, 88, 18, z.fett, Zeichner.WEISS);
    }

    @Override void tippen(float x, float y) {
        if (Math.hypot(x - 30, y - 82) < 21) aendern(-1);
        else if (Math.hypot(x - 162, y - 82) < 21) aendern(1);
        else super.tippen(x, y);
    }
    @Override void knopf(int k) {
        if (k == 1) uhr.zeige(zurueckZu);
        else if (k == 2) { if (handy) uhr.activity.anHandy("/bloc/ton", "work"); else Ton.spiele("work"); }
    }
    @Override void krone(float d) {
        summe += d;
        while (Math.abs(summe) >= 0.5f) { aendern(summe > 0 ? 1 : -1); summe -= Math.signum(summe) * 0.5f; }
    }
    @Override boolean zurueck() { uhr.zeige(zurueckZu); return true; }
}
