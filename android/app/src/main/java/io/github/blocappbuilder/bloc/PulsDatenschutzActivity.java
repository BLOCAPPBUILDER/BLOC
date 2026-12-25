package io.github.blocappbuilder.bloc;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.util.TypedValue;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.Locale;

/**
 * Pflichtseite für Health Connect: erklärt, wofür BLOC die Herzfrequenz liest.
 * Health Connect öffnet sie aus dem Erlaubnis-Dialog („Datenschutzerklärung“) und aus seinen Einstellungen.
 */
public class PulsDatenschutzActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        boolean de = "de".equals(Locale.getDefault().getLanguage());
        TextView t = new TextView(this);
        int rand = (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, 24, getResources().getDisplayMetrics());
        t.setPadding(rand, rand, rand, rand);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        t.setTextColor(Color.WHITE);
        t.setText(de
            ? "BLOC und deine Herzfrequenz\n\n"
              + "BLOC liest aus Health Connect nur die Herzfrequenz, und nur für den Zeitraum deiner Läufe, die du in BLOC aufzeichnest. "
              + "Daraus berechnet BLOC Durchschnitt, Maximum, Zeit in den Pulszonen und den Puls je Kilometer.\n\n"
              + "BLOC speichert die Werte nur in der App. BLOC schreibt nichts in Health Connect, schickt diese Werte an keinen Server und gibt sie nicht an Dritte weiter. "
              + "Übernimmst du daraus deinen Maximalpuls und nutzt BLOC auf deiner Uhr, bekommt die Uhr diesen einen Wert.\n\n"
              + "Die Erlaubnis kannst du jederzeit in Health Connect unter „App-Berechtigungen“ zurücknehmen. "
              + "Die vollständige Datenschutzerklärung findest du in BLOC unter Einstellungen."
            : "BLOC and your heart rate\n\n"
              + "BLOC reads only heart rate from Health Connect, and only for the time of the runs you record in BLOC. "
              + "From it, BLOC calculates average, maximum, time in heart-rate zones and heart rate per kilometre.\n\n"
              + "BLOC stores the values only in the app. BLOC writes nothing to Health Connect, sends these values to no server and does not share them with third parties. "
              + "If you adopt your maximum heart rate from them and use BLOC on your watch, the watch receives this one value.\n\n"
              + "You can withdraw the permission at any time in Health Connect under “App permissions”. "
              + "The full privacy policy is in BLOC under Settings.");
        ScrollView s = new ScrollView(this);
        s.setBackgroundColor(Color.parseColor("#111111"));
        s.addView(t);
        setContentView(s);
    }
}
