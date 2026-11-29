package io.github.blocappbuilder.bloc.wear;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.RectF;
import android.os.SystemClock;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.View;

/**
 * Die eine Ansicht der Uhr-App: zeichnet Hintergrund, den aktuellen Screen und kurze Hinweise,
 * verteilt Tippen, Wischen und die Krone. Quadratische Grundfläche, alles Wichtige im runden Bereich.
 */
public class UhrAnsicht extends View {
    final Zeichner z = new Zeichner();
    Daten daten = Daten.beispiel();
    /** Aktueller Puls vom Sensor der Uhr (0 = noch keiner) */
    int puls = 0;
    final BlocUhrActivity activity;

    private final Bitmap bild;
    private final Rect ziel = new Rect();
    private Bildschirm screen;
    private float s = 1, ox = 0, oy = 0;

    private String hinweis = "";
    private long hinweisBis = 0;

    // Gesten
    private float dx0, dy0, lx, ly;
    private boolean zieht, vomRand;
    private long letzteSekunde = 0;

    public UhrAnsicht(BlocUhrActivity a) {
        super(a);
        activity = a;
        bild = BitmapFactory.decodeResource(getResources(), R.drawable.bg_lauf);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        setFocusable(true);
        setFocusableInTouchMode(true);
        screen = new MenueBildschirm(this);
    }

    /** Stromspar-Modus: schwarzer Grund, gedimmt, ein Bild je Sekunde, alles wandert minimal (Einbrennen) */
    private boolean ambient = false;
    void ambient(boolean an) { ambient = an; invalidate(); }
    boolean training() { return screen != null && screen.aktiv(); }
    private boolean dienst = false;
    /** Dienst und Zifferblatt-Symbol laufen genau so lange wie das Training (nicht mehr auf der Fertig-Anzeige) */
    private void dienstAbgleichen() {
        boolean an = training();
        if (an == dienst) return;
        dienst = an;
        activity.training(an, screen instanceof LaufBildschirm ? "Run / Bike" : "Training");
    }

    void zeige(Bildschirm b) {
        screen = b;
        dienstAbgleichen();
        invalidate();
    }

    private Canvas leer;
    /** Display dunkel: ein Schritt ohne sichtbare Zeichnung (die Screens rechnen beim Zeichnen) */
    void weiterrechnen() {
        if (leer == null) leer = new Canvas(Bitmap.createBitmap(1, 1, Bitmap.Config.ALPHA_8));
        long jetzt = SystemClock.uptimeMillis();
        if (jetzt - letzteSekunde >= 1000) { letzteSekunde = jetzt; screen.sekunde(); dienstAbgleichen(); }
        z.alpha = 1f;
        screen.zeichne(leer, jetzt);
    }
    void menue() {
        if (screen instanceof TimerBildschirm && ((TimerBildschirm) screen).handyKey != null) verlassen = ((TimerBildschirm) screen).handyKey;
        if (screen instanceof SatzBildschirm && ((SatzBildschirm) screen).handyKey != null) verlassen = ((SatzBildschirm) screen).handyKey;
        zeige(new MenueBildschirm(this));
    }

    private long hinweisDauer = 1700;
    void hinweis(String t) { hinweis(t, 1700); }
    void hinweis(String t, long ms) { hinweis = t; hinweisDauer = ms; hinweisBis = SystemClock.uptimeMillis() + ms; }

    /** Lauf vom Handy wurde auf der Uhr verlassen: nicht bei jeder Nachricht wieder öffnen */
    boolean laufVerlassen = false;

    /** Live-Stand des Handy-Laufs: in den Lauf-Screen; startet der Lauf auf dem Handy, öffnet er sich im Menü von selbst */
    void laufLive(org.json.JSONObject o) {
        boolean aktiv = o.optInt("lauf", 0) == 1;
        if (!aktiv) laufVerlassen = false;
        if (screen instanceof LaufBildschirm) { ((LaufBildschirm) screen).live(o); return; }
        if (aktiv && !laufVerlassen) {
            LaufBildschirm l = new LaufBildschirm(this);
            zeige(l);
            l.live(o);
        }
    }

    /** Training vom Handy, das auf der Uhr verlassen wurde: nicht gleich wieder öffnen */
    private String verlassen = "";

    /** Timer oder Satz-Training vom Handy (/bloc/handy): öffnet sich von selbst und folgt dem Handy */
    void handy(org.json.JSONObject o) {
        if (screen instanceof LaufBildschirm && ((LaufBildschirm) screen).eigeneAufnahme()) return;   // die Uhr zeichnet gerade selbst auf
        String m = o.optString("m"), key = o.optString("key");
        TimerBildschirm ti = screen instanceof TimerBildschirm ? (TimerBildschirm) screen : null;
        SatzBildschirm sa = screen instanceof SatzBildschirm ? (SatzBildschirm) screen : null;
        if (m.equals("aus")) {
            if (key.equals(verlassen)) verlassen = "";
            if (ti != null && key.equals(ti.handyKey)) ti.handyAus(o.optInt("fertig") == 1);
            else if (sa != null && key.equals(sa.handyKey)) sa.handyAus(o.optInt("offen") == 1);
            return;
        }
        if (key.isEmpty() || (key.equals(verlassen) && !frei(o))) return;
        boolean darf = o.optInt("neu") == 1 || screen instanceof MenueBildschirm || (ti != null && ti.handyKey != null) || (sa != null && sa.handyKey != null);
        try {
            if (m.equals("timer")) {
                if (ti == null || !key.equals(ti.handyKey)) {
                    if (!darf) return;
                    if (!o.has("s")) { activity.anHandy("/bloc/lauf/befehl", "stand"); return; }
                    Daten.Workout w = Daten.workout(new org.json.JSONObject().put("name", o.optString("name")).put("art", "timer").put("schritte", o.getJSONArray("s")));
                    ti = new TimerBildschirm(this, w, key);
                    zeige(ti);
                }
                ti.abgleich(o.optInt("i"), o.optLong("rest"), o.optInt("pause") == 1);
            } else if (m.equals("saetze")) {
                org.json.JSONObject wo = o.optJSONObject("w");
                if (sa == null || (wo != null && !sa.workout().id.equals(wo.optString("id")))) {
                    if (!darf || wo == null) return;
                    sa = new SatzBildschirm(this, Daten.workout(wo));
                    zeige(sa);
                }
                sa.abgleich(o, key);
            }
        } catch (Exception ignored) { }
    }
    /** Satz-Training neu gestartet (der Schlüssel bleibt je BLOC gleich) */
    private static boolean frei(org.json.JSONObject o) { return o.optInt("neu") == 1 && o.optString("m").equals("saetze"); }

    private String tag = Daten.heuteTag();
    /** App wieder sichtbar: an einem neuen Tag zeigt das Menü den BLOC von heute */
    void tagPruefen() {
        if (tag.equals(Daten.heuteTag())) return;
        tag = Daten.heuteTag();
        if (screen instanceof MenueBildschirm) ((MenueBildschirm) screen).neuAufbauen();
    }

    void neueDaten(Daten d) {
        if (d == null) return;
        daten = d;
        Texte.setze(activity, d.lang);   // vor dem Neuaufbau: das Menü liest die Texte neu
        if (screen instanceof MenueBildschirm) ((MenueBildschirm) screen).neuAufbauen();
    }

    @Override
    protected void onDraw(Canvas c) {
        long jetzt = SystemClock.uptimeMillis();
        if (jetzt - letzteSekunde >= 1000) { letzteSekunde = jetzt; screen.sekunde(); dienstAbgleichen(); }
        int w = getWidth(), h = getHeight();
        s = Math.min(w, h) / 192f;
        ox = (w - 192 * s) / 2f;
        oy = (h - 192 * s) / 2f;
        c.drawColor(Color.BLACK);
        if (bild != null && !ambient) {
            ziel.set(0, 0, w, h);
            z.p.setShader(null);
            z.p.setColor(screen instanceof MenueBildschirm ? 0x96000000 : Color.BLACK);   // feste Deckkraft (nicht die der letzten Zeichnung); im Menü dunkler, damit die Schrift gut lesbar ist
            c.drawBitmap(bild, null, ziel, z.p);
        }
        c.save();
        c.translate(ox, oy);
        if (ambient) { int n = (int) (jetzt / 60000 % 4); c.translate((n % 2) * 2 - 1, (n / 2) * 2 - 1); }
        c.scale(s, s);
        z.alpha = 1f;
        screen.zeichne(c, jetzt);
        z.alpha = 1f;
        zeichneHinweis(c, jetzt);
        c.restore();
        if (ambient) c.drawColor(0x66000000);
        postInvalidateDelayed(ambient ? 1000 : 33);   // ~30 Bilder/s für Ringe und Figuren
    }

    private void zeichneHinweis(Canvas c, long jetzt) {
        if (jetzt > hinweisBis || hinweis.isEmpty()) return;
        float rest = (hinweisBis - jetzt) / 250f, ein = Math.min(1, (hinweisDauer - (hinweisBis - jetzt)) / 200f);
        z.alpha = Math.min(1, Math.min(rest, ein));
        float g = 8, b = z.breite(hinweis, g, z.fett, 0) + 18;
        if (b > 138) { g = 8 * 120 / (b - 18); b = 138; }
        RectF r = new RectF(96 - b / 2, 24, 96 + b / 2, 40);
        z.p.setStyle(Paint.Style.FILL);
        z.p.setColor(Zeichner.mitAlpha(0xC8141A22, z.alpha));
        c.drawRoundRect(r, 8, 8, z.p);
        z.p.setStyle(Paint.Style.STROKE);
        z.p.setStrokeWidth(0.6f);
        z.p.setColor(Zeichner.mitAlpha(0x4DFFFFFF, z.alpha));
        c.drawRoundRect(r, 8, 8, z.p);
        z.p.setStyle(Paint.Style.FILL);
        z.mitte(c, hinweis, 96, 35, g, z.fett, Zeichner.WEISS);
        z.alpha = 1f;
    }

    @Override
    public boolean onTouchEvent(MotionEvent e) {
        float x = (e.getX() - ox) / s, y = (e.getY() - oy) / s;
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                dx0 = lx = x; dy0 = ly = y; zieht = false; vomRand = x < 18;
                screen.runter(x, y);
                return true;
            case MotionEvent.ACTION_MOVE:
                if (!zieht && Math.hypot(x - dx0, y - dy0) > 6) { zieht = true; screen.hoch(); }
                if (zieht && Math.abs(y - dy0) > Math.abs(x - dx0)) screen.ziehen(y - ly, false);
                lx = x; ly = y;
                return true;
            case MotionEvent.ACTION_UP:
                screen.hoch();
                float dx = x - dx0, dy = y - dy0;
                if (!zieht) screen.tippen(x, y);
                else if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.3f) {
                    if (vomRand && dx > 0) { if (!zurueck()) activity.finish(); } else screen.wischen(dx);   // im Menü: App schliessen
                } else screen.ziehen(0, true);
                return true;
            case MotionEvent.ACTION_CANCEL:
                screen.hoch();
                screen.ziehen(0, true);
                return true;
        }
        return super.onTouchEvent(e);
    }

    @Override
    public boolean onGenericMotionEvent(MotionEvent e) {
        if (e.getAction() == MotionEvent.ACTION_SCROLL && e.isFromSource(InputDevice.SOURCE_ROTARY_ENCODER)) {
            screen.krone(-e.getAxisValue(MotionEvent.AXIS_SCROLL));
            return true;
        }
        return super.onGenericMotionEvent(e);
    }

    /** true = erledigt; false = App darf sich schliessen */
    boolean zurueck() {
        if (screen.zurueck()) return true;
        if (screen instanceof MenueBildschirm) return false;
        menue();
        return true;
    }
}
