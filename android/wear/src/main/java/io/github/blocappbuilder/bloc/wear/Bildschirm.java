package io.github.blocappbuilder.bloc.wear;

import android.graphics.Canvas;

/** Ein Screen der Uhr-App. Koordinaten immer in der 192er-Fläche. */
abstract class Bildschirm {
    final UhrAnsicht uhr;
    final Zeichner z;
    /** Welcher der drei Knöpfe gerade gedrückt ist (1 links, 2 Mitte, 3 rechts) */
    int gedrueckt = 0;

    Bildschirm(UhrAnsicht uhr) { this.uhr = uhr; this.z = uhr.z; }

    abstract void zeichne(Canvas c, long jetzt);

    /** Antippen (ohne Wischen). Standard: Knöpfe */
    void tippen(float x, float y) { int k = knopf(x, y); if (k > 0) knopf(k); }
    void knopf(int k) { }
    void runter(float x, float y) { gedrueckt = knopf(x, y); }
    void hoch() { gedrueckt = 0; }
    /** Waagerecht gewischt (dx > 0 = nach rechts) */
    void wischen(float dx) { }
    /** Senkrecht ziehen (für Listen); fertig = Finger losgelassen */
    void ziehen(float dy, boolean fertig) { }
    /** Krone gedreht (positiv = nach unten / mehr) */
    void krone(float d) { }
    // ---------- Countdown-Töne über das Handy ----------
    private boolean tonGeplant = false;
    /** 5 s vor dem Ende: dem Handy 3-2-1 und den Ton des Wechsels ankündigen. true = das Handy spielt sie selbst */
    boolean tonPlanen(float rest, String endArt) {
        if (tonGeplant) return true;
        if (rest > 5.2f || rest <= 0.3f || !uhr.activity.tonAmHandy()) return false;
        long j = System.currentTimeMillis();
        StringBuilder s = new StringBuilder("plan|" + j);
        for (int k = 3; k >= 1; k--) if (rest > k + 0.15f) s.append("|tick@").append(j + Math.round((rest - k) * 1000));
        s.append("|").append(endArt).append("@").append(j + Math.round(rest * 1000));
        uhr.activity.anHandy("/bloc/ton", s.toString());
        return tonGeplant = true;
    }
    /** Pause, Überspringen, Abbruch: angekündigte Töne zurücknehmen */
    void tonStopp() { if (tonGeplant) { tonGeplant = false; uhr.activity.anHandy("/bloc/ton", "stopp"); } }
    /** Phase ist um: war der Ton angekündigt, spielt ihn das Handy; sonst jetzt */
    void tonWechsel(String art) { if (tonGeplant) tonGeplant = false; else uhr.activity.ton(art); }

    private float lautSumme = 0;
    /** Krone = Medienlautstärke (Timer und Lauf) */
    void kroneLaut(float d) {
        lautSumme += d;
        while (Math.abs(lautSumme) >= 0.8f) { uhr.activity.lauter(lautSumme > 0 ? 1 : -1); lautSumme -= Math.signum(lautSumme) * 0.8f; }
    }
    /** Zurück (Wischen vom linken Rand oder Zurück-Taste). true = selbst erledigt */
    boolean zurueck() { return false; }
    /** Läuft hier gerade ein Training (Dienst, Symbol auf dem Zifferblatt)? */
    boolean aktiv() { return false; }
    /** Einmal pro Sekunde */
    void sekunde() { }

    static int knopf(float x, float y) {
        if (Math.hypot(x - Zeichner.KM_X, y - Zeichner.KNOPF_Y) < 22) return 2;
        if (Math.hypot(x - Zeichner.KL_X, y - Zeichner.KS_Y) < 23) return 1;
        if (Math.hypot(x - Zeichner.KR_X, y - Zeichner.KS_Y) < 23) return 3;
        return 0;
    }

    // ---------- X: zweimal tippen = abbrechen ----------
    private static final long X_MS = 2000;
    private long xSeit = 0;
    /** true beim zweiten Tippen innerhalb von 2 s; das erste zeigt nur den Hinweis */
    boolean xZweimal() { return xZweimal(Texte.s("Nochmal tippen = abbrechen", "Tap again = cancel")); }
    boolean xZweimal(String hinweis) {
        long j = android.os.SystemClock.uptimeMillis();
        if (xSeit > 0 && j - xSeit < X_MS) { xSeit = 0; return true; }
        xSeit = j;
        uhr.activity.vibriere(30);
        uhr.hinweis(hinweis);
        return false;
    }
    /** X-Knopf; nach dem ersten Tippen läuft ein oranger Ring ab */
    void xKnopf(Canvas c, long jetzt) {
        z.knopfKlein(c, Zeichner.KL_X, druck(1), Zeichner.KREUZ);
        if (xSeit > 0 && jetzt - xSeit < X_MS) z.halteRing(c, 1 - (jetzt - xSeit) / (float) X_MS, Zeichner.KL_X);
    }

    interface Fertig { boolean ist(int i); }
    /** Übungs-Kreise am Rand rechts über dem Knopf, entlang der Kontur: je Reihe bis 6, weitere Reihen nach innen (bis 18) */
    void uebungsPunkte(Canvas c, int n, int an, Fertig fertig) {
        n = Math.min(n, 18);
        for (int i = 0; i < n; i++) {
            int reihe = i / 6, k = i % 6, inReihe = Math.min(6, n - reihe * 6);
            float r = 82.5f - reihe * 6, a = 119 - (inReihe - 1 - k) * 5.6f;
            z.punkt(c, Zeichner.px(r, a), Zeichner.py(r, a), i == an ? 2.3f : 1.6f, i == an ? Zeichner.ORANGE : fertig.ist(i) ? 0xD9FFFFFF : 0x47FFFFFF, false);
        }
    }
    /** Text so kürzen, dass er in die Breite passt */
    String passt(String t, float g, android.graphics.Typeface f, float max) {
        if (t == null) return "";
        if (z.breite(t, g, f, 0) <= max) return t;
        String s = t;
        while (s.length() > 1 && z.breite(s + "…", g, f, 0) > max) s = s.substring(0, s.length() - 1);
        return s + "…";
    }

    float druck(int k) { return gedrueckt == k ? 0.9f : 1f; }

    static String mmss(int s) { s = Math.max(0, s); return (s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }
    static String hmmss(long s) {
        long h = s / 3600, m = s % 3600 / 60, x = s % 60;
        return h > 0 ? h + ":" + (m < 10 ? "0" : "") + m + ":" + (x < 10 ? "0" : "") + x : m + ":" + (x < 10 ? "0" : "") + x;
    }
    static String kg(float k) {
        String s = (k == Math.floor(k)) ? String.valueOf((int) k) : String.valueOf(k);
        return Texte.en ? s : s.replace('.', ',');
    }

    /** Puls-Zone 1..5 nach % der HFmax (50/60/70/80/90) */
    int zone(int bpm) {
        float p = bpm / (float) uhr.daten.hfMax;
        return p < 0.6f ? 1 : p < 0.7f ? 2 : p < 0.8f ? 3 : p < 0.9f ? 4 : 5;
    }
}
