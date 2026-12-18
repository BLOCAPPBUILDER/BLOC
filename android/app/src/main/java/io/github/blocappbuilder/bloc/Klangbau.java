package io.github.blocappbuilder.bloc;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Zerlegt einen Ansage-Text in vorgefertigte Sprach-Bausteine (assets/sprache/de|en, gebaut von scripts/sprache-bauen.py).
 * Reine Textarbeit ohne Android-Bezug. Liefert die Schlüssel der Clips in der Reihenfolge mit der Pause danach, oder null,
 * wenn irgendein Teil keinen Baustein hat (zum Beispiel ein Übungsname): dann spricht die Sprachausgabe des Handys den ganzen Satz.
 *
 * Schlüssel: Wörter in Kleinbuchstaben. Ohne Satzzeichen = mittendrin (Stimme bleibt oben), mit „.“ oder „!“ = Satzende.
 * Zahlen 0–99 sind eigene Clips (mittendrin und am Satzende), Hunderter und Tausender werden zusammengesetzt.
 */
final class Klangbau {
    static final class Schritt {
        final String schluessel; int pauseMs;
        Schritt(String s, int p) { schluessel = s; pauseMs = p; }
    }

    static final int PAUSE_WORT = 90, PAUSE_KOMMA = 220, PAUSE_SATZ = 450;
    private static final int MAX_WOERTER = 5;
    /** Pace-Sätze gibt es am Stück von 3:00 bis 9:00 je Kilometer (Schlüssel „@Sekunden“); außerhalb spricht die Stimme des Handys */
    static final int PACE_VON = 180, PACE_BIS = 540;
    private static final Pattern TEIL = Pattern.compile("\\d+(?:[.,]\\d+)?|\\p{L}[\\p{L}\\-]*|[.!?]|[,;:]");

    private Klangbau() { }

    private static boolean istZahl(String t) { return Character.isDigit(t.charAt(0)); }
    private static boolean istWort(String t) { return Character.isLetter(t.charAt(0)); }
    private static boolean istEnde(String t) { return t.equals(".") || t.equals("!") || t.equals("?"); }

    /** de = Sprache der Bausteine (Schlüsselmenge gehört zu dieser Sprache) */
    static List<Schritt> plan(String text, Set<String> keys, boolean de) {
        if (text == null) return null;
        List<String> tok = new ArrayList<>();
        Matcher m = TEIL.matcher(text.toLowerCase(Locale.ROOT));
        while (m.find()) tok.add(m.group());
        if (tok.isEmpty()) return null;
        List<Schritt> out = new ArrayList<>();
        int i = 0, n = tok.size();
        while (i < n) {
            String t = tok.get(i);
            if (istZahl(t)) {
                int[] pace = paceSatz(tok, i, de);
                if (pace != null) {
                    String k = "@" + pace[0];
                    if (pace[0] < PACE_VON || pace[0] > PACE_BIS || !keys.contains(k)) return null;
                    out.add(new Schritt(k, PAUSE_SATZ));
                    i = pace[1];
                    continue;
                }
                boolean ende = i + 1 >= n || istEnde(tok.get(i + 1));
                String nw = i + 1 < n && istWort(tok.get(i + 1)) ? tok.get(i + 1) : null;
                boolean eins = zahlWert(t) == 1;
                if (!zahl(t, ende, nw, de, keys, out)) return null;
                if (eins && nw != null) tok.set(i + 1, einzahl(nw, de));
                i++;
                if (ende && i < n) { setzePause(out, PAUSE_SATZ); i++; }
                continue;
            }
            if (istWort(t)) {
                int bis = i;
                while (bis < n && bis - i < MAX_WOERTER && istWort(tok.get(bis))) bis++;
                boolean gefunden = false;
                for (int e = bis; e > i && !gefunden; e--) {
                    StringBuilder sb = new StringBuilder(tok.get(i));
                    for (int j = i + 1; j < e; j++) sb.append(' ').append(tok.get(j));
                    String basis = sb.toString();
                    if (e < n && istEnde(tok.get(e))) {
                        String p = tok.get(e);
                        String k1 = basis + p, k2 = basis + ".";
                        String k = keys.contains(k1) ? k1 : keys.contains(k2) ? k2 : null;
                        if (k != null) { out.add(new Schritt(k, PAUSE_SATZ)); i = e + 1; gefunden = true; continue; }
                    }
                    if (keys.contains(basis)) { out.add(new Schritt(basis, PAUSE_WORT)); i = e; gefunden = true; }
                }
                if (!gefunden) return null;
                continue;
            }
            if (istEnde(t)) { setzePause(out, PAUSE_SATZ); i++; continue; }
            setzePause(out, PAUSE_KOMMA); i++;   // Komma, Semikolon, Doppelpunkt
        }
        return out.isEmpty() ? null : out;
    }

    /** „5 Minuten 30 Sekunden pro Kilometer.“ ab Stelle i: { Sekunden je km, nächste Stelle } oder null */
    private static int[] paceSatz(List<String> tok, int i, boolean de) {
        int n = tok.size(), j = i + 2;
        if (!ganz(tok, i) || i + 1 >= n || !tok.get(i + 1).startsWith("minute")) return null;
        int sek = Integer.parseInt(tok.get(i)) * 60;
        if (j + 1 < n && ganz(tok, j) && tok.get(j + 1).startsWith(de ? "sekunde" : "second")) { sek += Integer.parseInt(tok.get(j)); j += 2; }
        if (j + 1 >= n || !tok.get(j).equals(de ? "pro" : "per") || !tok.get(j + 1).equals(de ? "kilometer" : "kilometre")) return null;
        j += 2;
        if (j < n && istEnde(tok.get(j))) j++;
        return new int[]{sek, j};
    }

    private static boolean ganz(List<String> tok, int i) { return tok.get(i).length() <= 4 && tok.get(i).matches("\\d+"); }

    private static void setzePause(List<Schritt> out, int ms) { if (!out.isEmpty() && out.get(out.size() - 1).pauseMs < ms) out.get(out.size() - 1).pauseMs = ms; }

    private static long zahlWert(String t) { int k = t.indexOf(','); if (k < 0) k = t.indexOf('.'); String g = k < 0 ? t : t.substring(0, k); return g.length() > 6 ? -1 : Long.parseLong(g); }

    /** „1 Minuten“ (so steht es im Text) -> Einzahl, damit es „eine Minute“ heißt */
    private static String einzahl(String w, boolean de) {
        if (de) {
            switch (w) { case "minuten": return "minute"; case "sekunden": return "sekunde"; case "stunden": return "stunde"; case "kilokalorien": return "kilokalorie"; default: return w; }
        }
        switch (w) { case "minutes": return "minute"; case "seconds": return "second"; case "hours": return "hour"; case "kilometres": return "kilometre"; case "kilocalories": return "kilocalorie"; default: return w; }
    }

    private static boolean weiblich(String w) { return w != null && (w.startsWith("minut") || w.startsWith("sekund") || w.startsWith("stund") || w.startsWith("kilokalori")); }

    private static boolean add(List<Schritt> out, Set<String> keys, String k, boolean ende) {
        String x = ende ? k + "." : k;
        if (!keys.contains(x)) return false;
        out.add(new Schritt(x, PAUSE_WORT));
        return true;
    }

    private static boolean zahl(String t, boolean ende, String nachWort, boolean de, Set<String> keys, List<Schritt> out) {
        int k = t.indexOf(','); if (k < 0) k = t.indexOf('.');
        String ganz = k < 0 ? t : t.substring(0, k), nach = k < 0 ? null : t.substring(k + 1);
        if (ganz.length() > 4) return false;
        int v = Integer.parseInt(ganz);
        if (nach == null) return ganzeZahl(v, ende, nachWort, de, keys, out, true);
        if (!ganzeZahl(v, false, null, de, keys, out, false)) return false;
        if (!add(out, keys, de ? "komma" : "point", false)) return false;
        for (int j = 0; j < nach.length(); j++) {
            int d = nach.charAt(j) - '0';
            if (!add(out, keys, de && d == 1 ? "eins" : String.valueOf(d), ende && j == nach.length() - 1)) return false;
        }
        return true;
    }

    private static boolean ganzeZahl(int v, boolean ende, String nachWort, boolean de, Set<String> keys, List<Schritt> out, boolean einzeln) {
        int tausend = v / 1000, h = (v % 1000) / 100, r = v % 100;
        if (tausend > 0) {
            if (de && tausend == 1) { if (!add(out, keys, "tausend", ende && h == 0 && r == 0)) return false; }
            else {
                if (!add(out, keys, de && tausend == 1 ? "eins" : String.valueOf(tausend), false)) return false;
                if (!add(out, keys, de ? "tausend" : "thousand", ende && h == 0 && r == 0)) return false;
            }
        }
        if (h > 0) {
            boolean letzte = ende && r == 0;
            if (de) { if (!add(out, keys, h == 1 ? "hundert" : String.valueOf(h * 100), letzte)) return false; }
            else {
                if (!add(out, keys, String.valueOf(h), false) || !add(out, keys, "hundred", letzte)) return false;
            }
        }
        if (r > 0 || v == 0) {
            if (!de && (h > 0 || tausend > 0) && r > 0 && !add(out, keys, "and", false)) return false;
            String key = String.valueOf(r);
            if (de && r == 1) {
                if (einzeln && v == 1) key = (nachWort != null && weiblich(nachWort)) ? "eine" : (ende || "von".equals(nachWort)) ? "eins" : "ein";
                else key = "eins";
                if (key.equals("ein") || key.equals("eine")) return add(out, keys, key, false);   // nur mittendrin
            }
            if (!add(out, keys, key, ende)) return false;
        }
        return true;
    }
}
