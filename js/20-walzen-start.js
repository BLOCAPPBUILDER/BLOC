"use strict";
/* ============ Timer-Motor: Schritte, Takt, Pause, Beenden; Service Worker ============
   (Der Dateiname stammt vom früheren Walzenzähler des Designs C60, das es nicht mehr gibt.) */
/* Abgelaufene Schritte nachholen. War die App länger im Hintergrund, können mehrere
   Schritte vorbei sein - dann direkt zum richtigen springen (nicht nur einen weiter).
   Gibt true zurück, wenn gewechselt wurde. */
function advanceIfDue(){
  if(!playerState || playerState.paused) return false;
  var steps = playerState.steps, now = Date.now();
  if(!steps[playerState.idx] || steps[playerState.idx].phase==="done" || playerState.endAt > now) return false;
  var idx = playerState.idx + 1, startAt = playerState.endAt, skipped = 0, spaet = now - playerState.endAt > 1000;   // spät: im Hintergrund hängen geblieben
  while(steps[idx] && steps[idx].phase!=="done" && startAt + steps[idx].duration*1000 <= now){
    startAt += steps[idx].duration*1000; idx++; skipped++;
  }
  tickStop();
  enterStep(idx, { startAt:startAt, quiet: skipped > 0 });
  if((skipped > 0 || spaet) && playerState && !playerState.paused) planAudio(true);   // Tonplan an die echte Position anpassen (auch bei nur einem abgelaufenen Schritt)
  return true;
}
/* Im Hintergrund werden Zeitgeber gebremst - ein Intervall hält die Logik
   (Schrittwechsel, Vibration, Ansagen, Tonplan verlängern) trotzdem am Laufen. */
var bgTicker = null;
function startBgTicker(){
  stopBgTicker();
  bgTicker = setInterval(function(){
    if(!playerState){ stopBgTicker(); return; }
    if(document.hidden) advanceIfDue();
  }, 500);
}
function stopBgTicker(){ if(bgTicker){ clearInterval(bgTicker); bgTicker = null; } }
/* Beim Drehen des Handys die Wiederholungs-Quadrate an die neue Breite anpassen */
window.addEventListener("resize", function(){
  breiten = {};
  if(playerState && playerState.steps[playerState.idx]) updateDots(playerState.steps[playerState.idx]);
});
/* Zurück aus dem Hintergrund (andere App, gesperrter Bildschirm): Anzeige sofort richtigstellen, dann - sobald der Audio-Takt
   wieder läuft - alle Töne neu an die Wanduhr binden (immer, auch wenn gerade ein Schritt nachgeholt wurde) */
function beimWiederkehren(){
  if(document.visibilityState!=="visible" || !playerState || playerState.paused) return;
  advanceIfDue();
  audioBereit(function(){ if(playerState && !playerState.paused) planAudio(true); });
}
document.addEventListener("visibilitychange", beimWiederkehren);
window.addEventListener("pageshow", beimWiederkehren);
window.addEventListener("focus", beimWiederkehren);
var audioPruefAm = 0;
/* Sicherheitsnetz im Sekundentakt: läuft der Audio-Takt aus dem Gleichschritt (Context erst nach dem Plan angelaufen,
   Kopfhörer-Wechsel), wird neu geplant; geprüft wird höchstens einmal pro Sekunde */
function audioDriftPruefen(){
  var jetzt = Date.now();
  if(jetzt - audioPruefAm < 1000) return;
  audioPruefAm = jetzt;
  if(Math.abs(audioAbweichung()) > 0.15) planAudio(true);
}

/* Takt der Anzeige: genau einmal je Sekunde, im Moment des Wechsels (bisSekunde). Dazwischen gibt es nichts zu tun – der Ring läuft von selbst (ringLauf). */
function tickStop(){ if(playerState && playerState.tickId){ clearTimeout(playerState.tickId); playerState.tickId = null; } }
function tickLoop(){
  tickStop();
  var ps = playerState, sek = null, puls = null;
  function tick(){
    ps.tickId = null;
    if(playerState !== ps || ps.paused) return;
    var step = ps.steps[ps.idx];
    if(!step || step.phase === "done" || advanceIfDue()) return;
    audioDriftPruefen();
    var rest = ps.remainingMs = ps.endAt - Date.now(), s = Math.ceil(rest/1000);
    if(s !== sek){
      sek = s;
      var zeit = document.getElementById("pl-time"), rw = document.getElementById("pl-ringwrap");
      if(zeit) zeit.textContent = fmtTime(s);
      ringStand();
      if(rw && puls !== (s <= 3)){ puls = s <= 3; rw.classList.toggle("pulse", puls); }   // letzte 3 Sekunden: Ring pulsiert im Sekundentakt
      updateProgress();
    }
    ps.tickId = setTimeout(tick, bisSekunde(rest));
  }
  tick();
}

function bindPlayPause(){
  var btn = document.getElementById("pl-playpause");
  if(!btn) return;
  btn.onclick = function(){
    if(playerState.paused){
      playerState.paused = false;
      playerState.endAt = Date.now() + playerState.remainingMs;
      btn.querySelector("span").innerHTML = ICON_PAUSE;
      requestWakeLock();
      planAudio(true);
      tickLoop();
      timerAnzeigeMelden();
    } else {
      playerState.remainingMs = Math.max(0, playerState.endAt - Date.now());
      playerState.paused = true;
      timerLaufMerken();
      schedCancel();
      btn.querySelector("span").innerHTML = ICON_PLAY;
      ringStand();
      tickStop();
      timerAnzeigeMelden();
    }
  };
}

/* „Workout beenden?“: Solange die Frage offen ist, steht der Timer (lief er vorher, geht er bei „Abbrechen“ von selbst weiter) */
function beendenFragen(){
  var pb = document.getElementById("pl-playpause"), selbst = false;
  if(playerState && !playerState.paused && pb){ pb.click(); selbst = true; }
  confirmSheet(t(playerState && playerState.satz ? "endUebQ" : "endQ"), "", t("endBtn"), exitPlayer, function(){
    var b = document.getElementById("pl-playpause");
    if(selbst && playerState && playerState.paused && b) b.click();
  });
}
function bindPlayerControls(){
  var root = document.getElementById("playerRoot");
  /* #playerRoot bleibt bestehen, nur sein Inhalt wird neu gebaut: der Klick-Handler darf nur einmal hängen.
     Vorher kam bei jedem geöffneten Timer einer dazu - „Weiter“ sprang dann so viele Schritte, wie Timer geöffnet waren (Kevin 17.12.). */
  if(!root.dataset.klickGebunden){ root.dataset.klickGebunden = "1"; root.addEventListener("click", playerRootKlick); }
  var volRange = document.getElementById("pl-vol-range");
  var volVal = document.getElementById("pl-vol-val");
  volRange.addEventListener("input", function(){
    state.db.settings.volume = parseInt(volRange.value)/100;
    volVal.textContent = volRange.value+"%";
    save();
  });
  volRange.addEventListener("change", function(){
    phaseBeep(playerState.steps[playerState.idx].phase==="done" ? "done" : "work");
    planAudio(true);   // eingeplante Töne mit der neuen Lautstärke
  });
}
function playerRootKlick(e){
    if(!playerState) return;
    if(e.target.closest("[data-exit]")){
      beendenFragen();
    }
    var plGo = e.target.closest("[data-plgo]");
    if(plGo && playerState){   // Übungsleiste: zu dieser Übung springen (Reihenfolge frei)
      var ziel = +plGo.getAttribute("data-plgo");
      if(ziel >= 0 && ziel < playerState.steps.length && ziel !== playerState.idx){ tickStop(); enterStep(ziel, { manual:true, sprung:true }); }
      return;
    }
    if(e.target.closest("[data-skip]")){
      tickStop();
      enterStep(playerState.idx+1, { manual:true });
    }
    if(e.target.closest("[data-restart]")){
      var step = playerState.steps[playerState.idx];
      playerState.remainingMs = step.duration*1000;
      playerState.endAt = Date.now() + playerState.remainingMs;
      playerState.paused = false;
      var ppBtn = document.getElementById("pl-playpause");
      if(ppBtn) ppBtn.querySelector("span").innerHTML = ICON_PAUSE;
      tickStop();
      planAudio(true);
      tickLoop();
      timerAnzeigeMelden();
    }
    if(e.target.closest("[data-plsave]")){   // Training speichern mitten im Workout (Pause und Anzeige laufen weiter)
      openTrainingSpeichern(playerTrainingKontext());
    }
    if(e.target.closest("[data-vol-toggle]")){
      document.getElementById("pl-vol-pop").classList.toggle("hidden");
    }
}

function exitPlayer(){
  var satz = playerState && playerState.satz, frei = playerState && playerState.frei;
  var abbruch = !!playerState && playerState.steps[playerState.idx].phase !== "done", weg = navStack.filter(function(x){ return !/^#play/.test(x); });
  var ziel = (typeof programmKontextFuer === "function" && playerState && programmKontextFuer(programmRefAusQuelle(playerState.source))) ? "#koerper" : "#home";   // aus einem Trainingsplan zurück in die Arena
  try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){}
  schedCancel();
  stopBgTicker();
  if(playerState && playerState.steps[playerState.idx].phase!=="done") logHistory(true);
  if(!satz) timerLaufVergessen();   // B-03: beendet - nichts mehr fortzusetzen
  tickStop();
  playerState = null;
  timerAnzeigeMelden();   // Anzeige in der Benachrichtigungsleiste weg
  releaseWakeLock();
  document.getElementById("playerRoot").innerHTML = "";
  leistenFarbeAbgleichen();   // Statusleiste wieder passend zum gewählten Design
  if(satz){ satzIvZurueck(satz); return; }
  if(frei){ navStack = freiAktiv() ? weg : ["#home", "#frei"]; navZeichnenZurueck(); return; }   // zurück zur Übungskarte: dort steht das Eingetragene und „Training speichern“
  if(abbruch && ziel === "#home" && /^#cover\//.test(weg[weg.length-1])){ navStack = weg; navZeichnenZurueck(); }   // Test 20, M4: abgebrochen geht es zurück zum Deckblatt
  else go(ziel);
  setTimeout(function(){ try{ if(!kalTimerFragen()) uhrTerminFragen(); }catch(e){} }, 900);   // abgebrochen: zählt der Termin? (Test 19, B)
}

/* ============ Service worker ============ */
function registerSW(){
  if(!IST_NATIV && "serviceWorker" in navigator){   // in der App liegen die Dateien im Paket, Updates kommen über den Store
    navigator.serviceWorker.register("./sw.js").catch(function(){});
  }
}


/* Start: ab hier sind alle Teile geladen */
tonMischen(true);   // von Anfang an: Musik anderer Apps läuft weiter
