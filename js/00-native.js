/* ============ Native App (Capacitor, Android) ============
   Brücke zu Gerätefunktionen. Im Browser (Web-App) bleibt alles wie es war: jede Funktion hier fällt dann auf die Web-Variante zurück.
   Die Plugins werden ohne Bündler über Capacitor.registerPlugin(Name) angesprochen (Namen wie in den npm-Paketen):
   Filesystem + Share (Dateien ausgeben), BlocSprache (Ansagen auch bei dunklem Display), KeepAwake (Display an), BackgroundGeolocation (GPS auch bei gesperrtem Bildschirm), LocalNotifications (nur die Erlaubnis für die Hinweis-Anzeige).
   Alles lokal - es wird nichts übertragen. Bauen und Testen: README, Abschnitt „Android-App“. */
var IST_NATIV = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform());
var nativPlugins = {};
function nativPlugin(name){
  if(!IST_NATIV) return null;
  if(!nativPlugins[name]){
    try{ nativPlugins[name] = typeof window.Capacitor.registerPlugin === "function" ? window.Capacitor.registerPlugin(name) : (window.Capacitor.Plugins && window.Capacitor.Plugins[name]) || null; }
    catch(e){ nativPlugins[name] = null; }
    if(!nativPlugins[name]) console.info("BLOC: Plugin " + name + " nicht verfügbar (capacitor.js geladen? npm run sync gelaufen?)");   // Test 22, E: nur Hinweis, kein Fehler
  }
  return nativPlugins[name];
}
/* Version der App-Fassung (in der Web-App kommt sie vom Service Worker, hier aus dem ?v= an diesem Skript) */
var NATIV_FASSUNG = (function(){
  var s = document.currentScript, m = s && /[?&]v=([^&]+)/.exec(s.getAttribute("src") || "");
  return m ? m[1] : "";
})();
/* „Abbrechen“ im Teilen-Menü ist kein Fehler */
function nativAbbruch(e){ return !!(e && /cancel|abort/i.test((e.name || "") + " " + (e.message || e))); }

/* Datei ausgeben: in der App Teilen-Menü (Drive, Dateien, Mail …), im Browser der übliche Download */
function dateiAusgeben(name, text, mime, nachricht){
  if(!IST_NATIV){
    var blob = new Blob([text], { type:mime }), url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 2000);
    return Promise.resolve();
  }
  var fs = nativPlugin("Filesystem"), sh = nativPlugin("Share");
  if(!fs || !sh) return Promise.reject(new Error("Dateien nicht verfügbar"));
  return fs.writeFile({ path:name, data:text, directory:"CACHE", encoding:"utf8" }).then(function(res){
    return sh.share({ title:name, dialogTitle:name, text:nachricht || undefined, files:[res.uri] });
  });
}

/* Ausgegebene Sicherungen und Laufstrecken (Klartext, auch Standortdaten) liegen im App-Cache: beim Start alte Dateien wegräumen.
   Nicht sofort nach dem Teilen, die Ziel-App liest die Datei evtl. verzögert - deshalb erst, wenn sie über eine Stunde alt ist. */
var BLOC_CACHE_DATEI = /^bloc-(sicherung|lauf|workout|trainingsplan|plan|uebung)-.*\.(json|bloc|gpx)$/;
function nativCacheAufraeumen(){
  var fs = nativPlugin("Filesystem");
  if(!fs) return;
  try{
    fs.readdir({ path:"", directory:"CACHE" }).then(function(r){
      (r.files || []).forEach(function(f){
        var name = typeof f === "string" ? f : f && f.name;
        var alt = !f || typeof f === "string" || !f.mtime || Date.now() - f.mtime > 3600000;
        if(name && alt && BLOC_CACHE_DATEI.test(name)) fs.deleteFile({ path:name, directory:"CACHE" }).catch(function(){});
      });
    }).catch(function(){});
  }catch(e){}
}
if(IST_NATIV) setTimeout(nativCacheAufraeumen, 4000);
/* „Alle Daten löschen“: ausgegebene BLOC-Dateien im App-Cache sofort entfernen, unabhängig vom Alter. Liefert true, wenn nichts übrig blieb (im Browser gibt es diesen Cache nicht). */
function nativCacheLeeren(){
  if(!IST_NATIV) return Promise.resolve(true);
  var fs = nativPlugin("Filesystem");
  if(!fs) return Promise.resolve(false);
  return fs.readdir({ path:"", directory:"CACHE" }).then(function(r){
    var namen = (r.files || []).map(function(f){ return typeof f === "string" ? f : f && f.name; }).filter(function(n){ return n && BLOC_CACHE_DATEI.test(n); });
    return Promise.all(namen.map(function(n){ return fs.deleteFile({ path:n, directory:"CACHE" }); }));
  }).then(function(){ return true; }, function(){ return false; });
}

/* navigator.share gibt es im Android-WebView nicht: einfache Texte und Links gehen über das Teilen-Menü der App */
if(IST_NATIV && !navigator.share){
  navigator.share = function(d){
    var sh = nativPlugin("Share");
    if(!sh) return Promise.reject(new Error("Teilen nicht verfügbar"));
    return sh.share({ title:d.title, text:d.text, url:d.url }).catch(function(e){
      if(nativAbbruch(e)){ var a = new Error("Abgebrochen"); a.name = "AbortError"; throw a; }
      throw e;
    });
  };
}

/* Display an (Timer und Lauf): jede Seite meldet sich mit ihrem Namen an und ab, das Display darf erst schlafen, wenn keine mehr wach hält. Liefert true, wenn die App das übernommen hat */
var nativWacher = {};
function nativWach(wer, an){
  var ka = nativPlugin("KeepAwake");
  if(!ka) return false;
  if(an) nativWacher[wer] = true; else delete nativWacher[wer];
  try{ (Object.keys(nativWacher).length ? ka.keepAwake() : ka.allowSleep()).catch(function(){}); }catch(e){}
  return true;
}

/* GPS: in der App läuft ein Vordergrund-Dienst (Hinweis in der Statusleiste), damit die Strecke auch bei gesperrtem Bildschirm weiterzählt.
   Rückgabe von gpsWatch ist ein Griff für gpsClear. Der Rückruf bekommt dieselbe Form wie bei navigator.geolocation (pos.coords, pos.timestamp). */
var nativBenachrichtigung = false;
function gpsVorhanden(){ return IST_NATIV ? !!nativPlugin("BackgroundGeolocation") : !!navigator.geolocation; }
function gpsWatch(onPos, onFehler){
  if(!IST_NATIV) return { web:navigator.geolocation.watchPosition(onPos, onFehler, { enableHighAccuracy:true, maximumAge:1000, timeout:20000 }) };
  var bg = nativPlugin("BackgroundGeolocation"), h = { nat:true, id:null, weg:false };
  function starten(){
    bg.addWatcher({ backgroundTitle:t("runBgTitel"), backgroundMessage:t("runBgText"), requestPermissions:true, stale:false, distanceFilter:0 }, function(loc, err){
      if(err){ onFehler({ code:err.code === "NOT_AUTHORIZED" ? 1 : 2, message:err.message }); return; }
      if(!loc) return;
      onPos({ coords:{ latitude:loc.latitude, longitude:loc.longitude, accuracy:loc.accuracy, speed:loc.speed, altitude:loc.altitude }, timestamp:loc.time || Date.now() });
    }).then(function(id){
      h.id = id;
      if(h.weg) bg.removeWatcher({ id:id }).catch(function(){});
    }).catch(function(e){ onFehler({ code:2, message:e && e.message }); });
  }
  /* Android 13+: der Dienst braucht die Erlaubnis für Hinweise (einmal fragen) */
  var ln = !nativBenachrichtigung && nativPlugin("LocalNotifications");
  if(ln){ nativBenachrichtigung = true; ln.requestPermissions().then(starten, starten); } else starten();
  return h;
}
function gpsClear(h){
  if(!h) return;
  if(!h.nat){ try{ navigator.geolocation.clearWatch(h.web); }catch(e){} return; }
  h.weg = true;
  if(h.id != null){ var bg = nativPlugin("BackgroundGeolocation"); if(bg) bg.removeWatcher({ id:h.id }).catch(function(){}); }
}

/* Timer im Hintergrund (nur App): ein eigener Vordergrund-Dienst zeigt den laufenden Timer in der Benachrichtigungsleiste
   (Phase, Übung, Restzeit) und hält die App wach, damit die vorgeplanten Signaltöne auch in einer anderen App oder bei
   gesperrtem Bildschirm klingen. Musik anderer Apps läuft weiter. schritte: [{ name, ende (Wanduhr ms) }]; ohne Angaben: Anzeige weg. */
var nativTimerAn = false;
function nativTimerAnzeige(d){
  var bt = nativPlugin("BlocTimer");
  if(!bt) return false;
  try{
    if(!d){ if(nativTimerAn){ nativTimerAn = false; bt.stoppen().catch(function(){}); } return true; }
    var los = function(){ bt.zeigen(d).catch(function(e){ console.error("BLOC: Timer-Anzeige", e); }); };
    if(!nativTimerAn && !nativBenachrichtigung){   // Android 13+: einmal um Erlaubnis für Hinweise fragen
      var ln = nativPlugin("LocalNotifications");
      nativBenachrichtigung = true;
      if(ln){ nativTimerAn = true; ln.requestPermissions().then(los, los); return true; }
    }
    nativTimerAn = true; los();
  }catch(e){}
  return true;
}
/* Klänge für den Timer-Dienst: einmal je Klangstil/Lautstärke/Raum gerendert und abgelegt (klaengeRendern in js/18-audio.js). Liefert ein Promise mit dem Schlüssel. */
var nativKlangFertig = "", nativKlangLaeuft = null;
function nativTimerKlaenge(){
  var bt = nativPlugin("BlocTimer");
  if(!bt || typeof klaengeRendern !== "function") return Promise.resolve("");
  var k = klangSchluessel();
  if(k === nativKlangFertig) return Promise.resolve(k);
  if(nativKlangLaeuft && nativKlangLaeuft.k === k) return nativKlangLaeuft.p;
  var p = klaengeRendern().then(function(d){ return bt.klaenge({ klang:k, dateien:d }); }).then(function(){ nativKlangFertig = k; return k; })
    .catch(function(e){ console.error("BLOC: Klänge für den Timer-Dienst", e); return ""; });
  nativKlangLaeuft = { k:k, p:p };
  return p;
}
/* Pause/Weiter aus der Benachrichtigung oder am Kopfhörer: der Timer-Knopf wird gedrückt, als hätte man ihn selbst angetippt */
(function(){
  var bt = nativPlugin("BlocTimer");
  if(!bt || typeof bt.addListener !== "function") return;
  try{
    bt.addListener("aktion", function(d){
      if((typeof playerState === "undefined" || !playerState) && typeof run !== "undefined" && run){   // Lauf: Pause/Weiter wie der Knopf in der App
        if((d && d.a === "pause") === !run.pauseAb) runPause();
        return;
      }
      if(typeof playerState === "undefined" || !playerState) return;
      var pb = document.getElementById("pl-playpause");
      if(!pb) return;
      if((d && d.a === "pause") === !playerState.paused) pb.click();
    });
  }catch(e){}
})();
