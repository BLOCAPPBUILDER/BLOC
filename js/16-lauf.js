"use strict";
/* ============ Lauf-Tracker ============
   GPS-Lauf mit Zeit, Kilometern, Pace, Kilometer-Zwischenzeiten und Routenlinie. Bewusst ohne Hintergrundkarte:
   Die Position wird nur auf dem Gerät verarbeitet, nichts geht ins Internet. Der Bildschirm bleibt an (Wake Lock);
   im Hintergrund oder bei gesperrtem Handy zeichnet eine Web-App nicht zuverlässig auf - dafür gibt es „Abdunkeln“.
   Gespeichert: settings.runs = [{ id, at, dur (ms, ohne Pausen), dist (m), pts:[[lat, lon, t, alt]…], splits:[ms bis km 1, 2, …], art:"rad" (Radfahrt) oder "gehen" (Gang; beides fehlt bei Läufen),
     pz:[[t, s]…] (Pausen, nur wenn es welche gab) }]. In pts ist t die Laufzeit ohne Pausen in Sekunden und alt die Höhe in m oder null;
     Läufe vor 2026-11-28 haben nur [lat, lon] und bleiben so gültig (ohne Kurve, GPX ohne Zeit und Höhe).
   Ein laufender Lauf wird alle 10 s als settings.runLive gesichert (falls die Seite beendet wird).
   Puls von der Uhr über Health Connect: hr je Lauf (Aufbau bei runPulsHolen unten); die Kachel „Pulszonen“ in Fortschritt (runAuswPuls) liest es. */
var RUN_GENAU = 35;   // Fixes mit schlechterer Genauigkeit (m) werden ignoriert
var RUN_MAX_MS = 12;  // schneller als 12 m/s (43 km/h) gilt als GPS-Sprung
var RUN_MAX_RAD = 25; // auf dem Rad erst ab 25 m/s (90 km/h)
var run = null;       // laufende Aufzeichnung
var runWake = null;
function runMeter(a, b){   // Haversine
  var R = 6371000, r = Math.PI/180, dLat = (b[0]-a[0])*r, dLon = (b[1]-a[1])*r;
  var h = Math.sin(dLat/2)*Math.sin(dLat/2) + Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dLon/2)*Math.sin(dLon/2);
  return 2*R*Math.asin(Math.min(1, Math.sqrt(h)));
}
/* Glättung der GPS-Punkte: Kalman-Filter (Ort und Geschwindigkeit, je Achse) in Metern um den ersten Punkt. Ungenaue Fixes zählen weniger,
   dadurch zittert die Strecke weniger und Kurven werden runder, ohne dass die Linie hinterherhinkt. Nach Pausen oder Lücken (> 15 s) beginnt der Filter neu. */
var RUN_KALMAN_BESCHL = 1.5;   // erwartete Änderung der Geschwindigkeit (m/s²): größer = folgt Kurven schneller, kleiner = glatter
function runKalman(r, lat, lon, acc, ts){
  var k = r.kal, my = 111320, mx = my*Math.cos(lat*Math.PI/180), R2 = Math.pow(Math.max(acc, 3), 2);
  if(!k || ts <= k.ts || ts - k.ts > 15000){
    r.kal = { lat0:lat, lon0:lon, mx:mx, ts:ts, x:{ p:0, v:0, a:R2, b:0, c:4 }, y:{ p:0, v:0, a:R2, b:0, c:4 } };
    return [lat, lon];
  }
  var dt = (ts - k.ts)/1000, q = RUN_KALMAN_BESCHL*RUN_KALMAN_BESCHL, z = [(lon - k.lon0)*k.mx, (lat - k.lat0)*my];
  [k.x, k.y].forEach(function(s, i){
    s.p += s.v*dt;   // Vorhersage
    var a = s.a + dt*(2*s.b + dt*s.c) + q*Math.pow(dt, 4)/4, b = s.b + dt*s.c + q*Math.pow(dt, 3)/2, c = s.c + q*dt*dt;
    var S = a + R2, k0 = a/S, k1 = b/S, e = z[i] - s.p;   // Messung
    s.p += k0*e; s.v += k1*e;
    s.a = (1 - k0)*a; s.b = (1 - k0)*b; s.c = c - k1*b;
  });
  k.ts = ts;
  return [k.lat0 + k.y.p/my, k.lon0 + k.x.p/k.mx];
}
/* Gerundete Strecke: aus Punkten „x,y x,y …“ wird ein weicher Pfad (Catmull-Rom als Bézier-Kurve), damit Kurven rund statt eckig wirken */
function runKurve(pl){
  var q = pl.split(" ").map(function(s){ var a = s.split(","); return [+a[0], +a[1]]; }), d = "M" + q[0][0] + " " + q[0][1], i;
  for(i = 0; i < q.length - 1; i++){
    var p0 = q[i - 1] || q[i], p1 = q[i], p2 = q[i + 1], p3 = q[i + 2] || q[i + 1];
    d += "C" + (p1[0] + (p2[0] - p0[0])/6).toFixed(1) + " " + (p1[1] + (p2[1] - p0[1])/6).toFixed(1) + " " + (p2[0] - (p3[0] - p1[0])/6).toFixed(1) + " " + (p2[1] - (p3[1] - p1[1])/6).toFixed(1) + " " + p2[0] + " " + p2[1];
  }
  return d;
}
function runPace(sek, m){   // „5:32“ min/km
  if(!m || m < 20 || !sek) return "–:––";
  var p = sek/(m/1000), min = Math.floor(p/60), s = Math.round(p%60);
  if(s === 60){ min++; s = 0; }
  return min > 59 ? "–:––" : min+":"+(s < 10 ? "0" : "")+s;
}
/* Einstellungen: Auto-Pause (settings.runAuto = Sekunden Stillstand, 0 = aus) und Intervall (settings.runIv = { an, lauf, geh } in Sekunden) */
function runAutoSek(){ return 10; }   // Auto-Pause ist fest auf 10 s gestellt (keine Einstellung mehr); 5 s waren zu knapp für langsames Gehen und schwaches GPS
function runIvEinst(){
  var a = state.db.settings.runIv || {};
  return { an:!!a.an, lauf:clamp(Math.round(+a.lauf) || 60, 10, 900), geh:clamp(Math.round(+a.geh) || 60, 10, 900) };
}
function runKm(m){ return (m/1000).toFixed(2).replace(".", currentLang() === "en" ? "." : ","); }
/* Art der Aufzeichnung: „lauf“ (zu Fuß, Pace in min/km) oder „rad“ (Tempo in km/h). Die letzte Wahl merkt settings.runArt; gespeichert wird art:"rad" nur bei Fahrten */
/* Run und Bike sind zwei Bereiche (#run, #bike) auf derselben Technik; der Weg stellt die Art ein, eine laufende Aufzeichnung behält ihre */
function runBereich(rad){ if(run || runVor) return; var s = state.db.settings, neu = rad ? "rad" : "lauf"; if(s.runArt !== neu){ s.runArt = neu; save(); } }
function runSeite(x){ return runIstRad(x) ? "#bike" : "#run"; }
function runArt(){ return state.db.settings.runArt === "rad" ? "rad" : "lauf"; }
function runIstRad(x){ return !!x && x.art === "rad"; }
/* Gehen (Test 17, E): aus einem Termin „Zügiges Gehen“; zählt nicht als Lauf (keine Bestzeiten, Rennzeit, Lauf-Kilometer). Vor 2026-11-28 gespeicherte Gänge
   aus dem Plan erkennt man nur am Namen (runGehenNachtragen). */
function runIstGeh(x){ return !!x && x.art === "gehen"; }
function runIstLauf(x){ return !!x && !runIstRad(x) && !runIstGeh(x); }
function runArtVon(x){ return runIstRad(x) ? "rad" : runIstGeh(x) ? "gehen" : "lauf"; }
function runArtText(x){ return t(runIstRad(x) ? "runArtRad" : runIstGeh(x) ? "runArtGehen" : "runArtLauf"); }
/* Ziel einer geplanten oder laufenden Aufzeichnung: Kilometer, sonst Minuten */
function runZielZeile(z){ return !z ? "" : z.km > 0 ? t("runZielKm", { km:runKm(z.km*1000) }) : z.min > 0 ? t("runZielMin", { m:z.min }) : z.pace > 0 ? t("runZielPace", { p:fmtUhr(z.pace*1000) }) : ""; }
function runKmh(sek, m){   // „24,5“ km/h
  if(!m || m < 20 || !sek) return "–,–";
  var v = (m/1000)/(sek/3600);
  return v > 99.9 ? "–,–" : v.toFixed(1).replace(".", currentLang() === "en" ? "." : ",");
}
/* Tempo-Wert und Einheit je nach Art: Lauf „5:32“ + „/km“, Rad „24,5“ + „km/h“ */
function runTempo(x, sek, m){ return runIstRad(x) ? runKmh(sek, m) : runPace(sek, m); }
function runTempoEinheit(x){ return runIstRad(x) ? "km/h" : "/km"; }
function runZeit(r){ return (r.pauseAb || r.uhrJetzt || Date.now()) - r.start - r.pausenMs; }
function runWachen(an){
  if(nativWach("lauf", an)) return;   // App: Display-an-Dienst statt Wake Lock des Browsers
  if(!an){ if(runWake){ try{ runWake.release(); }catch(e){} runWake = null; } return; }
  if(!("wakeLock" in navigator)) return;
  navigator.wakeLock.request("screen").then(function(wl){ runWake = wl; }).catch(function(){});
}
document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "visible" && run){ if(!run.pauseAb) runWachen(true); runAnzeige(); } });   // nach dem Entsperren sofort nachziehen (Zeit, Strecke, Karte)

/* Höhenmeter (nur Aufstieg): die GPS-Höhe schwankt um mehrere Meter, daher erst geglättet und erst ab 3 m Anstieg gegenüber dem letzten Bezugspunkt gezählt;
   Abstieg setzt den Bezugspunkt nur nach unten. Gezählt wird nur, wenn die Strecke wächst (nicht im Stand). Ohne Höhe vom Gerät bleibt r.hasAlt false. */
function runAltOk(alt, altAcc){ return alt != null && typeof alt === "number" && isFinite(alt) && !(altAcc != null && altAcc > 25); }
function runHoehe(r, alt, altAcc){
  if(!runAltOk(alt, altAcc)) return;
  r.hasAlt = true;
  r.alt = r.alt == null ? alt : r.alt + 0.25*(alt - r.alt);
  if(r.hRef == null){ r.hRef = r.alt; return; }
  var diff = r.alt - r.hRef;
  if(diff >= 3){ r.hm = (r.hm || 0) + diff; r.hRef = r.alt; }
  else if(diff <= -3) r.hRef = r.alt;
}
/* Ein GPS-Punkt: filtert Ungenaues, Stillstand-Rauschen und Sprünge, zählt Strecke und Kilometer-Zwischenzeiten */
function runPunkt(lat, lon, acc, ts, speed, alt, altAcc){
  var r = run;
  if(!r) return;
  r.fixAm = Date.now();   // letzter Standort: Auto-Pause braucht frische Punkte (siehe runAutoPruefen)
  if(r.pauseAb){
    if(r.auto){ r.gps = acc; r.fehler = 0; runAutoWeiter(lat, lon, acc, speed); }
    return;
  }
  r.gps = acc; r.fehler = 0; r.n++; r.sumAcc += acc; abFix(r, acc, ts);
  if(acc > RUN_GENAU) return;
  taktFix(r, speed);
  if(speed != null && speed >= 0.6) r.lastMove = Date.now();   // das Gerät meldet selbst Bewegung (auch langsames Gehen, bevor die Strecke die Schwelle erreicht)
  var kf = runKalman(r, lat, lon, acc, ts); lat = kf[0]; lon = kf[1];   // geglätteter Ort
  /* Routenpunkt [lat, lon, t, alt]: lat/lon 0,1 m genau (sonst wirkt die gerundete Kurve stufig), t = Sekunden seit Start ohne Pausen,
     alt = geglättete Höhe in m oder null (kein oder zu ungenauer Höhenwert) */
  var p = [Math.round(lat*1e6)/1e6, Math.round(lon*1e6)/1e6, Math.round(runZeit(r)/1000), null];
  if(!r.letzte){ r.letzte = { p:p, ts:ts }; if(!r.pts.length){ p[3] = runAltOk(alt, altAcc) ? Math.round(r.alt != null ? r.alt : alt) : null; r.pts.push(p); } return; }
  var dt = (ts - r.letzte.ts)/1000;
  if(dt <= 0) return;
  var d = runMeter(r.letzte.p, p);
  var laeuft = speed != null && speed >= 1.2;   // meldet das Gerät selbst Bewegung, reicht eine kleinere Schwelle: so bleiben Kurven erhalten
  if(d < (laeuft ? Math.max(2, acc*0.3) : Math.max(3, acc*0.5))) return;   // Rauschen im Stand
  if(d/dt > (r.art === "rad" ? RUN_MAX_RAD : RUN_MAX_MS)) return;           // Sprung
  var vor = r.dist, nun = runZeit(r);
  if(speed == null || speed >= 0.5) r.lastMove = Date.now();   // Zittern im Stand (Tempo ~0) zählt nicht als Bewegung
  r.dist += d; r.letzte = { p:p, ts:ts };
  runHoehe(r, alt, altAcc);
  while(Math.floor(r.dist/1000) > r.splits.length){   // Kilometer-Marke überschritten: Zeit anteilig berechnen
    var k = r.splits.length + 1, anteil = (k*1000 - vor)/(r.dist - vor);
    r.splits.push(Math.round(r.tZ + anteil*(nun - r.tZ)));
    runAnsage(k);
  }
  if(r.ab) abPruefen(r, vor, r.tZ, r.dist, nun);   // Intervalle: Wechsel nach Strecke und Zeit
  r.tZ = nun;
  p[2] = Math.round(nun/1000); p[3] = runAltOk(alt, altAcc) && r.alt != null ? Math.round(r.alt) : null;
  if(!r.pts.length || runMeter(r.pts[r.pts.length-1], p) >= 3) r.pts.push(p);   // alle 3 m ein Routenpunkt (vorher 5 m), damit Kurven nicht abgeschnitten werden
  r.verlauf.push({ t:nun, d:r.dist });
  while(r.verlauf.length > 2 && nun - r.verlauf[1].t > 60000) r.verlauf.shift();   // nur die letzte Minute für „Tempo jetzt“
}
/* Auto-Pause: steht man länger als die eingestellte Zeit (Strecke wächst nicht, Gerät meldet kaum Tempo), pausiert der Lauf.
   Die Stehzeit wird herausgerechnet (die Pause beginnt beim letzten Schritt, nicht erst bei der Erkennung). Weiter geht es von selbst,
   sobald man sich ≥ 8 m vom Pausenort entfernt oder das Gerät dreimal hintereinander ≥ 0,6 m/s (oder einmal ≥ 1 m/s) meldet. GPS zittert im Stand, daher mindestens 10 s. */
function runAutoPruefen(){
  var r = run, sek = runAutoSek();
  if(!r || !sek || r.pauseAb || !r.letzte || r.fehler) return;
  var ak = abAkt(r); if(ak && ak.a === "pause") return;   // Trab- oder Gehpause: im Stand läuft die Pause weiter
  if(Date.now() - r.lastMove < sek*1000) return;
  if(Date.now() - (r.fixAm || 0) > 3000) return;   // kaum Standorte (Bildschirm dunkel, Sparmodus, schwaches Signal) heißt nicht „steht still“: dann nicht pausieren
  r.pauseAb = r.lastMove; r.auto = true; r.pausePos = r.letzte.p;
  vibrate(120);
  runAnzeige();
  runMedien(true);
}
function runAutoWeiter(lat, lon, acc, speed){
  var r = run;
  /* Das Tempo kommt vom Gerät (Doppler) und hängt nicht von der Ortsgenauigkeit ab: drei Meldungen hintereinander ≥ 0,6 m/s heißen „es geht weiter“,
     auch wenn die Position gerade zu ungenau ist (> 35 m) oder man so langsam geht, dass die 8 m Abstand lange dauern. Im Stand meldet das Gerät ~0. */
  r.regung = speed != null && speed >= 0.6 ? (r.regung || 0) + 1 : 0;
  var weg = r.pausePos && acc <= RUN_GENAU ? runMeter(r.pausePos, [lat, lon]) : 0;
  if(r.regung < 3 && !(speed != null && speed >= 1) && weg < Math.max(8, acc)) return;
  runPauseZu(r); r.pausenMs += Date.now() - r.pauseAb; r.pauseAb = 0; r.auto = false; r.letzte = null; r.kal = null; r.tv = []; r.lastMove = Date.now(); r.regung = 0;
  vibrate(120);
  runAnzeige();
  runMedien(true);
}
/* Intervall-Lauf: Laufen und Gehen im Wechsel nach der Laufzeit (ohne Pausen); Signalton, Vibration und Ansage beim Wechsel, Tick in den letzten 3 s */
function runIvTick(){
  var r = run, iv = r && r.iv;
  if(!iv || r.pauseAb) return;
  var sek = runZeit(r)/1000, zyk = iv.lauf + iv.geh, pos = sek % zyk, lauf = pos < iv.lauf;
  var rest = Math.ceil((lauf ? iv.lauf : zyk) - pos), runde = Math.floor(sek/zyk) + 1, ph = (lauf ? "l" : "g") + runde;
  if(r.ivPhase !== ph){
    var erst = r.ivPhase == null;
    r.ivPhase = ph; r.ivTick = null;
    if(!erst){
      try{ phaseBeep(lauf ? "work" : "rest"); }catch(e){}
      vibrate(lauf ? [150, 80, 150] : 250);
      if(runAnsageEinst().every && !r.stumm) runSag(tA(lauf ? "runSagLauf" : "runSagGeh"));
    }
  } else if(rest <= 3 && r.ivTick !== rest){ r.ivTick = rest; try{ phaseBeep("tick"); }catch(e){} }
  var el = document.getElementById("run-iv");
  if(el){
    var txt = t(lauf ? "runIvLauf" : "runIvGeh")+" · "+fmtUhr(rest*1000)+" · "+t("runIvRunde", { n:runde });
    if(el.textContent !== txt) el.textContent = txt;
    el.className = "run-iv "+(lauf ? "lauf" : "geh");
  }
}
/* Ansagen alle N Kilometer (settings.runAnsage = { every:0–10, inhalt:[…] }); 0 = aus. Gesprochen wird in der App-Sprache.
   inhalt (zum Abhaken, Kevin 2026-12): km = Strecke, pace = Pace bzw. Tempo der letzten N km, schnitt = Ø seit dem Start, zeit, kcal, hm = Höhenmeter, puls (von der Uhr).
   Nichts abgehakt: nur ein Dong. Ältere Wahl „was“ (km | pace | alles) wird übersetzt. */
var RUN_ANSAGE_TEILE = ["km", "pace", "schnitt", "zeit", "kcal", "hm", "puls"];
var RUN_ANSAGE_ALT = { km:["km"], pace:["km", "pace"], alles:["km", "pace", "zeit", "schnitt"] };
function runAnsageEinst(){
  var a = state.db.settings.runAnsage || {}, inhalt = Array.isArray(a.inhalt) ? a.inhalt.filter(function(k, i, l){ return RUN_ANSAGE_TEILE.indexOf(k) > -1 && l.indexOf(k) === i; }) : (RUN_ANSAGE_ALT[a.was] || RUN_ANSAGE_ALT.pace).slice();
  return { every:(+a.every >= 0 && +a.every <= 10 && +a.every === Math.floor(+a.every)) ? +a.every : 1, inhalt:inhalt };
}
function runAnsageSetzen(o){ var e = runAnsageEinst(); state.db.settings.runAnsage = { every:o.every != null ? o.every : e.every, inhalt:o.inhalt || e.inhalt }; save(); }
/* In der App spricht Android selbst (BlocSprache): der WebView schweigt, sobald BLOC nicht vorne oder das Display dunkel ist. Sonst die Sprachausgabe des Browsers.
   Kevin 15.12.: immer die englische Stimme, auch wenn der Text deutsch ist (die deutschen Stimmen klangen schlecht und müssen so nicht installiert sein).
   Der Text bleibt in der Sprache der App; „sprache“ betrifft nur noch den Text, nicht die Stimme. */
var STIMME_DE = false;
/* Lautstärke der Ansagen (Kevin 2026-12-22: war zu leise): settings.runLaut in Prozent, 60–250, Voreinstellung 160. Android verstärkt die Ansage-Datei selbst (mit weichem Begrenzer). */
function runLautProzent(){ var v = +state.db.settings.runLaut; return v >= 60 && v <= 250 ? Math.round(v) : 160; }
function runSag(text, sprache, anhaengen){
  var sp = IST_NATIV ? nativPlugin("BlocSprache") : null;
  if(sp && typeof sp.sprechen === "function"){
    sp.sprechen({ text:text, de:ansLang() !== "en", anhaengen:!!anhaengen, pegel:runLautProzent()/100 }).catch(function(e){ if(/Sprache fehlt/.test(String(e && e.message || e))) stimmeFehltHinweis(); runSagWeb(text, sprache, anhaengen); });
    return;
  }
  runSagWeb(text, sprache, anhaengen);
}
function runStill(){
  var sp = IST_NATIV ? nativPlugin("BlocSprache") : null;
  try{ if(sp && typeof sp.still === "function") sp.still().catch(function(){}); }catch(e){}
  try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){}
}
function runSagWeb(text, sprache, anhaengen){
  try{
    if(!window.speechSynthesis) return;
    if(!anhaengen) speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text), de = ansLang() !== "en";
    u.lang = de ? "de-DE" : "en-GB"; u.rate = 1; u.volume = Math.min(1, runLautProzent()/100);
    var voices = speechSynthesis.getVoices() || [], k = de ? "de" : "en";
    function hat(x, vorn){ return x.lang && x.lang.toLowerCase().replace("_", "-").indexOf(vorn) === 0; }
    var v = voices.filter(function(x){ return !de && hat(x, "en-gb") && x.localService; })[0] ||
            voices.filter(function(x){ return hat(x, k) && x.localService; })[0] ||
            voices.filter(function(x){ return hat(x, k); })[0];
    if(v) u.voice = v;
    else if(voices.length) stimmeFehltHinweis();   // Stimmen geladen, aber keine für diese Sprache: sonst bliebe es still
    speechSynthesis.speak(u);
  }catch(e){}
}
/* Keine englische Stimme auf dem Gerät: einmal je Sitzung sagen, wo man sie nachinstalliert (Kevin 15.12.) */
var stimmeFehltGesagt = false;
function stimmeFehltHinweis(){ if(stimmeFehltGesagt) return; stimmeFehltGesagt = true; try{ showToast(t("stimmeFehlt")); }catch(e){} }
function runSprechPace(sek, m, de){   // „6 Minuten 7 Sekunden“
  var p = Math.round(sek/(m/1000)), min = Math.floor(p/60), s = p%60;
  return de ? min+" Minuten"+(s ? " "+s+" Sekunden" : "") : min+" minutes"+(s ? " "+s+" seconds" : "");
}
function runSprechZeit(ms, de){
  var s = Math.round(ms/1000), h = Math.floor(s/3600), m = Math.floor(s%3600/60), x = s%60, out = [];
  if(de){ if(h) out.push(h+" Stunden"); if(m) out.push(m+" Minuten"); if(x && !h) out.push(x+" Sekunden"); }
  else { if(h) out.push(h+" hours"); if(m) out.push(m+" minutes"); if(x && !h) out.push(x+" seconds"); }
  return out.join(" ");
}
function runSprechKmh(ms, m, de){   // „24,5 Kilometer pro Stunde“
  var v = (m/1000)/(ms/3600000), z = v.toFixed(1).replace(".", de ? "," : ".");
  return de ? z+" Kilometer pro Stunde" : z+" kilometres per hour";
}
/* x (optional): { hm, puls } für Höhenmeter und Puls; kcal rechnet BLOC aus Strecke und Zeit (nur mit Körperdaten) */
function runAnsageText(k, splits, e, de, rad, x){
  var seg = splits[k-1] - (k - e.every > 0 ? splits[k-e.every-1] : 0), n = Math.min(k, e.every || 1), out = [], has = function(w){ return e.inhalt.indexOf(w) > -1; };
  x = x || {};
  if(has("km")) out.push(de ? k+" Kilometer." : k+(k === 1 ? " kilometre." : " kilometres."));
  if(has("pace")) out.push(rad ? (de ? "Tempo " : "Speed ")+runSprechKmh(seg, n*1000, de)+"." : de ? "Pace "+runSprechPace(seg/1000, n*1000, true)+" pro Kilometer." : "Pace "+runSprechPace(seg/1000, n*1000, false)+" per kilometre.");
  if(has("schnitt")) out.push(rad ? (de ? "Durchschnitt " : "Average ")+runSprechKmh(splits[k-1], k*1000, de)+"." : de ? "Durchschnitt "+runSprechPace(splits[k-1]/1000, k*1000, true)+"." : "Average "+runSprechPace(splits[k-1]/1000, k*1000, false)+".");
  if(has("zeit")) out.push(de ? "Zeit "+runSprechZeit(splits[k-1], true)+"." : "Time "+runSprechZeit(splits[k-1], false)+".");
  var kc = has("kcal") ? runKcal(k*1000, splits[k-1]/1000, rad, x.hm || 0) : 0;
  if(kc > 0) out.push(de ? kc+" Kilokalorien." : kc+" kilocalories.");
  if(has("hm") && x.hm != null) out.push(de ? Math.round(x.hm)+" Höhenmeter." : Math.round(x.hm)+" metres climbed.");
  if(has("puls") && x.puls > 0) out.push(de ? "Puls "+x.puls+"." : "Heart rate "+x.puls+".");
  return out.join(" ");
}
/* Puls der Uhr, wenn er frisch ist (sonst 0) */
function runPulsJetzt(){ return typeof coachPuls !== "undefined" && coachPuls.bpm > 0 && Date.now() - coachPuls.am < 15000 ? coachPuls.bpm : 0; }
/* Am Ende: alle Gesamtwerte (unabhängig davon, was je Kilometer angesagt wird) */
function runSchlussText(x, de){
  var rad = runIstRad(x), out = [];
  out.push(de ? (rad ? "Fahrt" : runIstGeh(x) ? "Gang" : "Lauf")+" beendet." : (rad ? "Ride" : runIstGeh(x) ? "Walk" : "Run")+" finished.");
  out.push(de ? runKm(x.dist)+" Kilometer." : runKm(x.dist)+" kilometres.");
  out.push(de ? "Zeit "+runSprechZeit(x.dur, true)+"." : "Time "+runSprechZeit(x.dur, false)+".");
  if(x.dist >= 100) out.push(rad ? (de ? "Durchschnitt " : "Average ")+runSprechKmh(x.dur, x.dist, de)+"." : de ? "Durchschnitt "+runSprechPace(x.dur/1000, x.dist, true)+" pro Kilometer." : "Average "+runSprechPace(x.dur/1000, x.dist, false)+" per kilometre.");
  var kc = runKcal(x.dist, x.dur/1000, rad, x.hm || 0);
  if(kc > 0) out.push(de ? kc+" Kilokalorien." : kc+" kilocalories.");
  if(x.hm != null && x.hm > 0) out.push(de ? x.hm+" Höhenmeter." : x.hm+" metres climbed.");
  return out.join(" ");
}
/* Pace-Vorgabe (optional, aus „Eigener Lauf“): nach jedem Kilometer sagt die App, wie weit man vom Ziel liegt */
function runPaceHinweis(r, k){
  if(!r.ziel || !r.ziel.pace || r.art === "rad" || !r.splits[k-1]) return "";
  var de = ansLang() !== "en", seg = (r.splits[k-1] - (k > 1 ? r.splits[k-2] : 0))/1000, diff = Math.round(seg - r.ziel.pace), n = Math.abs(diff);
  if(n < 3) return de ? "Im Plan." : "On target.";
  if(diff > 0) return de ? n+" Sekunden zu langsam." : n+" seconds too slow.";
  return de ? n+" Sekunden schneller als geplant." : n+" seconds faster than planned.";
}
/* Zwischen den Kilometern bleibt es still (Kevin 25.12.: den doppelten Gong alle 100 m konnte man nicht zuordnen). Ob das Tempo passt, sagt runPaceHinweis am vollen Kilometer; dazwischen klickt auf Wunsch der Akustische Taktgeber (js/16f-taktgeber.js). */
function runAnsage(k){
  var r = run, e = runAnsageEinst();
  if(!r || r.stumm) return;
  var extra = runPaceHinweis(r, k), regulaer = e.every && k % e.every === 0;
  if(!regulaer && !extra) return;
  var txt = regulaer ? runAnsageText(k, r.splits, e, ansLang() !== "en", r.art === "rad", { hm:r.hasAlt ? r.hm : null, puls:runPulsJetzt() }) : "";
  if(regulaer && !e.inhalt.length){ try{ phaseBeep("dong"); }catch(err){} }   // nichts abgehakt: nur ein Dong
  if(extra) txt += (txt ? " " : "") + extra;
  (r.gesagt || (r.gesagt = [])).push(txt);
  runSag(txt);
}
/* „Lauf starten“: erst ein Countdown (20 s, beliebig oft +10 s), damit man das Handy wegstecken kann und das GPS Zeit zum Finden hat.
   Während des Countdowns läuft nur die Suche nach dem Signal - Zeit und Strecke zählen erst ab „Los“. */
var RUN_VORLAUF = 20;
var runGeplant = null;   // aus dem Kalender: { name, km, t } - die Lauf-Seite zeigt es startklar, „Start“ übernimmt Name und Ziel
var runVor = null;   // { ende (ms), uhr, watch, gps, fehler, piep }
function runStart(){
  if(!gpsVorhanden()){ showToast(t("runNoGps")); return; }
  if(IST_NATIV){ var sp0 = nativPlugin("BlocSprache"); try{ if(sp0 && typeof sp0.bereit === "function") sp0.bereit().catch(function(){}); }catch(e){} }
  else if(runAnsageEinst().every && window.speechSynthesis){ try{ var u0 = new SpeechSynthesisUtterance(" "); u0.volume = 0; speechSynthesis.speak(u0); }catch(e){} }   // Sprache im Tipp freischalten (iOS)
  runVor = { ende:Date.now() + RUN_VORLAUF*1000, gps:null, fehler:0, piep:null };
  runVor.watch = gpsWatch(runGpsPos, runGpsFehler);   // derselbe GPS-Dienst läuft nach „Los“ weiter (runLosgehts)
  runWachen(true);
  runVor.uhr = setInterval(runVorTick, 250);
  renderRun();
  if(IST_NATIV) nativTimerAnzeige({ modus:"lauf", titel:"BLOC · "+runArtText({ art:runArt() }), pause:true, laufStart:Date.now(), schritte:[{ name:t("runVorAnzeige"), ende:0 }], txtPause:t("pause"), txtWeiter:t("timerWeiter") });   // der Dienst muss anlaufen, solange BLOC vorne ist
}
function runVorStop(gehtLos){
  if(!runVor) return;
  if(runVor.uhr) clearInterval(runVor.uhr);
  if(!gehtLos){ if(runVor.watch != null) gpsClear(runVor.watch); if(IST_NATIV) nativTimerAnzeige(null); }
  runVor = null;
}
/* Ein GPS-Empfänger vom Countdown bis zum Ende. Ihn bei „Los“ ab- und neu anzumelden ging schief, sobald das Display schon dunkel war:
   Android lässt einen Standort-Dienst nicht aus dem Hintergrund starten, die Aufzeichnung blieb dann ohne Punkte. */
function runGpsPos(pos){
  if(runVor){ runVor.gps = pos.coords.accuracy; runVor.fehler = 0; runVorTick(); return; }
  if(!run) return;
  runPunkt(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy, pos.timestamp || Date.now(), pos.coords.speed, pos.coords.altitude, pos.coords.altitudeAccuracy);
  if(Date.now() - (run.takt || 0) > 900) runTakt(); else runAnzeige();   // im Hintergrund bremst Android die Uhr der Seite: dann treibt das GPS den Takt
}
function runGpsFehler(err){
  var code = err && err.code || 2;
  if(runVor){ runVor.fehler = code; return; }
  if(run){ run.fehler = code; runAnzeige(); }
}
/* Jede Sekunde: Auto-Pause, Coach, Anzeige, Sicherung, Medien-Anzeige und die Uhr */
function runTakt(){
  if(!run) return;
  run.takt = Date.now();
  runAutoPruefen(); coachTick(run); taktTick(run); runAnzeige(); runHeuteNeu(); runSichern(); runMedien(false);
  if(IST_NATIV && typeof uhrLaufSenden === "function" && Date.now() - uhrLaufLetzt >= 1900) uhrLaufSenden();
}
/* Zurück im Countdown (Pfeil oben, System-Zurück): erst fragen. Solange die Frage offen ist, steht der Countdown – sonst ginge es mitten in der Frage los. */
function runVorFrage(){
  var seite = parseHash()[0], v = runVor;
  if(!v || run || (seite !== "run" && seite !== "bike")) return false;
  runDunkelWeg();
  v.halt = Math.max(1000, v.ende - Date.now());
  confirmSheet(t("runVorQ"), t("runVorQT"), t("runVorQJa"), function(){
    if(runVor !== v) return;   // inzwischen von der Uhr beendet
    runVorStop(); runWachen(false); goBack("#home");
  }, null, t("runVorQNein"));
  return true;
}
function runVorText(){
  var v = runVor;
  return v.fehler === 1 ? t("runGpsDenied") : v.fehler ? t("runGpsLost") : v.gps == null ? t("runGpsWait") : t(v.gps <= 15 ? "runGpsOk" : "runGpsWeak", { m:Math.round(v.gps) });
}
function runVorTick(){
  var v = runVor;
  if(!v) return;
  if(v.halt){ if(document.getElementById("overlayRoot").innerHTML) v.ende = Date.now() + v.halt; else { v.halt = 0; v.piep = null; } }
  if(v.uhrHalt){ if(Date.now() < v.uhrHalt.bis) v.ende = Date.now() + v.uhrHalt.rest; else { v.uhrHalt = null; v.piep = null; } }   // die Uhr fragt gerade „Start abbrechen?“
  var rest = Math.ceil((v.ende - Date.now())/1000);
  if(rest <= 0) return runVorLos();
  var z = document.getElementById("run-vor"), g = document.getElementById("run-vor-gps");
  if(z && z.textContent !== String(rest)) z.textContent = rest;
  var dz = document.getElementById("run-dz"); if(dz && !run && dz.textContent !== String(rest)) dz.textContent = rest;
  if(g) g.textContent = runVorText();
  runHeuteNeu();
  if(rest <= 3 && v.piep !== rest){ v.piep = rest; try{ phaseBeep("tick"); }catch(e){} }
}
/* Los geht es nur mit dem Signalton und einer Vibration, ohne Ansage (Kevin 2026-12-23) */
function runVorLos(){
  var watch = runVor.watch;
  runVorStop(true);
  try{ phaseBeep("work"); if(navigator.vibrate) navigator.vibrate(200); }catch(e){}
  runLosgehts(watch);
}
function runLosgehts(watch){
  if(state.db.settings.runLive && state.db.settings.runLive.dist >= 50) runLiveSichern();   // eine unterbrochene Aufzeichnung nicht mit der neuen überschreiben
  var geplant = runGeplant && Date.now() - runGeplant.t < 6*3600000 ? runGeplant : null, art = geplant && geplant.gehen && runArt() !== "rad" ? "gehen" : runArt(), typ = runTypStart(geplant, runArt());
  run = { id:uid(), start:Date.now(), pauseAb:0, pausenMs:0, dist:0, pts:[], letzte:null, splits:[], tZ:0, verlauf:[], gps:null, fehler:0, stumm:false, gesagt:[], n:0, sumAcc:0, hm:0, alt:null, hRef:null, hasAlt:false,
    lastMove:Date.now(), auto:false, art:art, iv:art === "lauf" && runIvEinst().an ? runIvEinst() : null, ivPhase:null, ziel:geplant, typ:typ, ab:art === "lauf" && typ === "intervall" ? abNeu(runVorgabe("intervall")) : art === "rad" ? radAbNeu(typ, geplant) : null };
  runGeplant = null;
  run.watch = watch != null ? watch : gpsWatch(runGpsPos, runGpsFehler);
  runWachen(true);
  run.uhr = setInterval(runTakt, 1000);
  runSeiteNeu();
  runMedien(true);
}
function runStopWatch(){
  if(!run) return;
  taktAus();
  if(run.watch != null) gpsClear(run.watch);
  if(run.uhr) clearInterval(run.uhr);
  run.watch = null; run.uhr = 0;
}
/* Medien-Anzeige der App (wie beim Timer, 2026-11-19): Laufzeit zählt hoch, Strecke und Tempo als Text, Pause/Weiter auch über Uhr und Kopfhörer.
   Nur in der App; meldet sich höchstens alle 10 s (und sofort bei Start, Pause, Weiter, Ende). */
var runMedienAm = 0;
function runMedien(sofort){
  if(typeof nativTimerAnzeige !== "function" || typeof IST_NATIV === "undefined" || !IST_NATIV) return;
  var r = run;
  if(!r){ nativTimerAnzeige(null); runMedienAm = 0; return; }
  if(!sofort && Date.now() - runMedienAm < 5000) return;   // alle 5 s: das Cover für Uhren wächst mit
  runMedienAm = Date.now();
  var sek = runZeit(r)/1000, text = runKm(r.dist)+" km · "+runTempo(r, sek, r.dist)+" "+runTempoEinheit(r);
  if(r.pauseAb) text = t(r.auto ? "runAutoPausiert" : "runPaused")+" · "+fmtUhr(runZeit(r))+" · "+runKm(r.dist)+" km";
  nativTimerAnzeige({ modus:"lauf", titel:"BLOC · "+runArtText(r), pause:!!r.pauseAb, laufStart:Date.now() - runZeit(r),
    schritte:[{ name:text, ende:0, cover:runCover(r, sek) }], txtPause:t("pause"), txtWeiter:t("timerWeiter") });
}
/* Cover für die Medien-Anzeige (Uhren mit Musiksteuerung), aufgebaut wie der Lauf-Screen der BLOC-Uhr-App (UhrCover.java):
   Linse = aktuelle Pace (in der Pause gedimmt), links km, rechts Ø-Pace (statt Puls), unten Zeit.
   Der Ring zeigt die aktuelle Pace: links 8:30, oben 5:00, rechts 1:30 min/km, Häkchen je volle Minute, nur 4 und 6 beschriftet (Rad: kein Ring). */
function runCover(r, sek){
  var rad = runIstRad(r), pace = r.verlauf && r.verlauf.length > 1 ? runTempoJetzt(r) : runTempo(r, sek, r.dist);
  var c = { l:r.pauseAb ? t("pause") : (rad ? "Tempo" : "Pace"), w:pace, e:runTempoEinheit(r), dim:!!r.pauseAb,
            li:{ w:runKm(r.dist), l:"km" }, re:{ w:runTempo(r, sek, r.dist), l:"Ø "+(rad ? "km/h" : "Pace") }, ul:currentLang() === "en" ? "Time" : "Zeit", uw:fmtUhr(runZeit(r)) };
  if(!rad){
    var v = r.verlauf || [], spk = 0;   // Sekunden je km, wie die angezeigte Pace
    if(v.length > 1 && v[v.length-1].d - v[0].d > 5) spk = (v[v.length-1].t - v[0].t)/1000/((v[v.length-1].d - v[0].d)/1000);
    else if(r.dist > 20) spk = sek/(r.dist/1000);
    if(spk > 0 && isFinite(spk)) c.r = "p:"+Math.max(0, Math.min(1, (510 - spk)/420)).toFixed(3);   // 8:30 = 0, 5:00 = Mitte, 1:30 = 1 (mit Häkchen je Minute)
  }
  return c;
}
function runPause(){
  if(!run) return;
  if(run.pauseAb){ runPauseZu(run); run.pausenMs += Date.now() - run.pauseAb; run.pauseAb = 0; run.auto = false; run.letzte = null; run.kal = null; run.tv = []; run.lastMove = Date.now(); runWachen(true); }   // Lücke zählt nicht als Strecke
  else { run.pauseAb = Date.now(); run.auto = false; taktAus(); }
  runSeiteNeu();
  runMedien(true);
}
var runSichernAm = 0;
function runSichern(){   // alle 10 s eine Kopie, damit ein beendeter Browser den Lauf nicht verschluckt
  var r = run;
  if(!r || Date.now() - runSichernAm < 10000) return;
  runSichernAm = Date.now();
  state.db.settings.runLive = { id:r.id, start:r.start, dur:runZeit(r), dist:r.dist, pts:r.pts, splits:r.splits, at:Date.now(), art:r.art };   // art: für die Karte auf Heute (Test 24, C)
  var pauseL = (r.pausenL || []).concat(r.pauseAb ? [[r.pauseAb, Date.now()]] : []);
  if(pauseL.length){ state.db.settings.runLive.pause = r.pausenMs + (r.pauseAb ? Math.max(0, Date.now() - r.pauseAb) : 0); state.db.settings.runLive.pausenL = pauseL; }
  if(r.hasAlt) state.db.settings.runLive.hm = Math.round(r.hm || 0);
  if(r.art === "rad" || r.art === "gehen") state.db.settings.runLive.art = r.art;
  if(r.ziel && r.ziel.name) state.db.settings.runLive.name = r.ziel.name;
  if(r.typ) state.db.settings.runLive.typ = r.typ;
  if(r.ab) state.db.settings.runLive.ab = r.ab.log;   // schon gelaufene Abschnitte gehen auch nach einem Abbruch nicht verloren
  save();
}
/* Routenpunkte ausdünnen (Douglas-Peucker, ohne Rekursion): Anfang, Ende und alle Punkte, die die Linie um mehr als tol Meter verändern, bleiben.
   Das spart gut 80 % Speicher, die Kurve sieht man dem Ergebnis nicht an (Routenanzeige, GPX, Kilometermarken bleiben nutzbar).
   Punkte mit Zeit ([lat, lon, t, alt]) behalten t und alt; zusätzlich bleibt mindestens alle maxDt Sekunden (Standard 10 s) ein Punkt stehen,
   sonst würde eine lange Gerade zu zwei Punkten und Tempo und Höhe dazwischen gingen verloren. Alte Punkte [lat, lon] bleiben wie sie sind. */
function runAusduennen(pts, tol, maxDt){
  if(!Array.isArray(pts) || pts.length < 3) return pts || [];
  var mitZeit = pts.every(function(q){ return q.length > 2 && typeof q[2] === "number"; });
  if(maxDt == null) maxDt = 10;
  var la0 = pts[0][0], kx = Math.cos(la0*Math.PI/180)*111320, ky = 110540, n = pts.length;
  var X = pts.map(function(q){ return (q[1] - pts[0][1])*kx; }), Y = pts.map(function(q){ return (q[0] - la0)*ky; });
  var keep = new Array(n).fill(false), stack = [[0, n-1]];
  keep[0] = keep[n-1] = true;
  while(stack.length){
    var s = stack.pop(), a = s[0], b = s[1], dmax = 0, im = -1, dx = X[b] - X[a], dy = Y[b] - Y[a], len = Math.sqrt(dx*dx + dy*dy) || 1e-9;
    for(var k = a + 1; k < b; k++){
      var d = Math.abs(dy*(X[k] - X[a]) - dx*(Y[k] - Y[a]))/len;
      if(d > dmax){ dmax = d; im = k; }
    }
    if(im > -1 && dmax > tol){ keep[im] = true; stack.push([a, im], [im, b]); }
  }
  if(mitZeit && maxDt > 0){   // Zeitraster: liegt bis zum nächsten behaltenen Punkt mehr als maxDt, bleibt der letzte Punkt davor stehen
    var tLetzt = pts[0][2];
    for(var j = 1; j < n; j++){
      if(keep[j]){ tLetzt = pts[j][2]; continue; }
      if(pts[j+1] && pts[j+1][2] - tLetzt > maxDt){ keep[j] = true; tLetzt = pts[j][2]; }
    }
  }
  return pts.filter(function(q, k){ return keep[k]; });
}
/* Ältere Läufe einmalig (und bei vollem Speicher stärker) schlanker machen */
function runBestandSchlank(tol, maxDt){
  var runs = state.db.settings.runs || [];
  runs.forEach(function(x){ if(x && x.pts && x.pts.length > 60) x.pts = runAusduennen(x.pts, tol, maxDt); });
}
function runSpeichern(d){   // d: { id, start, dur, dist, pts, splits } -> in den Verlauf; zu kurze Läufe werden nicht behalten
  var s = state.db.settings;
  if(d.dist < 50){ showToast(t("runShort")); return false; }
  var x = { id:d.id, at:d.start, dur:Math.round(d.dur), dist:Math.round(d.dist), pts:runAusduennen(d.pts, 2.5), splits:d.splits };
  if(d.hm != null && isFinite(d.hm)) x.hm = Math.max(0, Math.round(d.hm));   // Höhenmeter (Aufstieg, m); fehlt, wenn das Gerät keine Höhe liefert
  if(d.pause > 1000) x.pause = Math.round(d.pause);   // herausgerechnete Pausen/Stehzeit (ms)
  var pz = runPausenListe(d.start, d.pausenL);
  if(pz.length) x.pz = pz;   // Pausen [[t, Sekunden] …], t wie bei den Routenpunkten: damit GPX die echte Uhrzeit schreiben kann
  if(d.iv) x.iv = { lauf:d.iv.lauf, geh:d.iv.geh };
  if(d.typ && d.typ !== "frei" && (d.art === "rad" ? RAD_TYPEN : RUN_TYPEN).indexOf(d.typ) > -1) x.typ = d.typ;
  var ab = abSauber(d.ab); if(ab) x.ab = ab;
  if(d.name) x.name = d.name;
  if(d.abbr > d.start) x.abbr = Math.round(d.abbr);   // ohne Stopp abgebrochen (Handy aus): bis hierhin ist gemessen. Misst die Uhr weiter, kommt ihr Rest dazu (uhrRestAnhaengen)
  if(d.art === "rad" || d.art === "gehen") x.art = d.art;
  if(IST_NATIV && s.pulsHC && d.ende) x.hrOffen = { bis:d.ende, p:d.pausenL || [] };   // Puls holt runPulsHolen aus Health Connect, sobald die Uhr übertragen hat
  (s.runs || (s.runs = [])).push(x);
  pruneHistory(state.db);
  var eintrag = { at:d.start, dur:Math.round(d.dur/1000), ex:[], b:"run" };
  state.db.history.push(eintrag);   // zählt in der Wochenzeile
  var ok = save();
  if(!ok){   // Speicher voll: ältere Routen stärker ausdünnen und noch einmal versuchen
    runBestandSchlank(8, 30);   // gröber: 8 m Abweichung, Zeitraster 30 s
    ok = save();
  }
  if(!ok){   // geht immer noch nicht: nichts vortäuschen, den Lauf zurücknehmen und die Route als Datei ausgeben
    s.runs.pop();
    var hi = state.db.history.lastIndexOf(eintrag); if(hi > -1) state.db.history.splice(hi, 1);
    speicherVollMelden(t("runSpeicherVoll"));
    try{ dateiAusgeben("bloc-lauf-"+kalTagKey(d.start)+".gpx", runGpxText(x), "application/gpx+xml").catch(function(){}); }catch(e){}
    return false;
  }
  showToast(t("runSaved")); speicherGeprueft = 0;
  if(x.hrOffen) setTimeout(function(){ runPulsHolen(x, false); }, 1500);
  return true;
}
/* Aufzeichnung nachträglich bei „bis“ beenden (Stopp der Uhr kam verspätet an): was danach gemessen wurde, zählt nicht */
function runKuerzen(r, bis){
  if(Date.now() - bis < 10000) return;
  (r.pausenL || []).forEach(function(p){ if(p[0] >= bis) r.pausenMs -= p[1] - p[0]; else if(p[1] > bis){ r.pausenMs -= p[1] - bis; p[1] = bis; } });
  if(r.pausenL) r.pausenL = r.pausenL.filter(function(p){ return p[0] < bis; });
  if(r.pauseAb > bis) r.pauseAb = 0;
  r.uhrJetzt = bis;
  var ms = Math.max(0, runZeit(r)), pts = r.pts.filter(function(p){ return p[2]*1000 <= ms + 500; }), weg = 0;
  for(var i = Math.max(1, pts.length); i < r.pts.length; i++) weg += runMeter(r.pts[i-1], r.pts[i]);
  r.pts = pts; r.dist = Math.max(0, r.dist - weg);
  r.splits = r.splits.filter(function(x){ return x <= ms; });
}
/* Sicherung einer unterbrochenen Aufzeichnung in den Verlauf übernehmen */
function runLiveSichern(){
  var s = state.db.settings, l = s.runLive;
  if(!l) return null;
  delete s.runLive;
  if(runById(l.id)){ save(); return null; }
  return runSpeichern({ id:l.id, start:l.start, dur:l.dur, dist:l.dist, pts:l.pts, splits:l.splits, hm:l.hm, art:l.art, name:l.name, typ:l.typ, ab:l.ab, pause:l.pause, pausenL:l.pausenL, abbr:l.at }) ? l.id : null;
}
/* Liegt eine Sicherung länger als 30 Minuten, fährt oder läuft niemand mehr weiter: dann speichert BLOC sie von selbst */
function runLiveAlt(){
  var l = state.db.settings.runLive;
  if(run || runVor || !l || !(l.dist >= 50) || Date.now() - l.at < 1800000) return null;
  var id = runLiveSichern();
  if(id && ["run", "bike"].indexOf(parseHash()[0]) > -1) renderRun();
  return id;
}
setTimeout(runLiveAlt, 3500);
/* „Lauf speichern?“ beim Beenden: solange gefragt wird, steht die Zeit; „Weiter aufzeichnen“ oder ein Tipp daneben lässt den Lauf weiterlaufen */
function runEndeFragen(){
  var r = run; if(!r) return;
  var selbst = !r.pauseAb; if(selbst) runPause();
  var root = document.getElementById("overlayRoot");
  root.innerHTML = '<div class="confirm-overlay" id="run-ende-frage"><div class="confirm-sheet" role="dialog" aria-modal="true" aria-labelledby="ref-t">'+
    '<h3 id="ref-t">'+esc(t(runIstRad(r) ? "runSaveQRad" : runIstGeh(r) ? "runSaveQGeh" : "runSaveQ"))+'</h3><p>'+esc(runKm(r.dist)+" km · "+fmtUhr(runZeit(r)))+'</p>'+
    '<div class="ref-k"><button type="button" class="btn btn-primary" data-ja>'+esc(t("runSaveJa"))+'</button><button type="button" class="btn btn-secondary ref-nein" data-nein>'+esc(t("runSaveNein"))+'</button>'+
    '<button type="button" class="ghost" data-weiter>'+esc(t("runSaveWeiter"))+'</button></div></div></div>';
  function zu(fn){ root.innerHTML = ""; if(run === r) fn(); }   // inzwischen über die Uhr beendet: nur schließen
  function weiter(){ zu(function(){ if(selbst && r.pauseAb) runPause(); }); }
  root.querySelector("[data-ja]").addEventListener("click", function(){ zu(function(){ runBeenden(true); }); });
  root.querySelector("[data-nein]").addEventListener("click", function(){ zu(function(){ runBeenden(false); }); });
  root.querySelector("[data-weiter]").addEventListener("click", weiter);
  root.firstChild.addEventListener("click", function(e){ if(e.target === root.firstChild) weiter(); });
}
function runBeenden(speichern){
  var r = run;
  if(!r) return false;
  var bis = r.uhrJetzt || Date.now(), dauer = runZeit(r), pausen = r.pausenMs + (r.pauseAb ? Math.max(0, bis - r.pauseAb) : 0), iv = r.iv;
  var abLog = abEnde(r);
  runPauseZu(r);   // endet in einer Pause: auch diese Zeit gehört nicht zum Puls
  runStopWatch(); runWachen(false);
  runStill();
  var dunkel = document.getElementById("run-dunkel"); if(dunkel) dunkel.remove();
  run = null;
  runMedien(true);   // Medien-Anzeige weg
  delete state.db.settings.runLive;
  var frage = document.getElementById("run-ende-frage"); if(frage) frage.remove();
  var daten = { id:r.id, start:r.start, dur:dauer, dist:r.dist, pts:r.pts, splits:r.splits, hm:r.hasAlt ? r.hm : null, pause:pausen, iv:iv, name:r.ziel && r.ziel.name, art:r.art, ende:bis, pausenL:r.pausenL || [], typ:r.typ, ab:abLog };
  var ok = speichern ? runSpeichern(daten) : (save(), false);
  if(!speichern && r.dist >= 50) toastKnopf(t("runVerworfen"), t("rueckgaengig"), function(){ if(runSpeichern(daten)) go("#rundetail/"+r.id); }, 8000);   // aus Versehen „Nicht speichern“ getippt
  if(ok && !r.stumm && runAnsageEinst().every){ var xs = runById(r.id); if(xs) setTimeout(function(){ runSag(runSchlussText(xs, ansLang() !== "en")); }, 400); }   // Gesamtwerte zum Schluss
  if(ok){ runNeu = r.id; go("#rundetail/"+r.id); } else runSeiteNeu();   // runNeu: Abschlusskarte oben im Detail
  return ok;
}
var runNeu = null;
function runBesterKm(r){   // schnellster einzelner Kilometer (ms) oder null
  var sp = r.splits || [], best = null;
  sp.forEach(function(ms, i){ var d = ms - (i ? sp[i-1] : 0); if(best === null || d < best) best = d; });
  return best;
}
/* Was bei diesem Lauf besonders war - im Vergleich zu den früheren Läufen */
function runHighlights(x){
  var art = runArtVon(x);   // Läufe, Gänge und Fahrten werden nur untereinander verglichen
  var others = (state.db.settings.runs || []).filter(function(o){ return o.id !== x.id && runArtVon(o) === art; }), out = [];
  if(art !== "lauf"){
    if(!others.length) out.push(t(art === "rad" ? "runErsteRad" : "runErsteGeh"));
    else {
      if(x.dist > Math.max.apply(null, others.map(function(o){ return o.dist; }))) out.push(t(art === "rad" ? "runLaengsteRad" : "runLaengsteGeh"));
      if(art === "rad" && x.hm > 0 && others.some(function(o){ return o.hm != null; }) && x.hm > Math.max.apply(null, others.map(function(o){ return o.hm || 0; }))) out.push(t("radMeisteHm"));
    }
    return out;
  }
  if(!others.length) out.push(t("runErster"));
  else {
    if(x.dist > Math.max.apply(null, others.map(function(o){ return o.dist; }))) out.push(t("runLaengster"));
    if(x.ab) return out.concat(runMeilensteine(x, others));   // Intervalle: keine Bestzeiten und Durchschnitte
    var ohneAb = others.filter(function(o){ return !o.ab; });
    var bk = runBesterKm(x), ok = ohneAb.map(runBesterKm).filter(function(v){ return v !== null; });
    if(bk !== null && (!ok.length || bk < Math.min.apply(null, ok))) out.push(t("runSchnellsterKm", { z:fmtUhrRund(bk) }));
    var lang = ohneAb.filter(function(o){ return o.dist >= 1000; });
    if(x.dist >= 1000 && lang.length && x.dur/x.dist < Math.min.apply(null, lang.map(function(o){ return o.dur/o.dist; }))) out.push(t("runSchnellstePace"));
  }
  return out.concat(runMeilensteine(x, others));
}
function runMeilensteine(x, others){
  return [[5000, "runM5"], [10000, "runM10"], [21097, "runMHalb"]].filter(function(m){ return x.dist >= m[0] && !others.some(function(o){ return o.dist >= m[0]; }); }).map(function(m){ return t(m[1]); });
}
/* Eigener Lauf (Modern): Ziel-Distanz und optional eine Pace-Vorgabe; „Start“ übernimmt beides wie ein Lauf aus dem Kalender (runGeplant) */
var RUN_ZIELE = [0, 3, 5, 10, 15, 21];
var RUN_PACES = [0, 270, 300, 330, 360, 390, 420, 480];   // Sekunden je Kilometer, 0 = keine Vorgabe
function runZielEinst(){ var s = state.db.settings; if(!s.runZiel || typeof s.runZiel !== "object") s.runZiel = { km:0, pace:0 }; return s.runZiel; }
/* Eigener Lauf: Strecke per Regler von „Frei“ bis zum Marathon, optional Pace-Vorgabe; als Lauf-Workout speicherbar (settings.runWorkouts) */
var RUN_MARATHON = 42.195, RUN_HALB = 21.0975;
/* Rad: Regler bis 200 km in 5-km-Schritten, ohne Marathon-Namen und ohne Pace-Vorgabe */
function runZielVonRegler(v, rad){ v = +v; if(rad) return v; return v >= 42 ? RUN_MARATHON : v === 21 ? RUN_HALB : v; }
function runReglerVonKm(km, rad){ if(rad) return Math.min(200, Math.round(km/5)*5); return km >= 42 ? 42 : Math.round(km); }
function runZielText(km, rad){
  if(!(km > 0)) return t("runZielFrei");
  if(!rad && km >= 42) return t("runMarathon");
  if(rad) return (Math.round(km*10)/10).toString().replace(".", currentLang() === "en" ? "." : ",")+" km";
  if(Math.abs(km - RUN_HALB) < .01) return t("runHalbmarathon");
  return (Math.round(km*10)/10).toString().replace(".", currentLang() === "en" ? "." : ",")+" km";
}
/* Pace-Vorgabe per Regler: 0 = frei, sonst 3:00 bis 10:00 pro Kilometer in 5-Sekunden-Schritten (Regler 1 bis 85) */
function runPaceVonRegler(v){ v = +v; return v > 0 ? 175 + 5*v : 0; }
function runPaceRegler(p){ return p > 0 ? clamp(Math.round((p - 175)/5), 1, 85) : 0; }
function runPaceText(p){ return p > 0 ? fmtUhr(p*1000)+" /km" : t("runZielFrei"); }
function runWorkouts(){ var s = state.db.settings; if(!Array.isArray(s.runWorkouts)) s.runWorkouts = []; return s.runWorkouts; }
function runWoName(w){ return runZielText(w.km, !!w.rad)+(w.pace ? " · "+fmtUhr(w.pace*1000)+" /km" : "")+(w.rad ? " · "+t("runArtRad") : ""); }
function runWoFind(id){ var l = runWorkouts(); for(var i = 0; i < l.length; i++) if(l[i].id === id) return l[i]; return null; }
function runWoSpeichern(){
  var z = runZielEinst(), rad = runArt() === "rad";
  if(!(z.km > 0)) return null;
  var l = runWorkouts(), da = l.filter(function(w){ return Math.abs(w.km - z.km) < .01 && (w.pace || 0) === (z.pace || 0) && !!w.rad === rad; })[0];
  if(da) return da;
  var w = { id:uid(), km:z.km, pace:z.pace || 0, rad:rad, at:Date.now() };
  l.push(w); save();
  return w;
}
/* Symbole der Kacheln auf der Run-Seite (Strecke, Intervall, Ansagen) */
var RK_ICO = {
  eigen:'<circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="5" r="2.2"/><path d="M8.2 19h8.3a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7h8.3"/>',
  iv:'<path d="M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5"/>',
  ans:'<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'
};
/* Vorschau der Gesamtzeit, wenn Strecke und Pace gesetzt sind („ca. 27:30“); auf dem Rad gibt es keine Pace-Vorgabe */
function runVorschauText(km, pace, rad){ return (!rad && km > 0 && pace > 0) ? t("runVorschau", { z:fmtUhr(km*pace*1000) }) : ""; }
/* Verbundener Lauf (Handy, dann Uhr): Stelle in q, an der nach der Lücke neu begonnen wird (0 = keine). x.naht = { t: Laufzeit in s, s: Dauer der Lücke } */
function runNahtBei(x, q){
  if(x.naht) for(var i = 1; i < q.length; i++) if(q[i][2] >= x.naht.t) return i;
  return 0;
}
/* Kleine Streckenlinie für die Kachel „Zuletzt“: höchstens etwa 50 Punkte, Seitenverhältnis bleibt erhalten */
function runMiniStrecke(x){
  var pts = x.pts || [];
  if(pts.length < 2) return "";
  var schritt = Math.max(1, Math.floor(pts.length/50)), q = [], i;
  for(i = 0; i < pts.length; i += schritt) q.push(pts[i]);
  if(q[q.length-1] !== pts[pts.length-1]) q.push(pts[pts.length-1]);
  var minLa = 90, maxLa = -90, minLo = 180, maxLo = -180;
  q.forEach(function(p){ minLa = Math.min(minLa, p[0]); maxLa = Math.max(maxLa, p[0]); minLo = Math.min(minLo, p[1]); maxLo = Math.max(maxLo, p[1]); });
  var kx = Math.cos((minLa + maxLa)/2*Math.PI/180), W = 120, H = 44, pad = 5;
  var bw = Math.max((maxLo - minLo)*kx, 1e-6), bh = Math.max(maxLa - minLa, 1e-6);
  var sk = Math.min((W - 2*pad)/bw, (H - 2*pad)/bh), ox = (W - bw*sk)/2, oy = (H - bh*sk)/2;
  var ni = runNahtBei(x, q), teile = (ni ? [q.slice(0, ni), q.slice(ni)] : [q]).map(function(l){ return l.map(function(p){ return (ox + (p[1] - minLo)*kx*sk).toFixed(1)+","+(oy + (maxLa - p[0])*sk).toFixed(1); }).join(" "); });
  return '<svg class="rz-linie" viewBox="0 0 '+W+' '+H+'" aria-hidden="true" focusable="false">'+teile.map(function(pl){ return '<polyline points="'+pl+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'; }).join("")+'</svg>';
}
/* „Zuletzt“: die letzten sechs Läufe und Fahrten als Kacheln zum Wischen (alle stehen unten im Verlauf) */
function runZuletztHTML(runs){
  if(!runs.length) return "";
  var lang = currentLang() === "en" ? "en-GB" : "de-DE";
  return '<section class="run-zuletzt" aria-label="'+esc(t("runZuletzt"))+'"><div class="section-title"><span>'+esc(t("runZuletzt"))+'</span></div><div class="rz-reihe">'+runs.slice(0, 6).map(function(x){
    return '<div class="rz-kachel" role="button" tabindex="0" data-nav="#rundetail/'+x.id+'"><small>'+esc(new Date(x.at).toLocaleDateString(lang, { weekday:"short", day:"numeric", month:"short" }))+(runIstLauf(x) ? "" : SEP+esc(runArtText(x)))+'</small>'+
      '<b>'+esc(runKm(x.dist))+'<span> km</span></b><span class="rz-sub">'+esc(fmtUhr(x.dur))+SEP+esc(runTempo(x, x.dur/1000, x.dist)+" "+runTempoEinheit(x))+'</span>'+runMiniStrecke(x)+'</div>';
  }).join("")+'</div></section>';
}
/* Kachel oben rechts auf der Run-Seite: die insgesamt verbrauchten Kalorien aller Läufe und Fahrten (geschätzt, nur mit Körperdaten; sonst ein Link zum Eintragen und die Zahl der Läufe) */
function runHeroRechtsHTML(runs, rad){
  if(!koerperDaten()) return '<div class="rh-sub"><button type="button" class="kh-mehr" data-koerper>'+esc(t("statKcalLink"))+' &#8250;</button></div>';
  if(!runs.length) return '<div class="rh-sub">'+esc(t("runTeaser"))+'</div>';
  var sum = runs.reduce(function(a, x){ return a + runKcal(x.dist, x.dur/1000, runIstRad(x), x.hm); }, 0);
  return '<div class="rh-sub rh-kcal"><b>≈ '+esc(sum.toLocaleString(currentLang() === "en" ? "en-GB" : "de-DE"))+'</b><small>'+esc(t("runKcalGesamt"))+SEP+esc(t(rad ? "runFahrtenKurz" : "runLaeufeKurz", { n:runs.length }))+'</small></div>';
}
function runKachelWert(k, text){ var b = app.querySelector('[data-runkachel="'+k+'"] b'); if(b) b.textContent = text; }
var runKlapp = { eigen:false, iv:false, ans:false, verlauf:false };   // welche Karten auf der Run-Seite aufgeklappt sind
function runOptionenHTML(){
  var iv = runIvEinst(), rad = runArt() === "rad";
  if(rad) return "";   // auf dem Rad gibt es nichts einzustellen (Laufen und Gehen im Wechsel gibt es nur zu Fuß)
  return '<details class="card run-opt run-klapp'+(iv.an ? ' rk-an' : '')+'" data-k="iv"'+(runKlapp.iv ? ' open' : '')+'><summary class="kp-titel run-ziel-kopf"><i class="rk-ico" aria-hidden="true">'+svgIcon(RK_ICO.iv)+'</i><span class="rk-text">'+esc(t("runIvAn"))+'</span><b>'+esc(iv.an ? fmtUhr(iv.lauf*1000)+" / "+fmtUhr(iv.geh*1000) : t("runAus"))+'</b><span class="tpl-chev" aria-hidden="true">&#9662;</span></summary>'+
    toggleRow("run-iv-an", esc(t("runIvAktiv")), esc(t("runIvHint")), iv.an)+
    (!rad && iv.an ? '<div class="ru-felder"><div><label>'+esc(t("runIvLaufS"))+'</label>'+stepperHTML("run-iv-lauf", iv.lauf, 10, 900, 10)+'</div>'+
      '<div><label>'+esc(t("runIvGehS"))+'</label>'+stepperHTML("run-iv-geh", iv.geh, 10, 900, 10)+'</div></div>' : '')+
    '</details>';
}
function runAnsageHTML(){
  var e = runAnsageEinst();
  function kn(attr, wert, aktiv, text){ return '<button type="button" data-'+attr+'="'+wert+'" class="'+(aktiv ? "active" : "")+'">'+esc(text)+'</button>'; }
  return '<details class="card run-ansage run-klapp'+(e.every ? ' rk-an' : '')+'" data-k="ans'+(runKlapp.ans ? '" open' : '"')+'><summary class="kp-titel run-ziel-kopf"><i class="rk-ico" aria-hidden="true">'+svgIcon(RK_ICO.ans)+'</i><span class="rk-text">'+esc(t("runAnsagen"))+'</span><b id="run-every-wert">'+esc(e.every ? t("runAlleKm", { n:e.every }) : t("runAus"))+'</b><span class="tpl-chev" aria-hidden="true">&#9662;</span></summary>'+
      '<input type="range" id="run-every" min="0" max="10" step="1" value="'+e.every+'" aria-label="'+esc(t("runAnsagen"))+'">'+
      '<div class="run-ziel-marken" aria-hidden="true"><span>'+esc(t("runAus"))+'</span><span>2</span><span>5</span><span>10 km</span></div>'+
    '<label style="margin-top:12px" for="run-laut">'+esc(t("runLaut"))+' <b id="run-laut-wert">'+runLautProzent()+' %</b></label>'+
      '<input type="range" id="run-laut" min="60" max="250" step="10" value="'+runLautProzent()+'" aria-label="'+esc(t("runLaut"))+'">'+
    '<label style="margin-top:12px">'+esc(t("runInhalt"))+'</label><div class="ans-chips'+(e.every ? '' : ' aus')+'" role="group" aria-label="'+esc(t("runInhalt"))+'">'+
      RUN_ANSAGE_TEILE.map(function(k){ var an = e.inhalt.indexOf(k) > -1, rad = runArt() === "rad"; return '<button type="button" class="ans-chip" data-runans="'+k+'" aria-pressed="'+an+'"><i aria-hidden="true"></i>'+esc(t("ans_"+k+(rad && (k === "pace" || k === "schnitt") ? "_rad" : "")))+'</button>'; }).join("")+'</div>'+
      (e.every ? (e.inhalt.length ? '' : '<div class="tm-hint">'+esc(t("ansNurDong"))+'</div>') : '<div class="tm-hint">'+esc(t("ansErstKm"))+'</div>')+
      '<button type="button" class="btn btn-secondary" data-runtest>'+esc(t("runTest"))+'</button>'+
    '<div class="tm-hint">'+esc(t("runAnsageHint"))+'</div>'+coachHTML()+'</details>';
}
/* Pace je Kilometer als Balken: je schneller, desto länger; der schnellste ist kräftig. Ein angefangener Rest-Kilometer (ab 100 m) steht zuletzt */
function runKmZeilen(x){
  var sp = x.splits || [], zeilen = [], bk = runBesterKm(x);
  sp.forEach(function(ms, i){ var dauer = ms - (i ? sp[i-1] : 0); zeilen.push({ n:String(i+1), dauer:dauer, text:fmtUhrRund(dauer), schnell:dauer === bk && sp.length > 1 }); });
  var rest = x.dist - sp.length*1000, rz = x.dur - (sp.length ? sp[sp.length-1] : 0);
  if(rest >= 100 && rz > 0) zeilen.push({ n:"+"+runKm(rest), dauer:rz/rest*1000, text:runPace(rz/1000, rest), rest:true });
  var best = Math.min.apply(null, zeilen.map(function(z){ return z.dauer; }));
  return zeilen.map(function(z){
    var w = Math.max(25, Math.round(100*best/z.dauer));
    return '<div class="rk'+(z.schnell ? ' schnell' : '')+(z.rest ? ' rest' : '')+'"><span class="rk-n">'+esc(z.n)+'</span><span class="rk-bar"><i style="width:'+w+'%"></i></span><span class="rk-p">'+esc(z.rest ? z.text : z.text)+'<small> /km</small></span></div>';
  }).join("");
}
function runById(id){ var l = state.db.settings.runs || []; for(var i=0;i<l.length;i++) if(l[i].id === id) return l[i]; return null; }

/* Pausen als [[t, Sekunden] …]: t = Laufzeit ohne Pausen beim Beginn der Pause (wie t der Routenpunkte); aus [[von, bis] in ms] */
function runPausenListe(start, l){
  var out = [], weg = 0;
  (Array.isArray(l) ? l : []).forEach(function(q){
    if(!q || !(q[1] > q[0])) return;
    var dauer = Math.round((q[1] - q[0])/1000);
    if(dauer < 1) return;
    out.push([Math.max(0, Math.round((q[0] - start - weg)/1000)), dauer]);
    weg += q[1] - q[0];
  });
  return out;
}
/* Uhrzeit eines Routenpunkts (ms): Start + t + alle Pausen, die vorher begonnen haben */
function runPunktZeit(r, tSek){
  var ms = r.at + tSek*1000;
  (r.pz || []).forEach(function(q){ if(q[0] < tSek) ms += q[1]*1000; });
  return ms;
}
/* GPX 1.1: je Punkt <ele> (Höhe, wenn vorhanden) und <time> (wenn der Punkt eine Zeit hat); alte Läufe ohne beides wie bisher */
function runGpxText(r){
  var pts = (r.pts || []).map(function(p){
    var ele = p[3] != null && isFinite(p[3]) ? '<ele>'+p[3]+'</ele>' : "", zeit = typeof p[2] === "number" && isFinite(p[2]) && r.at ? '<time>'+new Date(runPunktZeit(r, p[2])).toISOString().replace(/\.\d{3}Z$/, "Z")+'</time>' : "";
    return ele || zeit ? '<trkpt lat="'+p[0]+'" lon="'+p[1]+'">'+ele+zeit+'</trkpt>' : '<trkpt lat="'+p[0]+'" lon="'+p[1]+'"/>';
  }), ni = runNahtBei(r, r.pts || []);
  if(ni) pts.splice(ni, 0, '</trkseg><trkseg>');
  pts = pts.join("");
  return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="BLOC" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>BLOC '+kalTagKey(r.at)+
    '</name><trkseg>'+pts+'</trkseg></trk></gpx>';
}
/* Kalorien-Schätzung für einen Lauf, eine Wanderung oder eine Radfahrt (nur mit Körperdaten, alles lokal). Alles netto = „zusätzlich verbrannt“,
   ohne Ruheumsatz, damit nichts doppelt zählt; grob auf 10 kcal gerundet; 0 ohne Körperdaten, ohne Strecke oder bei unplausiblem Tempo (Fahrzeug, GPS-Sprung).
   Rad: (MET − 1) × kg × Stunden, MET nach Tempo (Compendium of Physical Activities 2024: unter 10 mph / 16 km/h Freizeit 4,0 · 10–12 mph 6,8 · 12–14 mph 8,0 ·
        14–16 mph 10,0 · 16–20 mph 12,0 · ab 20 mph / 32,2 km/h Rennen ohne Windschatten 16,8). Höhenmeter zählen beim Rad nicht (die MET-Werte enthalten übliches Gelände).
   Gehen: ACSM-Gehformel VO2 = 0,1·v + 1,8·v·Steigung (+ 3,5 Ruhe, hier weggelassen), 1 l O2 ≈ 5 kcal. Über die Strecke gerechnet ist das
        flach 0,5 kcal je kg und km plus 0,009 kcal je kg und Höhenmeter Aufstieg (unabhängig von der Zeit).
   Laufen: 1,036 kcal je kg und km (Laufkosten nach Margaria) plus 0,0045 kcal je kg und Höhenmeter (ACSM-Laufformel: 0,9 ml O2/kg je Höhenmeter).
   Gehen ↔ Laufen: Mitte des Übergangs ist die einstellbare Pace-Grenze (Körperdaten, Standard 8:30 min/km ≈ 7,1 km/h), ±1 km/h wird weich gemischt
   (kein Sprung; Fachliche Prüfung 2026-11-16, Höhenmeter beim Laufen und Plausibilitätsgrenzen nach der Prüfung vom 2026-11-27). */
function runKcal(dist, sek, rad, hm){
  var kd = koerperDaten();
  if(!kd || !(dist > 50) || !(sek > 10)) return 0;
  var km = dist/1000, h = sek/3600, v = km/h;
  if(rad){
    if(v > 70) return 0;   // im Schnitt über 70 km/h: kein Fahrrad
    var met = v < 16.1 ? 4 : v < 19.3 ? 6.8 : v < 22.5 ? 8 : v < 25.7 ? 10 : v < 32.2 ? 12 : 16.8;
    return Math.round((met - 1)*kd.kg*h/10)*10;
  }
  if(v > 25) return 0;   // zu Fuß im Schnitt über 25 km/h: unplausibel
  var vg = 60/kd.geh, w = Math.max(0, Math.min(1, (v - (vg - 1))/2));
  var auf = hm > 0 ? Math.min(hm, 0.3*dist) : 0;   // Aufstieg in m, mittlere Steigung höchstens 30 %
  var lauf = 1.036*kd.kg*km + 0.0045*kd.kg*auf;
  if(w >= 1) return Math.round(lauf/10)*10;
  var geh = 0.5*kd.kg*km + 0.009*kd.kg*auf;
  return Math.round((geh*(1 - w) + lauf*w)/10)*10;
}
function runKcalText(dist, sek, rad, hm){ var k = runKcal(dist, sek, rad, hm); return k > 0 ? "≈ "+k.toLocaleString(currentLang() === "en" ? "en-GB" : "de-DE") : "–"; }
function runTempoJetzt(r){
  var v = r.verlauf;
  if(v.length < 2) return "–:––";
  var a = v[0], b = v[v.length-1];
  return runTempo(r, (b.t - a.t)/1000, b.d - a.d);
}
/* Fahrtrichtung in Grad (0 = Norden, im Uhrzeigersinn): aus dem letzten Stück Strecke (mindestens 12 m zurück), gegen Zittern etwas geglättet; ohne Bewegung bleibt der letzte Wert */
function runKarteKnopfHTML(){
  var fahrt = state.db.settings.runKarte === "fahrt", txt = t(fahrt ? "runKarteFahrt" : "runKarteNord");
  return '<button type="button" class="rk-modus" data-karte-modus aria-pressed="'+fahrt+'" aria-label="'+esc(txt)+'" title="'+esc(txt)+'">'+
    svgIcon(fahrt ? '<path d="M12 3.5l6.5 16-6.5-4-6.5 4z"/>' : '<circle cx="12" cy="12" r="8.5"/><path d="M12 6.5l2.6 5.5H9.4z"/><path d="M12 12v5.5"/>')+'</button>';
}
function runKurs(r){
  var p = r.pts || [], n = p.length;
  if(n < 2) return r.kurs || 0;
  var z = p[n-1];
  for(var j = n - 2; j >= 0; j--){
    if(runMeter(p[j], z) < 12) continue;
    var neu = (Math.atan2((z[1] - p[j][1])*Math.cos(z[0]*Math.PI/180), z[0] - p[j][0])*180/Math.PI + 360) % 360;
    if(r.kurs == null) r.kurs = neu; else r.kurs = (r.kurs + (((neu - r.kurs + 540) % 360) - 180)*0.5 + 360) % 360;
    return r.kurs;
  }
  return r.kurs || 0;
}
/* Live-Karte (Aufzeichnung): selbstgezeichnete Straßenstruktur und Bäume als Kulisse (keine Kartendaten, kein Netz), darüber leuchtet die gelaufene Strecke weiß,
   der Standort pulsiert. Der Ausschnitt wächst mit der Strecke mit (mindestens 160 m breit, damit die ersten Schritte nicht riesig wirken). */
function runLiveKarte(r){
  var pts = r.pts || [], W = 300, H = 300, pad = 34, i, seed = pts.length ? Math.abs(Math.round(pts[0][0]*1e5 + pts[0][1]*1e5)) : 7;
  function zuf(n){ var x = Math.sin(seed*12.9898 + n*78.233)*43758.5453; return x - Math.floor(x); }
  var kulisse = '', winkel = (zuf(1)*50 - 25)*Math.PI/180, c = Math.cos(winkel), s = Math.sin(winkel);
  function lin(x1, y1, x2, y2, kl){ return '<path class="'+kl+'" d="M'+x1.toFixed(1)+' '+y1.toFixed(1)+'L'+x2.toFixed(1)+' '+y2.toFixed(1)+'"/>'; }
  function dreh(x, y){ var dx = x - W/2, dy = y - H/2; return [W/2 + dx*c - dy*s, H/2 + dx*s + dy*c]; }
  for(i = 0; i < 6; i++){   // Bäume: kleine Kronen mit Stamm
    var tx = 24 + zuf(50 + i)*(W - 48), ty = 30 + zuf(70 + i)*(H - 60);
    kulisse += '<g class="rk-baum"><circle cx="'+tx.toFixed(1)+'" cy="'+(ty - 8).toFixed(1)+'" r="8"/><path d="M'+tx.toFixed(1)+' '+(ty).toFixed(1)+'v10"/></g>';
  }
  var svg = '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(t("runRoute"))+'"><defs><filter id="rk-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>'+
    '<radialGradient id="rk-rand" cx="50%" cy="50%" r="60%"><stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>'+
    '<g class="rk-kulisse">'+kulisse+'</g>';   // ohne Raster, ohne dunklen Block: nur Bäume hinter der Strecke
  var fahrt = state.db.settings.runKarte === "fahrt";   // Karte nach Fahrtrichtung ausgerichtet (sonst Norden oben)
  if(!pts.length) return svg+'<circle class="rk-puls" cx="150" cy="150" r="10"/><circle class="rk-pos" cx="150" cy="150" r="7"/></svg>';
  if(fahrt){
    /* Ausschnitt um den Standort (etwa 120 m Radius), gedreht, so dass die Fahrtrichtung nach oben zeigt; der Standort sitzt im unteren Drittel, damit man vorausschaut */
    var kurs = runKurs(r), zp = pts[pts.length-1], rad = kurs*Math.PI/180, cs = Math.cos(rad), sn = Math.sin(rad), mx = 111320*Math.cos(zp[0]*Math.PI/180), my = 111320;
    var sk2 = (W/2 - pad)/120, cy2 = H*0.64;
    var fx = function(p){ var dx = (p[1] - zp[1])*mx, dy = (p[0] - zp[0])*my, x2 = dx*cs - dy*sn, y2 = dx*sn + dy*cs; return [W/2 + x2*sk2, cy2 - y2*sk2]; };
    var plf = pts.map(function(p){ var q = fx(p); return q[0].toFixed(1)+","+q[1].toFixed(1); }).join(" "), a1 = fx(pts[0]);
    return svg+(pts.length > 1 ? '<path class="rk-glow" d="'+runKurve(plf)+'" filter="url(#rk-glow)"/><path class="rk-weg" d="'+runKurve(plf)+'"/>' : '')+
      '<circle class="rk-start" cx="'+a1[0].toFixed(1)+'" cy="'+a1[1].toFixed(1)+'" r="4.5"/>'+
      '<circle class="rk-puls" cx="'+(W/2)+'" cy="'+cy2.toFixed(1)+'" r="10"/><path class="rk-pfeil" transform="translate('+(W/2)+' '+cy2.toFixed(1)+')" d="M0 -11L8.5 9 0 4.5-8.5 9z"/>'+
      '<g class="rk-nord" transform="translate(30 34) rotate('+(-kurs).toFixed(1)+')"><path d="M0 -13L5 3 0 0-5 3z"/><text y="-16" text-anchor="middle">N</text></g></svg>';
  }
  var minLa = 90, maxLa = -90, minLo = 180, maxLo = -180;
  pts.forEach(function(p){ minLa = Math.min(minLa, p[0]); maxLa = Math.max(maxLa, p[0]); minLo = Math.min(minLo, p[1]); maxLo = Math.max(maxLo, p[1]); });
  var mLa = (minLa + maxLa)/2, mLo = (minLo + maxLo)/2, kx = Math.cos(mLa*Math.PI/180);
  var halbLa = Math.max((maxLa - minLa)/2, 80/111320), halbLo = Math.max((maxLo - minLo)/2, 80/(111320*Math.max(kx, .2)));
  var sk = Math.min((W - 2*pad)/(2*halbLo*kx), (H - 2*pad)/(2*halbLa));
  function xy(p){ return [W/2 + (p[1] - mLo)*kx*sk, H/2 - (p[0] - mLa)*sk]; }
  var pl = pts.map(function(p){ var q = xy(p); return q[0].toFixed(1)+","+q[1].toFixed(1); }).join(" "), a0 = xy(pts[0]), z0 = xy(pts[pts.length-1]);
  return svg+(pts.length > 1 ? '<path class="rk-glow" d="'+runKurve(pl)+'" filter="url(#rk-glow)"/><path class="rk-weg" d="'+runKurve(pl)+'"/>' : '')+
    '<circle class="rk-start" cx="'+a0[0].toFixed(1)+'" cy="'+a0[1].toFixed(1)+'" r="4.5"/>'+
    '<circle class="rk-puls" cx="'+z0[0].toFixed(1)+'" cy="'+z0[1].toFixed(1)+'" r="10"/><circle class="rk-pos" cx="'+z0[0].toFixed(1)+'" cy="'+z0[1].toFixed(1)+'" r="6.5"/></svg>';
}
/* Anzeige im Aufzeichnen-Fenster aktualisieren (ohne neu zu zeichnen) */
function runAnzeige(){
  var r = run;
  if(!r) return;
  var sek = runZeit(r)/1000;
  function setze(id, txt){ var el = document.getElementById(id); if(el && el.textContent !== txt) el.textContent = txt; }
  var zeit = fmtUhr(runZeit(r)), tempo = runTempo(r, sek, r.dist);
  setze("run-zeit", zeit); setze("run-km", runKm(r.dist));
  runLinseNeu(r);
  setze("run-dz", zeit); setze("run-dk", runKm(r.dist)+" km"); setze("run-dp", tempo+" "+runTempoEinheit(r));   // abgedunkelt: Zeit, Kilometer und Tempo bleiben zu sehen
  var gps = r.fehler === 1 ? t("runGpsDenied") : r.fehler ? t("runGpsLost") : r.gps == null ? t("runGpsWait") :
    t(r.gps <= 15 ? "runGpsOk" : "runGpsWeak", { m:Math.round(r.gps) });
  setze("run-gps", r.pauseAb ? t(r.auto ? "runAutoPausiert" : "runPaused") : gps);
  setze("run-dg", r.pauseAb ? t(r.auto ? "runAutoPausiert" : "runPaused") : "");   // abgedunkelt sieht man sonst nicht, dass die Zeit steht
  var pb = app.querySelector("[data-runpause]");
  if(pb){ var pt = t(r.pauseAb ? "runResume" : "runPause"), pc = pb.parentNode.querySelector(".rr-cap"), ps = pb.querySelector(".rr-text");
    if(ps && ps.textContent !== pt){ ps.textContent = pt; if(pc) pc.textContent = pt+" · 2 s"; pb.querySelector(".rr-ico").innerHTML = svgIcon(r.pauseAb ? P_PLAY : RR_PAUSE); pb.classList.toggle("pausiert", !!r.pauseAb); } }
  runIvTick(); abTick(r); abAnzeige(r);
  var gz = document.getElementById("run-gps");
  if(gz) gz.className = "run-gps " + (r.pauseAb ? "pause" : r.fehler ? "aus" : r.gps == null ? "suche" : r.gps <= 15 ? "gut" : "mittel");
  var karte = document.getElementById("run-karte");
  if(karte && +karte.getAttribute("data-n") !== r.pts.length){ karte.setAttribute("data-n", r.pts.length); karte.innerHTML = runLiveKarte(r); }
}
/* Glas-Linse wie auf der Uhr (Kevin 2026-12, Entwurf UX): groß steht ein Wert, Antippen wechselt der Reihe nach; darunter vier runde Kreise, ein Tipp holt den Wert in die Linse.
   Die Wahl bleibt gemerkt (settings.runLinse). Puls kommt von der BLOC-Uhr. */
var RUN_LINSE = ["km", "zeit", "avg", "now", "hr", "kcal", "hm"], RUN_KREISE = ["zeit", "avg", "now", "hr"], RUN_KREISE_IV = ["zeit", "km", "avg", "hr"];
var RR_PAUSE = '<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" stroke="none"/>', RR_STOPP = '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>';
/* Intervalle und Laufen/Gehen im Wechsel (Entwurf UX, Kevin 2026-12): Halbkreis mit einem Feld je Intervall um die Linse; in der Linse zuerst der Abschnitt („ab“) */
function runMitAb(r){ return !!(r && (r.ab || r.iv)); }
function runLinseFolge(r){ return runMitAb(r) ? ["ab"].concat(RUN_LINSE) : RUN_LINSE; }
function runLinseWahl(r){ var iv = runMitAb(r || run), k = state.db.settings[iv ? "runLinseIv" : "runLinse"]; return runLinseFolge(r || run).indexOf(k) > -1 ? k : iv ? "ab" : "km"; }
function runIvStand(r){   // Laufen/Gehen im Wechsel: Phase und Rest
  var iv = r.iv, sek = runZeit(r)/1000, zyk = iv.lauf + iv.geh, pos = sek % zyk, lauf = pos < iv.lauf;
  return { lauf:lauf, rest:Math.ceil((lauf ? iv.lauf : zyk) - pos), anteil:lauf ? pos/iv.lauf : (pos - iv.lauf)/iv.geh };
}
/* Halbkreis um die Linse: oben von 172° bis 368° (SVG-Winkel), ein Feld je Intervall; erledigt voll, das laufende füllt sich, vor dem nächsten in der Pause weißer Rand */
function runRingNeu(r){
  var svg = document.querySelector("#iv-ring svg");
  if(!svg || !r) return;
  var D = 244, R = 116, c0 = D/2;
  function p(w){ var a = w*Math.PI/180; return (c0 + R*Math.cos(a)).toFixed(1)+" "+(c0 + R*Math.sin(a)).toFixed(1); }
  function bogen(a, b, farbe, br, rund){ return b - a < .3 ? "" : '<path d="M'+p(a)+'A'+R+' '+R+' 0 0 1 '+p(b)+'" stroke="'+farbe+'" stroke-width="'+br+'" fill="none" stroke-linecap="'+(rund ? "round" : "butt")+'"/>'; }
  var AUS = "rgba(255,255,255,.26)", AN = "#ff6b47", von = 172, spanne = 196, h = "", sig, label = "";
  if(r.ab){
    var b = r.ab, c = abAkt(r), ivs = [], i;
    b.plan.forEach(function(q, k){ if(q.a === "iv") ivs.push(k); });
    var n = ivs.length || 1, luecke = n >= 16 ? 1.5 : n >= 10 ? 4 : 7, rund = n < 16, w = (spanne - (n - 1)*luecke)/n;
    var teil = !c ? 1 : clamp(c.s ? (runZeit(r) - b.t0)/(c.s*1000) : (r.dist - b.d0)/(c.m || 1), 0, 1), naechstes = c && c.a !== "iv" ? ivs.filter(function(k){ return k > b.i; })[0] : -1;
    sig = b.i+"|"+Math.round(teil*100);
    if(svg.getAttribute("data-sig") === sig) return;
    for(i = 0; i < n; i++){
      var k = ivs[i], a = von + i*(w + luecke), fertig = !c || k < b.i, jetzt = c && k === b.i;
      if(k === naechstes){ h += bogen(a, a + w, "#fff", 11, rund) + bogen(a, a + w, "rgba(28,30,34,.92)", 7, rund); continue; }
      h += bogen(a, a + w, fertig ? AN : AUS, jetzt ? 12 : 8, rund);
      if(jetzt) h += bogen(a, a + w*teil, AN, 12, rund);
    }
    label = c && c.a === "iv" ? t("ivKopf", { n:c.n, m:b.n }) : !c ? t("ivFertig") : "";
  } else if(r.iv){
    var st = runIvStand(r);
    sig = (st.lauf ? "l" : "g")+Math.round(st.anteil*100);
    if(svg.getAttribute("data-sig") === sig) return;
    h = bogen(von, von + spanne, AUS, 8, true) + bogen(von, von + spanne*clamp(st.anteil, 0, 1), st.lauf ? AN : "#fff", 10, true);
    label = t(st.lauf ? "runIvLauf" : "runIvGeh");
  } else return;
  svg.setAttribute("data-sig", sig);
  svg.setAttribute("aria-label", label);
  svg.innerHTML = h;
}
function runLiveWert(r, k){
  var rad = runIstRad(r), sek = runZeit(r)/1000;
  if(k === "ab"){   // [Beschriftung, Wert, Einheit, Zeile darunter]
    if(r.iv && !r.ab){ var st = runIvStand(r); return [t(st.lauf ? "runIvLauf" : "runIvGeh"), fmtUhr(st.rest*1000), t("ivNoch"), ""]; }
    var c = abAkt(r), b = r.ab;
    if(!c) return [t(rad ? "rlNowRad" : "rlNow"), runTempoJetzt(r), runTempoEinheit(r), t("ivFertig")];
    if(c.a === "iv") return [t(rad ? "rlNowRad" : "rlNow"), runTempoJetzt(r), runTempoEinheit(r), rad ? (b.gef ? t("radGefuehl", { g:b.gef }) : "") : c.p ? t("ivZiel", { p:fmtUhr(c.p*1000) }) : ""];
    return [t("ivNoch"), c.s ? fmtUhr(Math.max(0, Math.ceil((b.t0 + c.s*1000 - runZeit(r))/1000))*1000) : Math.max(0, Math.round((b.d0 + c.m - r.dist)/10)*10)+" m", "", ""];
  }
  if(k === "km") return [t("runDist"), runKm(r.dist), "km"];
  if(k === "zeit") return [t("runTime"), fmtUhr(runZeit(r)), ""];
  if(k === "avg") return [t(rad ? "rlAvgRad" : "rlAvg"), runTempo(r, sek, r.dist), runTempoEinheit(r)];
  if(k === "now") return [t(rad ? "rlNowRad" : "rlNow"), runTempoJetzt(r), runTempoEinheit(r)];
  if(k === "hr"){ var p = runPulsJetzt(); return [t("rlPuls"), p ? String(p) : "–", "bpm"]; }
  if(k === "kcal") return [t("rlKcal"), runKcalText(r.dist, sek, rad, r.hasAlt ? r.hm : 0).replace("≈ ", ""), "kcal"];
  return [t("rlHm"), r.hasAlt ? String(Math.round(r.hm || 0)) : "–", "m"];
}
function runLinseNeu(r){
  var l = document.getElementById("run-linse"), kr = document.getElementById("run-kreise");
  if(!l || !r) return;
  runRingNeu(r);
  var g = runLinseWahl(r), w = runLiveWert(r, g), sig = g+"|"+w.join("|"), folge = runLinseFolge(r), ersatz = runMitAb(r) ? "ab" : "km";
  if(l.getAttribute("data-sig") !== sig){
    l.setAttribute("data-sig", sig);
    l.innerHTML = '<span class="rl-label">'+esc(w[0])+'</span><span class="rl-wert'+(w[1].length > 5 ? ' lang' : '')+'">'+esc(w[1])+'</span><span class="rl-einheit">'+(w[2] ? esc(w[2]) : '&nbsp;')+'</span>'+(w[3] ? '<span class="rl-ziel">'+esc(w[3])+'</span>' : '')+
      '<span class="rl-punkte" aria-hidden="true">'+folge.map(function(k){ return '<i'+(k === g ? ' class="an"' : '')+'></i>'; }).join("")+'</span>';
  }
  if(!kr) return;
  var ks = (runMitAb(r) ? RUN_KREISE_IV : RUN_KREISE).map(function(k){ return k === g ? ersatz : k; }), h = ks.map(function(k){ var x = runLiveWert(r, k); return k+"="+x[1]; }).join("|");
  if(kr.getAttribute("data-sig") === h) return;
  kr.setAttribute("data-sig", h);
  kr.innerHTML = ks.map(function(k){ var x = runLiveWert(r, k); return '<button type="button" data-rk="'+k+'" aria-label="'+esc(x[0]+": "+x[1]+" "+x[2])+'"><b'+(x[1].length > 4 ? ' class="lang"' : '')+'>'+esc(x[1])+'</b><small>'+esc(x[0])+'</small></button>'; }).join("");
}
function runLinseSetzen(k){ state.db.settings[runMitAb(run) ? "runLinseIv" : "runLinse"] = k; save(); vibrate(10); runLinseNeu(run); }
function runDunkel(){
  var d = document.createElement("div");
  d.id = "run-dunkel"; d.className = "run-dunkel";
  d.innerHTML = '<div id="run-dz" class="rd-z"></div><div id="run-dk" class="rd-k"></div><div id="run-dp" class="rd-k rd-p"></div><div id="run-dg" class="rd-g"></div><div class="rd-h">'+esc(t("runDarkHint"))+'</div><div class="rd-balken"><i></i></div>';
  // Gegen versehentliche Berührungen in der Tasche: erst 2 s gedrückt halten (Balken füllt sich), ein kurzer Tipp tut nichts
  var tm = 0;
  function los(){ if(tm){ clearTimeout(tm); tm = 0; } d.classList.remove("halten"); }
  d.addEventListener("pointerdown", function(e){ e.preventDefault(); los(); d.classList.add("halten"); tm = setTimeout(function(){ tm = 0; d.remove(); }, 2000); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function(ev){ d.addEventListener(ev, los); });
  d.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  document.body.appendChild(d);
  if(runVor && !run){ var dz0 = d.querySelector("#run-dz"); dz0.textContent = Math.max(1, Math.ceil((runVor.ende - Date.now())/1000)); }
  runAnzeige();
}
/* Im Lauf (nicht abgedunkelt) lösen alle Knöpfe erst nach 2 s Gedrückthalten aus, „Beenden“ nach 1 s - gegen Fehlbedienung in der Tasche oder mit nassen Händen.
   Der Knopf füllt sich währenddessen (.halten, Dauer über --halt). Ein Tastatur-Klick (detail 0) löst sofort aus, damit die Bedienung ohne Touch erreichbar bleibt. */
var RUN_HALTEN = 2000, RUN_HALTEN_ENDE = 1000;
function runHalten(el, fn, ms){
  if(!el) return;
  var tm = 0, fertig = false, dauer = ms || RUN_HALTEN;
  function los(){ if(tm){ clearTimeout(tm); tm = 0; } el.classList.remove("halten"); }
  el.classList.add("hold");
  el.style.setProperty("--halt", dauer+"ms");
  el.addEventListener("pointerdown", function(e){
    if(e.button) return;
    los(); fertig = false; el.classList.add("halten");
    tm = setTimeout(function(){ tm = 0; fertig = true; el.classList.remove("halten"); vibrate(60); fn(); }, dauer);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function(ev){ el.addEventListener(ev, los); });
  el.addEventListener("contextmenu", function(e){ e.preventDefault(); });
  el.addEventListener("click", function(e){ if(e.detail === 0 && !fertig) fn(); });
}
function runDunkelWeg(){ var d = document.getElementById("run-dunkel"); if(d) d.remove(); }

/* Countdown vor dem Start: große Zahl, +10 s, sofort starten, abbrechen */
function renderRunVor(){
  var v = runVor;
  app.innerHTML =
    runHintergrundHTML() + '<div class="bloc-quer" aria-hidden="true">BLOC</div>' +
    topbar(t(runArt() === "rad" ? "bikeTitle" : "runTitle"), { back:"#home" }) +
    '<div class="run-weiss">' +
    '<div class="run-gross"><div class="rg-label">'+esc(t("runVorTitel"))+'</div><div id="run-vor" class="rg-zeit rg-vor">'+Math.max(1, Math.ceil((v.ende - Date.now())/1000))+'</div></div>'+
    '<div class="run-gps" id="run-vor-gps">'+esc(runVorText())+'</div>'+(runArt() === "rad" && radAbNeu(runTypStart(runGeplant, "rad"), runGeplant) ? '<p class="rad-verkehr">'+esc(t("radVerkehr"))+'</p>' : '')+
    '<div class="run-knoepfe"><button type="button" class="btn btn-secondary run-dunkelbtn" data-rundark>'+svgIcon(ICON_MOON)+' '+esc(t("runDark"))+'</button>'+
      '<button type="button" class="btn btn-secondary" data-runplus>'+esc(t("runPlus10"))+'</button>'+
      '<button type="button" class="btn btn-primary" data-runjetzt>'+esc(t("runJetzt"))+'</button>'+
      '<button type="button" class="btn btn-danger" data-runabbr>'+esc(t("runAbbrechen"))+'</button></div>'+
    '</div>' +
    '<div style="height:40px"></div>';
  var zur = app.querySelector("[data-back]");
  function weg(){ runVorStop(); runDunkelWeg(); runWachen(false); renderRun(); }
  if(zur){ zur.removeAttribute("data-back"); zur.addEventListener("click", runVorFrage); }
  bindCommon();
  app.querySelector("[data-rundark]").addEventListener("click", runDunkel);
  app.querySelector("[data-runplus]").addEventListener("click", function(){ if(runVor){ runVor.ende += 10000; runVor.piep = null; runVorTick(); } });
  app.querySelector("[data-runjetzt]").addEventListener("click", runVorLos);
  app.querySelector("[data-runabbr]").addEventListener("click", weg);
}
/* Aussehen „Modern“: das Läuferfoto liegt geblurrt hinter der ganzen Run-Seite (dunkel: Gegenlicht-Läufer, hell: Waldweg), darüber stehen weiße Karten */
/* Höhenlinien als Zierde: ineinanderliegende, leicht verzogene Ringe (selbst berechnet, keine Kartendaten, kein Netz) */
function runHoehenlinien(){
  function blob(cx, cy, r, ph){
    var n = 10, p = [], i, a, rr;
    for(i = 0; i < n; i++){ a = i/n*2*Math.PI; rr = r*(1 + .16*Math.sin(2*a + ph) + .09*Math.sin(3*a + 2*ph)); p.push([cx + Math.cos(a)*rr*1.15, cy + Math.sin(a)*rr]); }
    var d = "M" + p[0][0].toFixed(1) + " " + p[0][1].toFixed(1);
    for(i = 0; i < n; i++){   // geschlossene Kurve durch alle Punkte (Catmull-Rom → Bézier)
      var p0 = p[(i + n - 1) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
      d += "C" + (p1[0] + (p2[0] - p0[0])/6).toFixed(1) + " " + (p1[1] + (p2[1] - p0[1])/6).toFixed(1) + " " + (p2[0] - (p3[0] - p1[0])/6).toFixed(1) + " " + (p2[1] - (p3[1] - p1[1])/6).toFixed(1) + " " + p2[0].toFixed(1) + " " + p2[1].toFixed(1);
    }
    return '<path d="' + d + 'Z"/>';
  }
  var s = "", k;
  for(k = 0; k < 8; k++) s += blob(90, 260, 34 + k*26, .4 + k*.12);
  for(k = 0; k < 6; k++) s += blob(330, 650, 28 + k*24, 1.7 + k*.15);
  return '<svg class="run-hoehen" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" fill="none" stroke-width="1.2">' + s + '</svg>';
}
/* Run (vor dem Start) und Timer-Seite: im Dunkel mit dem Foto-Hintergrund, im Hellen wie Workout und Mobility & Stretch (heller Grund, Felder wie sie sind).
   Das laufende Training (Lauf, Timer, Satz-Training) behält in beiden Modi seinen dunklen Hintergrund. */
function runSeitenHintergrundHTML(){ return themeIstDunkel() ? runHintergrundHTML() : ""; }
function runHintergrundHTML(klasse){
  return '<div class="run-bg'+(klasse ? ' '+klasse : '')+'" aria-hidden="true"><i></i></div>';
}
/* Strecke mit Zwischenwerten (Modern, Lauf-Details): weiße Linie, Punkte bei jedem Kilometer, daran kleine Glas-Chips „1 km · 5:44“ */
/* Idee 9 (Kevin 14.12.): Strecke ohne Kartendienst auf BLOCs Höhenlinien. Die Linien (alle 5 Hm) schätzt BLOC aus den eigenen Höhenpunkten des Handys:
   auf der Strecke stimmen sie, daneben sind sie angenähert (gewichtetes Mittel der nächsten Punkte). Ohne genug Höhenpunkte: ruhiges BLOC-Muster dahinter. */
function runHoehenlinien(pts, xy, W, H){
  var hp = [];
  pts.forEach(function(p){ if(p[3] != null && isFinite(p[3])){ var q = xy(p); hp.push([q[0], q[1], p[3]]); } });
  if(hp.length < 8) return "";
  var schritt = Math.max(1, Math.ceil(hp.length/160)), s = hp.filter(function(_, i){ return i % schritt === 0; });
  var mn = Infinity, mx = -Infinity; s.forEach(function(q){ mn = Math.min(mn, q[2]); mx = Math.max(mx, q[2]); });
  if(mx - mn < 5) return "";
  var NX = 60, NY = Math.round(NX*H/W), dx = W/NX, dy = H/NY, g = [];
  for(var j = 0; j <= NY; j++){ g.push([]); for(var i = 0; i <= NX; i++){
    var px = i*dx, py = j*dy, sw = 0, sv = 0, nah = null;
    for(var k = 0; k < s.length; k++){ var d2 = (s[k][0]-px)*(s[k][0]-px) + (s[k][1]-py)*(s[k][1]-py); if(d2 < 1){ nah = s[k][2]; break; } var w = 1/(d2*d2); sw += w; sv += w*s[k][2]; }
    g[j].push(nah != null ? nah : sv/sw);
  } }
  var d = "", start = Math.ceil(mn/5)*5;
  for(var h = start; h < mx; h += 5){
    for(j = 0; j < NY; j++) for(i = 0; i < NX; i++){
      var a = g[j][i], b = g[j][i+1], c = g[j+1][i+1], e = g[j+1][i], p0 = [], kanten = [[a, b, i*dx, j*dy, (i+1)*dx, j*dy], [b, c, (i+1)*dx, j*dy, (i+1)*dx, (j+1)*dy], [c, e, (i+1)*dx, (j+1)*dy, i*dx, (j+1)*dy], [e, a, i*dx, (j+1)*dy, i*dx, j*dy]];
      kanten.forEach(function(k){ if((k[0] < h) !== (k[1] < h)){ var f = (h - k[0])/(k[1] - k[0]); p0.push([k[2] + f*(k[4]-k[2]), k[3] + f*(k[5]-k[3])]); } });
      for(var m = 0; m + 1 < p0.length; m += 2) d += "M"+p0[m][0].toFixed(1)+" "+p0[m][1].toFixed(1)+"L"+p0[m+1][0].toFixed(1)+" "+p0[m+1][1].toFixed(1);
    }
  }
  return d ? '<path class="rs-hl" d="'+d+'"/>' : "";
}
/* Tempo je Abschnitt: 0 = langsamster, 1 = schnellster Teil des Laufs (geglättet über ~100 m) */
function runTempoFarben(pts){
  var v = [];
  for(var i = 1; i < pts.length; i++){ var j = i, m = 0; while(j > 1 && m < 100){ m += runMeter(pts[j-1], pts[j]); j--; } var dt = (pts[i][2] || 0) - (pts[j][2] || 0); v.push(dt > 0 && m > 0 ? m/dt : null); }
  var ok = v.filter(function(x){ return x != null; }).sort(function(a, b){ return a - b; });
  if(ok.length < 4) return null;
  var lo = ok[Math.floor(ok.length*.1)], hi = ok[Math.floor(ok.length*.9)];
  return v.map(function(x){ return x == null || hi <= lo ? .5 : Math.max(0, Math.min(1, (x - lo)/(hi - lo))); });
}
function runStreckeNeu(x){
  var pts = x.pts || [];
  if(pts.length < 2) return '<div class="run-leer">'+esc(t("runRoutePh"))+'</div>';
  var minLa = 90, maxLa = -90, minLo = 180, maxLo = -180;
  pts.forEach(function(p){ minLa = Math.min(minLa, p[0]); maxLa = Math.max(maxLa, p[0]); minLo = Math.min(minLo, p[1]); maxLo = Math.max(maxLo, p[1]); });
  var kx = Math.cos((minLa + maxLa)/2*Math.PI/180), W = 300, H = 260, pad = 30;
  var bw = Math.max((maxLo - minLo)*kx, 1e-6), bh = Math.max(maxLa - minLa, 1e-6);
  var sk = Math.min((W - 2*pad)/bw, (H - 2*pad)/bh), ox = (W - bw*sk)/2, oy = (H - bh*sk)/2;
  function xy(p){ return [ox + (p[1] - minLo)*kx*sk, oy + (maxLa - p[0])*sk]; }
  var ni = runNahtBei(x, pts), teile = (ni ? [pts.slice(0, ni), pts.slice(ni)] : [pts]).map(function(l){ return l.map(function(p){ var q = xy(p); return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" "); });
  var sp = x.splits || [], marken = [], cum = 0, naechster = 1, i;
  for(i = 1; i < pts.length && naechster <= sp.length; i++){
    if(i !== ni) cum += runMeter(pts[i-1], pts[i]);   // über die Lücke ist nichts gemessen
    if(cum >= naechster*1000){ var dauer = sp[naechster-1] - (naechster > 1 ? sp[naechster-2] : 0); marken.push({ km:naechster, p:xy(pts[i]), dauer:dauer }); naechster++; }
  }
  var schritt = Math.max(1, Math.ceil(marken.length/6)), punkte = "", chips = "";
  marken.forEach(function(m, j){
    punkte += '<circle cx="'+m.p[0].toFixed(1)+'" cy="'+m.p[1].toFixed(1)+'" r="4.5" class="rs-punkt"/>';
    if(j % schritt === 0) chips += '<span class="rs-chip'+(m.p[0]/W > .62 ? ' links' : '')+'" style="left:'+(m.p[0]/W*100).toFixed(1)+'%;top:'+(m.p[1]/H*100).toFixed(1)+'%"><b>'+m.km+' km</b><small>'+esc(fmtUhrRund(m.dauer))+(runIstRad(x) ? '' : ' /km')+'</small></span>';
  });
  var a = xy(pts[0]), z = xy(pts[pts.length-1]);
  var hl = runHoehenlinien(pts, xy, W, H), tf = runTempoFarben(pts), tempo = "";
  if(tf) for(i = 1; i < pts.length; i++){ if(i === ni) continue; var q0 = xy(pts[i-1]), q1 = xy(pts[i]);
    tempo += '<path d="M'+q0[0].toFixed(1)+' '+q0[1].toFixed(1)+'L'+q1[0].toFixed(1)+' '+q1[1].toFixed(1)+'" style="--t:'+Math.round(tf[i-1]*100)+'%"/>'; }
  return '<div class="run-strecke'+(hl ? ' mit-hl' : ' ohne-hl')+'"><svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(t("runRoute"))+'">'+hl+
    (tempo ? '<g class="rs-tempo">'+tempo+'</g>' : teile.map(function(pl){ return '<path d="'+runKurve(pl)+'" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'; }).join(""))+
    (ni ? (function(a, b){ return '<path d="M'+a[0].toFixed(1)+' '+a[1].toFixed(1)+'L'+b[0].toFixed(1)+' '+b[1].toFixed(1)+'" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round" opacity=".55"/>'; })(xy(pts[ni-1]), xy(pts[ni])) : '')+punkte+
    '<circle cx="'+a[0].toFixed(1)+'" cy="'+a[1].toFixed(1)+'" r="5.5" class="rs-start"/><circle cx="'+z[0].toFixed(1)+'" cy="'+z[1].toFixed(1)+'" r="9" class="rs-ring"/><circle cx="'+z[0].toFixed(1)+'" cy="'+z[1].toFixed(1)+'" r="5" class="rs-ziel"/></svg>'+chips+
    (tf ? '<div class="rs-leg"><span>'+esc(t("runTempoLangsam"))+'</span><i></i><span>'+esc(t("runTempoSchnell"))+'</span></div>' : '')+'</div>';
}
/* Test 20, I: Karte oben auf Heute, solange eine Aufzeichnung oder ihr Countdown läuft; Tippen führt zu ihr */
function runHeuteText(){
  if(runVor) return [t("runHeuteStart", { s:Math.max(1, Math.ceil((runVor.ende - Date.now())/1000)) }), runVorText()];
  var live = state.db.settings.runLive;
  if(!run && live && live.dist >= 50) return [t("runBroken")+" · "+runKm(live.dist || 0)+" km", t("runHeuteBroken")];   // Test 24, C: nach einem Absturz auch auf Heute (wie „Training fortsetzen“)
  if(!run) return null;
  return [t(run.pauseAb ? "runHeutePause" : "runHeuteLaeuft", { n:t("runHeuteN_"+runArtVon(run)) })+" · "+runKm(run.dist)+" km", fmtUhr(runZeit(run))];
}
function runHeuteHTML(){
  var x = runHeuteText(), live = state.db.settings.runLive, rad = run ? runIstRad(run) : live && live.dist >= 50 ? runIstRad(live) : runArt() === "rad";
  return x ? '<section class="geplant-neu" id="run-heute"><button type="button" class="gn-main" data-nav="'+(rad ? "#bike" : "#run")+'">'+
    '<span class="gn-play" aria-hidden="true">'+svgIcon(HOME_ICON[rad ? "bike" : "run"] || HOME_ICON.run)+'</span><span class="gn-text"><small>'+esc(t("runHeuteLabel"))+'</small><b data-rh="0">'+esc(x[0])+'</b><span data-rh="1">'+esc(x[1])+'</span></span>'+
    '<span class="gn-chev" aria-hidden="true">'+ICON_CHEV+'</span></button></section>' : "";
}
function runHeuteNeu(){
  var el = document.getElementById("run-heute"), x = el ? runHeuteText() : null;
  if(!x) return;
  [0, 1].forEach(function(i){ var f = el.querySelector('[data-rh="'+i+'"]'); if(f && f.textContent !== x[i]) f.textContent = x[i]; });
}
/* Zustand der Aufzeichnung geändert (Los, Pause, Ende): nur die Seite neu zeichnen, die ihn zeigt – von Heute aus bleibt man auf Heute */
function runSeiteNeu(){
  var seite = parseHash()[0] || "home";
  if(seite === "run" || seite === "bike") renderRun();
  else if(seite === "home" && !playerState && !document.getElementById("overlayRoot").innerHTML){ var y = window.scrollY; renderHome(); window.scrollTo(0, y); }
}
function renderRun(){
  var s = state.db.settings;
  if(!run && !runVor) runDunkelWeg();
  if(run) return renderRunLive();
  if(runVor) return renderRunVor();
  var live = s.runLive, art = runArt();
  var runs = (s.runs || []).filter(function(x){ return runIstRad(x) === (art === "rad"); }).sort(function(a, b){ return b.at - a.at; });   // Run und Bike haben je ihre eigene Seite
  var artRuns = runs.filter(function(x){ return art === "rad" ? runIstRad(x) : runIstLauf(x); });   // Kachel oben: nur die gewählte Art (Laufen oder Rad); Gänge haben ihre eigene Zeile
  var gaenge = art === "rad" ? [] : runs.filter(runIstGeh), geplant = runGeplant && !runGeplant.eigen && !!runGeplant.rad === (art === "rad") && Date.now() - runGeplant.t < 6*3600000 ? runGeplant : null, zielZ = runZielZeile(geplant);
  var km = artRuns.reduce(function(a, x){ return a + x.dist; }, 0)/1000;
  app.innerHTML =
    runSeitenHintergrundHTML() + (art === "rad" ? bereichKopfNeuHTML("bike", t("bikeTitle"), t("bikeKicker"), "", { klar:true }) : bereichKopfNeuHTML("run", t("runTitle"), t("runKicker"), "", { klar:true })) +
    (live ?'<div class="card run-live"><b>'+esc(t("runBroken"))+'</b><div class="sub">'+esc(t("runBrokenText", { km:runKm(live.dist) }))+'</div>'+
      '<div class="btn-row"><button type="button" class="btn btn-secondary" data-runlivedel>'+esc(t("runDiscard"))+'</button>'+
      '<button type="button" class="btn btn-primary" data-runlivesave>'+esc(t("runRecover"))+'</button></div></div>' : '')+
    (geplant ? '<div class="card run-geplant"><small>'+esc(t("runGeplant"))+'</small><b>'+esc(geplant.name || t("kalRunName"))+'</b>'+
      (zielZ ? '<div class="sub">'+esc(zielZ)+'</div>' : '')+
      '<button type="button" class="btn btn-primary run-startbtn" data-runstart>'+ICON_PLAY+' '+esc(t(geplant.gehen ? "runStartGeh" : geplant.rad ? "runStartRad" : "runStart"))+'</button>'+
      '<button type="button" class="ghost" data-rungeplantweg>'+esc(t(geplant.rad ? "bikeGeplantWeg" : "runGeplantWeg"))+'</button></div>' : '')+
    '<div class="card run-hero run-mitte"><div class="rh-km">'+esc(runKm(km*1000))+'<small>km</small></div>'+runHeroRechtsHTML(artRuns, art === "rad")+'</div>'+
    (gaenge.length ? '<div class="card run-gaenge"><span>'+esc(t("runArtGehen"))+'</span><b>'+esc(runKm(gaenge.reduce(function(a, x){ return a + x.dist; }, 0)))+' km</b><small>'+esc(t(gaenge.length === 1 ? "runGaenge1" : "runGaenge", { n:gaenge.length })+" · "+fmtDuration(Math.max(60, Math.round(gaenge.reduce(function(a, x){ return a + x.dur; }, 0)/60000)*60)))+'</small></div>' : '')+
    runAnsageHTML()+runZuletztHTML(runs)+
    (art === "rad" ? r6KarteHTML() : "")+
    (art === "lauf" ? '<button type="button" class="card run-laeufer" data-lkauf><span><b>'+esc(t("lkTitel"))+'</b><small>'+esc(t("lkZeile"))+'</small></span><i aria-hidden="true">&#8250;</i></button>' : "")+
    '<details class="run-klapp run-verlauf" data-k="verlauf"'+(runKlapp.verlauf ? ' open' : '')+'><summary class="section-title"><span>'+esc(t("runVerlauf"))+'</span><span class="tpl-chev" aria-hidden="true">&#9662;</span></summary>'+   // der Verlauf steht unten, einklappbar
    (runs.length ? runs.map(function(x){
      var d = new Date(x.at);
      return '<div class="list-item entry run-item" data-nav="#rundetail/'+x.id+'"><div class="meta"><div class="name">'+esc(runKm(x.dist))+' km'+(runIstLauf(x) ? '' : '<span class="run-name"> · '+esc(runArtText(x))+'</span>')+(x.name ? '<span class="run-name"> · '+esc(x.name)+'</span>' : '')+'</div>'+
        '<div class="sub">'+esc(d.toLocaleDateString(currentLang() === "en" ? "en-GB" : "de-DE", { weekday:"short", day:"numeric", month:"short" }))+SEP+esc(fmtUhr(x.dur))+SEP+esc(runTempo(x, x.dur/1000, x.dist))+' '+runTempoEinheit(x)+(x.hm != null ? SEP+'↑ '+esc(String(x.hm))+' m' : '')+'</div></div>'+
        '<div class="card-aside"><div class="card-acts">'+trashBtn("run", x.id, runKm(x.dist)+" km")+'</div></div></div>';
    }).join("") : '<div class="empty" style="padding:24px 20px;">'+esc(t(art === "rad" ? "bikeNone" : "runNone"))+'</div>')+'</details>'+
    '<div class="page-hint">'+esc(t("runBetaHint"))+'</div>'+
    '<div class="run-dock-platz hoch"></div>'+
    '<div class="run-dock">'+
      (art === "rad" ? radDockHTML(geplant) : runDockHTML(geplant))+
      '<button type="button" class="btn btn-primary run-startbtn" data-runstart>'+ICON_PLAY+' '+esc(t(art === "rad" ? "runStartRad" : (geplant && geplant.gehen) || ((!geplant || geplant.eigen) && runTyp() === "gehen" && !runIvEinst().an) ? "runStartGeh" : "runStart"))+'</button></div>';
  bindCommon();
  laufartBinden(); r6Binden();
  bindTrash(function(){ renderRun(); });
  laeuferBinden(); coachBinden();
  app.querySelectorAll("details.run-klapp").forEach(function(d){ d.addEventListener("toggle", function(){
    var k = d.getAttribute("data-k"), b = app.querySelector('[data-runkachel="'+k+'"]');
    runKlapp[k] = d.open;
    if(b){ b.classList.toggle("an", d.open); b.setAttribute("aria-expanded", String(d.open)); }
  }); });
  app.querySelectorAll("[data-runkachel]").forEach(function(b){ b.addEventListener("click", function(){   // immer nur eine Karte offen
    var k = b.getAttribute("data-runkachel"), d = app.querySelector('details[data-k="'+k+'"]'), auf = d && !d.open;
    ["eigen", "iv", "ans"].forEach(function(x){ var o = app.querySelector('details[data-k="'+x+'"]'); if(o) o.open = false; });
    if(d) d.open = auf;
  }); });
  var kh = app.querySelector("[data-koerper]"); if(kh) kh.addEventListener("click", function(){ openKoerperSheet(function(){ renderRun(); }); });
  if(app.querySelector("#run-iv-an")) bindToggle("run-iv-an", function(v){ var e = runIvEinst(); s.runIv = { an:v, lauf:e.lauf, geh:e.geh }; save(); renderRun(); });
  bindSteppers(app, function(){
    var l = app.querySelector("#run-iv-lauf"), g = app.querySelector("#run-iv-geh");
    if(l && g){ s.runIv = { an:true, lauf:clamp(parseInt(l.value) || 60, 10, 900), geh:clamp(parseInt(g.value) || 60, 10, 900) }; save(); }
  });
  app.querySelectorAll("[data-runstart]").forEach(function(b){ b.addEventListener("click", function(){
    if(!runGeplant || runGeplant.eigen || !!runGeplant.rad !== (runArt() === "rad")) runGeplant = runArt() === "rad" ? radZielAusTyp() : runZielAusTyp();
    runStart();
  }); });
  var zr = app.querySelector("#run-ziel");   // Strecke: beim Ziehen nur die Anzeige, beim Loslassen speichern und neu zeichnen (Pace-Wahl und Speichern-Knopf hängen am Ziel)
  if(zr){
    zr.addEventListener("input", function(){
      var el = app.querySelector("#run-ziel-wert"), vs = app.querySelector("#run-vorschau"), rad = runArt() === "rad", km = runZielVonRegler(zr.value, rad);
      if(el) el.textContent = runZielText(km, rad);
      runKachelWert("eigen", runZielText(km, rad));
      if(vs) vs.textContent = runVorschauText(km, runZielEinst().pace, rad);
    });
    zr.addEventListener("change", function(){
      var z = runZielEinst(); z.km = runZielVonRegler(zr.value, runArt() === "rad"); if(!z.km || runArt() === "rad") z.pace = 0; save();
      var y = window.scrollY; renderRun(); window.scrollTo(0, y);
    });
  }
  var ws = app.querySelector("[data-runwosave]");
  if(ws) ws.addEventListener("click", function(){ var w = runWoSpeichern(); if(w){ showToast(t("runWoGespeichert", { n:runWoName(w) })); var y = window.scrollY; renderRun(); window.scrollTo(0, y); } });
  app.querySelectorAll("[data-runwostart]").forEach(function(b){ b.addEventListener("click", function(){
    var w = runWoFind(b.getAttribute("data-runwostart")); if(!w) return;
    runGeplant = { name:runWoName(w), km:w.km, pace:w.pace || 0, rad:!!w.rad, t:Date.now() };
    s.runArt = w.rad ? "rad" : "lauf"; save();
    runStart();
  }); });
  app.querySelectorAll("[data-runwodel]").forEach(function(b){ b.addEventListener("click", function(){
    s.runWorkouts = runWorkouts().filter(function(w){ return w.id !== b.getAttribute("data-runwodel"); }); save();
    var y = window.scrollY; renderRun(); window.scrollTo(0, y);
  }); });
  var pr = app.querySelector("#run-pace");
  if(pr){
    pr.addEventListener("input", function(){
      var el = app.querySelector("#run-pace-wert"), vs = app.querySelector("#run-vorschau"), p = runPaceVonRegler(pr.value);
      if(el) el.textContent = runPaceText(p);
      if(vs) vs.textContent = runVorschauText(runZielEinst().km, p, false);
    });
    pr.addEventListener("change", function(){ runZielEinst().pace = runPaceVonRegler(pr.value); save(); var vs = app.querySelector("#run-vorschau"); if(vs) vs.textContent = runVorschauText(runZielEinst().km, runZielEinst().pace, false); });
  }
  var gw = app.querySelector("[data-rungeplantweg]");
  if(gw) gw.addEventListener("click", function(){ runGeplant = null; renderRun(); });
  var ev = app.querySelector("#run-every");
  if(ev){
    ev.addEventListener("input", function(){ var n = +ev.value, w = n ? t("runAlleKm", { n:n }) : t("runAus"); app.querySelector("#run-every-wert").textContent = w; runKachelWert("ans", w); });
    ev.addEventListener("change", function(){ runAnsageSetzen({ every:+ev.value }); var y = window.scrollY; renderRun(); window.scrollTo(0, y); });
  }
  var lg = app.querySelector("#run-laut");
  if(lg){
    lg.addEventListener("input", function(){ var w = app.querySelector("#run-laut-wert"); if(w) w.textContent = lg.value+" %"; });
    lg.addEventListener("change", function(){ state.db.settings.runLaut = +lg.value; save(); });
  }
  app.querySelectorAll("[data-runans]").forEach(function(b){
    b.addEventListener("click", function(){ var l = runAnsageEinst().inhalt, k = b.getAttribute("data-runans"), i = l.indexOf(k); if(i > -1) l.splice(i, 1); else l.push(k); runAnsageSetzen({ inhalt:RUN_ANSAGE_TEILE.filter(function(w){ return l.indexOf(w) > -1; }) }); var y = window.scrollY; renderRun(); window.scrollTo(0, y); });
  });
  var rt = app.querySelector("[data-runtest]");
  if(rt) rt.addEventListener("click", function(){   // Hörprobe: so klänge die Ansage bei 6:12 min/km
    var e = runAnsageEinst(), sp = [], k = Math.max(e.every, 1);
    for(var i = 1; i <= k; i++) sp.push(i*372000);
    var probe = runAnsageText(k, sp, e, ansLang() !== "en", runArt() === "rad", { hm:24, puls:148 });
    if(probe) runSag(probe); else try{ phaseBeep("dong"); }catch(err){}
  });
  var lv = app.querySelector("[data-runlivesave]");
  if(lv) lv.addEventListener("click", function(){
    var id = runLiveSichern();
    if(id) go("#rundetail/"+id); else renderRun();
  });
  var ld = app.querySelector("[data-runlivedel]");
  if(ld) ld.addEventListener("click", function(){ delete s.runLive; save(); renderRun(); });
}
function renderRunLive(){
  var r = run;
  app.innerHTML =
    runHintergrundHTML() + '<div class="bloc-quer" aria-hidden="true">BLOC</div>' +
    topbar(t(runIstGeh(r) ? "runArtGehen" : runIstRad(r) ? "bikeTitle" : "runTitle"), { back:"#home", right:(runAnsageEinst().every || (taktEinst().an && (r.ab ? r.ab.plan.some(function(q){ return q.p > 0; }) : taktZiel(r))) ? '<button type="button" class="iconbtn run-laut' + (r.stumm ? ' aus' : '') + '" data-runlaut aria-pressed="' + !!r.stumm + '" aria-label="' + esc(t(r.stumm ? "runStummAus" : "runStummAn")) + '">' + ICON_VOLUME + '</button>' : '') }) +
    '<div class="run-weiss rw-live">' +
    '<div class="run-gps" id="run-gps"></div>'+(r.ab ? abLiveHTML(true) : '')+(r.iv ? '<div class="run-iv" id="run-iv"></div>' : '')+(runZielZeile(r.ziel) ? '<div class="run-ziel">'+esc(runZielZeile(r.ziel))+'</div>' : '')+
    '<div class="sr-only" aria-live="off"><span id="run-zeit">0:00</span> <span id="run-km">0,00</span></div>'+
    (r.ab || r.iv ? '<div class="iv-ring" id="iv-ring"><svg viewBox="0 0 244 244" role="img" aria-label=""></svg>' : '')+
    '<button type="button" class="run-linse" id="run-linse" aria-label="'+esc(t("rlWechseln"))+'"></button>'+(r.ab || r.iv ? '</div>' : '')+
    '<div class="run-kreise" id="run-kreise"></div>'+
    (r.ab ? '<button type="button" class="iv-weiter" data-abweiter>'+esc(t("ivWeiter"))+' · 1 s</button>' : '')+
    '<div class="run-karte-wrap"><div id="run-karte" class="run-karte" data-n="-1"></div>'+runKarteKnopfHTML()+'</div>'+
    '<div class="run-knoepfe rund">'+
      '<div class="kn"><button type="button" class="run-rund run-dunkelbtn" data-rundark aria-label="'+esc(t("runDark"))+'">'+svgIcon(ICON_MOON)+'</button><span>'+esc(t("rkDunkel"))+'</span></div>'+
      '<div class="kn"><button type="button" class="run-rund haupt" data-runpause><span class="rr-ico" aria-hidden="true">'+svgIcon(r.pauseAb ? P_PLAY : RR_PAUSE)+'</span><span class="sr-only rr-text">'+esc(t(r.pauseAb ? "runResume" : "runPause"))+'</span></button><span class="rr-cap">'+esc(t(r.pauseAb ? "runResume" : "runPause")+" · 2 s")+'</span></div>'+
      '<div class="kn"><button type="button" class="run-rund ende run-ende" data-runend aria-label="'+esc(t("runEnd"))+'">'+svgIcon(RR_STOPP)+'</button><span>'+esc(t("rkEnde"))+'</span></div></div>'+
    '<div class="tm-hint run-haltehint">'+esc(t("runHaltenHint"))+'</div>'+
    '</div>' +
    '<div style="height:40px"></div>';
  var zur = app.querySelector("[data-back]");
  if(zur){ zur.removeAttribute("data-back"); zur.addEventListener("click", function(){
    openActionSheet(t("runLeaveQ"), [
      { ico:P_PLAY, label:t("runKeep"), fn:function(){} },
      { ico:P_CHECK, label:t("runSave"), fn:function(){ runBeenden(true); } },
      { ico:P_TRASH, label:t("runDiscard"), danger:true, fn:function(){ runBeenden(false); } }
    ]);
  }); }
  bindCommon();   // erst nach dem Entfernen von data-back, sonst würde „Zurück“ zusätzlich die Seite verlassen
  runHalten(app.querySelector("[data-runpause]"), runPause);
  app.querySelector("#run-linse").addEventListener("click", function(){ var f = runLinseFolge(run); runLinseSetzen(f[(f.indexOf(runLinseWahl(run)) + 1) % f.length]); });
  app.querySelector("#run-kreise").addEventListener("click", function(e){ var b = e.target.closest && e.target.closest("[data-rk]"); if(b) runLinseSetzen(b.getAttribute("data-rk")); });
  var kw = app.querySelector(".run-karte-wrap");   // Karte: Norden oben oder Fahrtrichtung oben (antippen wechselt, bleibt gespeichert)
  if(kw) kw.addEventListener("click", function(e){
    var kn = e.target.closest && e.target.closest("[data-karte-modus]"); if(!kn) return;
    var s2 = state.db.settings; s2.runKarte = s2.runKarte === "fahrt" ? "nord" : "fahrt"; save(); vibrate(10);
    var k = document.getElementById("run-karte"); if(k) k.setAttribute("data-n", "-1");
    kn.outerHTML = runKarteKnopfHTML();
    runAnzeige();
  });
  runHalten(app.querySelector("[data-rundark]"), runDunkel);
  var aw = app.querySelector("[data-abweiter]"); if(aw) runHalten(aw, function(){ abWeiter(r); }, RUN_HALTEN_ENDE);   // 1 s halten, wie Beenden: in der Tasche soll nichts überspringen
  var laut = app.querySelector("[data-runlaut]");
  if(laut) laut.addEventListener("click", function(){
    r.stumm = !r.stumm;
    if(r.stumm){ runStill(); taktAus(); }
    renderRunLive();
  });
  var stm = app.querySelector("[data-runstumm]");
  if(stm) runHalten(stm, function(){   // Ansagen für diesen Lauf aus/an (die Einstellung bleibt)
    r.stumm = !r.stumm;
    if(r.stumm){ runStill(); taktAus(); }
    renderRunLive();
  });
  runHalten(app.querySelector("[data-runend]"), runEndeFragen, RUN_HALTEN_ENDE);   // 1 s halten, dann fragt BLOC, ob gespeichert werden soll (Kevin 28.12.)
  runAnzeige();
}
/* ============ Lauf verstehen (Phase 2): ein Satz, eine Kurve, drei Werte ============
   Alles rechnet aus den gespeicherten Punkten [lat, lon, t, alt] und der Pulsreihe hr.serie, beide auf der Laufzeit ohne Pausen. Ältere Läufe haben das nicht:
   dann fehlt die Kurve, der Satz kommt (wenn möglich) aus den Kilometerzeiten. Quellen: quellen.html#lauf.
   Grenzwerte sind BLOC-Festlegungen (Faustregeln), nur RUN_LV.beginn folgt einer Studie (LV1). */
var RUN_LV = { raster:10, einlauf:600, minDauer:1800, ent:0.04, tempo:0.03, puls:0.02, beginn:1.025, pulsAnteil:0.8, hmKm:10, hmNetto:10, schneller:0.99, langsamer:1.05, cv:0.05 };
function runLvMw(a, i, j){ var s = 0, n = 0; for(var k = i; k < j; k++) if(a[k] != null){ s += a[k]; n++; } return n ? s/n : null; }
/* Verlauf im 10-s-Raster: T (s), D (m, auf die gespeicherte Strecke skaliert), V (m/s, über 30 s geglättet), A (m oder null), H (bpm oder null); null ohne Zeiten */
function runVerlauf(x){
  var p = x && x.pts || [], S = RUN_LV.raster, i;
  if(p.length < 10 || !(x.dist > 0) || !p.every(function(q){ return typeof q[2] === "number"; })) return null;
  var d = [0], tE = p[p.length-1][2];
  var ni = runNahtBei(x, p);
  for(i = 1; i < p.length; i++) d.push(d[i-1] + (i === ni ? 0 : runMeter(p[i-1], p[i])));
  if(tE - p[0][2] < 300 || !(d[d.length-1] > 0)) return null;
  var f = x.dist/d[d.length-1], k = 0, n = Math.floor(tE/S) + 1, T = [], A = [], H = [], Dr = [];
  function ort(s){   // Strecke zur Laufzeit s (geradlinig zwischen den Punkten)
    if(s <= p[0][2]) return 0;
    if(s >= tE) return x.dist;
    while(k > 0 && p[k][2] > s) k--;
    while(k < p.length - 2 && p[k+1][2] <= s) k++;
    var w = p[k+1][2] - p[k][2];
    return f*(d[k] + (w > 0 ? (d[k+1] - d[k])*(s - p[k][2])/w : 0));
  }
  var serie = {}; ((x.hr && x.hr.serie) || []).forEach(function(q){ serie[Math.round(q[0]/S)] = q[1]; });
  var V = [], grenze = runIstRad(x) ? RUN_MAX_RAD : RUN_MAX_MS;
  for(i = 0; i < n; i++){
    var s = i*S, a = Math.max(0, s - 15), b = Math.min(tE, s + 15), m = ort(s);
    T.push(s); Dr.push(m); V.push(b > a ? Math.min(grenze, (ort(b) - ort(a))/(b - a)) : null);
    ort(s); A.push(p[k][3] == null || p[k+1][3] == null ? (p[k][3] == null ? null : p[k][3]) : p[k][3] + (p[k+1][3] - p[k][3])*Math.max(0, Math.min(1, (s - p[k][2])/Math.max(1, p[k+1][2] - p[k][2]))));
    H.push(serie[i] != null ? serie[i] : null);
  }
  return { T:T, D:Dr, V:V, A:A, H:H };
}
/* Puls-Tempo-Entkopplung: { ab: Index im Verlauf, km } oder null. Nur Läufe ab 30 min mit Puls, ohne Intervalle und ohne große Höhenunterschiede; die ersten
   10 min zählen nicht (der Puls steigt beim Loslaufen immer). Verglichen wird Tempo/Puls der ersten gegen die zweite Hälfte; das Tempo muss dabei gleich geblieben
   und der Puls wirklich gestiegen sein. Beginn: ab hier liegt der 3-min-Wert bis zum Ende mindestens 2,5 % schlechter als im ersten Viertel. */
function runEntkopplung(x, vl){
  var L = RUN_LV;
  if(!runIstLauf(x) || runHatIv(x) || !x.hr || !x.hr.serie || x.dur < L.minDauer*1000 || x.hm == null || x.hm/(x.dist/1000) > L.hmKm) return null;
  var v = vl || runVerlauf(x);
  if(!v) return null;
  var n = v.T.length, a = Math.ceil(L.einlauf/L.raster), m = Math.round((a + n)/2), i, da = 0;
  if(n - a < 60) return null;
  for(i = a; i < n; i++) if(v.H[i] != null) da++;
  if(da < L.pulsAnteil*(n - a)) return null;
  function hoehe(j){ return runLvMw(v.A, Math.max(0, j - 3), Math.min(n, j + 4)); }
  var h0 = hoehe(a), h1 = hoehe(m), h2 = hoehe(n - 1);
  if(h0 == null || h1 == null || h2 == null || Math.abs(h1 - h0) > L.hmNetto || Math.abs(h2 - h1) > L.hmNetto) return null;
  var v1 = runLvMw(v.V, a, m), v2 = runLvMw(v.V, m, n), p1 = runLvMw(v.H, a, m), p2 = runLvMw(v.H, m, n);
  if(!v1 || !v2 || !p1 || !p2) return null;
  if((v1/p1)/(v2/p2) - 1 < L.ent || Math.abs(v2/v1 - 1) > L.tempo || p2/p1 - 1 < L.puls) return null;
  var q = v.V.map(function(w, j){ return w != null && v.H[j] ? w/v.H[j] : null; }), ref = runLvMw(q, a, a + Math.round((n - a)/4)), ab = -1;
  for(i = n - 1; i > a; i--){
    var w = runLvMw(q, Math.max(a, i - 9), Math.min(n, i + 10));
    if(w == null) continue;
    if(ref/w < L.beginn) break;
    ab = i;
  }
  if(ab < 0 || n - ab < 18) return null;   // mindestens 3 min bis zum Ende, sonst ist es kein Verlauf
  return { ab:ab, km:Math.max(1, Math.round(v.D[ab]/1000)) };
}
/* Der eine Satz über dem Lauf (feste Regeln, keine KI): { satz, text, quelle } oder null. Hälften wie in der Pacing-Kachel (ab 4 ganzen Kilometern) */
function runSatz(x, vl){
  if(runIstRad(x) && x.ab) return radSatz(x);   // Rad: nur Beschreibung
  if(runIstLauf(x) && x.ab) return abSatz(x);   // Intervalle: eigener Satz an derselben Stelle
  if(!runIstLauf(x) || x.iv) return null;
  var e = runEntkopplung(x, vl);
  if(e) return { art:"puls", ab:e.ab, satz:t("lvPuls", { n:e.km }), text:[t("lvPulsT1"), t("lvPulsT2")], quelle:true };
  var r = runPacingVon(x);
  if(!r) return null;
  var diff = Math.round(Math.abs(r.a - r.b)/1000);
  if(r.ratio < RUN_LV.schneller) return { art:"schneller", satz:t("lvSchneller"), text:[t("lvSchnellerT", { n:diff })] };
  if(r.ratio > RUN_LV.langsamer) return { art:"langsamer", satz:t("lvLangsamer"), text:[t("lvLangsamerT", { n:diff })] };
  if(r.cv <= RUN_LV.cv) return { art:"gleich", satz:t("lvGleich"), text:[t("lvGleichT")] };
  return null;   // wechselhaft: lieber nichts sagen
}
/* Eigene Pace gegen den Schnitt der 4 Wochen davor (Sekunden je km, positiv = schneller); null bei weniger als zwei Läufen */
function runPaceVergleich(x){
  var l = runAuswLaeufe().filter(function(o){ return o.id !== x.id && !runHatIv(o) && o.at < x.at && o.at >= x.at - 28*86400000; });
  if(l.length < 2 || !runIstLauf(x) || runHatIv(x)) return null;   // Geh-Läufe und Intervalle sind kein Maßstab für die Durchschnittspace
  var dur = 0, dist = 0; l.forEach(function(o){ dur += o.dur; dist += o.dist; });
  return Math.round(dur/dist - x.dur/x.dist);
}
/* Die drei großen Werte: [Zahl, Beschriftung, Satz mit der eigenen Zahl, Erklärung, Ziel von „Warum?“ bzw. „Quelle“] */
function runWerte(x){
  var rad = runIstRad(x), p = runTempo(x, x.dur/1000, x.dist), e = runTempoEinheit(x), km = runKm(x.dist), out = [], v = rad ? null : runPaceVergleich(x);
  out.push([p, t(rad ? "runSpeedAvg" : "runPaceAvg")+" "+e,
    v == null ? t("lvTempoIch", { p:p+" "+e, km:km }) : Math.abs(v) < 3 ? t("lvPaceGleich", { p:p }) : t(v > 0 ? "lvPaceUnter" : "lvPaceUeber", { p:p, n:Math.abs(v) }),
    t(rad ? "lvTempoT" : "lvPaceT"), rad ? "" : "quelle"]);
  if(x.hr) out.push([String(x.hr.avg), t("runHrAvg")+" (bpm)", t("lvPulsIch", { a:x.hr.avg, m:x.hr.max }), t("lvPulsWertT"), "faq"]);
  if(x.hm != null) out.push([String(x.hm), t("runElev")+" (m)", t("lvHmIch", { n:x.hm, km:km }), t("lvHmT"), "", "hm"]);
  return out;
}
var RUN_QUELLE_LINK = "quellen.html#lauf";
/* Höhenprofil (Antippen der Höhenmeter): Höhe über der Strecke aus den Routenpunkten [lat, lon, t, alt]; über eine Lücke (Handy und Uhr) wird nichts gezählt */
function runHoehenHTML(x){
  var p = x.pts || [], ni = runNahtBei(x, p), d = 0, l = [], i;
  for(i = 0; i < p.length; i++){ if(i && i !== ni) d += runMeter(p[i-1], p[i]); if(p[i][3] != null && isFinite(p[i][3])) l.push([d, p[i][3]]); }
  if(l.length < 5 || !(d > 0)) return '<p class="hp-leer">'+esc(t("hpLeer"))+'</p>';
  var f = x.dist > 0 ? x.dist/d : 1, W = 320, H = 130, oben = 14, unten = 22;
  var lo = Math.min.apply(null, l.map(function(q){ return q[1]; })), hi = Math.max.apply(null, l.map(function(q){ return q[1]; })), sp = Math.max(20, hi - lo), mi = (hi + lo)/2;
  function px(m){ return (m/d*W).toFixed(1); }
  function py(a){ return (oben + (1 - ((a - mi)/sp + .5))*(H - oben - unten)).toFixed(1); }
  var linie = l.map(function(q, k){ return (k ? "L" : "M")+px(q[0])+" "+py(q[1]); }).join("");
  return '<div class="hp" role="img" aria-label="'+esc(t("hpTitel")+": "+Math.round(lo)+"–"+Math.round(hi)+" m")+'"><div class="hp-kopf"><b>'+esc(t("hpTitel"))+'</b><span>'+Math.round(lo)+'–'+Math.round(hi)+' m</span></div>'+
    '<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><path class="hp-flaeche" d="'+linie+'L'+px(l[l.length-1][0])+' '+(H - unten)+'L'+px(l[0][0])+' '+(H - unten)+'Z"/><path class="hp-linie" d="'+linie+'"/>'+
    '<line class="hp-achse" x1="0" x2="'+W+'" y1="'+(H - unten)+'" y2="'+(H - unten)+'"/></svg>'+
    '<div class="hp-fuss"><span>0 km</span><span>'+esc(runKm(d*f))+' km</span></div></div>';
}
/* Kurve: Tempo als Linie (oben = schneller), Höhe als leise Fläche, der Abschnitt ab der Entkopplung im Akzent. Ohne Zeiten leer */
function runKurveHTML(x, v, ab){
  if(!v) return "";
  var W = 320, HH = 120, n = v.T.length, dE = v.D[n-1], rad = runIstRad(x);
  function px(k){ return v.D[k]/dE*W; }
  var y = v.V.map(function(w){ return w > 0.3 ? (rad ? -w*3.6 : 1000/w) : null; });   // Rad: km/h, sonst s/km; kleiner = schneller
  var ok = y.filter(function(w){ return w != null; }).sort(function(a, b){ return a - b; });
  if(ok.length < 20) return "";
  var mi = ok[Math.floor(ok.length*.03)], ma = ok[Math.ceil(ok.length*.97) - 1], mid = (mi + ma)/2, sp = Math.max(rad ? 10 : 90, (ma - mi)*1.4);
  function py(k){ return 12 + Math.max(0, Math.min(1, ((y[k] == null ? ma : y[k]) - mid)/sp + .5))*60; }
  function pfad(a, b, f){ for(var s = "", k = a; k <= b; k++) s += (k > a ? "L" : "M")+px(k).toFixed(1)+" "+f(k).toFixed(1); return s; }
  var hoch = v.A.filter(function(w){ return w != null; }), flaeche = "";
  if(hoch.length > n*.8){
    var lo = Math.min.apply(null, hoch), hi = Math.max.apply(null, hoch), letzte = hoch[0], AA = v.A.map(function(w){ if(w != null) letzte = w; return letzte; });
    flaeche = '<path class="lv-hoehe" d="'+pfad(0, n - 1, function(k){ return HH - 8 - (AA[k] - lo)/Math.max(25, hi - lo)*42; })+'L'+W+' '+HH+'L0 '+HH+'Z"/>';
  }
  var o = ab > 0 ? ab : n - 1;
  /* Pulszone als Farbe der Tempo-Linie (keine zweite Linie): locker unter 70 %, mittel 70–80 %, hart ab 80 % des Maximalpulses (Zonen 1–2, 3, 4–5 aus RUN_ZONEN).
     Nur wenn mindestens die Hälfte des Verlaufs Puls hat; eine Lücke übernimmt bis 60 s die letzte Zone, danach grau. Ohne Puls bleibt die Linie wie bisher.
     Die Grundlinien (.lv-linie) bleiben im SVG, weil runKurveBinden ihre Punkte für den Zeiger liest; mit Zonen sind sie unsichtbar. */
  var hf = runHrMax(), zonen = "", legende = "";
  if(hf && v.H.filter(function(h){ return h != null; }).length >= n*.5){
    var zk = [], letzte = -1, alt = 99;
    for(var k = 0; k < n; k++){
      if(v.H[k] != null){ var q = v.H[k]/hf; letzte = q < .7 ? 1 : q < .8 ? 2 : 3; alt = 0; } else alt++;
      zk.push(alt <= 6 ? letzte : 0);
    }
    for(var a0 = 0, k2 = 1; k2 <= n; k2++){
      if(k2 === n || zk[k2] !== zk[a0]){ zonen += '<path class="lv-zone z'+Math.max(0, zk[a0])+'" d="'+pfad(a0, Math.min(k2, n - 1), py)+'"/>'; a0 = k2; }
    }
    if(ab > 0) zonen += '<line class="lv-ab-marke" x1="'+px(o).toFixed(1)+'" x2="'+px(o).toFixed(1)+'" y1="6" y2="'+(HH - 4)+'"/>';
    legende = '<div class="lv-legende"><span class="z1">'+esc(t("lvZoneLeicht"))+'</span><span class="z2">'+esc(t("lvZoneMittel"))+'</span><span class="z3">'+esc(t("lvZoneHart"))+'</span><small>'+esc(t("lvZoneNach"))+'</small></div>';
  }
  return '<div class="card lv-kurve'+(zonen ? ' mit-zonen' : '')+'"><div class="lv-lese" aria-live="off">'+esc(t("lvZiehen"))+'</div><svg viewBox="0 0 '+W+' '+HH+'" tabindex="0" role="slider" aria-label="'+esc(t("lvKurve"))+'" aria-valuemin="0" aria-valuemax="'+(n - 1)+'" aria-valuenow="0" aria-valuetext="'+esc(t("lvZiehen"))+'">'+flaeche+
    '<path class="lv-linie" d="'+pfad(0, o, py)+'"/>'+(ab > 0 ? '<path class="lv-linie ab" d="'+pfad(o, n - 1, py)+'"/>' : '')+zonen+
    '<g class="lv-zeiger" style="display:none"><line y1="4" y2="'+HH+'"/><circle r="5"/></g></svg>'+
    '<div class="lv-fuss"><span>0 km</span><span>'+esc(runKm(x.dist))+' km</span></div>'+legende+'</div>';
}
function runKurveBinden(x, v){
  var sv = app.querySelector(".lv-kurve svg");
  if(!sv || !v) return;
  var n = v.T.length, dE = v.D[n-1], cur = 0, les = app.querySelector(".lv-lese"), z = sv.querySelector(".lv-zeiger"), linie = [].slice.call(sv.querySelectorAll(".lv-linie"));
  var ys = []; linie.forEach(function(l, i){ l.getAttribute("d").slice(1).split("L").forEach(function(s, k){ if(i && !k) return; ys.push(+s.split(" ")[1]); }); });
  function zeig(k){
    cur = Math.max(0, Math.min(n - 1, k));
    var px = v.D[cur]/dE*320, w = v.V[cur];
    z.style.display = "";
    z.firstChild.setAttribute("x1", px); z.firstChild.setAttribute("x2", px); z.lastChild.setAttribute("cx", px); z.lastChild.setAttribute("cy", ys[cur]);
    var teile = ["<b>km "+esc(runKm(v.D[cur]))+"</b>", esc(fmtUhr(v.T[cur]*1000))];
    if(w > 0.3) teile.push("<b>"+esc(runTempo(x, 1000/w, 1000))+"</b> "+runTempoEinheit(x));
    if(v.H[cur] != null) teile.push(v.H[cur]+" bpm");
    if(v.A[cur] != null) teile.push(Math.round(v.A[cur])+" m");
    les.innerHTML = teile.join(" · ");
    sv.setAttribute("aria-valuenow", cur); sv.setAttribute("aria-valuetext", les.textContent);
  }
  function zieh(e){ var b = sv.getBoundingClientRect(), q = (e.clientX - b.left)/b.width*dE, k = 0; while(k < n - 1 && v.D[k] < q) k++; zeig(k); }
  sv.addEventListener("pointerdown", function(e){ try{ sv.setPointerCapture(e.pointerId); }catch(err){} zieh(e); });
  sv.addEventListener("pointermove", function(e){ if(e.buttons) zieh(e); });
  sv.addEventListener("keydown", function(e){ var s = e.key === "ArrowRight" ? 3 : e.key === "ArrowLeft" ? -3 : 0; if(s){ e.preventDefault(); zeig(cur + s); } });
}
/* Oberer Teil des Lauf-Details: Karte mit Satz, Kurve, drei Werte. Wird neu gezeichnet, sobald der Puls nachkommt (runHrNeu) */
function runObenHTML(x, neu, hl){
  var v = runVerlauf(x), s = runSatz(x, v), kcal = runKcal(x.dist, x.dur/1000, runIstRad(x), x.hm) ? runKcalText(x.dist, x.dur/1000, runIstRad(x), x.hm) : "", w = runWerte(x);
  return '<div class="card run-fertig">'+(neu ? '<div class="rf-titel">'+esc(t(runIstRad(x) ? "radGeschafft" : "runGeschafft"))+'</div>' : '')+'<div class="rf-km">'+esc(runKm(x.dist))+' <small>km</small></div>'+
    '<div class="rf-zeile">'+esc(fmtUhr(x.dur))+SEP+esc(runTempo(x, x.dur/1000, x.dist))+' '+runTempoEinheit(x)+(kcal ? SEP+esc(kcal)+' '+esc(t("runKcalZus")) : '')+'</div>'+
    (s ? '<div class="lv-satz">'+esc(s.satz)+'</div><details class="lv-mehr"><summary>'+esc(t("lvWas"))+'</summary>'+s.text.map(function(p, i){
      return '<p>'+esc(p)+(s.quelle && i === s.text.length - 1 ? ' <a href="'+RUN_QUELLE_LINK+'" target="_blank" rel="noopener">'+esc(t("lvQuellen"))+'</a>' : '')+'</p>'; }).join("")+'</details>' : '')+
    (hl && hl.length ? '<ul class="rf-liste">'+hl.map(function(h){ return '<li>'+svgIcon(ICON_STAR)+'<span>'+esc(h)+'</span></li>'; }).join("")+'</ul>' : '')+
    (neu ? '<div class="rf-gespeichert">'+esc(t(runIstRad(x) ? "radGespeichert" : "runGespeichert"))+'</div>' : '')+'</div>'+
    runKurveHTML(x, v, s && s.art === "puls" ? s.ab : -1)+
    '<div class="run-raster lv-werte">'+w.map(function(z, i){ return '<div><button type="button" class="lv-i" data-lvwert="'+i+'" aria-expanded="false" aria-controls="lv-text"><b>'+esc(z[0])+'</b><small>'+esc(z[1])+'</small></button></div>'; }).join("")+'</div><div id="lv-text"></div>'+mhKarte(x)+(runIstRad(x) ? radAbKarte(x) : abKarte(x))+hfKarte(x);
}
function runObenBinden(x){
  hfBinden(x);
  var w = runWerte(x), box = app.querySelector("#lv-text"), kn = app.querySelectorAll("[data-lvwert]");
  runKurveBinden(x, runVerlauf(x));
  kn.forEach(function(b){ b.addEventListener("click", function(){
    var auf = b.getAttribute("aria-expanded") !== "true", z = w[+b.getAttribute("data-lvwert")];
    kn.forEach(function(c){ c.setAttribute("aria-expanded", "false"); });
    box.innerHTML = "";
    if(!auf) return;
    b.setAttribute("aria-expanded", "true");
    box.innerHTML = '<div class="card lv-text">'+(z[5] === "hm" ? runHoehenHTML(x) : '')+'<p>'+esc(z[2])+'</p><p>'+esc(z[3])+'</p>'+
      (z[4] === "faq" ? '<button type="button" class="lv-link" data-faqauf="puls-schwitzen">'+esc(t("lvWarum"))+'</button>' : z[4] === "quelle" ? '<a class="lv-link" href="'+RUN_QUELLE_LINK+'" target="_blank" rel="noopener">'+esc(t("lvQuelle"))+'</a>' : '')+'</div>';
  }); });
}
function renderRunDetail(id){
  runDunkelWeg();
  var x = runById(id);
  if(!x) return go(runArt() === "rad" ? "#bike" : "#run");
  var d = new Date(x.at), sp = x.splits || [], bk = runBesterKm(x);
  var neu = runNeu === x.id;
  runNeu = null;
  var hl = neu ? runHighlights(x) : [];
  if(!run && !runVor) runBereich(runIstRad(x));
  app.innerHTML =
    runHintergrundHTML() +
    topbar(runIstLauf(x) ? t("runDetail") : runArtText(x), { back:runSeite(x) }) +
    '<div id="run-oben" data-neu="'+(neu ? 1 : 0)+'">'+runObenHTML(x, neu, hl)+'</div>'+laeuferAngebotHTML(x, neu)+
    (koerperDaten() ? '<div class="run-kcal-hinweis">'+infoKopf(t("runKcalInfo"), t("runKcalHint"), "kalorienanzeige")+'</div>' : '<button type="button" class="kh-mehr" data-koerper>'+esc(t("statKcalLink"))+' &#8250;</button>')+
    '<div class="meta-zeile">'+esc(d.toLocaleDateString(currentLang() === "en" ? "en-GB" : "de-DE", { weekday:"long", day:"numeric", month:"long", year:"numeric" }))+
      (x.iv ? SEP+esc(t("runIvMeta", { l:fmtUhr(x.iv.lauf*1000), g:fmtUhr(x.iv.geh*1000) })) : '')+(x.pause - (x.naht ? x.naht.s*1000 : 0) >= 1000 ? SEP+esc(t("runPausenMeta", { z:fmtUhr(x.pause - (x.naht ? x.naht.s*1000 : 0)) })) : '')+(x.naht ? SEP+esc(t("runNaht", { z:fmtUhr(x.naht.s*1000) })) : '')+'</div>'+
    '<div class="card run-notiz"><input type="text" id="run-name" maxlength="40" value="'+esc(x.name || "")+'" placeholder="'+esc(t("runNamePh"))+'" aria-label="'+esc(t("runNamePh"))+'">'+
      '<textarea id="run-note" rows="2" maxlength="400" placeholder="'+esc(t("runNotePh"))+'" aria-label="'+esc(t("runNotePh"))+'">'+esc(x.note || "")+'</textarea></div>'+
    '<i id="run-hr-platz" hidden></i>'+runHrKarte(x)+
    '<div class="section-title rs-titel">'+esc(t("runRoute"))+infoIHTML("run-ohnekarte", t("runOhneKarte"), { einmal:true })+'</div>'+runStreckeNeu(x)+
    (sp.length ? '<div class="section-title">'+esc(t("runSplits"))+'</div><div class="card run-kms">'+runKmZeilen(x)+'</div>' : '')+
    '<button type="button" class="btn btn-secondary" data-rungpx style="margin-top:14px;">'+esc(t("runGpx"))+'</button>'+
    '<div style="height:40px"></div>';
  bindCommon();
  runObenBinden(x);
  laeuferBinden();
  runHrBinden(x);
  var nm = app.querySelector("#run-name"), nt = app.querySelector("#run-note");
  app.querySelectorAll("[data-koerper]").forEach(function(kb){ kb.addEventListener("click", function(){ openKoerperSheet(function(){ renderRunDetail(id); }); }); });
  nm.addEventListener("input", function(){ x.name = nm.value.trim(); if(!x.name) delete x.name; save(); });
  nt.addEventListener("input", function(){ x.note = nt.value.trim(); if(!x.note) delete x.note; save(); });
  app.querySelector("[data-rungpx]").addEventListener("click", function(){
    dateiAusgeben("bloc-lauf-"+kalTagKey(x.at)+".gpx", runGpxText(x), "application/gpx+xml").catch(function(e){ if(!nativAbbruch(e)) showToast(t("dateiFehler")); });
  });
}

/* Eigenes Workout als Karte (Air › Meine und Mobility & Stretch › Meine) */
function myWoCard(mw, exs, mains, dur){
  var ids = exs.map(function(e){ return e.id; }), gr = planGruppen(ids), ort = mw.ws ? "" : planOrt(ids); return '<div class="list-item entry tpl-item lib-card my-item" style="--cat:'+woFarbe(exs)+'" data-cover="my/'+mw.id+'" role="button" tabindex="0" data-q="'+esc(woSearchText(mw.name, exs))+'">'+
    '<button class="playbtn cat" data-cover="my/'+mw.id+'" '+(exs.length?'':'disabled style="opacity:.3"')+' title="'+t("startTemplate")+'" aria-label="'+t("startTemplate")+'">'+ICON_PLAY+'</button>'+(mw.ws ? '' : ortThumbHTML(ids))+
    '<div class="meta"><div class="name">'+esc(mw.name)+'</div>'+
    '<div class="sub">'+mainTagsHTML(mains)+t("exCount", { n:exs.length })+SEP+fmtDauerKurz(dur)+(ort ? SEP+esc(ort) : '')+'</div>'+(gr ? '<div class="sub pl-gruppen">'+esc(gr)+'</div>' : '')+
    '</div><div class="card-aside"><div class="card-acts">'+favBtn("my:"+mw.id)+'<button type="button" class="fav-btn my-edit" data-myedit="'+mw.id+'" title="'+t("edit")+'" aria-label="'+t("edit")+'">&#9998;</button>'+trashBtn("my", mw.id, mw.name)+'</div></div></div>';
}
/* Menü eines fertigen Workouts (⋯ und langes Drücken): unter „Meine“ speichern, ausblenden. ws: aus Mobility & Stretch */
function woMenue(lw, neu, ws, entfernen){
  var l = [
    { ico:ICON_COPY, label:t("adoptMine"), fn:function(){ adoptLibWorkout(lw, ws); } },
    { ico:ICON_EYE_OFF, label:t("hideShort"), fn:function(){ libHide("wo:"+lw.id); showToast(t("hiddenToast")); neu(); } }
  ];
  if(entfernen) l.push({ ico:P_TRASH, label:t("blocAusListe"), danger:true, fn:entfernen });   // unter BLOCs: von Hand aus der eigenen Liste nehmen
  openActionSheet(tplText(lw.name), l);
}

/* ============ Läufer-Auswertungen für Fortschritt ============
   Vier Kacheln (lauf_best, lauf_pacing, lauf_regel, lauf_trend), eingebunden in statModule (js/12-uebung-statistik.js). Alles aus den gespeicherten Läufen:
   dur, dist, at und splits (kumulative Zeit in ms je ganzem Kilometer). Pace nur aus Läufen ab 1 km (Radfahrten und Gänge zählen nicht, außer bei der Regelmäßigkeit). */
function runAuswLaeufe(){ return (state.db.settings.runs || []).filter(function(x){ return runIstLauf(x) && !x.ab && x.dist >= 1000 && x.dur > 0; }).sort(function(a, b){ return a.at - b.at; }); }
function runAuswLang(){ return currentLang() === "en" ? "en-GB" : "de-DE"; }
function runAuswDatum(ms){ return new Date(ms).toLocaleDateString(runAuswLang(), { day:"numeric", month:"short" }); }
/* Überschrift mit ⓘ: der lange Text klappt darunter auf (2026-11-29, Kevin: lange Texte hinter ein i) */
function infoKopf(titel, text, faq){   // faq: Beitrag im Wissensaustausch, der mehr dazu erklärt (Knopf unter dem Text)
  return '<details class="ik"><summary><b>'+esc(titel)+'</b><span class="ik-i" aria-hidden="true">ⓘ</span><span class="ik-sr">'+esc(t("infoAuf"))+'</span></summary><p>'+esc(text)+'</p>'+(faq ? faqLinkHTML(faq) : '')+'</details>';
}
function runAuswKarte(titel, inhalt, hinweis){
  return '<div class="card stat-karte" style="--c:'+bereichDaten("run")[3]+'">'+(hinweis ? infoKopf(titel, hinweis) : '<div class="sk-kopf"><b>'+esc(titel)+'</b></div>')+inhalt+'</div>';
}
function runAuswZeile(a, b, c){ return '<div><span>'+a+'</span><b>'+b+'</b><small>'+(c || "")+'</small></div>'; }
function runMittel(l){ return l.reduce(function(s, v){ return s + v; }, 0)/l.length; }
function runMedian(l){ var s = l.slice().sort(function(a, b){ return a - b; }), m = Math.floor(s.length/2); return s.length % 2 ? s[m] : (s[m-1] + s[m])/2; }
function runPaceSek(x){ return x.dur/1000/(x.dist/1000); }   // Sekunden je km

/* 1) Bestzeiten: bestes zusammenhängendes Stück aus n ganzen Kilometern (Fenster über die Zwischenzeiten, ohne Interpolation) */
function runBestFenster(r, n){
  var sp = r.splits || [];
  if(sp.length < n) return null;
  var P = [0].concat(sp), best = null, i;
  for(i = 0; i + n < P.length; i++){ var d = P[i+n] - P[i]; if(best === null || d < best) best = d; }
  return best;
}
function runAuswBest(){
  var l = runAuswLaeufe(), rows = [];
  [1, 3, 5, 10, 21].forEach(function(n){
    var b = null;
    l.forEach(function(x){ var d = runBestFenster(x, n); if(d !== null && (!b || d < b.d)) b = { d:d, at:x.at }; });
    if(b) rows.push(runAuswZeile(esc(t("runBestN", { n:n }))+(n > 1 ? ' <small>'+esc("Ø "+runPace(b.d/1000, n*1000)+" /km")+'</small>' : ''), esc(fmtUhrRund(b.d)), esc(runAuswDatum(b.at))));
  });
  if(!rows.length) return "";
  return runAuswKarte(t("runBestTitel"), '<div class="rekorde">'+rows.join("")+'</div>', t("runBestHint"));
}

/* 2) Pacing: erste gegen zweite Hälfte (mindestens 4 ganze Kilometer), Schwankung als Variationskoeffizient der Kilometerzeiten */
function runPacingVon(x){
  var sp = x.splits || [], d = [];
  sp.forEach(function(ms, i){ d.push(ms - (i ? sp[i-1] : 0)); });
  if(d.length < 4) return null;
  var h = Math.floor(d.length/2), a = runMittel(d.slice(0, h)), b = runMittel(d.slice(d.length - h)), m = runMittel(d);
  var sd = Math.sqrt(runMittel(d.map(function(v){ return (v - m)*(v - m); })));
  return { x:x, d:d, a:a, b:b, ratio:b/a, cv:sd/m };
}
function runAuswPacing(){
  var l = runAuswLaeufe().map(runPacingVon).filter(Boolean).slice(-6).reverse();   // neueste zuerst
  if(!l.length) return "";
  var z = l[0], neg = l.filter(function(r){ return r.ratio < 0.99; }).length;
  var urteil = z.ratio < 0.99 ? "runPacNeg" : z.ratio <= 1.05 ? "runPacOk" : z.ratio <= 1.10 ? "runPacEtwas" : "runPacDeutlich";
  var chips = [[fmtUhrRund(z.a), t("runPacStart")], [fmtUhrRund(z.b), t("runPacEnde")], [Math.round(z.cv*100)+" %", t("runPacGleich")]];
  var html = '<div class="sk-unter" style="margin-top:0">'+esc(runAuswDatum(z.x.at)+" · "+runKm(z.x.dist)+" km")+'</div>'+
    statBalken(z.d.map(function(ms){ return ms/1000; }), z.d.map(function(v, i){ return String(i + 1); }), statPz, bereichDaten("run")[3])+
    '<div class="chips-stat">'+chips.map(function(c){ return '<span><b>'+esc(c[0])+'</b><small>'+esc(c[1])+'</small></span>'; }).join("")+'</div>'+
    '<div class="sk-unter">'+esc(t(urteil))+'</div>';
  if(l.length > 1){
    html += '<div class="sk-unter titel">'+esc(t("runPacFruehere"))+'</div><div class="rekorde">'+l.slice(1).map(function(r){
      return runAuswZeile(esc(runKm(r.x.dist)+" km"), esc(fmtUhrRund(r.a)+" → "+fmtUhrRund(r.b)), esc(runAuswDatum(r.x.at)));
    }).join("")+'</div><div class="sk-unter">'+esc(t("runPacSumme", { n:neg, m:l.length }))+'</div>';
  }
  return runAuswKarte(t("runPacTitel"), html, t("runPacHint"));
}

/* 3) Regelmäßigkeit: Wochen (ab Montag) mit mindestens 2 Läufen/Fahrten oder 75 Minuten, in Folge; dazu die Minuten dieser Woche gegen die WHO-Empfehlung (150) */
function runMontag(ms){ var d = new Date(ms); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
function runWocheVor(ms, k){ var d = new Date(ms); d.setDate(d.getDate() + 7*k); return d.getTime(); }
function runAuswRegel(){
  var runs = state.db.settings.runs || [];
  if(!runs.length) return "";
  var wo = {};
  runs.forEach(function(x){ var k = runMontag(x.at); if(!wo[k]) wo[k] = { n:0, min:0 }; wo[k].n++; wo[k].min += (x.dur || 0)/60000; });
  function zaehlt(k){ var w = wo[k]; return !!w && (w.n >= 2 || w.min >= 75); }
  var jetzt = runMontag(Date.now()), erste = Math.min.apply(null, Object.keys(wo).map(Number)), serie = 0, best = 0, lauf = 0, k;
  for(k = erste; k <= jetzt; k = runWocheVor(k, 1)){ lauf = zaehlt(k) ? lauf + 1 : (k === jetzt ? lauf : 0); if(lauf > best) best = lauf; }   // die laufende Woche bricht die Serie nicht ab
  k = zaehlt(jetzt) ? jetzt : runWocheVor(jetzt, -1);
  while(zaehlt(k)){ serie++; k = runWocheVor(k, -1); }
  var diese = wo[jetzt] || { n:0, min:0 }, min = Math.round(diese.min), p = Math.min(100, Math.round(100*min/150));
  var vals = [], labels = [], i;
  for(i = 11; i >= 0; i--){ var m = runWocheVor(jetzt, -i), d = new Date(m); vals.push(Math.round((wo[m] || { min:0 }).min)); labels.push(d.getDate()+"."+(d.getMonth()+1)+"."); }
  var chips = [[String(serie), t("runRegWochen")], [String(Math.max(best, serie)), t("runRegRekord")], [String(diese.n), t("runRegDiese")]];
  var html = '<div class="chips-stat">'+chips.map(function(c){ return '<span><b>'+esc(c[0])+'</b><small>'+esc(c[1])+'</small></span>'; }).join("")+'</div>'+
    '<div class="who-zeile'+(min >= 150 ? ' ok' : '')+'"><span>'+esc(t("runRegWHO"))+'</span><b>'+min+' / 150 min'+(min >= 150 ? ' ✓' : '')+'</b><i class="who-bar"><u style="width:'+p+'%"></u></i></div>'+
    '<div class="sk-unter titel">'+esc(t("runRegMinuten"))+'</div>'+statBalken(vals, labels, String, bereichDaten("run")[3]);
  return runAuswKarte(t("runRegTitel"), html, t("runRegHint"));
}

/* 4) Pace nach Streckenlänge (Median der letzten 5 je Klasse, Pfeil gegen die 5 davor) und Rennzeit-Richtwert nach Riegel: T2 = T1 × (D2/D1)^1,06 */
var RUN_KLASSEN = [[1, 3], [3, 7], [7, 15], [15, 1000]];
function runAuswTrend(){
  var l = runAuswLaeufe();
  if(!l.length) return "";
  var rows = [];
  RUN_KLASSEN.forEach(function(kl){
    var m = l.filter(function(x){ return x.dist >= kl[0]*1000 && x.dist < kl[1]*1000; });
    if(!m.length) return;
    var p = m.map(runPaceSek), neu = runMedian(p.slice(-5)), davor = p.slice(-10, -5), pfeil = "";
    if(davor.length >= 2){ var diff = runMedian(davor) - neu; pfeil = diff > 5 ? "↑ "+statPz(diff) : diff < -5 ? "↓ "+statPz(-diff) : "→"; }
    var name = kl[1] >= 1000 ? t("runTrAb", { a:kl[0] }) : t("runTrKlasse", { a:kl[0], b:kl[1] });
    rows.push(runAuswZeile(esc(name)+' <small>'+esc(t(m.length === 1 ? "runTrLauf1" : "runTrLaeufe", { n:m.length }))+'</small>', esc(statPz(neu)+" /km"), esc(pfeil)));
  });
  var html = '<div class="rekorde">'+rows.join("")+'</div>';
  var basis = l.filter(function(x){ return x.at >= Date.now() - 90*86400000 && x.dist >= 3000; }), prog = [];
  [[5000, t("runTrP5")], [10000, t("runTrP10")], [21097.5, t("runHalbmarathon")]].forEach(function(z){
    var b = null;
    // Geh-Lauf-Einheiten (x.iv) zählen nicht: ihr Durchschnittstempo ist kein Renntempo
    basis.forEach(function(x){ if(x.dist < z[0]/4 || runHatIv(x)) return; var T = x.dur/1000*Math.pow(z[0]/x.dist, 1.06); if(b === null || T < b) b = T; });
    if(b !== null) prog.push(runAuswZeile(esc(z[1]), esc(fmtUhr(b*1000)), ""));
  });
  if(prog.length) html += '<div class="sk-unter titel">'+esc(t("runTrProg"))+'</div><div class="rekorde">'+prog.join("")+'</div><div class="sk-unter">'+esc(t("runTrProgHint"))+'</div>';
  return runAuswKarte(t("runTrTitel"), html, t("runTrHint"));
}

/* ============ Puls aus Health Connect (Uhr) ============
   Die Uhr (Pixel Watch, Galaxy Watch, Garmin …) zeichnet über ihre eigene App auf und schreibt den Puls in Health Connect.
   BLOC liest dort nach dem Lauf nur die Herzfrequenz für genau diese Zeit (BlocPulsPlugin, nur in der Android-App) und speichert je Lauf:
   hr:{ avg, max, pts:[Ø bpm je Kilometer, zuletzt der angefangene Rest], h:{ a:niedrigster bpm, s:[Sekunden je bpm ab a] },
        serie:[[t (s ohne Pausen), bpm] …] alle 10 s (seit 2026-11-28; ältere Läufe haben keine serie) }.
   Aus h werden die Zonen immer mit dem aktuellen Alter berechnet (runHrZonen), so passt es auch, wenn das Alter später eingetragen wird.
   Solange die Uhr noch nicht übertragen hat, trägt der Lauf hrOffen:{ bis (ms), p:[[Pause von, bis] …] }; BLOC versucht es bis 2 Tage nach dem Lauf erneut.
   Einstellung settings.pulsHC = 1, sobald die Erlaubnis da ist. Alles bleibt auf dem Gerät. */
var runHrLaeuft = {}, runHrVersuch = {};
function runPauseZu(r){ if(r && r.pauseAb) (r.pausenL || (r.pausenL = [])).push([r.pauseAb, r.uhrJetzt || Date.now()]); }
function runHrMax(){ return runHrEigen() || runHrFormel(); }   // eigener Wert zuerst (js/16c-laufart.js), sonst die Altersformel
/* Test 20, H: höchster Puls, der mindestens 10 s gehalten wurde – ein einzelner Ausreißer der Uhr zählt nicht. Mindestens zwei Werte hintereinander; jeder gilt bis zum nächsten, höchstens 30 s. */
var RUN_HR_HALTEN = 10;
function runHrGehalten(l){
  var best = 0, i, k;
  for(i = 0; i < l.length; i++){
    var tief = Math.round(l[i][1]), sek = 0;
    for(k = i; k < l.length && tief > best; k++){
      var g = Math.min((k + 1 < l.length ? l[k+1][0] : l[k][0] + 5000) - l[k][0], 30000)/1000;
      tief = Math.min(tief, Math.round(l[k][1])); sek += Math.max(0, g);
      if(k > i && sek >= RUN_HR_HALTEN){ best = Math.max(best, tief); break; }
    }
  }
  return best || Math.max.apply(null, l.map(function(w){ return Math.round(w[1]); }));
}
function runHrRechnen(x, werte){
  var o = x.hrOffen || {}, p = o.p || [], start = x.at, ende = o.bis || (x.at + x.dur + (x.pause || 0));
  function inPause(ms){ for(var i = 0; i < p.length; i++) if(ms >= p[i][0] && ms < p[i][1]) return true; return false; }
  function aktiv(ms){ var a = ms - start; p.forEach(function(q){ if(q[1] <= ms) a -= q[1] - q[0]; }); return a; }
  var l = (werte || []).filter(function(w){ return w && w[0] >= start && w[0] <= ende && w[1] >= 25 && w[1] <= 250 && !inPause(w[0]); });
  if(l.length < 5) return null;
  var sum = 0, gew = 0, max = 0, hoch = 0, min = 999, sek = {}, sp = x.splits || [], km = [];
  l.forEach(function(w, i){
    var g = Math.min((i + 1 < l.length ? l[i+1][0] : w[0] + 5000) - w[0], 30000)/1000;   // jeder Wert gilt bis zum nächsten, höchstens 30 s (Lücken zählen nicht)
    var b = Math.round(w[1]);
    hoch = Math.max(hoch, b); min = Math.min(min, b);
    if(g <= 0) return;
    sum += b*g; gew += g; sek[b] = (sek[b] || 0) + g;
    var a = aktiv(w[0]), k = 0; while(k < sp.length && sp[k] < a) k++;
    if(!km[k]) km[k] = [0, 0]; km[k][0] += b*g; km[k][1] += g;
  });
  if(gew < 30) return null;
  max = runHrGehalten(l);
  var hr = { avg:Math.round(sum/gew), max:max, pts:[], h:{ a:min, s:[] }, serie:runHrSerie(l, aktiv) };
  for(var k = 0; k < km.length; k++) hr.pts.push(km[k] && km[k][1] ? Math.round(km[k][0]/km[k][1]) : null);
  for(var b = min; b <= Math.max(max, hoch); b++) hr.h.s.push(Math.round(sek[b] || 0));
  return hr;
}
/* Puls als Zeitreihe, auf 10 s verdichtet: [[t, bpm] …], t = Beginn des 10-s-Abschnitts in Sekunden Laufzeit ohne Pausen (wie bei den Routenpunkten).
   Jeder Wert zählt in seinem Abschnitt gleich (Uhren melden unterschiedlich oft); Abschnitte ohne Wert fehlen einfach. */
var RUN_HR_RASTER = 10;
function runHrSerie(l, aktiv){
  var fach = {}, reihe = [];
  l.forEach(function(w){
    var a = aktiv(w[0]);
    if(a < 0) return;
    var k = Math.floor(a/1000/RUN_HR_RASTER);
    if(!fach[k]){ fach[k] = [0, 0]; reihe.push(k); }
    fach[k][0] += w[1]; fach[k][1]++;
  });
  return reihe.sort(function(a, b){ return a - b; }).map(function(k){ return [k*RUN_HR_RASTER, Math.round(fach[k][0]/fach[k][1])]; });
}
/* Sekunden in Zone 1 bis 5 (oder null ohne Alter); Einträge mit fertigem z werden übernommen */
function runHrZonen(hr){
  if(!hr) return null;
  var hfmax = runHrMax();
  if(hr.h && hfmax){
    var z = [0, 0, 0, 0, 0];
    hr.h.s.forEach(function(s, i){ var pz = 100*(hr.h.a + i)/hfmax; z[pz < 60 ? 0 : pz < 70 ? 1 : pz < 80 ? 2 : pz < 90 ? 3 : 4] += s; });
    return z;
  }
  return Array.isArray(hr.z) ? hr.z : null;
}
function runPulsHolen(x, laut){
  var bp = nativPlugin("BlocPuls");
  if(!bp || !x || !x.hrOffen || runHrLaeuft[x.id]) return;
  runHrLaeuft[x.id] = 1; runHrVersuch[x.id] = Date.now();
  bp.lesen({ von:x.at, bis:x.hrOffen.bis }).then(function(r){
    var hr = runHrRechnen(x, r && r.werte);
    if(hr){ x.hr = hr; delete x.hrOffen; save(); if(laut) showToast(t("runHrDa")); }
    else if(Date.now() - x.hrOffen.bis > 2*86400000){ delete x.hrOffen; x.hrLeer = 1; save(); }
    else if(laut) showToast(t("runHrNochNicht"));
  }).catch(function(e){
    if(String(e && (e.message || e)).indexOf("keineErlaubnis") > -1){ delete state.db.settings.pulsHC; delete x.hrOffen; save(); if(laut) showToast(t("runHrNichtErlaubt")); }
    else if(laut) showToast(t("runHrFehler"));
  }).then(function(){ delete runHrLaeuft[x.id]; runHrNeu(x); });
}
/* Offene Läufe nachholen (App geöffnet oder wieder sichtbar), höchstens einmal je Minute je Lauf */
function runHrNachholen(){
  if(!IST_NATIV || !state.db.settings.pulsHC) return;
  (state.db.settings.runs || []).forEach(function(x){ if(x && x.hrOffen && Date.now() - (runHrVersuch[x.id] || 0) > 60000) runPulsHolen(x, false); });
}
document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "visible") runHrNachholen(); });
setTimeout(runHrNachholen, 3000);
function runHrVerbinden(x){
  var bp = nativPlugin("BlocPuls");
  if(!bp) return;
  bp.status().then(function(st){
    if(st.status === "installieren"){ showToast(t("runHrInstall")); return bp.installieren(); }
    if(st.status !== "ok"){ showToast(t("runHrNichtGeraet")); return; }
    return (st.erlaubt ? Promise.resolve({ erlaubt:true }) : bp.erlauben()).then(function(e){
      if(!e || !e.erlaubt){ showToast(t("runHrNichtErlaubt")); return; }
      state.db.settings.pulsHC = 1;
      if(x && !x.hr) x.hrOffen = x.hrOffen || { bis:x.at + x.dur + (x.pause || 0), p:[] };   // schon gespeicherter Lauf: seine Pausen kennt BLOC hier nicht
      if(x) delete x.hrLeer;
      save(); runHrNeu(x);
      if(x) runPulsHolen(x, true);
    });
  }).catch(function(){ showToast(t("runHrFehler")); });
}
/* Karte „Puls“ im Lauf-Detail */
function runHrKarte(x){
  var s = state.db.settings, inhalt = "";
  if(x.hr){
    var hr = x.hr, zs = runHrZonen(hr), summe = zs ? zs.reduce(function(a, b){ return a + b; }, 0) : 0, hfmax = runHrMax();
    inhalt = '<div class="run-raster"><div><b>'+hr.avg+'</b><small>'+esc(t("runHrAvg"))+' (bpm)</small></div><div><b>'+hr.max+'</b><small>'+esc(t("runHrMaxL"))+' (bpm)</small></div></div>';
    if(summe > 0) inhalt += '<div class="sk-unter titel">'+esc(t("runHrZonen"))+'</div>'+RUN_ZONEN.map(function(z, i){
      var pr = Math.round(100*zs[i]/summe);
      return '<div class="who-zeile"><span>'+esc("Z"+(i + 1)+" "+t(z[2])+" · "+Math.round(hfmax*z[0]/100)+"–"+Math.round(hfmax*z[1]/100))+'</span><b>'+esc(fmtUhr(zs[i]*1000))+'</b><i class="who-bar"><u style="width:'+pr+'%"></u></i></div>';
    }).join("")+'<div class="sk-unter">'+esc(runHrQuelle())+'</div>';
    else inhalt += '<div class="sk-unter">'+esc(t("runHrOhneAlter"))+'</div>';
    var pts = (hr.pts || []).filter(function(v){ return v; });
    if(pts.length > 1) inhalt += '<div class="sk-unter titel">'+esc(t("runHrKm"))+'</div><div class="rekorde">'+hr.pts.map(function(v, i){
      return v ? runAuswZeile(esc(i < (x.splits || []).length ? "km "+(i + 1) : t("runHrRest")), esc(v+" bpm"), "") : "";
    }).join("")+'</div>';
  } else if(!IST_NATIV) return "";
  else if(x.hrOffen) inhalt = '<div class="sk-unter" style="margin-top:0">'+esc(t("runHrWarte"))+'</div><button type="button" class="btn btn-secondary" data-hrjetzt>'+esc(t(runHrLaeuft[x.id] ? "runHrHole" : "runHrJetzt"))+'</button>';
  else if(x.hrLeer) inhalt = '<div class="sk-unter" style="margin-top:0">'+esc(t("runHrKeine"))+'</div>';
  else if(!s.pulsHC && Date.now() - x.at < 30*86400000) inhalt = '<div class="sk-unter" style="margin-top:0">'+esc(t("runHrVerbHint"))+'</div><button type="button" class="btn btn-secondary" data-hrverb>'+esc(t("runHrVerbinden"))+'</button>';
  else return "";
  return '<div id="run-hr"><div class="section-title">'+esc(t("runHrTitel"))+'</div><div class="card run-hr">'+inhalt+'</div></div>';
}
function runHrKnoepfe(x){
  var j = app.querySelector("[data-hrjetzt]"); if(j) j.addEventListener("click", function(){ runPulsHolen(x, true); runHrNeu(x); });
  var v = app.querySelector("[data-hrverb]"); if(v) v.addEventListener("click", function(){ runHrVerbinden(x); });
}
function runHrBinden(x){
  runHrKnoepfe(x);
  if(x.hrOffen && Date.now() - (runHrVersuch[x.id] || 0) > 60000) runPulsHolen(x, false);
}
/* Puls-Karte und den oberen Teil (Satz, Kurve, Werte) neu zeichnen; Name und Notiz bleiben stehen */
function runHrNeu(x){
  if(!x || location.hash !== "#rundetail/"+x.id) return;
  var alt = app.querySelector("#run-hr"), box = document.createElement("div");
  box.innerHTML = runHrKarte(x);
  if(alt){ if(box.firstChild) alt.replaceWith(box.firstChild); else alt.remove(); }
  else if(box.firstChild){ var platz = app.querySelector("#run-hr-platz"); if(platz) platz.after(box.firstChild); }
  runHrKnoepfe(x);
  var ob = app.querySelector("#run-oben");
  if(ob && x.hr && !ob.getAttribute("data-puls")){ ob.setAttribute("data-puls", "1"); var nn = ob.getAttribute("data-neu") === "1"; ob.innerHTML = runObenHTML(x, nn, nn ? runHighlights(x) : []); runObenBinden(x); }
}

/* 5) Pulszonen (Vorbereitung für Uhr oder Pulsgurt): Zonen aus dem geschätzten Maximalpuls (208 − 0,7 × Alter, Tanaka 2001), Orientierung mit etwa ±10 Schlägen Streuung.
   Sobald Läufe ein Feld hr tragen – { avg, max, z:[Sekunden in Zone 1 bis 5] } –, zeigt die Kachel die Zeit je Zone der letzten 4 Wochen; bis dahin die Zonen mit Schlägen pro Minute.
   hr schreibt runPulsHolen (Health Connect, oben); die Zonen kommen aus runHrZonen. */
var RUN_ZONEN = [[50, 60, "runPuZ1"], [60, 70, "runPuZ2"], [70, 80, "runPuZ3"], [80, 90, "runPuZ4"], [90, 100, "runPuZ5"]];
function runAuswPuls(){
  if(!runHrMax()) return runAuswKarte(t("runPuTitel"), '<div class="sk-unter" style="margin-top:0">'+esc(t("runPuLeer"))+'</div><button type="button" class="kh-mehr" data-koerper>'+esc(t("runPuAlter"))+' &#8250;</button>', t("runPuHint"));
  var hfmax = Math.round(runHrMax()), von = Date.now() - 28*86400000, sek = [0, 0, 0, 0, 0];
  (state.db.settings.runs || []).forEach(function(x){ var z = x && !runIstRad(x) && x.at >= von ? runHrZonen(x.hr) : null; if(z) z.forEach(function(s, i){ if(i < 5) sek[i] += +s || 0; }); });
  var summe = sek.reduce(function(a, b){ return a + b; }, 0), html = '<div class="sk-unter" style="margin-top:0">'+esc(runHrEigen() ? runHrQuelle() : t("runPuMax", { n:hfmax }))+'</div>';
  function bpm(z){ return Math.round(hfmax*z[0]/100)+"–"+Math.round(hfmax*z[1]/100); }
  if(summe > 0){
    html += '<div class="sk-unter titel">'+esc(t("runPuDaten"))+'</div>'+RUN_ZONEN.map(function(z, i){
      var p = Math.round(100*sek[i]/summe);
      return '<div class="who-zeile"><span>'+esc("Z"+(i + 1)+" "+t(z[2])+" · "+bpm(z))+'</span><b>'+p+' %</b><i class="who-bar"><u style="width:'+p+'%"></u></i></div>';
    }).join("");
  } else {
    html += '<div class="rekorde">'+RUN_ZONEN.map(function(z, i){ return runAuswZeile(esc("Z"+(i + 1)+" "+t(z[2])), esc(bpm(z)+" bpm"), esc(z[0]+"–"+z[1]+" %")); }).join("")+'</div>'+
      '<div class="sk-unter">'+esc(t("runPuLeer"))+'</div>';
  }
  return runAuswKarte(t("runPuTitel"), html, t("runPuHint"));
}

/* Einmal beim Start: früher als Lauf gespeicherte Gänge bekommen Art und Namen. Erkannt am Namen („Zügiges Gehen · 30 Min“) oder, weil der Name verloren ging
   („Dauerlauf“), am einzigen Run-Termin dieses Tages, der ein Gang war - nur bei Geh-Tempo (langsamer als 8 min/km). */
function runGehenNachtragen(){
  var n = 0, s = state.db.settings, standard = ["Dauerlauf", "Steady run"];
  (s.runs || []).forEach(function(x){
    if(!x || x.art) return;
    var nm = x.name || "";
    if(/^(Zügiges Gehen|Brisk walk) · /.test(nm)){ x.art = "gehen"; n++; return; }
    if(standard.indexOf(nm) < 0 || !(x.dist > 0) || x.dur/x.dist < 480) return;
    var l = kalAn(kalTagKey(x.at)).filter(function(e){ return e.art === "run"; });
    if(l.length !== 1 || !kalIstGehen(l[0])) return;
    x.art = "gehen"; x.name = l[0].name || nm; n++;
  });
  if(n) save();
  return n;
}
setTimeout(function(){ if(!state.db.settings.runGehen && Array.isArray(state.db.settings.runs) && state.db.settings.runs.length){ runGehenNachtragen(); state.db.settings.runGehen = 1; save(); } }, 1500);   // erst wenn Kalender und Pläne geladen sind
/* Einmal beim Start: bereits gespeicherte Läufe schlanker machen (Routenpunkte ausdünnen), spart Speicher */
(function(){
  var s = state.db.settings;
  if(s.runSchlank || !Array.isArray(s.runs)) return;
  runBestandSchlank(2.5); s.runSchlank = 1; save();
})();