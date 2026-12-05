// Eingaben sichtbar machen: welche Taste, welches Tippen kommt an (für die Tastenbelegung in docs/GARMIN-PLAN.md, Abschnitt 12)
import Toybox.Attention;
import Toybox.Communications;
import Toybox.Lang;
import Toybox.WatchUi;

class BlocDelegate extends WatchUi.BehaviorDelegate {
    hidden var ansicht as BlocView;
    hidden var zurueckSchon as Boolean = false;

    function initialize(v as BlocView) {
        BehaviorDelegate.initialize();
        ansicht = v;
    }

    hidden function zeige(t as String) as Boolean {
        ansicht.eingabe = t;
        WatchUi.requestUpdate();
        return true;
    }

    // START: Hallo ans Handy (Machbarkeit der Verbindung); die Antwort zeigt BlocApp.vomHandy
    function onSelect() as Boolean {
        zurueckSchon = false;
        ansicht.handy = "sende …";
        Communications.transmit({"art" => "hallo", "taste" => "START"}, null, new BlocSenden(ansicht));
        return zeige("START / Mitte");
    }
    // RUNTER: Ansage übers Handy (die Uhr kann nicht sprechen)
    function onNextPage() as Boolean {
        zurueckSchon = false;
        ansicht.handy = "sende Ansage …";
        Communications.transmit({"art" => "sag", "text" => "Kilometer eins. Tempo fünf Minuten dreißig."}, null, new BlocSenden(ansicht));
        return zeige("RUNTER = Ansage");
    }
    // HOCH: Ton und Vibration der Uhr
    function onPreviousPage() as Boolean {
        zurueckSchon = false;
        if (Attention has :playTone) { Attention.playTone(Attention.TONE_LOUD_BEEP); }
        if (Attention has :vibrate) { Attention.vibrate([new Attention.VibeProfile(80, 400)]); }
        return zeige("HOCH = Ton");
    }
    function onMenu() as Boolean { zurueckSchon = false; return zeige("MENÜ (lang)"); }

    // Zurück: einmal anzeigen, beim zweiten Mal die App verlassen
    function onBack() as Boolean {
        if (zurueckSchon) { return false; }
        zurueckSchon = true;
        return zeige("ZURÜCK · nochmal = raus");
    }

    function onTap(e as WatchUi.ClickEvent) as Boolean {
        var p = e.getCoordinates();
        zurueckSchon = false;
        return zeige("Tippen " + p[0] + "," + p[1]);
    }

    function onSwipe(e as WatchUi.SwipeEvent) as Boolean {
        var d = e.getDirection();
        zurueckSchon = false;
        return zeige(d == WatchUi.SWIPE_LEFT ? "Wischen links" : d == WatchUi.SWIPE_RIGHT ? "Wischen rechts" : d == WatchUi.SWIPE_UP ? "Wischen hoch" : "Wischen runter");
    }
}

// Ergebnis des Sendens anzeigen
class BlocSenden extends Communications.ConnectionListener {
    hidden var ansicht as BlocView;
    function initialize(v as BlocView) { ConnectionListener.initialize(); ansicht = v; }
    function onComplete() as Void { ansicht.handy = "gesendet …"; WatchUi.requestUpdate(); }
    function onError() as Void { ansicht.handy = "Fehler beim Senden"; WatchUi.requestUpdate(); }
}
