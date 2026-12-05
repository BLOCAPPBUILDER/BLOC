// Eingaben sichtbar machen: welche Taste, welches Tippen kommt an (für die Tastenbelegung in docs/GARMIN-PLAN.md, Abschnitt 12)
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

    function onSelect() as Boolean { zurueckSchon = false; return zeige("START / Mitte"); }
    function onNextPage() as Boolean { zurueckSchon = false; return zeige("RUNTER"); }
    function onPreviousPage() as Boolean { zurueckSchon = false; return zeige("HOCH"); }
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
