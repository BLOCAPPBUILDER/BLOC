"use strict";
/* ============ Lauf verstehen, Phase 3: Meter pro Herzschlag und „Kraft für Läufer“ ============
   Meter pro Herzschlag = Strecke / (Ø-Puls × Minuten ohne Pausen). Eine Vereinfachung von BLOC, nicht wissenschaftlich geprüft; Studien nutzen ein ähnliches Verhältnis
   von Puls zu Tempo (quellen.html#lauf, LV7). Es zählen nur lockere, flache Läufe mit Puls (mhWert). Alle Grenzen sind Faustregeln von BLOC (Vorlage von Kevin freigegeben):
   Der Wert schwankt stark, deshalb kommt ein Pfeil erst ab 6 Läufen in beiden Zeiträumen und 5 % Unterschied. Alles lokal, gespeichert wird nur:
   settings.laeuferBlocs = [IDs der angelegten Läufer-BLOCs] und settings.laeuferAngebot = 1 (das Angebot wurde gezeigt). */
var MH = { tage:28, min:6, trend:0.05, minMs:1200000, puls:0.8, hf:0.76, hmKm:10, wochenZurueck:26, wochen:4, laeufe:6 };
/* Anteil der Laufzeit mit Puls: aus der 10-s-Reihe, bei älteren Läufen aus der Verteilung h */
function mhPulsAnteil(x){
  var hr = x.hr, s = 0;
  if(Array.isArray(hr.serie)) s = hr.serie.length*10;
  else if(hr.h && Array.isArray(hr.h.s)) s = hr.h.s.reduce(function(a, b){ return a + b; }, 0);
  return s/(x.dur/1000);
}
/* Wert eines Laufs oder null, wenn er nicht zählt (kein Lauf, Intervalle, unter 20 min, ohne Puls, Alter oder Höhe, zu hügelig, nicht locker) */
function mhWert(x){
  var hf = runHrMax();
  if(!runIstLauf(x) || runHatIv(x) || !hf || !x.hr || !(x.hr.avg > 0) || !(x.dur >= MH.minMs) || !(x.dist > 0)) return null;
  if(x.hm == null || x.hm/(x.dist/1000) > MH.hmKm || x.hr.avg > MH.hf*hf || mhPulsAnteil(x) < MH.puls) return null;
  return x.dist/(x.hr.avg*x.dur/60000);
}
function mhWerte(von, bis, ohne){   // Werte aller zählenden Läufe in [von, bis)
  return (state.db.settings.runs || []).filter(function(x){ return x && x.id !== ohne && x.at >= von && x.at < bis; }).map(mhWert).filter(function(v){ return v != null; });
}
function mhZahl(v){ return v.toFixed(2).replace(".", currentLang() === "en" ? "." : ",")+" m"; }
/* Trend der letzten 28 Tage gegen die 28 Tage davor: { wert, n, vorher, art:"hoch"|"runter"|"gleich"|"wenig" } oder null ohne Lauf */
function mhTrend(jetzt){
  jetzt = jetzt || Date.now();
  var T = MH.tage*86400000, a = mhWerte(jetzt - T, jetzt + 1), b = mhWerte(jetzt - 2*T, jetzt - T);
  if(!a.length) return null;
  var w = runMedian(a), o = { wert:w, n:a.length, vorher:b.length, art:"wenig" };
  if(a.length >= MH.min && b.length >= MH.min){ var d = w/runMedian(b) - 1; o.art = d >= MH.trend ? "hoch" : d <= -MH.trend ? "runter" : "gleich"; }
  return o;
}
/* Wochen mit und ohne Läufer-BLOC (letzte 26 Wochen, nur Wochen mit zählenden Läufen): { mit, ohne } je { wochen, laeufe, wert } oder null, wenn es zu wenige sind */
function mhKraftWochen(jetzt){
  var ids = state.db.settings.laeuferBlocs || [], erste = runWocheVor(runMontag(jetzt || Date.now()), -MH.wochenZurueck), kraft = {}, w = {};
  if(!ids.length) return null;
  einheitenListe().forEach(function(e){ if(e && ids.indexOf(e.plan) > -1) kraft[runMontag(e.at)] = 1; });
  (state.db.settings.runs || []).forEach(function(x){
    var v = x && mhWert(x), k = x && runMontag(x.at);
    if(v == null || k < erste) return;
    (w[k] = w[k] || []).push(v);
  });
  function teil(mit){
    var ks = Object.keys(w).filter(function(k){ return !!kraft[k] === mit; }), l = []; ks.forEach(function(k){ l = l.concat(w[k]); });
    return ks.length >= MH.wochen && l.length >= MH.laeufe ? { wochen:ks.length, laeufe:l.length, wert:runMedian(l) } : null;
  }
  var a = teil(true), b = teil(false);
  return a && b ? { mit:a, ohne:b } : null;
}
function mhQuellen(){ return ' <a href="quellen.html#lauf" target="_blank" rel="noopener">'+esc(t("lvQuellen"))+'</a>'; }
/* Kachel in Fortschritt */
function runAuswMh(){
  if(!(state.db.settings.runs || []).some(function(x){ return x && x.hr; })) return "";
  if(!runHrMax()) return runAuswKarte(t("mhTitel"), '<div class="sk-unter" style="margin-top:0">'+esc(t("mhOhneAlter"))+'</div><button type="button" class="kh-mehr" data-koerper>'+esc(t("mhAlter"))+' &#8250;</button>');
  var r = mhTrend(), kw = mhKraftWochen();
  var html = !r ? '<div class="sk-unter" style="margin-top:0">'+esc(t("mhKeine"))+'</div>' :
    '<div class="mh-wert"><b>'+esc(mhZahl(r.wert))+'</b><span>'+esc(t("mhWert"))+'</span></div>'+
    (r.art === "wenig" ? '<div class="sk-unter">'+esc(t("mhWenig", { n:r.n < MH.min ? r.n : r.vorher, m:MH.min }))+'</div>' : '<span class="mh-trend">'+esc(t(r.art === "hoch" ? "mhHoch" : r.art === "runter" ? "mhRunter" : "mhGleich"))+'</span>');
  html += '<details class="mh-mehr"><summary>'+esc(t("mhMehr"))+'</summary><p>'+esc(t("mhMehr1"))+'</p><p>'+esc(t("mhMehr2"))+'</p><p>'+esc(t("mhMehr3"))+mhQuellen()+'</p></details>';
  if(kw) html += '<details class="mh-mehr"><summary>'+esc(t("mhKraft"))+'</summary><div class="mh-zwei">'+[["mit", "mhKraftMit"], ["ohne", "mhKraftOhne"]].map(function(q){
      var k = kw[q[0]]; return '<div><b>'+esc(mhZahl(k.wert))+'</b><small>'+esc(t(q[1], { n:k.wochen }))+'<br>'+esc(t("mhLaeufe", { n:k.laeufe }))+'</small></div>'; }).join("")+'</div>'+
    '<p class="mh-hinweis">'+esc(t("mhKraftHinweis"))+'</p><p>'+esc(t("mhKraftStudien"))+mhQuellen()+'</p></details>';
  return runAuswKarte(t("mhTitel"), html);
}
/* Kleine Karte im Lauf-Detail: Wert dieses Laufs neben dem Schnitt der 4 Wochen davor, ohne Pfeil */
function mhKarte(x){
  var v = mhWert(x);
  if(v == null) return "";
  var l = mhWerte(x.at - MH.tage*86400000, x.at, x.id);
  return '<div class="card mh-klein"><div><b>'+esc(mhZahl(v))+'</b><small>'+esc(t("mhDieser"))+'</small></div>'+(l.length ? '<div class="mh-rechts"><small>'+esc(t("mhSchnitt"))+'</small><b>'+esc(mhZahl(runMedian(l)))+'</b></div>' : '')+'</div>';
}

/* ---------- „Kraft für Läufer“ (A und B aus der fachlichen Prüfung, Abschnitt 3) ----------
   [Übung, Sätze, Wiederholungen bzw. Sekunden, nach Zeit]; Sätze und Wiederholungen liegen in den geprüften Bereichen (bei „2–3 Sätze“ beginnt BLOC mit 2).
   Kein Versprechen gegen Verletzungen (Q8, Q9). */
var LAEUFER = {
  A:[["single-leg-calf-raise", 3, 12], ["split-squats", 2, 10], ["single-leg-glute-bridge", 2, 10], ["clamshell", 2, 13], ["side-plank", 2, 25, 1]],
  B:[["step-up", 3, 9], ["single-leg-rdl", 2, 9], ["db-seated-calf-raise", 3, 12], ["side-lying-leg-raise", 2, 13], ["dead-bug", 2, 9]]
};
var LAEUFER_PAUSE = 45;
/* Ersatz je Bereich aus „Rücksicht auf“ (RUECKSICHT_IDS), "" = ersatzlos. Schulter, Ellbogen und Sprünge treffen keine dieser Übungen */
var LAEUFER_ERSATZ = {
  knie:{ "split-squats":"glute-bridge", "step-up":"glute-bridge" },
  huefte:{ "split-squats":"glute-bridge" },
  ruecken:{ "single-leg-rdl":"clamshell", "side-lying-leg-raise":"dead-bug" },   // steht seit dem 14.12. nicht mehr zur Wahl, die Regel bleibt wie bei PA_AUS
  handgelenk:{ "side-plank":"dead-bug" },
  sprung:{ "single-leg-calf-raise":"", "calf-raises":"", "db-seated-calf-raise":"" }
};
/* o: { einschr:[…], kh:Kurzhantel da?, einstieg:die ersten zwei Wochen (zwei Sätze, beidbeinig) } */
function laeuferUebungen(teil, o){
  o = o || {};
  var aus = [];
  LAEUFER[teil].forEach(function(z){
    var id = z[0], s = z[1], w = z[2], zeit = !!z[3];
    if(id === "db-seated-calf-raise" && !o.kh) id = "calf-raises";
    if(o.einstieg){ s = 2; if(id === "single-leg-calf-raise") id = "calf-raises"; if(id === "single-leg-glute-bridge") id = "glute-bridge"; }
    (o.einschr || []).forEach(function(e){
      var r = LAEUFER_ERSATZ[e] || {};
      if(id && Object.prototype.hasOwnProperty.call(r, id)){ id = r[id]; if(zeit){ zeit = false; w = 9; } }
    });
    if(!id || aus.some(function(q){ return q[0] === id; })) return;   // schon drin: nicht doppelt
    aus.push([id, s, w, zeit]);
  });
  /* Ersatz, den es am selben Tag schon beidbeinig oder einbeinig gibt (Hüftheben), kommt nur einmal */
  if(aus.some(function(q){ return q[0] === "single-leg-glute-bridge"; })) aus = aus.filter(function(q){ return q[0] !== "glute-bridge"; });
  return aus;
}
/* BLOC anlegen: eigene Werte je BLOC, damit andere BLOCs mit denselben Übungen ihre behalten */
function laeuferAnlegen(o){
  var s = state.db.settings, alle = studioAlle(), neu = [];
  ["A", "B"].forEach(function(teil){
    var l = laeuferUebungen(teil, o);
    if(!l.length) return;
    var p = { id:uid(), name:t(o && o.einstieg ? "lkNameEin" : "lkName", { t:teil }), ids:l.map(function(z){ return z[0]; }), startArt:"saetze", updatedAt:Date.now(), werte:{} };
    l.forEach(function(z){
      var id = z[0], e = alle[id] || (alle[id] = { log:[] });
      stPlaene().forEach(function(q){ if(stPlanIds(q).indexOf(id) > -1 && !(q.werte && q.werte[id])){ if(!q.werte) q.werte = {}; q.werte[id] = studioWerteKopie(e); } });
      p.werte[id] = z[3] ? { ziel:{ saetze:z[1], wdh:12 }, pause:LAEUFER_PAUSE, timer:{ reps:z[1], work:z[2], rest:LAEUFER_PAUSE } } : { ziel:{ saetze:z[1], wdh:z[2] }, pause:LAEUFER_PAUSE };
    });
    stPlaene().push(p); neu.push(p);
    (s.laeuferBlocs || (s.laeuferBlocs = [])).push(p.id);
  });
  s.laeuferAngebot = 1;
  save();
  return neu;
}
/* Vorbelegung aus den Antworten des letzten Plans aus dem Plan-Assistenten */
function laeuferVorgabe(){
  var a = programmListe().filter(function(p){ return p && p.assi; }).map(function(p){ return p.assi; }).pop() || {};
  // B-10: Rücksicht aus dem Profil (dort stehen auch die Antworten des Plan-Assistenten)
  return { einschr:ruecksichtListe(), kh:(a.ausr || []).indexOf("kh") > -1, einstieg:trainerNiveau() === "einsteiger" };
}
function laeuferSheet(){
  var root = document.getElementById("overlayRoot"), o = laeuferVorgabe(), offen = false;
  function zu(){ root.innerHTML = ""; }
  function chip(attr, an, text){ return '<button type="button" class="pa-chip'+(an ? ' an' : '')+'" '+attr+' aria-pressed="'+an+'">'+esc(text)+'</button>'; }
  function teilHTML(teil){
    return '<div class="lk-teil"><b>'+esc(t("lkEinheit", { t:teil }))+'</b><ul>'+laeuferUebungen(teil, o).map(function(z){
      var ex = findExercise(z[0]); return '<li><span>'+esc(ex ? tplText(ex.name) : z[0])+'</span><small>'+esc(z[1]+" × "+z[2]+(z[3] ? " s" : "")+(LAEUFER_SEITE.test(z[0]) ? " "+t("lkSeite") : ""))+'</small></li>'; }).join("")+'</ul></div>';
  }
  function zeichnen(){
    var oben = root.querySelector(".confirm-sheet"), y = oben ? oben.scrollTop : 0;
    root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet lk-sheet" role="dialog" aria-label="'+esc(t("lkTitel"))+'"><h3>'+esc(t("lkTitel"))+'</h3>'+infoKopf(t("lkZeile"), t("lkText"))+
      '<div class="pa-label">'+esc(t("lkRuecksicht"))+'</div><div class="pa-chips">'+RUECKSICHT_IDS.map(function(e){ return chip('data-lke="'+e+'"', o.einschr.indexOf(e) > -1, t("rs_"+e)); }).join("")+'</div>'+
      '<div class="pa-chips" style="margin-top:8px">'+chip("data-lkein", !!o.einstieg, t("lkEinstieg"))+chip("data-lkkh", !!o.kh, t("lkKh"))+'</div>'+
      teilHTML("A")+teilHTML("B")+
      '<details class="mh-mehr"'+(offen ? ' open' : '')+'><summary>'+esc(t("mhMehr"))+'</summary><p>'+esc(t("lkMehr1"))+'</p><p>'+esc(t("lkMehr2"))+'</p><p>'+esc(t("lkMehr3"))+mhQuellen()+'</p></details>'+
      '<div class="btn-row"><button type="button" class="btn btn-secondary" data-cancel>'+esc(t("cancel"))+'</button><button type="button" class="btn btn-primary" data-ok>'+esc(t("lkAnlegen"))+'</button></div></div></div>';
    oben = root.querySelector(".confirm-sheet"); oben.scrollTop = y;
    root.querySelector(".mh-mehr").addEventListener("toggle", function(){ offen = this.open; });
    root.querySelectorAll("[data-lke]").forEach(function(b){ b.addEventListener("click", function(){ var e = b.getAttribute("data-lke"), i = o.einschr.indexOf(e); if(i > -1) o.einschr.splice(i, 1); else o.einschr.push(e); zeichnen(); }); });
    root.querySelector("[data-lkein]").addEventListener("click", function(){ o.einstieg = !o.einstieg; zeichnen(); });
    root.querySelector("[data-lkkh]").addEventListener("click", function(){ o.kh = !o.kh; zeichnen(); });
    root.querySelector("[data-cancel]").addEventListener("click", zu);
    root.querySelector(".confirm-overlay").addEventListener("click", function(ev){ if(ev.target.classList.contains("confirm-overlay")) zu(); });
    root.querySelector("[data-ok]").addEventListener("click", function(){
      var neu = laeuferAnlegen(o);
      zu();
      if(neu.length){ showToast(t("lkAngelegt")); go("#studioplan/"+neu[0].id); }
    });
  }
  zeichnen();
}
var LAEUFER_SEITE = /^(single-leg-|split-squats|clamshell|side-plank|step-up|side-lying|dead-bug|db-seated-calf)/;
/* Angebot nach dem dritten Lauf einer Woche (Mo–So): einmal, direkt nach dem Lauf */
function laeuferAngebotHTML(x, neu){
  var s = state.db.settings;
  if(!neu || !runIstLauf(x) || s.laeuferAngebot || (s.laeuferBlocs || []).length) return "";
  var mo = runMontag(x.at);
  if((s.runs || []).filter(function(r){ return runIstLauf(r) && runMontag(r.at) === mo && r.at <= x.at; }).length < 3) return "";
  s.laeuferAngebot = 1; save();   // gezeigt ist gezeigt: kommt nie wieder von selbst
  return '<div class="card mh-angebot"><button type="button" class="mh-x" data-lkweg aria-label="'+esc(t("close"))+'">×</button><b>'+esc(t("lkTitel"))+'</b><p>'+esc(t("lkAngebot"))+'</p><button type="button" class="btn btn-secondary" data-lkauf>'+esc(t("lkAnsehen"))+'</button></div>';
}
function laeuferBinden(){
  var w = app.querySelector("[data-lkweg]"); if(w) w.addEventListener("click", function(){ w.parentNode.remove(); });
  app.querySelectorAll("[data-lkauf]").forEach(function(b){ b.addEventListener("click", laeuferSheet); });
}
