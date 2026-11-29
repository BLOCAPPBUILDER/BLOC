package io.github.blocappbuilder.bloc.wear;

import android.graphics.Canvas;
import android.os.SystemClock;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Lauf oder Fahrt einstellen: je Wert eine Seite (Zeit, Strecke, Anzahl, Pace …), ändern mit Krone oder − / +.
 * Linse oder Pfeil = nächster Wert, Play = starten, X = zurück zur Auswahl. Grenzen und Schritte kommen vom Handy.
 */
class EinstellBildschirm extends Bildschirm {
    private final boolean rad;
    private final Daten.Laufart art;
    private final MenueBildschirm zurueckZu;
    private final List<Daten.Feld> alle = new ArrayList<>();
    private int nr = 0;
    private float summe = 0;
    private long wechselZeit = SystemClock.uptimeMillis();

    EinstellBildschirm(UhrAnsicht uhr, boolean rad, Daten.Laufart art, MenueBildschirm zurueckZu) {
        super(uhr);
        this.rad = rad; this.art = art; this.zurueckZu = zurueckZu;
        for (Daten.Feld f : art.felder) alle.add(f.kopie());
        uhr.activity.vibriere(20);
    }

    /** Nur Werte, die zur Wahl passen (Zeit oder Strecke) */
    private List<Daten.Feld> sichtbar() {
        List<Daten.Feld> l = new ArrayList<>();
        for (Daten.Feld f : alle) {
            boolean ok = f.wKey.isEmpty();
            if (!ok) for (Daten.Feld g : alle) if (g.k.equals(f.wKey) && g.wahl.equals(f.wWert)) ok = true;
            if (ok) l.add(f);
        }
        return l;
    }

    private Daten.Feld feld() { List<Daten.Feld> l = sichtbar(); nr = Math.max(0, Math.min(nr, l.size() - 1)); return l.get(nr); }

    /** [Wert, Einheit] */
    private static String[] anzeige(Daten.Feld f) {
        switch (f.f) {
            case "wahl": for (String[] o : f.optionen) if (o[0].equals(f.wahl)) return new String[]{o[1], ""}; return new String[]{"–", ""};
            case "pace": return f.v > 0 ? new String[]{mmss(f.v), "/km"} : new String[]{Texte.s("frei", "free"), ""};
            case "zeit": return f.v > 0 ? new String[]{mmss(f.v), "min"} : new String[]{Texte.s("aus", "off"), ""};
            case "m": return f.v <= 0 ? new String[]{Texte.s("aus", "off"), ""} : f.v >= 1000 ? new String[]{kg(f.v / 1000f), "km"} : new String[]{String.valueOf(f.v), "m"};
            case "km": return new String[]{String.valueOf(f.v), "km"};
            case "min": return new String[]{String.valueOf(f.v), "min"};
            default: return new String[]{f.v + " ×", ""};
        }
    }

    private void aendern(int r) {
        Daten.Feld f = feld();
        if (f.f.equals("wahl")) {
            int i = 0;
            for (int k = 0; k < f.optionen.size(); k++) if (f.optionen.get(k)[0].equals(f.wahl)) i = k;
            if (f.optionen.isEmpty()) return;
            f.wahl = f.optionen.get((i + r + f.optionen.size()) % f.optionen.size())[0];
        } else if (f.f.equals("pace")) f.v = f.v <= 0 ? (r > 0 ? Math.max(f.lo, 360) : 0) : f.v + r * f.st < f.lo ? 0 : Math.min(f.hi, f.v + r * f.st);   // unter der Grenze: ohne Pace
        else f.v = Math.max(f.lo, Math.min(f.hi, Math.round((f.v + r * f.st) / (float) f.st) * f.st));
        uhr.activity.vibriere(10);
    }

    private void naechstes(int r) {
        int n = sichtbar().size();
        nr = (nr + r + n) % n;
        wechselZeit = SystemClock.uptimeMillis();
        uhr.activity.vibriere(20);
    }

    private void start() {
        JSONObject v = new JSONObject();
        try { for (Daten.Feld f : sichtbar()) if (f.f.equals("wahl")) v.put(f.k, f.wahl); else v.put(f.k, f.v); } catch (Exception ignored) { }
        uhr.zeige(new LaufBildschirm(uhr, rad, art, v));
    }

    @Override void zeichne(Canvas c, long jetzt) {
        List<Daten.Feld> l = sichtbar();
        Daten.Feld f = feld();
        float ein = Math.min(1, (jetzt - wechselZeit) / 250f);
        z.bogen(c, 88, -120, 120, 2.2f, 0x2EFFFFFF);
        if (!f.f.equals("wahl") && f.hi > f.lo) z.bogen(c, 88, -120, -120 + 240f * Math.max(0, Math.min(1, (f.v - f.lo) / (float) (f.hi - f.lo))), 2.6f, Zeichner.WEISS);
        z.marke(c, 25);
        z.mitte(c, passt(art.name, 8, z.normal, 104), 96, 37, 8, z.normal, 0xE6FFFFFF);
        z.glasKreis(c, 96, 82, 40, Zeichner.ORANGE);
        z.alpha = ein;
        z.text(c, passt(f.name.toUpperCase(java.util.Locale.ROOT), 5.8f, z.fett, 58), 96, 66, 5.8f, z.fett, 0xB3FFFFFF, 0.14f, android.graphics.Paint.Align.CENTER);
        String[] a = anzeige(f);
        float g = 27, b = z.breite(a[0], g, z.fett, -0.03f);
        if (b > 64) g = g * 64 / b;
        z.mitte(c, a[0], 96, 91, g, z.fett, Zeichner.WEISS);
        z.mitte(c, a[1], 96, 103, 7.5f, z.normal, 0xB3FFFFFF);
        z.alpha = 1f;
        minusPlus(c, 30, "−");
        minusPlus(c, 162, "+");
        if (l.size() > 1) {
            Daten.Feld n = l.get((nr + 1) % l.size());
            z.text(c, (nr + 1) + " / " + l.size(), 96, 129, 6, z.fett, 0x99FFFFFF, 0.14f, android.graphics.Paint.Align.CENTER);
            String[] na = anzeige(n);
            z.mitte(c, passt(n.name + " · " + na[0] + (na[1].isEmpty() ? "" : " " + na[1]), 6.8f, z.halbfett, 72), 96, 138, 6.8f, z.halbfett, 0xD9FFFFFF);
        }
        z.knopfKlein(c, Zeichner.KL_X, druck(1), Zeichner.KREUZ);
        z.knopfGross(c, druck(2), Zeichner.ORANGE, Zeichner.WEISS, Zeichner.PLAY);
        if (l.size() > 1) z.knopfKlein(c, Zeichner.KR_X, druck(3), Zeichner.WEITER);
    }

    private void minusPlus(Canvas c, float x, String t) {
        z.punkt(c, x, 82, 15, 0x2BFFFFFF, false);
        z.mitte(c, t, x, 88, 18, z.fett, Zeichner.WEISS);
    }

    @Override void tippen(float x, float y) {
        if (Math.hypot(x - 30, y - 82) < 21) { aendern(-1); return; }
        if (Math.hypot(x - 162, y - 82) < 21) { aendern(1); return; }
        if (Math.hypot(x - 96, y - 82) < 41) { if (feld().f.equals("wahl")) aendern(1); else naechstes(1); return; }
        super.tippen(x, y);
    }

    @Override void knopf(int k) {
        if (k == 1) uhr.zeige(zurueckZu);
        else if (k == 2) start();
        else if (k == 3 && sichtbar().size() > 1) naechstes(1);
    }

    @Override void wischen(float dx) { if (sichtbar().size() > 1) naechstes(dx < 0 ? 1 : -1); }

    @Override void krone(float d) {
        summe += d;
        while (Math.abs(summe) >= 0.5f) { aendern(summe > 0 ? 1 : -1); summe -= Math.signum(summe) * 0.5f; }
    }

    @Override boolean zurueck() { uhr.zeige(zurueckZu); return true; }
}
