package io.github.blocappbuilder.bloc.wear;

import android.content.Context;
import android.content.SharedPreferences;

/** Einstellungen der Uhr-App (bleiben auf der Uhr) */
final class Einst {
    /** ton: aus | uhr | handy (Handy oder verbundene Box); vib: 0 aus, 1 normal, 2 stark; gps: auto | uhr */
    static String ton = "handy", gps = "auto";
    static int vib = 1;
    static boolean display = true, autoPause = true;
    /** Design: handy (wie die App auf dem Handy) | hell | dunkel */
    static String thema = "handy";

    private Einst() { }
    private static SharedPreferences ablage(Context c) { return c.getSharedPreferences("einst", Context.MODE_PRIVATE); }

    static void laden(Context c) {
        SharedPreferences p = ablage(c);
        ton = p.getString("ton", "handy"); gps = p.getString("gps", "auto"); vib = p.getInt("vib", 1);
        display = p.getBoolean("display", true); autoPause = p.getBoolean("autoPause", true);
        thema = p.getString("thema", "handy");
    }
    static void sichern(Context c) {
        ablage(c).edit().putString("ton", ton).putString("gps", gps).putInt("vib", vib).putBoolean("display", display).putBoolean("autoPause", autoPause).putString("thema", thema).apply();
    }

    static boolean hell() { return thema.equals("hell") || thema.equals("handy") && Daten.handyHell; }
    static void themaWeiter() { thema = thema.equals("handy") ? "hell" : thema.equals("hell") ? "dunkel" : "handy"; }
    static String themaText() { return thema.equals("hell") ? Texte.s("Hell", "Light") : thema.equals("dunkel") ? Texte.s("Dunkel", "Dark") : Texte.s("Wie Handy", "Same as phone"); }
    static String tonText() { return ton.equals("aus") ? Texte.s("Nur Vibration", "Vibration only") : ton.equals("uhr") ? Texte.s("Uhr", "Watch") : "Smartphone"; }
    static String vibText() { return vib == 0 ? Texte.s("Aus", "Off") : vib == 1 ? "Normal" : Texte.s("Stark", "Strong"); }
    static String gpsText() { return gps.equals("uhr") ? Texte.s("Immer Uhr", "Always watch") : Texte.s("Automatisch", "Automatic"); }
    static String an(boolean b) { return b ? Texte.s("An", "On") : Texte.s("Aus", "Off"); }
}
