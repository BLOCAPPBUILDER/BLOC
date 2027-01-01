"use strict";
/* ============ Freies Training (Kevin 31.12.2026) ============
   Alle Übungen mit Stern (settings.exFavs) auf einer Seite: im Studio oder unterwegs spontan ein paar davon abarbeiten, in beliebiger Reihenfolge.
   - Heute: Karte zwischen Workout-Builder und Favoriten (freiKarteHTML), Aufbau wie „Neue Woche“
   - #frei: Rubriken Generell · Fitnessstudio · Calisthenic-Park · Körpergewicht, darunter die Übungskarten; antippen = Übungskarte (#studio/<id>)
   - #freiwahl: „Übungen auswählen“, bedient wie BLOC bauen (Filter, Streifen, Suche, Bereiche), am Ende bekommen alle gewählten einen Stern
   - „Aus BLOCs übernehmen“: die Übungen eigener BLOCs bekommen einen Stern
   Gespeichert wird nichts Neues: Sätze laufen über die Übungskarte in das freie Training des Tages (trainingFrei, js/12-uebung-statistik.js). */
var freiRub = "alle";      // gewählte Rubrik, gilt bis zum Neustart
var freiWahl = [];         // „Übungen auswählen“: angetippt, aber noch nicht hinzugefügt
var freiQuery = "";
var FREI_FOTO = { alle:"img/neu-kopf-meer.webp", studio:"img/ort-fitnessstudio.jpg", cali:"img/ort-freiluft.jpg", body:"img/neu-h-brust-2.jpg" };

/* Übungen mit Stern, die es noch gibt und die nicht ausgeblendet sind, in der Reihenfolge, in der sie dazukamen */
function freiIds(){ return selArr(state.db.settings.exFavs).filter(function(id){ return !!findExercise(id) && !libHidden("ex:"+id); }); }
function freiDazu(ids){
  var l = selArr(state.db.settings.exFavs), n = 0;
  ids.forEach(function(id){ if(l.indexOf(id) < 0){ l.push(id); n++; } });
  state.db.settings.exFavs = l; save();
  return n;
}
function freiDazuText(n){ return t(n === 1 ? "frDazu1" : "frDazuN", { n:n }); }
function freiAktiv(){ return navStack.indexOf("#frei") > -1; }   // gerade von „Freies Training“ aus unterwegs
function freiInfoHTML(einmal){ return infoIHTML("freies", t("frInfo"), { links:true, einmal:!!einmal }); }

/* ---------- Karte auf Heute ---------- */
function freiKarteHTML(){
  if(fokusAus("katalog")) return "";
  var n = freiIds().length, d = trainingHeuteVon(trainingFrei());
  var sub = d.saetze ? t("frOffen", { s:trLeisteText(d.saetze, d.ex.length) }) : n ? t(n === 1 ? "frN1" : "frN", { n:n }) : t("frNoch");
  return '<div class="sec-head frei-kopf"><div class="section-title">'+esc(t("trFrei"))+'</div>'+freiInfoHTML(true)+'</div>'+
    '<div class="woche-neu frei-neu"><section class="woche schwingen" data-freiauf><div class="schw-kopf schw-neuwoche"><div><div class="schw-k">'+esc(t("frLiebling"))+'</div>'+
      '<div class="schw-neu">'+esc(t("frLos"))+'</div><div class="schw-neu-sub">'+esc(sub)+'</div></div></div>'+
      '<svg class="schw-svg" viewBox="0 0 320 62" aria-hidden="true"><path d="M8 50C40 48 52 24 84 26S132 52 164 44 206 10 240 14 288 34 312 22" fill="none" stroke="var(--schw-alt)" stroke-width="1.1" stroke-dasharray="3 2.5"/>'+
        [[84, 26], [164, 44], [240, 14]].map(function(p){ return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3.4" fill="var(--schw-punkt)" stroke="var(--accent)" stroke-width="1.5"/>'; }).join("")+'</svg>'+
      '<button type="button" class="btn btn-secondary btn-glas">'+esc(t("trFrei"))+'</button></section></div>';
}
function bindFreiKarte(){
  var k = app.querySelector("[data-freiauf]");
  if(!k) return;
  k.addEventListener("click", function(){ go("#frei"); });
  freiVorzeichnen();
}
/* Kevin 01.01.2027: die Figuren der Stern-Übungen entstehen schon auf Heute, wenn gerade nichts zu tun ist (ILLU zeichnet jede beim ersten Zugriff), dann öffnet die Seite ohne Hänger */
var freiVorUhr = 0;
function freiVorzeichnen(){
  clearTimeout(freiVorUhr);
  var ids = freiIds(), ruhe = window.requestIdleCallback ? function(f){ requestIdleCallback(f); } : function(f){ f(); };
  (function weiter(ms){
    freiVorUhr = setTimeout(function(){ ruhe(function(){
      if(navTop() !== "#home" || !ids.length) return;
      void ILLU[ids.shift()]; weiter(20);
    }); }, ms);
  })(600);
}

/* ---------- Seite ---------- */
function freiRubrikenHTML(){
  return '<nav class="fk-rubriken frei-rubriken" aria-label="'+esc(t("fkRubriken"))+'">'+["alle"].concat(TRAIN_ARTEN).map(function(r){
    var an = r === freiRub, name = (r === "alle" ? t("fkR_generell") : t("trArt_"+r)).replace("Fitnessstudio", "Fitness\u00adstudio").replace("Körpergewicht", "Körper\u00adgewicht").replace("Calisthenic", "Calis\u00adthenic").replace("Bodyweight", "Body\u00adweight");
    return '<button type="button" data-frrub="'+r+'" class="'+(an ? 'an' : '')+'" aria-pressed="'+an+'"><i style="background-image:url('+FREI_FOTO[r]+')" aria-hidden="true"></i><span>'+esc(name)+'</span></button>'; }).join("")+'</nav>';
}
/* Karte einer Übung: dieselbe Kachel wie in „BLOC bauen“ (studioKachel); heute schon Eingetragenes mit Haken, sonst der Punkt „Rücksicht auf“. Dehnübungen wie unter Mobility & Stretch */
function freiKachel(id){
  var ex = findExercise(id);
  if(exIsStretch(id)) return libExKachel(ex);
  var l = studioOffen(studioEintrag(id)), n = l ? l.s.length : 0;
  return studioKachel(id, false, n ? '<span class="fr-ok" aria-label="'+esc(satzName(n))+'">✓ '+n+'</span>' : schonKachelHTML(ex));
}
/* So viele Kacheln füllen den Bildschirm bis zur Scrollstelle y; der Rest folgt in kleinen Gruppen, sonst hakt das Öffnen (Kevin 01.01.2027) */
function freiErste(y){
  var spalten = window.innerWidth >= 640 ? Math.floor(window.innerWidth/134) : 3;
  return spalten*(Math.max(4, Math.ceil((window.innerHeight - 330)/150)) + Math.ceil((y || 0)/120));
}
var freiRestUhr = 0;
function renderFrei(y){
  if(y == null){ var st = navRueck && navStellen[navStack.length-1]; y = st && st.h === navTop() ? st.y : 0; }   // Zurück an eine Stelle weiter unten: so weit muss die Seite sofort stehen
  illuErstAb = performance.now() + 300;
  var erste = freiErste(y);   // vor dem Einfügen messen: danach müsste der Browser dafür erst alle Kacheln anordnen
  stPlanAktiv = null; stPlanBauen = false;   // freies Training: kein BLOC gilt
  var alle = freiIds();
  function passt(id){ return freiRub === "alle" || trainPasst(findExercise(id), [freiRub]); }
  var k = trainingFrei(), offen = trainingHeuteVon(k).ex.length > 0;
  app.innerHTML =
    bereichKopfNeuHTML("frei", t("trFrei"), t("frKicker"), freiInfoHTML(), { klar:true, zurueck:"#home" })+
    freiRubrikenHTML()+
    '<div class="btn-row frei-knoepfe"><button type="button" class="btn btn-secondary btn-glas" data-frwahl>'+esc(t("frAuswahl"))+'</button>'+
      '<button type="button" class="btn btn-secondary btn-glas" data-frblocs>'+esc(t("frAusBlocs"))+'</button></div>'+
    (alle.length ? '<div class="fig-grid frei-grid">'+alle.map(freiKachel).join("")+'</div>' : '')+
    '<div class="fav-platzhalter"><span class="fp-ico" aria-hidden="true">&#9734;</span><span>'+esc(t(alle.length ? "frLeerRub" : "frLeer"))+'</span></div>'+
    (offen ? trainingLeisteHTML(k) : '')+
    '<div style="height:'+(offen ? 96 : 40)+'px"></div>';
  bindCommon();
  function neu(){ var y = window.scrollY; renderFrei(y); window.scrollTo(0, y); }
  /* Rubrik: nur ein- und ausblenden, nicht neu bauen – die Figuren laufen weiter, und der Wechsel ist sofort da (Kevin 01.01.2027) */
  var grid = app.querySelector(".frei-grid"), leer = app.querySelector(".fav-platzhalter"), kacheln = grid ? [].slice.call(grid.children) : [];
  function rubrik(){
    var n = 0, rest = [];
    clearTimeout(freiRestUhr);
    kacheln.forEach(function(el){ var ok = passt(el.getAttribute("data-studio") || el.getAttribute("data-info") || el.getAttribute("data-exedit")); el.hidden = !ok || n >= erste; if(ok && n++ >= erste) rest.push(el); });
    if(rest.length) freiRestUhr = setTimeout(function weiter(){
      if(!grid.isConnected) return;
      rest.splice(0, 6).forEach(function(el){ el.hidden = false; });
      if(rest.length) freiRestUhr = setTimeout(weiter, 50);
    }, 350);
    if(grid) grid.hidden = !n;
    leer.hidden = !!n;
    app.querySelectorAll("[data-frrub]").forEach(function(b){ var an = b.getAttribute("data-frrub") === freiRub; b.classList.toggle("an", an); b.setAttribute("aria-pressed", String(an)); });
  }
  rubrik();
  app.querySelectorAll("[data-frrub]").forEach(function(b){ b.addEventListener("click", function(){ freiRub = b.getAttribute("data-frrub"); rubrik(); }); });
  app.querySelector("[data-frwahl]").addEventListener("click", function(){
    go("#freiwahl");
    if(freiRub !== "alle"){ state.db.settings.stTrain = [freiRub]; save(); renderFreiWahl(); }   // aus einer Rubrik heraus steht deren Trainingsart schon im Filter
  });
  app.querySelector("[data-frblocs]").addEventListener("click", function(){ openFreiAusBlocs(neu); });
  app.querySelectorAll("[data-exfav]").forEach(function(b){ b.addEventListener("click", function(e){ e.stopPropagation(); exFavTipp(b.getAttribute("data-exfav"), neu); }); });
  kachelKlick(app, "[data-studio]", function(el){ go("#studio/"+el.getAttribute("data-studio")); });
  app.querySelectorAll("[data-studio]").forEach(function(el){ langDruck(el, function(){ openExInfo(el.getAttribute("data-studio"), false); }); });
  app.querySelectorAll("[data-info]").forEach(function(el){ el.addEventListener("click", function(){
    libExOeffnen(el.getAttribute("data-info"), { onChange:neu });
  }); });
  app.querySelectorAll("[data-exedit]").forEach(function(el){ el.addEventListener("click", function(){ libExOeffnen(el.getAttribute("data-exedit")); }); });
  airKachelBinden();
  if(offen) trainingLeisteBinden(k, neu);
}

/* ---------- Übungen auswählen (wie BLOC bauen, am Ende steht der Stern) ---------- */
function renderFreiWahl(){
  stPlanAktiv = null; stPlanBauen = false;
  var gruppen = katalogGruppen(), da = katGruppeIds(gruppen), gueltig = {}, s = state.db.settings;
  gruppen.forEach(function(g){ gueltig[g.id] = true; });
  studioFilterAlt();
  freiWahl = freiWahl.filter(function(id){ return da[id] && !isExFav(id); });   // inzwischen gelöscht, ausgeblendet oder schon mit Stern
  var fGr = selArr(s.stGruppen).filter(function(id){ return gueltig[id]; }), fTrain = studioTrainWahl(), fAusr = studioAusrWahl(), fSchw = studioSchwWahl(), zonen = kkNorm(s.stZonen), pos = {};
  freiWahl.forEach(function(id, i){ pos[id] = [i+1]; });
  function artOk(id){ var ex = findExercise(id); return !!ex && studioFilterOk(id, fTrain, fAusr, fSchw) && (!zonen.length || zonePasst(ex, zonen)); }
  function kachel(id, kurz){
    var ex = findExercise(id); if(!ex) return "";
    var o = { bild:id, name:tplText(ex.name), attr:'data-freiex="'+id+'"', q:exSearchText(ex), cat:studioFarbe(ex), nr:pos[id] || [] };
    if(kurz) o.kurz = true; else { o.innen = schonKachelHTML(ex)+exFavBtn(id); o.unter = studioUnter(id); }
    return uebKachel(o);
  }
  var n = freiWahl.length;
  app.innerHTML =
    topbar(t("frAuswahl"), { back:"#frei" })+
    studioFilterHTML(gruppen, fGr, fTrain, fAusr, studioAnzahl(gruppen, fGr, artOk), zonen)+
    '<div class="plan-sticky plan-ablauf" id="plan-sticky"><div class="plan-sticky-kopf"><b>'+esc(t("frStreifen"))+'</b><span>'+esc(n ? planAnzahl(n) : t("frStreifenLeer"))+'</span></div>'+
      (n ? '<div class="wb-streifen">'+freiWahl.map(function(id){
        var ex = findExercise(id), name = tplText(ex.name);
        return '<button type="button" class="wb-mini" data-freiraus="'+id+'" style="--cat:'+studioFarbe(ex)+'" aria-label="'+esc(t("frRaus", { n:name }))+'">'+
          (ILLU[id] ? illuStillHTML(id, "wb-mini-illu") : (ex.custom ? '<span class="ex-symbol mini">'+exSymbol(ex)+'</span>' : ''))+'<span class="wb-mini-nr" aria-hidden="true">×</span><span class="wb-mini-name">'+esc(name)+'</span></button>'; }).join("")+'</div>' : '')+'</div>'+
    suchFeldHTML(freiQuery, "fw", t("stSearch"), true)+
    gruppen.map(function(g){
      if(fGr.length && fGr.indexOf(g.id) < 0) return "";
      var gids = g.ids.filter(artOk), auf = katOffenStd("fw-"+g.id, false), gew = gids.filter(function(id){ return pos[id]; }).length;
      return !gids.length ? "" : katZeileHTML("fw-"+g.id, katIcon(g.id), g.name, gids.length, '<div class="fig-grid">'+gids.map(function(id){ return kachel(id, !auf); }).join("")+'</div>', auf,
        (gew ? '<span class="kat-n">'+esc(t("katGewaehlt", { n:gew }))+'</span>' : '')+katSkillI(g.id), gids.every(function(id){ return exIstStudio(findExercise(id)); }));
    }).join("")+
    '<div class="empty" data-noresult style="display:none;padding:30px 20px;">'+esc(t("stNone"))+'</div><div style="height:96px"></div>'+
    '<div class="wb-leiste"><div class="wb-leiste-in"><span><b>'+esc(planAnzahl(n))+'</b></span><span class="wb-knoepfe"><button type="button" class="btn btn-primary" data-freidazu'+(n ? '' : ' disabled')+'>'+esc(t("frDazu"))+'</button></span></div></div>';
  var zur = app.querySelector("[data-back]");   // Zurück mit offener Auswahl fragt nach
  zur.removeAttribute("data-back"); zur.addEventListener("click", function(){ if(!freiWahlVerlassen()) goBack("#frei"); });
  bindCommon();
  function neu(){ var y = window.scrollY; renderFreiWahl(); window.scrollTo(0, y); }
  function sternBinden(w){ w.querySelectorAll("[data-exfav]").forEach(function(b){ b.addEventListener("click", function(e){
    e.stopPropagation(); var id = b.getAttribute("data-exfav"), k = b.closest("[data-freiex]");
    exFavTipp(id, function(){ ankerNeuZeichnen("data-freiex", id, neu, k); });
  }); }); }
  sternBinden(app);
  kachelKlick(app, "[data-freiex]", function(el){
    var id = el.getAttribute("data-freiex"), i = freiWahl.indexOf(id);
    if(isExFav(id)) return exFavTipp(id, function(){ ankerNeuZeichnen("data-freiex", id, neu, el); });   // hat schon einen Stern: dieselbe Frage wie beim Stern
    if(i > -1) freiWahl.splice(i, 1); else freiWahl.push(id);
    ankerNeuZeichnen("data-freiex", id, neu, el);
  });
  app.querySelectorAll("[data-freiex]").forEach(function(el){ var id = el.getAttribute("data-freiex"); langDruck(el, function(){ openExInfo(id, false); }); });
  app.querySelectorAll("[data-freiraus]").forEach(function(b){ b.addEventListener("click", function(){ var id = b.getAttribute("data-freiraus"); freiWahl = freiWahl.filter(function(x){ return x !== id; }); neu(); }); });
  app.querySelector("[data-freidazu]").addEventListener("click", function(){ freiWahlFertig(); goBack("#frei"); });
  var st = app.querySelector("#plan-sticky"), tb = app.querySelector(".topbar");
  if(st && tb) st.style.top = Math.max(0, Math.round(tb.getBoundingClientRect().height) - 2)+"px";
  studioFilterBinden(fGr, fTrain, fAusr, zonen, neu);
  katBinden(function(){ return freiQuery; }, function(el){ return kachel(el.getAttribute("data-freiex")); }, sternBinden);
  var q = app.querySelector("#fw-q");
  function suchen(){ applySearch(app, freiQuery); katSuche(freiQuery, false); }
  q.addEventListener("input", function(){ freiQuery = q.value; suchen(); });
  if(freiQuery) suchen();
}
function freiWahlFertig(){
  var n = freiDazu(freiWahl); freiWahl = []; freiQuery = "";
  if(n) showToast(freiDazuText(n));
}
/* Zurück (Pfeil, Geste, Taste) mit noch nicht hinzugefügter Auswahl: erst fragen. true = die Frage steht da */
function freiWahlVerlassen(){
  if(parseHash()[0] !== "freiwahl") return false;
  freiQuery = "";
  if(!freiWahl.length) return false;
  openActionSheet(t("frFrage", { u:planAnzahl(freiWahl.length) }), [
    { ico:ICON_STAR, label:t("frDazu").replace(/^★\s*/, ""), fn:function(){ freiWahlFertig(); goBack("#frei"); } },
    { ico:P_TRASH, label:t("verwerfen"), danger:true, fn:function(){ freiWahl = []; goBack("#frei"); } }
  ]);
  return true;
}

/* ---------- Aus BLOCs übernehmen ---------- */
/* Die eigenen BLOCs wie unter „BLOCs“ (js/11-bibliothek-seite.js): selbst gebaute, eigene mit Timer und aus dem Katalog dazugelegte; je BLOC seine Übungen ohne „Rücksicht auf“-Ersatz.
   Kevin 31.12.: die selbst gebauten stehen immer oben (fremd 0), darunter die aus Trainingsplänen und dem Katalog (fremd 1) */
function freiBlocs(){
  var out = [], lauf = state.db.settings.laeuferBlocs || [];
  function dazu(name, ids, at, fremd){
    ids = ids.filter(function(id, i){ return ids.indexOf(id) === i && findExercise(id) && !libHidden("ex:"+id); });
    if(ids.length) out.push({ name:name, ids:ids, at:at || 0, fremd:fremd ? 1 : 0 });
  }
  stPlaene().forEach(function(p){ if(!p.entwurf) dazu(p.name, stPlanIdsRoh(p), p.updatedAt, p.gen || lauf.indexOf(p.id) > -1); });
  (state.db.myWorkouts || []).map(normMy).forEach(function(mw){
    if(mw.ws || (mw.fromPlan && stPlanFind(mw.fromPlan))) return;
    dazu(mw.name || t("untitled"), mw.items.map(function(it){ return it.schonStatt || it.ex; }), mw.updatedAt);
  });
  blocKatalogListe().forEach(function(id){ var lw = findLibWorkout(id); if(lw && !libIstWarmDehn(lw) && !libHidden("wo:"+lw.id)) dazu(tplText(lw.name), lw.exercises.slice(), 0, true); });
  return out.sort(function(a, b){ return a.fremd - b.fremd || b.at - a.at; });
}
function openFreiAusBlocs(nachher){
  var root = document.getElementById("overlayRoot"), l = freiBlocs(), wahl = {};
  if(!l.length){ showToast(t("frKeinBloc")); return; }
  function neue(ids){ return ids.filter(function(id){ return !isExFav(id); }); }
  function zeichnen(){
    var alt = root.querySelector(".fk-liste"), oben = alt ? alt.scrollTop : 0, alle = [];
    l.forEach(function(b, i){ if(wahl[i]) neue(b.ids).forEach(function(id){ if(alle.indexOf(id) < 0) alle.push(id); }); });
    root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet fk-sheet" role="dialog" aria-label="'+esc(t("frAusBlocs"))+'"><h3>'+esc(t("frAusBlocs"))+'</h3><p>'+esc(t("frBlocsText"))+'</p><div class="fk-liste">'+
      l.map(function(b, i){
        var n = neue(b.ids).length, an = !!wahl[i];
        var kopf = l[0].fremd !== l[l.length-1].fremd && (!i || l[i-1].fremd !== b.fremd) ? '<div class="fk-kopf">'+esc(t(b.fremd ? "frBlocsFremd" : "mineMy"))+'</div>' : '';
        return kopf+'<button type="button" class="fk-zeile'+(an ? ' an' : '')+'" data-frbloc="'+i+'" aria-pressed="'+an+'"'+(n ? '' : ' disabled')+'><span>'+esc(b.name)+'<small>'+esc(planAnzahl(b.ids.length)+" · "+t(n ? "frNeu" : "frAlleDa", { n:n }))+'</small></span><i aria-hidden="true">'+(an ? '✓' : n ? '+' : '★')+'</i></button>';
      }).join("")+'</div><div class="btn-row"><button type="button" class="btn btn-secondary" data-cancel>'+esc(t("cancel"))+'</button><button type="button" class="btn btn-primary" data-ok'+(alle.length ? '' : ' disabled')+'>'+
      esc(alle.length ? t("frBlocsOk", { u:planAnzahl(alle.length) }) : t("frBlocsWahl"))+'</button></div></div></div>';
    var liste = root.querySelector(".fk-liste"); if(liste) liste.scrollTop = oben;
    root.querySelectorAll("[data-frbloc]").forEach(function(b){ b.addEventListener("click", function(){ var i = b.getAttribute("data-frbloc"); wahl[i] = !wahl[i]; zeichnen(); }); });
    root.querySelector("[data-cancel]").addEventListener("click", zu);
    root.querySelector("[data-ok]").addEventListener("click", function(){ var n = freiDazu(alle); zu(); if(nachher) nachher(); showToast(freiDazuText(n)); });
    root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) zu(); });
  }
  function zu(){ root.innerHTML = ""; }
  zeichnen();
}

/* ---------- Timer im freien Training ---------- */
/* Eine Übung mit Timer trägt hier ihre Sätze ein wie ein BLOC „Mit Timer“ (zeitSatzSchritt, js/22-satz-training.js), damit auch Körpergewicht-Übungen als Ergebnis zählen.
   Nur auf dem Weg über „Freies Training“; Dehnübungen bleiben ohne Sätze. */
function freiTimerVon(source){
  return source && source.type === "studio" && freiAktiv() && !stPlanAktiv && !exIsStretch(source.id) ? { fertig:0 } : null;
}
