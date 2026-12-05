// BLOC für Garmin (Connect IQ) – Machbarkeitstest, Stand 2026-12-05.
// Vorlage ist die Wear-OS-App (android/wear); Spezifikation: docs/GARMIN-PLAN.md.
import Toybox.Application;
import Toybox.Communications;
import Toybox.Lang;
import Toybox.WatchUi;

class BlocApp extends Application.AppBase {
    var ansicht as BlocView or Null;

    function initialize() {
        AppBase.initialize();
    }

    function onStart(state as Dictionary?) as Void {
        Communications.registerForPhoneAppMessages(method(:vomHandy));   // Nachrichten der BLOC-App auf dem Handy (über Garmin Connect)
    }

    function vomHandy(msg as Communications.PhoneAppMessage) as Void {
        var d = msg.data, t = "Nachricht vom Handy";
        if (d instanceof Dictionary && d["text"] != null) { t = d["text"].toString(); }
        else if (d != null) { t = d.toString(); }
        if (t.find("Handy hat es: ") == 0) { t = "Handy: " + t.substring(14, t.length()); }   // kurz, passt auf kleine runde Uhren
        if (ansicht != null) { (ansicht as BlocView).handy = t; }
        WatchUi.requestUpdate();
    }

    function getInitialView() as [WatchUi.Views] or [WatchUi.Views, WatchUi.InputDelegates] {
        var v = new BlocView();
        ansicht = v;
        return [v, new BlocDelegate(v)];
    }
}
