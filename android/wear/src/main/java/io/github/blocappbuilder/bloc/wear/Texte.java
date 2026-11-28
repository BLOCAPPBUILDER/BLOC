package io.github.blocappbuilder.bloc.wear;

import android.content.Context;

import java.util.Locale;

/**
 * Texte der Uhr-App in Deutsch und Englisch (Test 18, C). Die Sprache kommt mit den Daten vom Handy („lang“) und bleibt gespeichert,
 * damit die Uhr auch ohne Handy richtig startet; bis dahin gilt die Sprache der Uhr.
 */
final class Texte {
    private static final String ABLAGE = "texte";
    static boolean en = false;

    private Texte() { }

    static String s(String de, String englisch) { return en ? englisch : de; }

    static void laden(Context c) {
        String l = c.getSharedPreferences(ABLAGE, Context.MODE_PRIVATE).getString("lang", "");
        en = l.isEmpty() ? !Locale.getDefault().getLanguage().equals("de") : l.equals("en");
    }

    static void setze(Context c, String lang) {
        if (!"de".equals(lang) && !"en".equals(lang)) return;   // ältere Handy-App: Sprache bleibt
        en = lang.equals("en");
        c.getSharedPreferences(ABLAGE, Context.MODE_PRIVATE).edit().putString("lang", lang).apply();
    }
}
