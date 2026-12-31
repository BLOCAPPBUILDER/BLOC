"use strict";
/* ============ Mobility & Stretch ============
   Aufbau wie das Workout: oben die Reiter Katalog | Baukasten. Im Katalog drei gleichrangige Abteilungen Meine · Workoutkatalog ·
   Übungskatalog; darunter wie beim Ort die Art (Aufwärmen | Dehnen), bei Dehnen mit Körperregionen als Filter (Nacken, Schultern, Rücken, Hüfte, Beine …).
   Im Baukasten: Überrasch mich (nach Zeit und Körperregion) oder Selber bauen.
   Meine = eigene Workouts dieses Bereichs (mw.ws = „warm“ / „dehn“); Übungen lassen sich per langem Drücken oder ⋯ dort einbauen. */
var wsQuery = "";
/* settings.wsTab: „baukasten“ · „blocs“ · „katalog“ (Seite hinter dem Baukasten).
   Ältere Fassungen hatten die Reiter Workouts · Übungen · Meine in wsTab - die werden hier übernommen. */
function wsTab(){   // „baukasten“ · „blocs“ (früher Meine) · „katalog“ (Seite hinter dem Baukasten)
  var s = state.db.settings;
  if(s.wsTab === "meine" || s.wsTab === "uebungen"){ s.wsAbt = s.wsTab; s.wsTab = "workouts"; }
  if(s.wsTab === "workouts") s.wsTab = s.wsAbt === "meine" ? "blocs" : s.wsAbt === "uebungen" ? "baukasten" : "katalog";
  return s.wsTab === "blocs" || s.wsTab === "katalog" ? s.wsTab : "baukasten";
}
function wsKnopf(attr, wert, aktiv, text){ return '<button type="button" data-'+attr+'="'+wert+'" class="'+(aktiv ? "active" : "")+'" aria-pressed="'+(!!aktiv)+'">'+esc(text)+'</button>'; }
/* Kopf unter der Titelleiste: Reiter, im Katalog die Abteilungen, darunter die Art (Aufwärmen | Dehnen) */
function wsKopfHTML(tab, art){
  return '<div class="rz kat-rz" style="--rz:var(--ws-color)">'+wsKnopf("wstab", "baukasten", tab === "baukasten", t("katTabBaukasten"))+wsKnopf("wstab", "blocs", tab === "blocs", t("katTabBlocs"))+'</div>'+
    (tab === "katalog" ? '<div class="kat-seitentitel">'+esc(t("katTabKatalog"))+'</div>' : '')+
    '<div class="theme-pick lib-tabs seg-2 ws-art">'+wsKnopf("wsart", "warm", art === "warm", t("wsWarm"))+wsKnopf("wsart", "dehn", art === "dehn", t("wsDehn"))+'</div>';
}
function wsKopfBinden(){
  var s = state.db.settings;
  function neuZeichnen(){ renderWarmStretch(); window.scrollTo(0, 0); }
  app.querySelectorAll("[data-wstab]").forEach(function(el){ el.addEventListener("click", function(e){ e.stopPropagation(); s.wsTab = el.getAttribute("data-wstab"); save(); neuZeichnen(); }); });
  app.querySelectorAll("[data-wsart]").forEach(function(el){ el.addEventListener("click", function(e){ e.stopPropagation(); s.wsArt = el.getAttribute("data-wsart"); save(); neuZeichnen(); }); });
}
/* Baukasten: Überrasch mich oder Selber bauen (wie im Workout) */
function renderWsBaukasten(art){
  var hw = hinweise("wsbau", ["wsBauHint"]);
  app.innerHTML =
    bereichKopfNeuHTML("warm", t("warmTitle"), t("warmKicker"), hw.knopf, { klar:true }) +   // wie in den Reitern Katalog und BLOCs
    wsKopfHTML("baukasten", art) +
    hw.z(0, "page-hint") +
    '<div style="--bereich:var(--ws-color)">'+
    '<button type="button" class="bau-karte bau-sp ws-bau" data-wssurprise><span class="bk-ico">'+svgIcon(ICON_UEBERRASCH)+'</span><span class="bk-t"><b>'+esc(t("surprise"))+'</b><small>'+
      esc(t(art === "dehn" ? "wsBauUeberraschDehn" : "wsBauUeberraschWarm"))+'</small></span><span class="bk-pfeil">'+ICON_CHEV+'</span></button>'+
    '<button type="button" class="bau-karte ws-bau" data-wsselber><span class="bk-ico">'+ICON_PLUS+'</span><span class="bk-t"><b>'+esc(t("bauSelber"))+'</b><small>'+
      esc(t("bauSelberSub"))+'</small></span><span class="bk-pfeil">'+ICON_CHEV+'</span></button>'+
    '<button type="button" class="bau-karte ws-bau" data-wskatalog><span class="bk-ico">'+svgIcon(HOME_ICON.katalog)+'</span><span class="bk-t"><b>'+esc(t("bauKatalog"))+'</b><small>'+
      esc(t("bauKatalogSub"))+'</small></span><span class="bk-pfeil">'+ICON_CHEV+'</span></button>'+
    '<button type="button" class="bau-karte ws-bau bau-eigen" data-wseigen><span class="bk-ico">'+ICON_PLUS+'</span><span class="bk-t"><b>'+esc(t("bauEigene"))+'</b><small>'+
      esc(t("bauEigeneSubWs"))+'</small></span><span class="bk-pfeil">'+ICON_CHEV+'</span></button></div>'+
    '<div style="height:40px"></div>';
  bindCommon();
  wsKopfBinden();
  app.querySelector("[data-wssurprise]").addEventListener("click", function(){ openWsSurprise(art); });
  app.querySelector("[data-wsselber]").addEventListener("click", function(){ bauNeuWs = art; go("#mybuild/new"); });
  app.querySelector("[data-wseigen]").addEventListener("click", function(){ exEditVorgabe = { equip:["none"], cats:["stretch"], reps:1, work:30, rest:10 }; go("#exedit/new"); });
  app.querySelector("[data-wskatalog]").addEventListener("click", function(){ var s = state.db.settings; s.wsTab = "katalog"; s.wsAbt = "workouts"; save(); renderWarmStretch(); window.scrollTo(0, 0); });
}
/* „Überrasch mich“ für Mobility & Stretch, aufgebaut wie im Workout-Baukasten (Kevin 29.12.: vorher „ganz dünn“): Dauer als Regler, 1 Bereich, 2 Körperregion,
   3 Zeiten & Sprachansagen mit Sätzen, Zeit und Pause. Ab Werk 10 s Pause; Dehnen 2 × 30 s, also 60 s je Dehnung (ACSM), Mobility 1 × 40 s. Beginnt jedes Mal von vorn. */
var WS_SP_WERTE = { warm:{ saetze:1, work:40, rest:10 }, dehn:{ saetze:2, work:30, rest:10 } }, WS_SP_MIN = 5, WS_SP_MAX = 45;
function wsSpWerte(p){
  var std = WS_SP_WERTE[p.art], z = (p.werte || {})[p.art] || {};
  return { saetze:spZahl(z.saetze, std.saetze, 1, 20), work:spZahl(z.work, std.work, 5, 600), rest:spZahl(z.rest, std.rest, 0, 300) };
}
function wsHatRegion(art, r){ return wsUebungen(art).some(function(ex){ return wsRegionOk(ex.id, [r]); }); }   // z. B. keine Mobility-Übung für den Nacken
function wsSpStandard(art){ delete state.db.settings.wsSurprise; return { art:art === "dehn" ? "dehn" : "warm", dur:10, regionen:[], zonen:[], werte:{} }; }
function buildWsSurprise(p){
  p.art = p.art === "dehn" ? "dehn" : "warm";
  var sel = selArr(p.regionen), zon = kkNorm(p.zonen), w = wsSpWerte(p), ziel = clamp(p.dur || 10, WS_SP_MIN, WS_SP_MAX)*60;
  var pool = wsUebungen(p.art).filter(function(ex){ return (!sel.length && !zon.length) || (sel.length && wsRegionOk(ex.id, sel)) || (zon.length && zonePasst(ex, zon)); });   // Regionen und angetippte Muskeln ergänzen sich
  if(!pool.length) return null;
  var recent = recentExercises(7);
  shuffle(pool);
  pool.sort(function(a, b){ return (recent[a.id] ? 1 : 0) - (recent[b.id] ? 1 : 0); });   // erst das, was länger nicht dran war (die Reihenfolge davor ist gemischt)
  if(sel.length > 1){   // jede gewählte Region kommt reihum vor
    var rest = pool.slice(), offen = sel.slice(), reihe = [];
    while(rest.length){
      var i = rest.findIndex(function(ex){ return wsRegionenVon(ex.id).some(function(r){ return offen.indexOf(r) > -1; }); });
      if(i < 0){ if(offen.length === sel.length) i = 0; else { offen = sel.slice(); continue; } }
      var ex = rest.splice(i, 1)[0]; reihe.push(ex);
      offen = offen.filter(function(r){ return wsRegionenVon(ex.id).indexOf(r) < 0; }); if(!offen.length) offen = sel.slice();
    }
    pool = reihe;
  }
  var d = { key:"surprise:", src:"surprise", name:"", mode:"individual", reps:w.saetze, work:w.work, rest:w.rest, blockRest:w.rest, items:[], ws:p.art, _params:p };
  /* so viele Übungen, wie der Dauer am nächsten kommen; reicht die Auswahl nicht, beginnt eine neue Runde (höchstens fünf) */
  for(var k = 0; k < pool.length*5; k++){
    var u = pool[k % pool.length], vor = workoutDuration(draftRun(d));
    d.items.push({ ex:u.id, reps:w.saetze*(u.perSide ? 2 : 1), work:w.work, rest:w.rest, after:w.rest });
    if(d.items.length > 1 && Math.abs(workoutDuration(draftRun(d)) - ziel) >= Math.abs(vor - ziel)){ d.items.pop(); break; }
  }
  if(p.art === "warm" && d.items.length <= pool.length) d.items.sort(function(a, b){ return (EX_INT[a.ex] || 2) - (EX_INT[b.ex] || 2); });   // erst locker, dann zügiger
  d.name = t("spName", { n:Math.max(1, Math.round(workoutDuration(draftRun(d))/60)) });
  return d;
}
function openWsSurprise(art){
  var s = state.db.settings, root = document.getElementById("overlayRoot"), p = wsSpStandard(art);
  function zu(){ root.innerHTML = ""; syncGuard(); }
  function lesen(){
    var z = p.werte[p.art] = p.werte[p.art] || {};
    root.querySelectorAll(".sp-werte [data-feld]").forEach(function(el){ z[el.getAttribute("data-feld")] = el.querySelector("input").value; });
    p.werte[p.art] = wsSpWerte(p);
  }
  function draw(){
    var alt = root.querySelector(".sp-sheet"), scrollAlt = alt ? alt.scrollTop : 0, w = wsSpWerte(p);
    root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet sp-sheet sp-ws" style="--bereich:var(--ws-color)">'+
      '<h3>'+svgIcon(ICON_UEBERRASCH, "ico sp-h-ico")+' '+esc(t("surprise"))+'</h3>'+
      '<div class="sp-dur"><div class="sp-dur-kopf"><label for="ws-dur">'+t("spDur")+'</label><b id="ws-dur-wert">'+p.dur+' Min</b></div><input type="range" id="ws-dur" min="'+WS_SP_MIN+'" max="'+WS_SP_MAX+'" step="5" value="'+p.dur+'" aria-label="'+esc(t("spDur"))+'"><div class="run-ziel-marken" aria-hidden="true"><span>'+WS_SP_MIN+'</span><span>25</span><span>'+WS_SP_MAX+' Min</span></div></div>'+
      filterSchrittHTML(1, t("wsSpArt"))+'<div class="seg-row sp-art" role="group">'+["warm", "dehn"].map(function(a){
        return '<button type="button" data-wsspart="'+a+'" class="'+(p.art === a ? 'active' : '')+'" aria-pressed="'+(p.art === a)+'">'+esc(t(a === "dehn" ? "wsDehn" : "wsWarm"))+'</button>'; }).join("")+'</div>'+
      filterSchrittHTML(2, t("afRegion"))+'<div class="fc-chips">'+WS_REGIONEN.filter(function(r){ return wsHatRegion(p.art, r); }).map(function(r){
        return filterChip("data-wsspreg", r, p.regionen.indexOf(r) > -1, svgIcon(wsRegionIcon(r)), t("rg_"+r)); }).join("")+'</div>'+
      kkFilterHTML("data-wsspzone", p.zonen)+
      filterSchrittHTML(3, t("optTitle"))+'<div class="sp-werte"><div class="sp-gruppe">'+
        tpZeile(t("planSaetze"), "ws-saetze", w.saetze, 1, 20, 1, "saetze")+tpZeile(t("timerZeitS"), "ws-work", w.work, 5, 600, 5, "work")+tpZeile(t("timerPauseS"), "ws-rest", w.rest, 0, 300, 5, "rest")+'</div>'+
        toggleRow("ws-voice", t("voice"), t("voiceDesc"), s.voice === true)+'</div>'+
      '<div class="btn-row sp-foot"><button class="btn btn-secondary" data-cancel>'+t("cancel")+'</button>'+
      '<button class="btn btn-primary" data-spgo>'+t("spGo")+'</button></div>'+
    '</div></div>';
    root.querySelector(".sp-sheet").scrollTop = scrollAlt;
    function on(sel, fn){ root.querySelectorAll(sel).forEach(function(b){ b.addEventListener("click", function(){ lesen(); fn(b); draw(); }); }); }
    var sd = root.querySelector("#ws-dur");
    sd.addEventListener("input", function(){ p.dur = parseInt(sd.value); root.querySelector("#ws-dur-wert").textContent = p.dur+" Min"; });
    on("[data-wsspart]", function(b){ p.art = b.getAttribute("data-wsspart"); p.regionen = selArr(p.regionen).filter(function(r){ return wsHatRegion(p.art, r); }); });
    on("[data-wsspreg]", function(b){ p.regionen = selToggle(p.regionen, b.getAttribute("data-wsspreg")); });
    on("[data-wsspzone]", function(b){ p.zonen = selToggle(kkNorm(p.zonen), b.getAttribute("data-wsspzone")); });
    root.querySelectorAll("[data-kkmodus]").forEach(function(b){ b.addEventListener("click", function(){ setTimeout(draw, 0); }); });   // Detailansicht der Figur: erst speichert der globale Handler
    var spw = root.querySelector(".sp-werte");
    bindSteppers(spw, lesen); spw.querySelectorAll(".stepper input").forEach(function(i){ i.addEventListener("change", lesen); });
    var spv = root.querySelector("#ws-voice"); spv.addEventListener("change", function(){ s.voice = spv.checked; save(); });
    root.querySelector("[data-cancel]").addEventListener("click", zu);
    root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) zu(); });
    root.querySelector("[data-spgo]").addEventListener("click", function(){
      lesen();
      var d = buildWsSurprise(p);
      if(!d){ showToast(t("spNone")); return; }
      save(); root.innerHTML = ""; coverDraft = d; go("#cover/surprise");
    });
  }
  draw();
  syncGuard();   // Zurück schließt das Fenster (wie im Workout-Baukasten)
}
function renderWarmStretch(){
  var s = state.db.settings;
  var art = s.wsArt === "dehn" ? "dehn" : "warm", wtab = wsTab();
  if(wtab === "baukasten") return renderWsBaukasten(art);
  var tab = wtab === "blocs" ? "meine" : "workouts";   // „workouts“ (Workoutkatalog) · „meine“ (BLOCs)
  var regSel = art === "dehn" && tab !== "meine" ? selArr(s.wsRegionen).filter(function(r){ return WS_REGIONEN.indexOf(r) > -1; }) : [];
  var zonSel = tab !== "meine" ? kkNorm(s.wsZonen) : [];   // Körperkarte
  var liste = "", anzahl = 0;   // anzahl: sichtbare Karten (für „N … anzeigen“)
  if(tab === "workouts"){
    var wos = art === "warm" ? AUFWAERM_IDS.map(findLibWorkout).filter(Boolean)
                             : LIB_WORKOUTS.filter(function(lw){ return lw.focus === "stretch" && AUFWAERM_IDS.indexOf(lw.id) < 0; });
    var rows = wos.filter(function(lw){ return !libHidden("wo:"+lw.id); }).map(function(lw){
      var exs = lw.exercises.map(findExercise).filter(Boolean);
      return { lw:lw, exs:exs, dur:workoutDuration(libWorkoutRun(lw)) };
    });
    rows = rows.filter(function(r){ return (!regSel.length || r.exs.some(function(ex){ return wsRegionOk(ex.id, regSel); })) &&
      (!zonSel.length || r.exs.some(function(ex){ return zonePasst(ex, zonSel); })); }).sort(function(a, b){ return a.dur - b.dur; });
    anzahl = rows.length;
    liste = rows.map(function(r){ return libWoCard(r.lw, r.exs, false, r.dur, woMains(r.exs)); }).join("");
  } else if(tab === "uebungen"){
    var exl = wsUebungen(art).filter(function(ex){ return (art !== "dehn" || wsRegionOk(ex.id, regSel)) && zonePasst(ex, zonSel); });
    anzahl = exl.length;
    liste = exl.length ? '<div class="fig-grid">'+exl.map(function(ex){ return libExKachel(ex); }).join("")+'</div>' : "";
  } else {
    (state.db.myWorkouts || []).map(normMy).filter(function(mw){ return mw.ws === art; }).forEach(function(mw){
      var exs = mw.items.map(function(it){ return findExercise(it.ex); }).filter(Boolean);
      liste += myWoCard(mw, exs, woMains(exs), workoutDuration(myRun(mw)));
    });
    if(!liste) liste = '<div class="empty" style="padding:30px 20px;">'+esc(t("wsMineEmpty"))+'</div>';
  }
  var hw = hinweise("ws", [tab === "meine" ? "wsMineIntro" : art === "warm" ? "wsIntroWarm" : "wsIntroDehn"].concat(tab === "uebungen" ? ["zpHintWs"] : []));
  app.innerHTML =
    bereichKopfNeuHTML("warm", t("warmTitle"), t("warmKicker"), hw.knopf, { klar:true }) +
    wsKopfHTML(wtab, art) +
    (tab === "uebungen" ? '<button type="button" class="btn btn-secondary kat-eigene" data-wsnewex>'+ICON_PLUS+' '+esc(t("exNew"))+'</button>' : '')+
    hw.z(0, "seiten-intro")+(tab === "workouts" ? tippZeileHTML("workout", "tippWorkout") : tab === "uebungen" ? tippZeileHTML("wsuebung", "tippWsUebung") : "")+
    suchFeldHTML(wsQuery, "ws", t("wsSearchPh"))+
    (tab === "uebungen" ? hw.z(1, "page-hint") : '')+
    (tab !== "meine" ? wsRegionFilterHTML(regSel, anzahl, tab === "uebungen" ? "Ex" : "Wo", zonSel, art === "dehn") : '')+
    // Start-Knöpfe und Figuren in der Farbe des Bereichs (wie die Kachel auf der Startseite)
    '<div class="bloc-liste" style="--bereich:var(--ws-color)">'+(liste || '<div class="empty">'+t("libEmpty")+'</div>')+'</div>'+
    '<div class="empty" data-noresult style="display:none;padding:30px 20px;">'+t("noResult")+'</div>'+
    '<div style="height:40px"></div>';
  bindCommon();
  function neu(){ var y = window.scrollY; renderWarmStretch(); window.scrollTo(0, y); }
  function on(sel, fn){ app.querySelectorAll(sel).forEach(function(el){ el.addEventListener("click", function(e){ e.stopPropagation(); fn(el, e); }); }); }
  wsKopfBinden();
  wsRegionBinden(neu);
  var wq = app.querySelector("#ws-q");
  if(wq){
    applySearch(app, wsQuery);
    wq.addEventListener("input", function(){ wsQuery = wq.value; applySearch(app, wsQuery); });
  }
  var neuEx = app.querySelector("[data-wsnewex]");
  if(neuEx) neuEx.addEventListener("click", function(){ go("#exedit/new"); });
  on("[data-cover]", function(el){ if(el.disabled) return; coverDraft = null; go("#cover/"+el.getAttribute("data-cover")); });
  on("[data-fav]", function(el){ toggleFav(el.getAttribute("data-fav")); neu(); });
  on("[data-womore]", function(el){
    var lw = findLibWorkout(el.getAttribute("data-womore"));
    if(lw) woMenue(lw, neu, art);
  });
  // langes Drücken wie in Air: Workout-Karte = Menü (⋯), Übungskarte = in ein eigenes Workout einbauen
  app.querySelectorAll(".lib-card [data-womore]").forEach(function(b){
    var lw = findLibWorkout(b.getAttribute("data-womore"));
    if(lw) langDruck(b.closest(".lib-card"), function(){ woMenue(lw, neu, art); });
  });
  app.querySelectorAll("[data-exlang]").forEach(function(el){ langDruck(el, function(){ exZuProgramm(el.getAttribute("data-exlang"), art); }); });
  on("[data-playex]", function(el){ go("#playex/"+el.getAttribute("data-playex")); });
  on("[data-exedit]", function(el){ var id = el.getAttribute("data-exedit"); if(el.classList.contains("air-kachel")) libExOeffnen(id); else go("#exedit/"+id); });
  on("[data-info]", function(el){ var id = el.getAttribute("data-info"); libExOeffnen(id, { onChange:neu, zu:function(x){ exZuProgramm(x, art); } }); });
  airKachelBinden();
  on("[data-exfav]", function(el){ exFavTipp(el.getAttribute("data-exfav"), neu); });
  on("[data-exmore]", function(el){
    var ex = findExercise(el.getAttribute("data-exmore"));
    if(!ex) return;
    var acts = [];
    if(ex.custom) acts.push({ ico:ICON_EDIT, label:t("edit"), fn:function(){ go("#exedit/"+ex.id); } });
    if(ex.custom) acts.push({ ico:ICON_SHARE, label:t("share"), fn:function(){ uebungTeilen(ex.id); } });
    if(EX_INFO[ex.id]) acts.push({ ico:ICON_INFO, label:t("infoLong"), fn:function(){ openExInfo(ex.id, false, { onChange:neu }); } });
    acts.push({ ico:P_PLUS, label:t("zpWs"), fn:function(){ exZuProgramm(ex.id, art); } });
    acts.push({ ico:ICON_TIMERBLOCK, label:t("adoptBlockTitle"), fn:function(){ adoptExercise(ex); showToast(t("adoptedBlock", { n:tplText(ex.name) })); } });
    acts.push({ ico:ICON_EYE_OFF, label:t("hideShort"), fn:function(){ libHide("ex:"+ex.id); showToast(t("hiddenToast")); neu(); } });
    openActionSheet(tplText(ex.name), acts);
  });
  bindTrash(neu);
}

/* Adresse der App ohne # und Parameter - die Seite, die man weitergeben kann */
/* Als Datei geöffnet (file://) gibt es keine teilbare Adresse - dann die veröffentlichte App */
var APP_PUBLIC_URL = "https://blocappbuilder.github.io/BLOC/";
/* Versionsnummer steht nur in sw.js: die App fragt den Service Worker danach und zeigt sie unten in den
   Einstellungen. Keine Antwort (als Datei geöffnet, Service Worker noch nicht aktiv): Zeile bleibt leer. */
var appFassung = "";
function fassungZeigen(){
  var el = document.getElementById("app-version");
  if(!el) return;
  if(IST_NATIV && NATIV_FASSUNG) appFassung = NATIV_FASSUNG;
  if(appFassung){ el.textContent = "Version "+appFassung; return; }
  var sw = navigator.serviceWorker && navigator.serviceWorker.controller;
  if(!sw || !window.MessageChannel) return;
  var kanal = new MessageChannel();
  kanal.port1.onmessage = function(e){
    if(!e.data || !e.data.fassung) return;
    appFassung = String(e.data.fassung);
    var ziel = document.getElementById("app-version");
    if(ziel) ziel.textContent = "Version "+appFassung;
  };
  try{ sw.postMessage({ frage:"fassung" }, [kanal.port2]); }catch(e){}
}
function appUrl(){
  if(!/^https?:$/.test(location.protocol)) return APP_PUBLIC_URL;
  return location.origin + location.pathname.replace(/index\.html$/, "");
}
/* Einstellungen: oben offen, was man regelmäßig braucht („Wichtig“), darunter thematisch gruppiert und zugeklappt („Mehr“).
   Aufgeklappte Gruppen bleiben offen, solange man auf der Seite bleibt (die Seite zeichnet sich bei jeder Änderung neu). */
var einstOffen = {};
/* Einstellungen: alle Gruppen und Zeilen nach demselben Muster - Symbol links, Titel (+ Zeile darunter), rechts Pfeil */
var EINST_ICON = {
  fokus:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  darstellung:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  training:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  daten:'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
  quellen:'<path d="M5 4.5h10a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z"/><path d="M5 16.5a3 3 0 0 1 3-3h10"/>',
  schutz:'<path d="M12 3l7 3v5.5c0 4.3-2.9 7.6-7 9.5-4.1-1.9-7-5.2-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
  impressum:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.5v.01"/>'
};
var ICON_UPLOAD = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M4 19h16"/></svg>';
function einstKopf(ico, titel){
  return '<div class="opt-kopf"><span class="om-ico">'+svgIcon(ico)+'</span><span class="opt-t">'+esc(titel)+'</span></div>';
}
function einstLink(href, titel, unter, ico){
  return '<a class="opt-mehr opt-link" href="'+href+'" target="_blank" rel="noopener"><span class="opt-zeile"><span class="om-ico">'+svgIcon(ico)+'</span>'+
    '<span class="meta"><span class="name">'+esc(titel)+'</span><span class="sub">'+esc(unter)+'</span></span><span class="om-chev">'+ICON_CHEV+'</span></span></a>';
}
function einstMehr(key, titel, unter, inhalt, ico, cls){
  return '<details class="opt-mehr'+(cls ? ' '+cls : '')+'" data-mehr="'+key+'"'+(einstOffen[key] ? ' open' : '')+'>'+
    '<summary>'+(ico ? '<span class="om-ico">'+svgIcon(ico)+'</span>' : '')+
      '<span class="meta"><span class="name">'+esc(titel)+'</span><span class="sub">'+esc(unter)+'</span></span>'+
      '<span class="om-chev">'+ICON_CHEV+'</span></summary>'+
    '<div class="om-inhalt">'+inhalt+'</div></details>';
}
/* Körperdaten (optional) für die Kalorien-Schätzung in der Statistik; nur lokal in den Einstellungen */
var KOERPER_PAL = [[1.4, "koerperPal1"], [1.55, "koerperPal2"], [1.75, "koerperPal3"], [2, "koerperPal4"]];   // Aktivitätsfaktor (PAL) für den Gesamtbedarf; mehr in js/23-protein.js
function koerperFormHTML(s, opt){
  var k = s.koerper || {};
  opt = opt || {};
  function feld(id, label, wert, min, max, klasse, i){
    var dez = id === "k-kg" || id === "k-geh";   // Kommazahlen: Textfeld, damit „82,5“ und „82.5“ gehen
    return '<div class="kf-zelle'+(klasse ? ' '+klasse : '')+'"><label class="koerper-feld"><span>'+esc(label)+(i || '')+'</span><input '+(dez ? 'type="text" inputmode="decimal"' : 'type="number" inputmode="numeric" min="'+min+'" max="'+max+'"')+' id="'+id+'" value="'+(wert ? esc(dez ? studioKg(wert) : String(wert)) : "")+'"></label><div class="koerper-fehler" id="'+id+'-f" role="alert" hidden></div></div>';
  }
  function gruppe(titel, inhalt){ return '<section class="kf-gruppe">'+(titel ? '<h4>'+titel+'</h4>' : '')+inhalt+'</section>'; }
  function label(key){ return '<div class="label">'+esc(t(key))+'</div>'; }
  /* Kevin 18.12.: aufgeräumt in Gruppen - Über dich, Alltag und Training, Laufen und Puls, Rücksicht */
  return '<div class="koerper-form">'+koerperInfoKnopfHTML()+
    gruppe(esc(t("kfDu")), (opt.ohneName ? '' : '<label class="koerper-feld"><span>'+esc(t("koerperName"))+'</span>'+
      '<input type="text" id="k-name" maxlength="30" autocomplete="given-name" value="'+esc(s.name || "")+'"></label>')+
      '<div class="kf-raster">'+feld("k-kg", t("koerperKg"), k.kg, 30, 250)+feld("k-cm", t("koerperCm"), k.cm, 120, 230)+feld("k-alter", t("koerperAlter"), k.alter, 10, 99)+'</div>'+
      label("koerperSex")+'<div class="seg-row" role="group">'+
      [["w", t("koerperW")], ["m", t("koerperM")], ["", t("koerperKeine")]].map(function(x){
        return '<button type="button" data-ksex="'+x[0]+'" class="'+((k.sex || "") === x[0] ? "active" : "")+'">'+esc(x[1])+'</button>'; }).join("")+'</div>')+
    gruppe(esc(t("kfAlltag")), label("koerperAktiv")+'<div class="seg-row seg-pal" role="group">'+
      KOERPER_PAL.map(function(x){
        return '<button type="button" data-kpal="'+x[0]+'" class="'+(+k.pal === x[0] ? "active" : "")+'">'+esc(t(x[1]))+'</button>'; }).join("")+'</div>'+
      label("niveauTitel")+niveauWahlHTML()+label("zielTitel")+zielWahlHTML())+
    gruppe(esc(t("kfPuls")), feld("k-hfmax", t("hfFeld"), k.hfmax, HF_MIN, HF_MAX, "kf-breit", infoIHTML("hf-feld", t("hfFeldText")))+
      feld("k-geh", t("koerperGeh"), k.gehPace, 5, 20, "kf-breit"))+
    (opt.ohneName ? '' : gruppe(esc(t("ruecksichtTitel"))+infoIHTML("rs-profil", t("ruecksichtSub")), ruecksichtWahlHTML()))+   // B-10; das i bleibt dauerhaft: es enthält den Hinweis zu Verantwortung und ärztlicher Abklärung
    '<div class="kf-hinweis">'+esc(t("koerperHint"))+'</div></div>';
}
/* Körperdaten binden (in der Statistik-Ansicht, siehe openKoerperSheet): Zahlen prüfen, nur sinnvolle Werte speichern (sonst leer = keine Schätzung) */
/* Eine Körperzahl aus ihrem Feld übernehmen (Fenster „Körperdaten“ und Einführung): leer = Wert löschen, gültig = speichern,
   sonst Fehlerzeile unter dem Feld (z. B. „Bitte 30 bis 250 kg eingeben“) und der bisherige Wert bleibt - nichts wird mehr still verworfen. */
function koerperZahl(wurzel, id, lo, hi, einheit, ziel, schluessel, ganz){
  var el = wurzel.querySelector("#"+id);
  if(!el) return;
  var roh = String(el.value).trim(), fl = wurzel.querySelector("#"+id+"-f");
  function melden(text){
    el.classList.toggle("ungueltig", !!text); el.setAttribute("aria-invalid", text ? "true" : "false");
    if(fl){ fl.hidden = !text; fl.textContent = text || ""; }
  }
  if(roh === "" && !(el.validity && el.validity.badInput)){ ziel[schluessel] = 0; melden(""); return; }
  var v = parseFloat(roh.replace(",", "."));
  if(!(v >= lo && v <= hi)){ melden(t("koerperFehler", { lo:lo, hi:hi, u:t(einheit) })); return; }
  ziel[schluessel] = ganz ? Math.round(v) : Math.round(v*10)/10;
  melden("");
}
function koerperBinden(wurzel){
  var s = state.db.settings;
  function speichern(){
    var kk = s.koerper = s.koerper || {};
    koerperZahl(wurzel, "k-kg", 30, 250, "koerperEinhKg", kk, "kg");
    koerperZahl(wurzel, "k-cm", 120, 230, "koerperEinhCm", kk, "cm", true);
    koerperZahl(wurzel, "k-alter", 10, 99, "koerperEinhJahre", kk, "alter", true);
    koerperZahl(wurzel, "k-geh", 5, 20, "koerperEinhPace", kk, "gehPace");
    var hf0 = kk.hfmax; koerperZahl(wurzel, "k-hfmax", HF_MIN, HF_MAX, "hfEinh", kk, "hfmax", true);
    if(kk.hfmax && kk.hfmax !== hf0 && runHrFormel() && Math.abs(kk.hfmax - runHrFormel()) > HF_WEIT) showToast(t("hfUngewoehnlich"));
    var nm = wurzel.querySelector("#k-name"); if(nm) s.name = String(nm.value).replace(/\s+/g, " ").trim().slice(0, 30);
    save();
  }
  ["k-name", "k-kg", "k-cm", "k-alter", "k-geh", "k-hfmax"].forEach(function(id){ var el = wurzel.querySelector("#"+id); if(el) el.addEventListener("change", speichern); });
  var nameFeld = wurzel.querySelector("#k-name"); if(nameFeld) nameFeld.addEventListener("blur", speichern);
  wurzel.querySelectorAll("[data-ksex]").forEach(function(b){
    b.addEventListener("click", function(){
      s.koerper = s.koerper || {}; s.koerper.sex = b.getAttribute("data-ksex"); save();
      wurzel.querySelectorAll("[data-ksex]").forEach(function(x){ x.classList.toggle("active", x === b); });
    });
  });
  ruecksichtBinden(wurzel);   // B-10: Rücksicht an/aus
  wurzel.querySelectorAll("[data-kpal]").forEach(function(b){
    b.addEventListener("click", function(){
      s.koerper = s.koerper || {}; s.koerper.pal = +b.getAttribute("data-kpal"); save();
      wurzel.querySelectorAll("[data-kpal]").forEach(function(x){ x.classList.toggle("active", x === b); });
    });
  });
  wurzel.querySelectorAll("input[type=number]").forEach(function(el){ el.addEventListener("blur", speichern); });
  niveauBinden(wurzel); zielBinden(wurzel); koerperInfoBinden(wurzel);
}
/* Fenster „Körperdaten“ (Person-Symbol oben rechts in der Statistik); danach zeichnet die Statistik neu */
function openKoerperSheet(nachher){
  var root = document.getElementById("overlayRoot"), s = state.db.settings;
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet"><h3>'+esc(t("koerperTitel"))+'</h3>'+
    '<p style="font-size:13px;color:var(--text-dim);margin:0 0 8px">'+esc(t("koerperSub"))+'</p>'+koerperFormHTML(s)+
    '<div class="btn-row"><button class="btn btn-secondary" data-kclose>'+esc(t("close"))+'</button></div></div></div>';
  koerperBinden(root);
  function zu(){
    var aktiv = document.activeElement; if(aktiv && aktiv.blur) aktiv.blur();   // Eingabe noch übernehmen
    root.innerHTML = ""; if(nachher) nachher();
  }
  root.querySelector("[data-kclose]").addEventListener("click", zu);
  root.querySelector(".confirm-overlay").addEventListener("click", function(ev){ if(ev.target.classList.contains("confirm-overlay")) zu(); });
}
function renderSettings(){
  var s = state.db.settings;
  function zeile(attr, name, sub){
    return '<div class="list-item" '+attr+'>'+
      '<div class="meta"><div class="name">'+name+'</div><div class="sub">'+sub+'</div></div>'+
      '<span class="chip chev">'+ICON_CHEV+'</span></div>';
  }
  app.innerHTML =
    topbar(t("settings"), { back:"#home" }) +
    '<div class="section-title">'+t("optWichtig")+'</div>'+
    '<div class="card">'+toggleRow("f-tipps", t("tippsSetting"), t("tippsSettingDesc"), tippsAn())+'</div>'+
    /* Kevin 2026-12-23: Niveau, Ziel und „Rücksicht auf“ stehen nur noch im Fenster „Körperdaten“ */
    zeile('data-koerperzeile role="button" tabindex="0"', t("koerperTitel"), t("koerperRowSub"))+
    '<div class="card">'+einstKopf(EINST_ICON.darstellung, t("appearance"))+
    '<div class="theme-pick vier">'+
      themeBtn("system",t("thSystem"))+themeBtn("light",t("thLight"))+themeBtn("dark",t("thDark"))+
    '</div>'+
    '</div>'+
    '<div class="card">'+einstKopf(EINST_ICON.training, t("optTraining"))+
      '<div class="range-row"><div class="label">'+t("volume")+' <span id="f-volume-label">'+Math.round(s.volume*100)+'%</span></div>'+
      '<input type="range" id="f-volume" min="0" max="100" step="5" value="'+Math.round(s.volume*100)+'">'+
      '<div class="range-scale"><span>0</span><span>100</span></div></div>'+
      toggleRow("f-voice",t("voice"), t("voiceDesc"), s.voice === true)+
      toggleRow("f-rpe", t("rpeSetting")+rpeInfoHTML("rpe-einst"), "", !!anstrengungModus())+
      (anstrengungModus() ? '<div class="seg-row rpe-wahl" role="group">'+["rpe", "rir"].map(function(m){
        return '<button type="button" data-rpemodus="'+m+'" class="'+(anstrengungModus() === m ? "active" : "")+'">'+(m === "rpe" ? t("rpeName") : t("rirName"))+'</button>'; }).join("")+'</div>'+faqLinkHTML("rpe") : "")+
    '</div>'+
    '<div class="card">'+einstKopf(EINST_ICON.daten, t("data"))+
      '<div class="snap-zeile" id="snap-zeile">'+snapZeileHTML()+'</div>'+
      (kannBackupTeilen() ? '<button class="btn btn-secondary" data-sharebackup>'+ICON_SHARE+' '+t("shareBackup")+'</button>' : '')+
      '<button class="btn btn-secondary" data-export>'+ICON_DOWNLOAD+' '+t("exportBackup")+'</button>'+
      '<button class="btn btn-secondary" data-import>'+ICON_UPLOAD+' '+t("importBackup")+'</button>'+
      '<input type="file" id="import-file" style="display:none">'+
      '<button class="btn btn-secondary" data-openwo>'+ICON_UPLOAD+' '+t("openWoFile")+'</button>'+
      '<input type="file" id="openwo-file" style="display:none">'+
    '</div>'+
    '<div class="section-title">'+t("optMehr")+'</div>'+
    einstMehr("timer", t("mehrTimer"), t("mehrTimerSub"),
      toggleRow("f-sound",t("sound"), "", s.sound)+
      '<div class="range-row" data-opensounds style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;">'+
        '<div><div class="label" style="margin:0 0 2px;">'+t("soundStyle")+'</div><div style="font-size:13px;color:var(--text-dim);">'+esc(soundLabel(s.soundStyle))+'</div></div>'+
        '<span class="chip chev">'+ICON_CHEV+'</span>'+
      '</div>'+
      toggleRow("f-space",t("space"), "", s.space), HOME_ICON.intervall)+
    einstMehr("sprache", t("language"), currentLang() === "en" ? "English" : "Deutsch",
      '<div class="theme-pick lang-pick">'+langBtn("de","Deutsch")+langBtn("en","English")+'</div>'+
      '<div class="label" style="margin:14px 0 6px;">'+esc(t("ansLangTitel"))+'</div>'+
      '<div class="theme-pick lang-pick">'+ansBtn("en", t("ansLangEn"))+ansBtn("app", t("ansLangApp"))+'</div>'+
      '<div class="tm-hint">'+esc(t("ansLangHint"))+'</div>',
      '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z"/>')+
    einstMehr("app", t("mehrApp"), t("mehrAppSub"),
      zeile('data-intro role="button" tabindex="0"', t("introRow"), t("introRowSub"))+
      zeile('data-nav="#hilfe" role="button" tabindex="0"', t("hilfeRow"), t("hilfeRowSub"))+
      zeile('data-nav="#install" role="button" tabindex="0"', t("installRow"), t("installRowSub"))+
      (IST_NATIV && nativPlugin("BlocGarmin") ? toggleRow("f-garmin", t("garminRow"), t("garminRowSub"), garminZustimmung() === "1") : ""),
      '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>')+
    einstLink("quellen.html", t("sourcesRow"), t("sourcesRowSub"), EINST_ICON.quellen)+
    einstLink("privacy.html", t("privacyRow"), t("privacyRowSub"), EINST_ICON.schutz)+
    einstLink("impressum.html", t("imprintRow"), t("imprintRowSub"), EINST_ICON.impressum)+
    einstMehr("loeschen", t("deleteAll"), t("mehrLoeschenSub"),
      '<button class="btn btn-danger" data-reset>'+t("deleteAll")+'</button>', '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/>', "opt-danger")+
    '<div class="empty" style="padding:20px 8px;">'+t("localNote")+'<br><small class="app-version" id="app-version"></small></div>';
  app.querySelectorAll("details[data-mehr]").forEach(function(d){
    d.addEventListener("toggle", function(){ einstOffen[d.getAttribute("data-mehr")] = d.open; });
  });

  bindCommon();

  function themeBtn(val, label, cls){
    var classes = (cls||"") + (s.theme===val ? " active" : "");
    return '<button data-theme="'+val+'" class="'+classes.trim()+'">'+label+'</button>';
  }
  function ansBtn(val, label){
    return '<button data-anslang="'+val+'" class="'+((val === "app") === (s.ansLang === "app") ? "active" : "")+'">'+label+'</button>';
  }
  function langBtn(val, label){
    return '<button data-lang="'+val+'" class="'+(currentLang()===val ? "active" : "")+'">'+label+'</button>';
  }
  app.querySelectorAll("[data-theme]").forEach(function(btn){
    btn.addEventListener("click", function(){
      s.theme = btn.getAttribute("data-theme");
      save(); applyTheme(); renderSettings();
    });
  });
  app.querySelectorAll("[data-anslang]").forEach(function(btn){
    btn.addEventListener("click", function(){ s.ansLang = btn.getAttribute("data-anslang"); save(); renderSettings(); });
  });
  app.querySelectorAll("[data-lang]").forEach(function(btn){
    btn.addEventListener("click", function(){
      s.lang = btn.getAttribute("data-lang");
      save(); applyLang(); renderSettings();
    });
  });

  app.querySelector("[data-intro]").addEventListener("click", openIntro);
  /* Test 26: Listenzeilen mit role="button" (So geht's, App auf den Home-Bildschirm, Einführung) mit Enter und Leertaste bedienbar */
  app.querySelectorAll('.list-item[role="button"]').forEach(function(el){ el.addEventListener("keydown", function(e){ if(e.target === el && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); el.click(); } }); });
  app.querySelector("[data-koerperzeile]").addEventListener("click", function(){ openKoerperSheet(function(){ renderSettings(); }); });
  app.querySelector("[data-opensounds]").addEventListener("click", function(){
    openSoundSheet(function(){ renderSettings(); });
  });

  bindToggle("f-sound", function(v){ s.sound=v; save(); });
  if(app.querySelector("#f-garmin")) bindToggle("f-garmin", garminSetzen);
  bindToggle("f-space", function(v){ s.space=v; save(); applySpace(); phaseBeep("work"); });
  bindToggle("f-voice", function(v){ s.voice=v; save(); });
  function settingsNeu(){ var y = window.scrollY; renderSettings(); window.scrollTo(0, y); }
  bindToggle("f-tipps", function(v){ s.tippsAus = !v; save(); settingsNeu(); });
  bindToggle("f-rpe", function(v){ s.anstrengung = v ? (anstrengungModus() || "rpe") : ""; save(); settingsNeu(); });
  app.querySelectorAll("[data-rpemodus]").forEach(function(b){ b.addEventListener("click", function(){ s.anstrengung = b.getAttribute("data-rpemodus"); save(); settingsNeu(); }); });

  var volEl = app.querySelector("#f-volume");
  var volLabel = app.querySelector("#f-volume-label");
  volEl.addEventListener("input", function(){
    s.volume = parseInt(volEl.value)/100;
    volLabel.textContent = volEl.value+"%";
    save();
  });
  volEl.addEventListener("change", function(){
    phaseBeep("work");
  });

  app.querySelector("[data-export]").addEventListener("click", exportBackup);
  var teilBtn = app.querySelector("[data-sharebackup]");
  if(teilBtn) teilBtn.addEventListener("click", function(){ shareBackup(); });
  bindSnapZeile();
  fassungZeigen();
  app.querySelector("[data-openwo]").addEventListener("click", function(){ app.querySelector("#openwo-file").click(); });
  app.querySelector("#openwo-file").addEventListener("change", function(ev){ var f = ev.target.files[0]; ev.target.value = ""; workoutDateiOeffnen(f); });
  app.querySelector("[data-import]").addEventListener("click", function(){
    app.querySelector("#import-file").click();
  });
  app.querySelector("#import-file").addEventListener("change", function(ev){
    var file = ev.target.files[0];
    if(!file) return;
    var reader = new FileReader();
    reader.onload = function(){
      try{
        var parsed = JSON.parse(reader.result);
        // nur echte BLOC-Sicherungen (z. B. nicht versehentlich die Sicherung des Vokabelkastens) - sonst wäre alles weg
        var istBloc = parsed && typeof parsed === "object" && !Array.isArray(parsed.cards) &&
          (Array.isArray(parsed.blocks) || Array.isArray(parsed.workouts) || Array.isArray(parsed.myWorkouts) || (parsed.settings && typeof parsed.settings === "object"));
        if(!istBloc){ showToast(t("fileError")); return; }
        var inhalt = importInhalt(parsed), aktuell = importInhalt(state.db) || { blocs:0, trainings:0 };   // Test 11, C
        if(!inhalt){ showToast(t("fileError")); return; }
        if(!inhalt.summe && hatEigenes(state.db)){ showToast(t("importLeer")); return; }
        confirmSheet(t("importQ"), t("importText")+" "+t("importVorschau", { a:inhalt.blocs, b:inhalt.trainings, c:inhalt.termine, d:aktuell.blocs, e:aktuell.trainings }), t("importBtn"), function(){
          function ersetzen(){
            var db;
            try{ db = dbAusRoh(JSON.parse(JSON.stringify(parsed))); }catch(e){ showToast(t("fileError")); return; }   // Test 26, B1: nur ein Fehler beim Lesen/Umwandeln heißt „nicht gelesen“ - die Daten bleiben dann unverändert
            state.db = db; save();
            try{ syncCustomEx(); applyTheme(); applyLang(); applySpace(); go("#home"); }
            catch(e){ try{ console.error(e); go("#settings"); }catch(e2){ location.reload(); } }   // gespeichert ist schon: beim Neuzeichnen kein „nicht gelesen“, sondern weiter in die Einstellungen
          }
          if(!hatEigenes(state.db)){ ersetzen(); return; }
          var snap = { zeit:Date.now(), daten:JSON.parse(JSON.stringify(state.db)) };   // vorher den aktuellen Stand sichern
          snapSchreiben(snap).then(function(){ snapZeit = snap.zeit; }).catch(function(){}).then(ersetzen);
        });
      }catch(e){ showToast(t("fileError")); }
    };
    reader.readAsText(file);
  });
  app.querySelector("[data-reset]").addEventListener("click", function(){
    function loeschen(){
      alleDatenLoeschen().then(function(fehlt){
        syncCustomEx(); applyTheme(); applyLang(); applySpace();
        go("#home");
        if(!fehlt.length){ showToast(t("deleteAllOk")); return; }
        var was = fehlt.map(function(k){ return t("deleteAllFehl_"+k); }).join(", ");
        confirmSheet(t("deleteAllFehlT"), t("deleteAllFehlText", { x:was }), t("deleteAllNochmal"), loeschen);
      });
    }
    confirmSheet(t("deleteAllQ"), t("deleteAllText"), t("deleteAllBtn"), loeschen);
  });
}
function toggleRow(id, label, desc, checked){
  return '<div class="toggle-row"><div><div class="label">'+label+'</div>'+(desc ? '<div class="desc">'+desc+'</div>' : '')+'</div>'+
    '<label class="switch"><input type="checkbox" id="'+id+'" '+(checked?"checked":"")+'><span class="track"></span><span class="thumb"></span></label></div>';
}
function bindToggle(id, cb){
  app.querySelector("#"+id).addEventListener("change", function(e){ cb(e.target.checked); });
}


/* „So geht's“ (#hilfe): kurze Antworten zur Bedienung, je 2–4 Schritte und ein Knopf an die richtige Stelle. Texte: hilfeFragen in texte.js
   ([Frage, [Schritte], Knopftext, Ziel]); Ziel ist ein Hash oder baukasten, intro, daten (Einstellungen, Karte „Daten“). Bedienwege geprüft am 2026-12-06. */
function renderHilfe(){
  var f = t("hilfeFragen") || [];
  app.innerHTML = topbar(t("hilfeTitel"), { back:"#settings" })+
    '<p class="hilfe-intro">'+esc(t("hilfeIntro"))+'</p>'+
    f.map(function(q, i){
      return '<details class="card hilfe-frage"><summary>'+esc(q[0])+'</summary><div class="hilfe-inhalt">'+
        q[1].map(function(s, k){ return stepRow(k + 1, esc(s)); }).join("")+
        (q[3] ? '<button type="button" class="btn btn-secondary hilfe-los" data-hilfeziel="'+i+'">'+esc(q[2])+'</button>' : '')+'</div></details>';
    }).join("");
  bindCommon();
  app.querySelectorAll("[data-hilfeziel]").forEach(function(b){ b.addEventListener("click", function(){
    var z = f[+b.getAttribute("data-hilfeziel")][3];
    if(z === "intro") return openIntro();
    if(z === "baukasten"){ katTabSetzen("baukasten"); return go("#katalog"); }
    if(z === "daten"){ go("#settings"); var d = app.querySelector("#snap-zeile"); if(d) d.scrollIntoView({ block:"center" }); return; }
    go(z);
  }); });
}
