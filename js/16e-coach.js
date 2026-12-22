"use strict";
/* ============ Coach bei Lauf und Fahrt (2026-11-29) ============
   Ziel: Ansage bei der Hälfte, kurz vor Schluss und am Ziel (alle Läufe und Fahrten mit Zeit- oder Streckenziel).
   Puls: nur Locker, Langer Lauf, Grundlage und Lange Fahrt, nur mit der BLOC-Uhr-App (sie schickt den Puls während der Aufzeichnung) und bekanntem Maximalpuls.
   Grenze ist die obere des moderaten Bereichs (76 % des Maximalpulses, Wissensaustausch „Schwitzen und Puls“, [F43]). Hinweis erst nach 5 Minuten und wenn der Puls 30 s
   am Stück mehr als 2 Schläge darüber liegt; danach 4, 8, dann immer 16 Minuten Ruhe. Diese Zeiten sind Praxisfestlegungen von BLOC, nicht aus Studien.
   Der Puls wird hier nur zum Vergleichen gebraucht und nicht gespeichert.
   settings.runCoach = "aus" | "uhr" (nur Uhr) | "alles" (Uhr und Ansage); ohne Wahl: mit Ansage, wenn Ansagen an sind. */
var COACH_ANTEIL = 0.76, COACH_TOL = 2, COACH_AB_MS = 300000, COACH_UEBER_MS = 30000, COACH_RUHE = [240000, 480000, 960000], COACH_FRISCH = 12000;
var coachPuls = { bpm:0, am:0 };   // letzter Wert der Uhr
function coachModus(){ var m = state.db.settings.runCoach; return ["aus", "uhr", "alles"].indexOf(m) > -1 ? m : runAnsageEinst().every ? "alles" : "uhr"; }
function coachGrenze(r){
  if(!r || coachModus() === "aus" || (r.typ !== "locker" && r.typ !== "lang") || runIstGeh(r)) return 0;
  var hf = runHrMax();
  return hf ? Math.round(COACH_ANTEIL*hf) : 0;
}
function coachPulsNeu(bpm, jetzt){ bpm = Math.round(+bpm); if(bpm >= 40 && bpm <= 230) coachPuls = { bpm:bpm, am:jetzt || Date.now() }; }
/* Ansage hinter eine laufende (Kilometer) hängen statt sie abzubrechen */
function coachSag(r, txt){ if(coachModus() === "alles" && !r.stumm) runSag(txt, null, true); }
function coachMelden(r, txt, sag, art){
  var c = r.coach;
  c.nr = (c.nr || 0) + 1; c.text = txt; c.art = art; c.am = Date.now();
  if(art !== "ok"){ vibrate([120, 80, 120]); showToast(txt); if(sag) coachSag(r, sag); }
  uhrLaufSenden();   // die Uhr vibriert und zeigt es
}
/* Jede Sekunde während der Aufzeichnung (nicht in Pausen) */
function coachTick(r, jetzt){
  if(!r || coachModus() === "aus") return;
  var c = r.coach || (r.coach = { ueber:0, unter:0, n:0, ruheBis:0 });
  if(r.pauseAb){ c.ueber = 0; return; }
  jetzt = jetzt || Date.now();
  var z = r.ziel;
  if(z && (z.km > 0 || z.min > 0)){
    var km = z.km > 0, soll = km ? z.km*1000 : z.min*60000, ist = km ? r.dist : runZeit(r), rest = soll - ist;
    if(rest <= 0){ if(!c.fertig){ c.fertig = c.halb = c.schluss = 1; coachMelden(r, t("coachZiel"), tA("coachZielSag"), "ziel"); } }
    else if(!c.schluss && (km ? soll >= 4000 && rest <= 1000 : soll >= 1200000 && rest <= 300000)){ c.schluss = c.halb = 1; coachMelden(r, t(km ? "coachRestKm" : "coachRestMin"), tA(km ? "coachRestKmSag" : "coachRestMinSag"), "ziel"); }
    else if(!c.halb && ist >= soll/2){ c.halb = 1; if(km ? soll >= 3000 : soll >= 600000) coachMelden(r, t("coachHalb"), tA("coachHalbSag"), "ziel"); }
  }
  var g = coachGrenze(r);
  if(!g) return;
  if(!coachPuls.bpm || jetzt - coachPuls.am > COACH_FRISCH){ c.ueber = 0; c.unter = 0; return; }   // kein frischer Puls
  if(coachPuls.bpm > g + COACH_TOL){
    c.unter = 0;
    if(runZeit(r) < COACH_AB_MS){ c.ueber = 0; return; }
    if(!c.ueber) c.ueber = jetzt;
    if(jetzt - c.ueber >= COACH_UEBER_MS && jetzt >= c.ruheBis){
      c.ruheBis = jetzt + COACH_RUHE[Math.min(c.n, COACH_RUHE.length - 1)]; c.n++; c.ueber = 0; c.hoch = 1;
      coachMelden(r, t("coachRuhig", { p:coachPuls.bpm, g:g }), tA(runIstRad(r) ? "coachRuhigRadSag" : "coachRuhigSag", { p:coachPuls.bpm, g:g }), "puls");
    }
  } else {
    c.ueber = 0;
    if(c.hoch && coachPuls.bpm <= g){
      if(!c.unter) c.unter = jetzt;
      if(jetzt - c.unter >= 20000){ c.hoch = 0; c.unter = 0; coachMelden(r, t("coachPasst", { p:coachPuls.bpm }), "", "ok"); }   // nur auf der Uhr
    }
  }
}
/* Teil der Live-Nachricht an die Uhr: Puls erwünscht, Grenze für den Bogen, letzter Hinweis (30 s) */
function coachStand(r){
  var g = coachGrenze(r), c = r.coach, o = { grenze:g };
  if(c && c.nr && Date.now() - c.am < 30000) o.hinweis = { nr:c.nr, text:c.text, art:c.art };
  return o;
}
/* Karte „Coach“ unter Puls & Ansagen */
function coachHTML(){
  var m = coachModus(), hf = runHrMax(), rad = runArt() === "rad";
  function kn(w, text){ return '<button type="button" data-coach="'+w+'" class="'+(m === w ? "active" : "")+'" aria-pressed="'+(m === w)+'">'+esc(text)+'</button>'; }
  return '<div class="coach-box">'+infoKopf(t("coachTitel"), t("coachInfo"))+'<div class="theme-pick wahl-pick">'+kn("aus", t("runAus"))+kn("uhr", t("coachUhr"))+kn("alles", t("coachAlles"))+'</div>'+
    (m !== "aus" ? '<div class="tm-hint">'+esc(hf ? t(rad ? "coachGrenzeRad" : "coachGrenze", { g:Math.round(COACH_ANTEIL*hf) }) : t("coachOhneHf"))+'</div>' : '')+'</div>';
}
function coachBinden(){ app.querySelectorAll("[data-coach]").forEach(function(b){ b.addEventListener("click", function(){ state.db.settings.runCoach = b.getAttribute("data-coach"); save(); var y = window.scrollY; renderRun(); window.scrollTo(0, y); }); }); }
