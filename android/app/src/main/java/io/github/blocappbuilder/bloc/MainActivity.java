package io.github.blocappbuilder.bloc;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BlocDateiPlugin.class);   // vor super.onCreate: BLOC-Dateien von außen (.bloc antippen)
        registerPlugin(BlocTimerPlugin.class);
        registerPlugin(BlocFensterPlugin.class); // Farbe der Status- und Navigationsleiste
        registerPlugin(BlocSprachePlugin.class); // Ansagen bei Lauf und Fahrt, auch bei dunklem Display
        registerPlugin(BlocUhrPlugin.class);
        registerPlugin(BlocGarminPlugin.class);   // Garmin-Uhren (Connect IQ) über Garmin Connect     // BLOC-Uhr-App (Wear OS): Daten zur Uhr, Sätze zurück
        registerPlugin(BlocPulsPlugin.class);    // Puls aus Health Connect (Uhr), nur lesen   // Timer-Anzeige in der Benachrichtigungsleiste, hält den Timer im Hintergrund am Laufen
        super.onCreate(savedInstanceState);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);   // Lautstärketasten: immer die Medien (dort klingen Töne und Ansagen), nicht der Klingelton
        // Schriftgröße wie in der Web-App: der WebView folgt sonst der Schriftgröße des Systems und macht alle Texte größer
        WebView wv = getBridge().getWebView();
        wv.getSettings().setTextZoom(100);
        // Auch unsichtbar (andere App, Bildschirm aus) behält die Seite ihre Priorität: Timer-Töne und Ansagen laufen weiter
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) wv.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
        BlocDateiPlugin.aufnehmen(this, getIntent());
        BlocGarminPlugin.startAngetippt(getIntent());   // Hinweis „Lauf auf der Garmin gestartet“ angetippt
        // Zurück (Taste oder Geste): BLOC geht einen Schritt zurück wie mit dem Pfeil oben; erst auf Heute geht die App in den Hintergrund (sie bleibt dabei offen)
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                wv.evaluateJavascript("typeof nativZurueck === 'function' ? nativZurueck() : false", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        BlocDateiPlugin.aufnehmen(this, intent);   // App läuft schon: neue .bloc-Datei angetippt
        BlocGarminPlugin.startAngetippt(intent);
    }

    /** Garmin: nur wenn BLOC sichtbar ist, startet ein Lauf der Uhr hier direkt; sonst kommt ein Hinweis (GarminEmpfang) */
    @Override
    public void onResume() { super.onResume(); GarminEmpfang.vorne = true; }

    @Override
    public void onPause() { GarminEmpfang.vorne = false; super.onPause(); }
}
