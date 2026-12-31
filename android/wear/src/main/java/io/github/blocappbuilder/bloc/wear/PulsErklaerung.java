package io.github.blocappbuilder.bloc.wear;

import android.content.Context;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** Erklärung vor der Puls-Erlaubnis: wofür, wohin, was gespeichert wird. Hell und Dunkel wie die übrige Uhr-App; scrollbar mit Finger und Krone. */
class PulsErklaerung extends ScrollView {
    interface Antwort { void fertig(boolean ja); }
    private final Antwort antwort;

    PulsErklaerung(Context c, Antwort a) {
        super(c);
        antwort = a;
        boolean hell = Einst.hell();
        int schrift = hell ? 0xFF1C1C1E : 0xFFFFFFFF, leise = hell ? 0xFF4A4A4E : 0xFFD0D0D4;
        setBackgroundColor(hell ? 0xFFF7F4EE : 0xFF000000);
        setFillViewport(true); setClickable(true);
        setFocusable(true); setFocusableInTouchMode(true);
        int b = getResources().getDisplayMetrics().widthPixels;
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.VERTICAL); l.setGravity(Gravity.CENTER_HORIZONTAL);
        l.setPadding(b * 13 / 100, b * 17 / 100, b * 13 / 100, b * 24 / 100);   // runde Uhr: Rand frei lassen
        l.addView(text(c, Texte.s("Puls anzeigen?", "Show heart rate?"), 17, schrift, true));
        l.addView(text(c, Texte.s("BLOC liest deinen Puls vom Sensor der Uhr und zeigt ihn an, solange BLOC offen ist.",
                "BLOC reads your heart rate from the watch sensor and shows it while BLOC is open."), 13.5f, leise, false));
        l.addView(text(c, Texte.s("Ist der Coach an, geht der aktuelle Wert an BLOC auf deinem Handy, für Hinweise wie „Etwas ruhiger“.",
                "If the coach is on, the current value goes to BLOC on your phone, for cues such as “A little easier”."), 13.5f, leise, false));
        l.addView(text(c, Texte.s("Die Live-Werte werden nicht gespeichert. BLOC läuft auch ohne Puls. Ändern: Einstellungen der Uhr.",
                "Live values are not stored. BLOC also works without heart rate. Change: watch settings."), 13.5f, leise, false));
        l.addView(knopf(c, Texte.s("Weiter", "Continue"), 0xFFFF6B47, 0xFF1C1C1E, true));
        l.addView(knopf(c, Texte.s("Nicht jetzt", "Not now"), hell ? 0xFFE6E1D8 : 0xFF2A2C31, schrift, false));
        addView(l);
    }

    void nein() { antwort.fertig(false); }

    private int dp(float x) { return Math.round(x * getResources().getDisplayMetrics().density); }

    private TextView text(Context c, String s, float sp, int farbe, boolean fett) {
        TextView t = new TextView(c);
        t.setText(s); t.setTextSize(sp); t.setTextColor(farbe); t.setGravity(Gravity.CENTER);
        if (fett) t.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        t.setPadding(0, 0, 0, dp(8));
        return t;
    }

    private TextView knopf(Context c, String s, int grund, int farbe, boolean ja) {
        TextView t = text(c, s, 15, farbe, true);
        GradientDrawable g = new GradientDrawable(); g.setColor(grund); g.setCornerRadius(dp(24));
        t.setBackground(g); t.setPadding(0, 0, 0, 0); t.setMinHeight(dp(48));
        t.setClickable(true); t.setContentDescription(s);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(48)); p.topMargin = dp(6); t.setLayoutParams(p);
        t.setOnClickListener(v -> antwort.fertig(ja));
        return t;
    }

    /** Krone bzw. Lünette */
    @Override
    public boolean onGenericMotionEvent(MotionEvent e) {
        if (e.getAction() == MotionEvent.ACTION_SCROLL && e.isFromSource(InputDevice.SOURCE_ROTARY_ENCODER)) {
            scrollBy(0, Math.round(-e.getAxisValue(MotionEvent.AXIS_SCROLL) * dp(48)));
            return true;
        }
        return super.onGenericMotionEvent(e);
    }
}
