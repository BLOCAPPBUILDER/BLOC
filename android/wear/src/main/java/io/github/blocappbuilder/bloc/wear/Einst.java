package io.github.blocappbuilder.bloc.wear;

import android.content.Context;
import android.content.SharedPreferences;

/** Einstellungen der Uhr-App (bleiben auf der Uhr) */
final class Einst {
    /** ton: aus | uhr | handy (Handy oder verbundene Box); vib: 0 aus, 1 normal, 2 stark; gps: auto | uhr */
    static String ton = "handy", gps = "auto";
    static int vib = 1;
    static boolean display = true, autoPause = true;

    private Einst() { }
    private static SharedPreferences ablage(Context c) { return c.getSharedPreferences("einst", Context.MODE_PRIVATE); }

    static void laden(Context c) {
        SharedPreferences p = ablage(c);
        ton = p.getString("ton", "handy"); gps = p.getString("gps", "auto"); vib = p.getInt("vib", 1);
        display = p.getBoolean("display", true); autoPause = p.getBoolean("autoPause", true);
    }
    static void sichern(Context c) {
        ablage(c).edit().putString("ton", ton).putString("gps", gps).putInt("vib", vib).putBoolean("display", display).putBoolean("autoPause", autoPause).apply();
    }

    static String tonText() { return ton.equals("aus") ? Texte.s("Aus, nur Vibration", "Off, vibration only") : ton.equals("uhr") ? Texte.s("Uhr", "Watch") : Texte.s("Handy und Box", "Phone and speaker"); }
    static String vibText() { return vib == 0 ? Texte.s("Aus", "Off") : vib == 1 ? "Normal" : Texte.s("Stark", "Strong"); }
    static String gpsText() { return gps.equals("uhr") ? Texte.s("Immer die Uhr", "Always the watch") : Texte.s("Handy, sonst Uhr", "Phone, else watch"); }
    static String an(boolean b) { return b ? Texte.s("An", "On") : Texte.s("Aus", "Off"); }
}
