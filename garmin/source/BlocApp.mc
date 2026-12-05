// BLOC für Garmin (Connect IQ) – Machbarkeitstest, Stand 2026-12-05.
// Vorlage ist die Wear-OS-App (android/wear); Spezifikation: docs/GARMIN-PLAN.md.
import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;

class BlocApp extends Application.AppBase {
    function initialize() {
        AppBase.initialize();
    }

    function getInitialView() as [WatchUi.Views] or [WatchUi.Views, WatchUi.InputDelegates] {
        var ansicht = new BlocView();
        return [ansicht, new BlocDelegate(ansicht)];
    }
}
