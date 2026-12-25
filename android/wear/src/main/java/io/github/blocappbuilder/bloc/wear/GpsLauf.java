package io.github.blocappbuilder.bloc.wear;

import android.annotation.SuppressLint;
import android.content.Context;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Looper;
import android.os.SystemClock;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.FileWriter;
import java.util.ArrayList;
import java.util.List;

/**
 * Lauf oder Fahrt ganz ohne Handy: die Uhr misst mit ihrem eigenen GPS.
 * Filter wie auf dem Handy (runPunkt, runKalman in js/16-lauf.js), damit Strecke und Pace gleich sind. Ans Handy gehen die rohen Messpunkte;
 * es rechnet den Lauf daraus mit seiner eigenen Auswertung (Kilometerzeiten, Höhenmeter, Intervalle).
 * Jeder Punkt wird gleich in eine Datei geschrieben: bricht die App ab, geht nichts verloren.
 */
final class GpsLauf implements LocationListener {
    private static final String DATEI = "lauf-offen.txt";
    private static final float GENAU = 35, MAX_LAUF = 12, MAX_RAD = 25;

    interface Melder { void melde(String text, int art); }   // art: 0 Hinweis, 1 Puls zu hoch, 2 Puls passt, 3 Phase, 4 zu langsam

    private static final class Abschnitt {
        final String name; final int m, s; boolean pause = false, iv = false;
        Abschnitt(String name, int m, int s) { this.name = name; this.m = m; this.s = s; }
    }

    final boolean rad;
    private final String typ, art;
    private final JSONObject werte;
    private final Melder melder;
    private final Context c;
    private LocationManager lm;

    boolean laeuft = false;
    float genau = -1;
    private long genauZeit = 0;
    long start = 0;
    private long pauseAb = 0, pausenMs = 0;
    /** Auto-Pause wie auf dem Handy (runAutoPruefen, runAutoWeiter): 10 s Stillstand, weiter bei Bewegung */
    private boolean auto = false;
    private long lastMove = 0, letzterFix = 0;
    private int regung = 0;
    private double[] pausePos, movePos;
    private final List<long[]> pausen = new ArrayList<>();
    /** roh: [ts, lat·1e7, lon·1e7, acc·10, speed·100 (−1 = keins), alt·10 (Long.MIN_VALUE = keine), altAcc·10] */
    private final List<long[]> fixe = new ArrayList<>();
    double dist = 0;
    private final List<double[]> pts = new ArrayList<>();
    private double[] letzte;
    private long letzteTs;
    private final List<double[]> verlauf = new ArrayList<>();   // [ms, m]
    private final List<Long> splits = new ArrayList<>();
    private double tZ = 0;
    private FileWriter datei;
    private long geschrieben = 0;

    // Ziel, Intervalle, Pace-Vorgabe, Coach
    private double zielM = 0;
    private long zielMs = 0;
    private int zielPace = 0, n100 = 0;
    private double t100 = 0;
    private boolean halb, schluss, ziel;
    final List<Abschnitt> plan = new ArrayList<>();
    private int abI = 0, tick = 0;
    private double abD0 = 0, tempo = 0;
    private long abT0 = 0;
    private final int grenze;
    private long ueber = 0, unter = 0, ruheBis = 0;
    private int coachN = 0;
    private boolean hoch = false;

    GpsLauf(Context c, boolean rad, String typ, JSONObject werte, int grenze, Melder melder) {
        this.c = c.getApplicationContext(); this.rad = rad; this.typ = typ == null ? "frei" : typ; this.werte = werte == null ? new JSONObject() : werte; this.melder = melder;
        this.grenze = this.typ.equals("locker") || this.typ.equals("lang") ? grenze : 0;
        boolean gehLauf = this.typ.equals("gehen") && this.werte.optString("art").equals("gehlauf");
        art = rad ? "rad" : this.typ.equals("gehen") && !gehLauf ? "gehen" : "lauf";
        if (this.typ.equals("tempo") && !rad) { zielM = this.werte.optInt("km") * 1000.0; zielPace = this.werte.optInt("pace"); }
        else if (this.typ.equals("locker") || this.typ.equals("lang")) {
            if (this.werte.optString("art").equals("km")) zielM = km(this.werte.optInt("km")) * 1000; else zielMs = this.werte.optInt("min") * 60000L;
        } else if (art.equals("gehen")) zielMs = this.werte.optInt("min") * 60000L;
        if (zielM > 0 && this.typ.equals("tempo")) zielM = km(this.werte.optInt("km")) * 1000;
        if (this.werte.has("zielKm")) zielM = this.werte.optDouble("zielKm") * 1000;   // Ziel aus dem Kalendertermin
        else if (this.werte.has("zielMin")) zielMs = this.werte.optInt("zielMin") * 60000L;
        if (gehLauf) for (int i = 0; i < 200; i++) { plan.add(new Abschnitt(Texte.s("Laufen", "Run"), 0, Math.max(10, this.werte.optInt("lauf", 60)))); plan.add(new Abschnitt(Texte.s("Gehen", "Walk"), 0, Math.max(10, this.werte.optInt("geh", 60)))); }
        else if (this.werte.has("n") && this.werte.has("wert")) {
            int n = Math.max(1, this.werte.optInt("n"));
            ab(rad ? Texte.s("Einfahren", "Warm-up") : Texte.s("Einlaufen", "Warm-up"), "ein");
            for (int i = 1; i <= n; i++) { ab(Texte.s("Intervall ", "Interval ") + i + "/" + n, "wert"); if (i < n) ab(Texte.s("Pause", "Rest"), "pWert"); }
            ab(rad ? Texte.s("Ausfahren", "Cool-down") : Texte.s("Auslaufen", "Cool-down"), "aus");
        }
    }

    private double km(int v) { return rad ? v : v >= 42 ? 42.195 : v == 21 ? 21.0975 : v; }
    /** „werte“ enthält zu jedem Wert die Einheit unter „…_f“ (m oder zeit) */
    private void ab(String name, String k) {
        int v = werte.optInt(k);
        if (v <= 0) return;
        Abschnitt a = werte.optString(k + "_f").equals("m") ? new Abschnitt(name, v, 0) : new Abschnitt(name, 0, v);
        a.pause = k.equals("pWert");
        a.iv = k.equals("wert");
        plan.add(a);
    }

    // ---------- Ablauf ----------
    static boolean hatGps(Context c) {
        LocationManager l = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
        return l != null && l.getAllProviders().contains(LocationManager.GPS_PROVIDER);
    }

    @SuppressLint("MissingPermission")
    boolean suchen() {
        lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
        try { lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000, 0, this, Looper.getMainLooper()); return true; }
        catch (Exception e) { return false; }
    }

    void los() {
        if (laeuft) return;
        laeuft = true;
        start = lastMove = System.currentTimeMillis();
        try {
            datei = new FileWriter(new File(c.getFilesDir(), DATEI), false);
            datei.write(new JSONObject().put("start", start).put("art", art).put("typ", typ).put("werte", werte).toString() + "\n");
            datei.flush();
        } catch (Exception ignored) { }
        if (!plan.isEmpty()) melder.melde(plan.get(0).name, 3);
    }

    void pause() {
        if (pauseAb > 0) { auto = false; return; }
        auto = false;
        pauseAb = System.currentTimeMillis();
        schreibe("a " + pauseAb);
    }
    void weiter() {
        if (pauseAb == 0) return;
        long j = System.currentTimeMillis();
        pausen.add(new long[]{pauseAb, j});
        schreibe("p " + pauseAb + " " + j);
        pausenMs += j - pauseAb;
        pauseAb = 0; auto = false; regung = 0; lastMove = j; movePos = null;
        letzte = null; kal = null;
    }
    boolean pausiert() { return pauseAb > 0; }
    boolean autoPause() { return auto; }

    private void autoPruefen(long j) {
        if (!Einst.autoPause || pauseAb > 0 || letzte == null || j - lastMove < 10000 || j - letzterFix > 3000) return;   // ohne frische Messung heisst Stille nicht Stillstand
        if (abI < plan.size() && plan.get(abI).pause) return;   // Trab- oder Gehpause: im Stand läuft sie weiter
        pauseAb = Math.max(start, lastMove); auto = true; regung = 0; pausePos = letzte;
        schreibe("a " + pauseAb);
        melder.melde("Auto-Pause", 6);
    }
    private void autoWeiter(double lat, double lon, double acc, double speed) {
        regung = speed >= 0.6 ? regung + 1 : 0;
        double weg = pausePos != null && acc <= GENAU ? meter(pausePos, new double[]{lat, lon}) : 0;
        if (regung < 3 && speed < 1 && weg < Math.max(8, acc)) return;
        weiter();
        melder.melde(Texte.s("Weiter geht’s", "Let’s go on"), 6);
    }

    long zeit() { return !laeuft ? 0 : (pauseAb > 0 ? pauseAb : System.currentTimeMillis()) - start - pausenMs; }

    void ende() {
        try { if (lm != null) lm.removeUpdates(this); } catch (Exception ignored) { }
        try { if (datei != null) datei.close(); } catch (Exception ignored) { }
        datei = null;
        laeuft = false;
    }

    static void verwerfen(Context c) { new File(c.getFilesDir(), DATEI).delete(); }

    private void schreibe(String zeile) {
        if (datei == null) return;
        try {
            datei.write(zeile + "\n");
            long j = SystemClock.elapsedRealtime();
            if (j - geschrieben > 5000) { geschrieben = j; datei.flush(); }
        } catch (Exception ignored) { }
    }

    /** Alles fürs Handy; null, wenn zu wenig da ist */
    JSONObject paket() {
        long ende = pauseAb > 0 ? pauseAb : System.currentTimeMillis();
        if (dist < 50) return null;
        return packen(start, ende, art, typ, werte, pausen, fixe);
    }

    private static JSONObject packen(long start, long ende, String art, String typ, JSONObject werte, List<long[]> pausen, List<long[]> fixe) {
        try {
            JSONObject o = new JSONObject();
            o.put("v", 1); o.put("id", "uhr" + start); o.put("start", start); o.put("ende", ende); o.put("art", art); o.put("typ", typ); o.put("werte", werte);
            JSONArray p = new JSONArray(), f = new JSONArray();
            for (long[] x : pausen) p.put(new JSONArray().put(x[0]).put(x[1]));
            long t = start, la = 0, lo = 0;
            for (long[] x : fixe) {   // Zeit und Ort als Unterschied zum Punkt davor: kürzer
                JSONArray e = new JSONArray().put(x[0] - t).put(x[1] - la).put(x[2] - lo).put(x[3]).put(x[4]);
                if (x[5] != Long.MIN_VALUE) e.put(x[5]).put(x[6]);
                f.put(e);
                t = x[0]; la = x[1]; lo = x[2];
            }
            o.put("p", p); o.put("f", f);
            return o;
        } catch (Exception e) { return null; }
    }

    /** Beim letzten Mal abgebrochen (App beendet, Akku leer): aus der Datei wieder zusammensetzen */
    static JSONObject unterbrochen(Context c) {
        File d = new File(c.getFilesDir(), DATEI);
        if (!d.exists()) return null;
        try (BufferedReader r = new BufferedReader(new FileReader(d))) {
            JSONObject kopf = new JSONObject(r.readLine());
            List<long[]> p = new ArrayList<>(), f = new ArrayList<>();
            long offen = 0, ende = kopf.getLong("start");
            String z;
            while ((z = r.readLine()) != null) {
                String[] t = z.split(" ");
                try {
                    if (t[0].equals("f") && t.length == 8) { long[] x = new long[7]; for (int i = 0; i < 7; i++) x[i] = Long.parseLong(t[i + 1]); f.add(x); ende = x[0]; offen = 0; }
                    else if (t[0].equals("a")) offen = Long.parseLong(t[1]);
                    else if (t[0].equals("p")) { p.add(new long[]{Long.parseLong(t[1]), Long.parseLong(t[2])}); offen = 0; }
                } catch (Exception ignored) { }   // letzte Zeile nur halb geschrieben
            }
            if (offen > 0) ende = offen;
            return f.size() < 20 ? null : packen(kopf.getLong("start"), ende, kopf.getString("art"), kopf.getString("typ"), kopf.getJSONObject("werte"), p, f);
        } catch (Exception e) { return null; }
    }

    // ---------- Messpunkte ----------
    @Override
    public void onLocationChanged(Location l) {
        long ts = System.currentTimeMillis() - (SystemClock.elapsedRealtimeNanos() - l.getElapsedRealtimeNanos()) / 1000000L;
        genau = l.hasAccuracy() ? l.getAccuracy() : 99;
        genauZeit = SystemClock.elapsedRealtime();
        if (!laeuft) return;
        letzterFix = System.currentTimeMillis();
        if (pauseAb > 0) { if (auto) autoWeiter(l.getLatitude(), l.getLongitude(), genau, l.hasSpeed() ? l.getSpeed() : -1); return; }
        if (ts < start) return;
        if (l.hasSpeed() && l.getSpeed() >= 0.6f && genau <= GENAU) lastMove = letzterFix;
        long[] x = {ts, Math.round(l.getLatitude() * 1e7), Math.round(l.getLongitude() * 1e7), Math.round(genau * 10), l.hasSpeed() ? Math.round(l.getSpeed() * 100) : -1,
                l.hasAltitude() ? Math.round(l.getAltitude() * 10) : Long.MIN_VALUE, l.hasVerticalAccuracy() ? Math.round(l.getVerticalAccuracyMeters() * 10) : 0};
        if (!fixe.isEmpty() && ts <= fixe.get(fixe.size() - 1)[0]) return;
        fixe.add(x);
        schreibe("f " + x[0] + " " + x[1] + " " + x[2] + " " + x[3] + " " + x[4] + " " + x[5] + " " + x[6]);
        punkt(ts, x[1] / 1e7, x[2] / 1e7, x[3] / 10.0, x[4] < 0 ? -1 : x[4] / 100.0);
    }
    @Override public void onStatusChanged(String p, int s, Bundle e) { }
    @Override public void onProviderEnabled(String p) { }
    @Override public void onProviderDisabled(String p) { genau = -1; }

    boolean signal() { return genau >= 0 && SystemClock.elapsedRealtime() - genauZeit < 8000; }

    private void punkt(long ts, double lat, double lon, double acc, double speed) {
        if (acc > GENAU) return;
        tempo = Math.max(0, speed);
        double[] k = kalman(lat, lon, acc, ts);
        double[] p = {Math.round(k[0] * 1e6) / 1e6, Math.round(k[1] * 1e6) / 1e6};
        if (letzte == null) { letzte = p; letzteTs = ts; if (pts.isEmpty()) pts.add(p); return; }
        double dt = (ts - letzteTs) / 1000.0;
        if (dt <= 0) return;
        double d = meter(letzte, p);
        if (d < (speed >= 1.2 ? Math.max(2, acc * 0.3) : Math.max(3, acc * 0.5))) return;   // Rauschen im Stand
        if (d / dt > (rad ? MAX_RAD : MAX_LAUF)) return;                                     // Sprung
        double vor = dist, nun = ts - start - pausenMs;
        // Zittern im Stand zählt nicht als Bewegung; kommt man aber wirklich voran, gilt das auch, wenn das Gerät kein Tempo meldet
        if (speed < 0 || speed >= 0.5 || (movePos != null && meter(movePos, p) > Math.max(15, acc * 1.5))) { lastMove = System.currentTimeMillis(); movePos = p; }
        if (movePos == null) movePos = p;
        dist += d; letzte = p; letzteTs = ts;
        while (Math.floor(dist / 1000) > splits.size()) {
            int n = splits.size() + 1;
            double a = (n * 1000 - vor) / (dist - vor);
            long t = Math.round(tZ + a * (nun - tZ)), kmMs = t - (n > 1 ? splits.get(n - 2) : 0);
            splits.add(t);
            melder.melde("km " + n + " · " + (rad ? komma(3600000.0 / kmMs) + " km/h" : Bildschirm.mmss(Math.round(kmMs / 1000f)) + " /km"), 0);
            if (Daten.ansageJe > 0 && n % Daten.ansageJe == 0) melder.melde(ansage(n), 8);   // gesprochen wie auf dem Handy
        }
        while (Math.floor(dist / 100) > n100) {   // Zielpace: alle 100 m, wie auf dem Handy
            int n = ++n100;
            double a = (n * 100 - vor) / (dist - vor), tc = tZ + a * (nun - tZ), seg = (tc - t100) / 1000 * 10;
            t100 = tc;
            if (zielPace > 0 && plan.isEmpty() && n > 1 && Math.round(seg - zielPace) > 5) melder.melde(Texte.s("Etwas schneller · Ziel ", "A bit faster · target ") + Bildschirm.mmss(zielPace), 4);
        }
        tZ = nun;
        if (pts.isEmpty() || meter(pts.get(pts.size() - 1), p) >= 3) pts.add(p);
        verlauf.add(new double[]{nun, dist});
        while (verlauf.size() > 2 && nun - verlauf.get(1)[0] > 60000) verlauf.remove(0);
    }

    static double meter(double[] a, double[] b) {
        double r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
        double h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
    }

    // Kalman-Filter wie runKalman: kal = [lat0, lon0, mx, ts, x(p v a b c), y(p v a b c)]
    private double[] kal;
    private double[] kalman(double lat, double lon, double acc, long ts) {
        double my = 111320, mx = my * Math.cos(lat * Math.PI / 180), r2 = Math.pow(Math.max(acc, 3), 2);
        if (kal == null || ts <= kal[3] || ts - kal[3] > 15000) {
            kal = new double[]{lat, lon, mx, ts, 0, 0, r2, 0, 4, 0, 0, r2, 0, 4};
            return new double[]{lat, lon};
        }
        double dt = (ts - kal[3]) / 1000, q = 1.5 * 1.5;
        double[] z = {(lon - kal[1]) * kal[2], (lat - kal[0]) * my};
        for (int i = 0; i < 2; i++) {
            int o = 4 + i * 5;
            kal[o] += kal[o + 1] * dt;
            double a = kal[o + 2] + dt * (2 * kal[o + 3] + dt * kal[o + 4]) + q * Math.pow(dt, 4) / 4, b = kal[o + 3] + dt * kal[o + 4] + q * Math.pow(dt, 3) / 2, c = kal[o + 4] + q * dt * dt;
            double s = a + r2, k0 = a / s, k1 = b / s, e = z[i] - kal[o];
            kal[o] += k0 * e; kal[o + 1] += k1 * e;
            kal[o + 2] = (1 - k0) * a; kal[o + 3] = (1 - k0) * b; kal[o + 4] = c - k1 * b;
        }
        kal[3] = ts;
        return new double[]{kal[0] + kal[9] / my, kal[1] + kal[4] / kal[2]};
    }

    // ---------- jede Sekunde ----------
    void sekunde(int puls) {
        if (puls > 0) this.puls = puls;
        if (laeuft) autoPruefen(System.currentTimeMillis());
        if (!laeuft || pauseAb > 0) { ueber = 0; return; }
        long z = zeit(), j = SystemClock.elapsedRealtime();
        // Intervalle
        while (abI < plan.size()) {
            Abschnitt a = plan.get(abI);
            boolean um = a.m > 0 ? dist - abD0 >= a.m : z - abT0 >= a.s * 1000L;
            if (!um) { long rest = a.m > 0 ? 99 : a.s - (z - abT0) / 1000; if (rest <= 3 && rest > 0 && tick != rest) { tick = (int) rest; melder.melde("", 5); } break; }
            if (a.m > 0) { abD0 += a.m; abT0 = z; } else { abT0 += a.s * 1000L; abD0 = dist; }
            abI++; tick = 0; lastMove = System.currentTimeMillis();   // nach einer Gehpause im Stand nicht sofort in die Auto-Pause
            melder.melde(abI < plan.size() ? plan.get(abI).name : Texte.s("Intervalle fertig ✓", "Intervals done ✓"), abI >= plan.size() || plan.get(abI).pause ? 7 : 3);
        }
        // Ziel
        boolean km = zielM > 0;
        if (km || zielMs > 0) {
            double soll = km ? zielM : zielMs, ist = km ? dist : z, rest = soll - ist;
            if (rest <= 0) { if (!ziel) { ziel = halb = schluss = true; melder.melde(Texte.s("Ziel erreicht ✓", "Goal reached ✓"), 0); } }
            else if (!schluss && (km ? soll >= 4000 && rest <= 1000 : soll >= 1200000 && rest <= 300000)) { schluss = halb = true; melder.melde(km ? Texte.s("Noch 1 km", "1 km to go") : Texte.s("Noch 5 Minuten", "5 minutes to go"), 0); }
            else if (!halb && ist >= soll / 2) { halb = true; if (km ? soll >= 3000 : soll >= 600000) melder.melde(Texte.s("Hälfte geschafft", "Half way"), 0); }
        }
        // Coach (wie js/16e-coach.js)
        if (grenze <= 0) return;
        if (puls <= 0) { ueber = unter = 0; return; }
        if (puls > grenze + 2) {
            unter = 0;
            if (z < 300000) { ueber = 0; return; }
            if (ueber == 0) ueber = j;
            if (j - ueber >= 30000 && j >= ruheBis) {
                ruheBis = j + (coachN == 0 ? 240000 : coachN == 1 ? 480000 : 960000);
                coachN++; ueber = 0; hoch = true;
                melder.melde(Texte.s("Etwas ruhiger · Puls ", "A little easier · HR ") + puls + Texte.s(" (bis ", " (up to ") + grenze + ")", 1);
            }
        } else {
            ueber = 0;
            if (hoch && puls <= grenze) {
                if (unter == 0) unter = j;
                if (j - unter >= 20000) { hoch = false; unter = 0; melder.melde(Texte.s("Puls passt wieder · ", "Heart rate fits again · ") + puls + " ✓", 2); }
            }
        }
    }

    int grenze() { return grenze; }

    // ---------- Anzeige ----------
    static String komma(double v) { String s = String.format(java.util.Locale.ROOT, "%.1f", v); return Texte.en ? s : s.replace('.', ','); }
    String km() { String s = String.format(java.util.Locale.ROOT, "%.2f", dist / 1000); return Texte.en ? s : s.replace('.', ','); }
    /** Strecke einschliesslich der schon vom Handy gezählten Kilometer */
    String km(double von) { String s = String.format(java.util.Locale.ROOT, "%.2f", von + dist / 1000); return Texte.en ? s : s.replace('.', ','); }
    String tempo() {
        double s, m;
        if (verlauf.size() < 2) { s = zeit() / 1000.0; m = dist; }
        else { double[] a = verlauf.get(0), b = verlauf.get(verlauf.size() - 1); s = (b[0] - a[0]) / 1000; m = b[1] - a[1]; }
        if (m < 20 || s <= 0) return "–";
        if (rad) { double v = m / 1000 / (s / 3600); return v > 99.9 ? "–" : komma(v); }
        int p = (int) Math.round(s / (m / 1000));
        return p >= 3600 ? "–" : Bildschirm.mmss(p);
    }
    /** Ø-Pace bzw. Ø-Tempo der ganzen Aufzeichnung */
    // ---------- Ansagen (wie runAnsageText auf dem Handy; kcal und Höhenmeter rechnet nur das Handy) ----------
    int puls = 0;
    private static String sprechPace(double sek, double m) {
        long p = Math.round(sek / (m / 1000)), min = p / 60, s = p % 60;
        return Texte.en ? min + " minutes" + (s > 0 ? " " + s + " seconds" : "") : min + " Minuten" + (s > 0 ? " " + s + " Sekunden" : "");
    }
    private static String sprechKmh(double ms, double m) { String z = String.format(java.util.Locale.ROOT, "%.1f", (m / 1000) / (ms / 3600000)); return Texte.en ? z + " kilometres per hour" : z.replace('.', ',') + " Kilometer pro Stunde"; }
    private static String sprechZeit(long ms) {
        long s = Math.round(ms / 1000.0), h = s / 3600, m = s % 3600 / 60, x = s % 60;
        StringBuilder b = new StringBuilder();
        if (h > 0) b.append(h).append(Texte.en ? " hours " : " Stunden ");
        if (m > 0) b.append(m).append(Texte.en ? " minutes " : " Minuten ");
        if (x > 0 && h == 0) b.append(x).append(Texte.en ? " seconds" : " Sekunden");
        return b.toString().trim();
    }
    /** Ansage nach k Kilometern; leer = nur ein Ton */
    String ansage(int k) {
        int je = Math.max(1, Math.min(k, Daten.ansageJe));
        long bis = splits.get(k - 1), seg = bis - (k - je > 0 ? splits.get(k - je - 1) : 0);
        java.util.List<String> l = new java.util.ArrayList<>();
        if (Daten.ansageWas.contains("km")) l.add(Texte.en ? k + (k == 1 ? " kilometre." : " kilometres.") : k + " Kilometer.");
        if (Daten.ansageWas.contains("pace")) l.add(rad ? (Texte.en ? "Speed " : "Tempo ") + sprechKmh(seg, je * 1000) + "." : "Pace " + sprechPace(seg / 1000.0, je * 1000) + (Texte.en ? " per kilometre." : " pro Kilometer."));
        if (Daten.ansageWas.contains("schnitt")) l.add((Texte.en ? "Average " : "Durchschnitt ") + (rad ? sprechKmh(bis, k * 1000) : sprechPace(bis / 1000.0, k * 1000)) + ".");
        if (Daten.ansageWas.contains("zeit")) l.add((Texte.en ? "Time " : "Zeit ") + sprechZeit(bis) + ".");
        if (Daten.ansageWas.contains("puls") && puls > 0) l.add((Texte.en ? "Heart rate " : "Puls ") + puls + ".");
        return android.text.TextUtils.join(" ", l);
    }
    /** Am Ende: die Gesamtwerte */
    String schluss() {
        long ms = zeit();
        String km = km();
        StringBuilder b = new StringBuilder(Texte.en ? (rad ? "Ride" : "Run") + " finished. " + km + " kilometres. " : (rad ? "Fahrt" : "Lauf") + " beendet. " + km + " Kilometer. ");
        b.append(Texte.en ? "Time " : "Zeit ").append(sprechZeit(ms)).append(". ");
        if (dist >= 100) b.append(Texte.en ? "Average " : "Durchschnitt ").append(rad ? sprechKmh(ms, dist) : sprechPace(ms / 1000.0, dist) + (Texte.en ? " per kilometre" : " pro Kilometer")).append(".");
        return b.toString().trim();
    }

    static String schnitt(boolean rad, double m, long ms) {
        if (m < 20 || ms <= 0) return "–";
        if (rad) return komma(m / 1000 / (ms / 3600000.0));
        int p = (int) Math.round(ms / m);
        return p >= 3600 ? "–" : Bildschirm.mmss(p);
    }
    String abschnitt() {
        if (abI >= plan.size()) return "";
        Abschnitt a = plan.get(abI);
        return a.name + " · " + (a.m > 0 ? Math.max(0, Math.round((a.m - (dist - abD0)) / 10) * 10) + " m" : Bildschirm.mmss((int) Math.ceil((a.s * 1000L - (zeit() - abT0)) / 1000.0)));
    }
    /** Läufer mit der Zielpace (wie laeuferAbstand in js/16f-taktgeber.js): + = Meter voraus, − = zurück, null = gerade keine Zielpace. In Intervallen je Belastung neu ab 0 */
    Integer jagd() {
        if (rad || !laeuft) return null;
        int p = zielPace;
        double d0 = 0;
        long t0 = 0;
        if (!plan.isEmpty()) {
            if (abI >= plan.size() || !plan.get(abI).iv) return null;
            p = werte.optInt("pace"); d0 = abD0; t0 = abT0;
        } else if (zielM > 0 && dist >= zielM) return null;
        if (p <= 0) return null;
        long n = zeit();
        double seit = (n - tZ) / 1000;
        return (int) Math.round(dist + (seit > 0 && seit < 4 ? seit * tempo : 0) - d0 - (n - t0) / (double) p);
    }
    /** Strecke für Variante D: höchstens 90 Punkte, auf 0–1000 gebracht */
    int[] weg() {
        int n = pts.size();
        if (n < 2) return new int[0];
        int st = Math.max(1, (int) Math.ceil(n / 89.0));
        List<double[]> l = new ArrayList<>();
        for (int i = 0; i < n; i += st) l.add(pts.get(i));
        if (l.get(l.size() - 1) != pts.get(n - 1)) l.add(pts.get(n - 1));
        double mx = Math.cos(pts.get(0)[0] * Math.PI / 180), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (double[] p : l) { double x = p[1] * mx, y = -p[0]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        double g = Math.max(x1 - x0, y1 - y0);
        if (g <= 0) return new int[0];
        int[] w = new int[l.size() * 2];
        for (int i = 0; i < l.size(); i++) { w[2 * i] = (int) Math.round((l.get(i)[1] * mx - x0) / g * 1000); w[2 * i + 1] = (int) Math.round((-l.get(i)[0] - y0) / g * 1000); }
        return w;
    }
}
