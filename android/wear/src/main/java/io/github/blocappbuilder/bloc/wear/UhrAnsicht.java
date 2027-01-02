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
    /** Wann zuletzt ein Wert kam und ob die Uhr „kein Hautkontakt“ meldet */
    long pulsZeit = 0;
    boolean keinKontakt = false;
    private long trainingSeit = 0;
    private boolean pulsGewarnt = false;
    private int akkuStufe = 100;

    /** Beschriftung unter dem Puls; ohne Wert nach 20 s der Grund */
    String pulsText(Bildschirm b) {
        if (puls > 0) return Texte.s("PULS · Z", "HR · Z") + b.zone(puls);
        if (trainingSeit == 0 || SystemClock.uptimeMillis() - trainingSeit < 20000) return Texte.s("PULS", "HR");
        return keinKontakt ? Texte.s("SITZT LOCKER", "TOO LOOSE") : Texte.s("KEIN PULS", "NO HR");
    }

    /** Jede Sekunde im Training: alter Puls verfällt, einmaliger Hinweis ohne Puls, Akku-Warnung bei 20, 10 und 5 % */
    private void waechter(long jetzt) {
        if (puls > 0 && jetzt - pulsZeit > 60000) puls = 0;
        if (!training()) { trainingSeit = 0; return; }
        if (trainingSeit == 0) { trainingSeit = jetzt; pulsGewarnt = false; akkuStufe = 100; }
        if (puls == 0 && !pulsGewarnt && activity.pulsErlaubt() && jetzt - trainingSeit > 40000) {
            pulsGewarnt = true;
            hinweis(keinKontakt ? Texte.s("Kein Puls · Uhr fester tragen", "No heart rate · tighten the strap") : Texte.s("Kein Puls · Sensor meldet nichts", "No heart rate · sensor is silent"), 4000);
        }
        int a = activity.akku();
        int stufe = a <= 5 ? 5 : a <= 10 ? 10 : a <= 20 ? 20 : 100;
        if (a > 0 && stufe < akkuStufe) { akkuStufe = stufe; activity.vibriere(200); hinweis(Texte.s("Akku ", "Battery ") + a + " %", 4000); }
        else if (stufe > akkuStufe) akkuStufe = stufe;
    }

    // ---------- Touch-Sperre ----------
    /** Linse 1 s halten sperrt das Display (Regen, Schweiss, Ärmel); Krone drehen oder 3 s halten entsperrt */
    private boolean gesperrt = false, sperreGerade = false, schlucken = false;
    private long linseSeit = 0, halteSeit = 0;
    private float kroneSperre = 0;

    private void sperren() {
        gesperrt = sperreGerade = true; linseSeit = 0; kroneSperre = 0;
        screen.hoch();
        activity.vibriere(120);
        hinweis(Texte.s("Gesperrt · Krone drehen", "Locked · turn the crown"), 2500);
    }
    private void entsperren() {
        schlucken = halteSeit > 0;   // der Finger liegt noch auf: sein Loslassen darf keinen Knopf auslösen
        gesperrt = false; halteSeit = 0;
        activity.vibriere(60);
        hinweis(Texte.s("Entsperrt", "Unlocked"));
    }
    private boolean sperrTouch(MotionEvent e, float x, float y) {
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN: dx0 = x; dy0 = y; halteSeit = sperreGerade ? 0 : SystemClock.uptimeMillis(); if (halteSeit > 0) hinweis(Texte.s("Gesperrt · Krone drehen", "Locked · turn the crown")); break;
            case MotionEvent.ACTION_MOVE: if (Math.hypot(x - dx0, y - dy0) > 12) halteSeit = 0; break;
            case MotionEvent.ACTION_UP: case MotionEvent.ACTION_CANCEL: halteSeit = 0; sperreGerade = false; break;
        }
        return true;
    }
    private void zeichneSperre(Canvas c, long jetzt) {
        z.alpha = 1f;
        z.punkt(c, Zeichner.KL_X, Zeichner.KS_Y, 18.8f, 0xA6101820, false);
        z.punkt(c, Zeichner.KR_X, Zeichner.KS_Y, 18.8f, 0xA6101820, false);
        z.punkt(c, Zeichner.KM_X, Zeichner.KNOPF_Y, 19, 0xE6101820, false);
        Zeichner.SCHLOSS.zeichne(z, c, Zeichner.KM_X, Zeichner.KNOPF_Y, 18, Zeichner.WEISS);
        if (halteSeit > 0) {
            float a = (jetzt - halteSeit) / 3000f;
            z.ring(c, Zeichner.KM_X, Zeichner.KNOPF_Y, 20.5f, a);
            if (a >= 1) entsperren();
        }
    }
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
    private android.graphics.Bitmap bildHell;
    private boolean ambient = false;
    void ambient(boolean an) { ambient = an; invalidate(); }
    boolean training() { return screen != null && screen.aktiv(); }
    private boolean dienst = false;
    /** Dienst und Zifferblatt-Symbol laufen genau so lange wie das Training (nicht mehr auf der Fertig-Anzeige) */
    private void dienstAbgleichen() {
        boolean an = training();
        if (an == dienst) return;
        dienst = an;
        if (an) { tipp(); if (Einst.ton.equals("handy")) activity.anHandy("/bloc/ton", "bereit"); }   // Handy lädt die Klänge vor
        activity.training(an, screen instanceof LaufBildschirm ? "Run / Bike" : "Training");
    }

    /** Gerade aus einem freien Training zurück: die Liste stellt sich auf die Übung, aus der man kommt */
    boolean freiZurueck = false;
    /** Zuletzt gezeigtes Menü: nach einem Training geht es dorthin zurück, nicht auf Start (Test 20, M8) */
    private MenueBildschirm letztesMenue;
    void zeige(Bildschirm b) {
        if (screen instanceof MenueBildschirm) letztesMenue = (MenueBildschirm) screen;
        screen = b;
        dienstAbgleichen();
        invalidate();
    }

    /** Bei den ersten Trainings ein Hinweis auf die Touch-Sperre */
    private void tipp() {
        android.content.SharedPreferences sp = activity.getSharedPreferences("texte", Context.MODE_PRIVATE);
        int n = sp.getInt("tippSperre", 0);
        if (n >= 3) return;
        sp.edit().putInt("tippSperre", n + 1).apply();
        postDelayed(() -> { if (training()) hinweis(Texte.s("Tipp: Linse halten = Touch-Sperre", "Tip: hold the lens = touch lock"), 3500); }, 6000);
    }

    /** Training aus mehreren Teilen (Aufwärmen, Hauptteil …), das gerade läuft */
    java.util.List<Daten.Workout> kette = new java.util.ArrayList<>();
    /** Der Teil nach diesem Workout oder null */
    Daten.Workout naechsterTeil(Daten.Workout w) {
        for (int i = 0; i + 1 < kette.size(); i++) if (kette.get(i).id.equals(w.id)) return kette.get(i + 1);
        return null;
    }
    /** Teil geschafft: „heute“ beginnt danach mit dem nächsten */
    void teilGemacht(Daten.Workout w) { if (!w.id.isEmpty()) Daten.gemacht.add(Daten.heuteTag() + w.id); }
    void starteTeil(Daten.Workout w) { zeige(w.art.equals("saetze") ? new SatzBildschirm(this, w) : new TimerBildschirm(this, w)); }

    /** Was noch auf das Handy wartet (Menü) */
    String wartend = "";
    void wartend(int laeufe, int saetze, int timer) {
        if (laeufe > 0) wartend = laeufe == 1 ? Texte.s("1 LAUF WARTET AUFS HANDY", "1 RUN WAITING FOR PHONE") : laeufe + Texte.s(" LÄUFE WARTEN AUFS HANDY", " RUNS WAITING FOR PHONE");
        else if (timer > 0) wartend = timer == 1 ? Texte.s("1 TRAINING WARTET AUFS HANDY", "1 WORKOUT WAITING FOR PHONE") : timer + Texte.s(" TRAININGS WARTEN AUFS HANDY", " WORKOUTS WAITING FOR PHONE");
        else wartend = saetze > 0 ? (saetze == 1 ? Texte.s("1 SATZ WARTET AUFS HANDY", "1 SET WAITING FOR PHONE") : saetze + Texte.s(" SÄTZE WARTEN AUFS HANDY", " SETS WAITING FOR PHONE")) : "";
    }

    /** Medienlautstärke des Handys (Antwort von UhrTonService); aus: handy | box | kabel */
    int lautStufe = 0, lautMax = 0;
    String lautAus = "handy";
    void lautStand(String[] t) {
        try { lautStufe = Integer.parseInt(t[0]); lautMax = Integer.parseInt(t[1]); lautAus = t.length > 2 ? t[2] : "handy"; } catch (Exception e) { return; }
        if (training()) hinweis((lautAus.equals("box") ? "Bluetooth " : lautAus.equals("kabel") ? Texte.s("Kopfhörer ", "Headphones ") : "Smartphone ") + lautStufe + "/" + lautMax);
    }

    private Canvas leer;
    /** Display dunkel: ein Schritt ohne sichtbare Zeichnung (die Screens rechnen beim Zeichnen) */
    void weiterrechnen() {
        if (leer == null) leer = new Canvas(Bitmap.createBitmap(1, 1, Bitmap.Config.ALPHA_8));
        long jetzt = SystemClock.uptimeMillis();
        if (jetzt - letzteSekunde >= 1000) { letzteSekunde = jetzt; screen.sekunde(); dienstAbgleichen(); waechter(jetzt); }
        z.alpha = 1f;
        screen.zeichne(leer, jetzt);
    }
    void menue() {
        if (screen instanceof TimerBildschirm && ((TimerBildschirm) screen).handyKey != null) verlassen = ((TimerBildschirm) screen).handyKey;
        if (screen instanceof SatzBildschirm && ((SatzBildschirm) screen).handyKey != null) verlassen = ((SatzBildschirm) screen).handyKey;
        freiZurueck = screen instanceof SatzBildschirm && ((SatzBildschirm) screen).workout().frei;
        if (letztesMenue == null) letztesMenue = new MenueBildschirm(this);
        else letztesMenue.neuAufbauen();   // Daten und „heute“ können sich geändert haben
        zeige(letztesMenue);
    }

    private long hinweisDauer = 1700;
    void hinweis(String t) { hinweis(t, 1700); }
    void hinweis(String t, long ms) { hinweis = t; hinweisDauer = ms; hinweisBis = SystemClock.uptimeMillis() + ms; }

    /** Lauf vom Handy wurde auf der Uhr verlassen: nicht bei jeder Nachricht wieder öffnen */
    boolean laufVerlassen = false;
    /** Lauf vom Handy an der Uhr beendet, das Handy weiss es vielleicht noch nicht: so lange nicht wieder öffnen */
    long laufRuhe = 0;

    /** Live-Stand des Handy-Laufs: in den Lauf-Screen; startet der Lauf auf dem Handy, öffnet er sich im Menü von selbst */
    void laufLive(org.json.JSONObject o) {
        boolean aktiv = o.optInt("lauf", 0) == 1;
        if (!aktiv) laufVerlassen = false;
        if (!aktiv || o.optInt("vor") > 0) laufRuhe = 0;   // angekommen bzw. ein neuer Lauf
        if (screen instanceof LaufBildschirm) { ((LaufBildschirm) screen).live(o); return; }
        if (aktiv && !laufVerlassen && SystemClock.uptimeMillis() > laufRuhe) {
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
        if (m.equals("gespeichert")) {
            Sitzung.beendenFalls(activity, o.optString("sid"));
            if (sa != null) sa.handyGespeichert(o.optString("sid"));
            return;
        }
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
        if (jetzt - letzteSekunde >= 1000) { letzteSekunde = jetzt; screen.sekunde(); dienstAbgleichen(); waechter(jetzt); }
        if (linseSeit > 0 && jetzt - linseSeit > 900) sperren();
        if (gesperrt && !training()) gesperrt = sperreGerade = false;   // Training zu Ende
        int w = getWidth(), h = getHeight();
        s = Math.min(w, h) / 192f;
        ox = (w - 192 * s) / 2f;
        oy = (h - 192 * s) / 2f;
        Zeichner.hell = !ambient && Einst.hell();   // im Stromspar-Modus immer schwarz
        c.drawColor(Zeichner.hell ? Zeichner.ELFENBEIN : Color.BLACK);
        if (bild != null && !ambient) {
            ziel.set(0, 0, w, h);
            z.p.setShader(null);
            z.p.setColor(screen instanceof MenueBildschirm ? 0x96000000 : Color.BLACK);   // feste Deckkraft (nicht die der letzten Zeichnung); im Menü dunkler, damit die Schrift gut lesbar ist
            if (Zeichner.hell) {
                if (bildHell == null) bildHell = BitmapFactory.decodeResource(getResources(), R.drawable.bg_hell);
                z.p.setColor(Color.BLACK);
            }
            c.drawBitmap(Zeichner.hell ? bildHell : bild, null, ziel, z.p);
        }
        c.save();
        c.translate(ox, oy);
        if (ambient) { int n = (int) (jetzt / 60000 % 4); c.translate((n % 2) * 2 - 1, (n / 2) * 2 - 1); }
        c.scale(s, s);
        z.alpha = 1f;
        screen.zeichne(c, jetzt);
        z.alpha = 1f;
        if (gesperrt) zeichneSperre(c, jetzt);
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
        z.p.setColor(Zeichner.mitAlpha(Zeichner.hell ? 0xF5FFFDF9 : 0xC8141A22, z.alpha));
        c.drawRoundRect(r, 8, 8, z.p);
        z.p.setStyle(Paint.Style.STROKE);
        z.p.setStrokeWidth(0.6f);
        z.p.setColor(Zeichner.mitAlpha(Zeichner.h(0x4DFFFFFF), z.alpha));
        c.drawRoundRect(r, 8, 8, z.p);
        z.p.setStyle(Paint.Style.FILL);
        z.mitte(c, hinweis, 96, 35, g, z.fett, Zeichner.WEISS);
        z.alpha = 1f;
    }

    @Override
    public boolean onTouchEvent(MotionEvent e) {
        float x = (e.getX() - ox) / s, y = (e.getY() - oy) / s;
        if (schlucken) { int a = e.getActionMasked(); if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_CANCEL) schlucken = false; return true; }
        if (gesperrt) return sperrTouch(e, x, y);
        switch (e.getActionMasked()) {
            case MotionEvent.ACTION_DOWN:
                linseSeit = training() && Math.hypot(x - 96, y - 80) < 30 ? SystemClock.uptimeMillis() : 0;
                dx0 = lx = x; dy0 = ly = y; zieht = false; vomRand = x < 18;
                screen.runter(x, y);
                return true;
            case MotionEvent.ACTION_MOVE:
                if (!zieht && Math.hypot(x - dx0, y - dy0) > 6) { zieht = true; linseSeit = 0; screen.hoch(); }
                if (zieht && Math.abs(y - dy0) > Math.abs(x - dx0)) screen.ziehen(y - ly, false);
                lx = x; ly = y;
                return true;
            case MotionEvent.ACTION_UP:
                linseSeit = 0;
                screen.hoch();
                float dx = x - dx0, dy = y - dy0;
                if (!zieht) screen.tippen(x, y);
                else if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.3f) {
                    if (vomRand && dx > 0) { if (!zurueck()) activity.finish(); } else screen.wischen(dx);   // im Menü: App schliessen
                } else screen.ziehen(0, true);
                return true;
            case MotionEvent.ACTION_CANCEL:
                linseSeit = 0;
                screen.hoch();
                screen.ziehen(0, true);
                return true;
        }
        return super.onTouchEvent(e);
    }

    @Override
    public boolean onGenericMotionEvent(MotionEvent e) {
        if (e.getAction() == MotionEvent.ACTION_SCROLL && e.isFromSource(InputDevice.SOURCE_ROTARY_ENCODER)) {
            if (gesperrt) { kroneSperre += Math.abs(e.getAxisValue(MotionEvent.AXIS_SCROLL)); if (kroneSperre >= 1.5f) entsperren(); return true; }
            screen.krone(-e.getAxisValue(MotionEvent.AXIS_SCROLL));
            return true;
        }
        return super.onGenericMotionEvent(e);
    }

    /** true = erledigt; false = App darf sich schliessen */
    boolean zurueck() {
        if (gesperrt) { hinweis(Texte.s("Gesperrt · Krone drehen", "Locked · turn the crown")); return true; }
        if (screen.zurueck()) return true;
        if (screen instanceof MenueBildschirm) return false;
        menue();
        return true;
    }
}
