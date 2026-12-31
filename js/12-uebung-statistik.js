"use strict";
/* ============ Eigene Übung anlegen / bearbeiten ============ */
var exEditVorgabe = null;   // Vorgaben für eine neue eigene Übung (z. B. aus dem Studio: Ausrüstung Fitnessstudio)
/* Test 20, K: Nachfrage vor dem Verwerfen wie im Baukasten (Pfeil oben, System-Zurück). exEditOffen = { d, vorher, speichern } des offenen Editors */
var exEditOffen = null;
function exEditVerlassenFrage(){
  var x = exEditOffen;
  if(parseHash()[0] !== "exedit" || !x) return false;
  x.lesen();
  if(JSON.stringify(x.d) === x.vorher) return false;
  openActionSheet(t("exNichtGespeichert"), [
    { ico:P_CHECK, label:t("save"), fn:function(){ x.speichern(); } },
    { ico:P_TRASH, label:t("verwerfen"), danger:true, fn:function(){ exEditOffen = null; goBack("#library"); } }
  ]);
  return true;
}
/* Ausrüstung einer eigenen Übung: dieselben Geräte in derselben Reihenfolge wie im Filter, dazu Stange und Dip-Barren. Die vier Studio-Geräte stehen in d.ger,
   in d.equip steht dafür „gym“. Ältere Übungen mit „Fitnessstudio“ ohne Gerät zeigen den Chip weiter, bis ein Gerät gewählt ist. */
function exEditGeraete(d){
  var ger = Array.isArray(d.ger) ? d.ger : [];
  return ["none"].concat(AUSR_IDS, ["bar", "dip"], d.equip.indexOf("gym") > -1 && !ger.length ? ["gym"] : []).map(function(a){
    var studio = GERAET_GYM.indexOf(a) > -1, eq = a === "kh" ? "db" : a;
    return { id:a, an:studio ? ger.indexOf(a) > -1 : d.equip.indexOf(eq) > -1, name:studio ? t("stGer_" + a) : equipName(eq), ico:studio ? STUDIO_GERAET_ICON[a] : EQUIP_ICON[eq] };
  });
}
/* „Ohne Geräte“ steht allein, „Zuhause“ gehört nur zu Körpergewicht (wie im Filter); ohne Wahl gilt „Ohne Geräte“ */
function exEditGeraetTipp(d, a){
  var studio = GERAET_GYM.indexOf(a) > -1, eq = a === "kh" ? "db" : a, STUDIO = ["gym", "db", "kb"];
  if(!Array.isArray(d.ger)) d.ger = [];
  if(a === "none"){ d.equip = ["none"]; d.ger = []; return; }
  if(studio){ d.ger = selToggle(d.ger, a); d.equip = d.equip.filter(function(x){ return x !== "gym"; }); if(d.ger.length) d.equip.push("gym"); }
  else d.equip = selToggle(d.equip, eq);
  if(d.equip.indexOf("heim") > -1){
    if(a === "heim"){ d.equip = d.equip.filter(function(x){ return STUDIO.indexOf(x) < 0; }); d.ger = []; }
    else if(studio || STUDIO.indexOf(eq) > -1) d.equip = d.equip.filter(function(x){ return x !== "heim"; });
  }
  d.equip = d.equip.filter(function(x){ return x !== "none"; });
  if(!d.equip.length) d.equip = ["none"];
}
function renderExEdit(id){
  var isNew = id === "new";
  var c = isNew ? null : findCustom(id);
  if(!isNew && !c){ goBack("#library"); return; }
  // Entwurf nur im Speicher, bis „Speichern“ getippt wird
  var d = c ? JSON.parse(JSON.stringify(c)) : Object.assign({ name:"", cats:[], muskeln:[], art:"wdh", wdh:10, equip:["none"], perSide:false, reps:3, work:30, rest:60, hint:"" }, exEditVorgabe || {});
  exEditVorgabe = null;
  if(!Array.isArray(d.muskeln)) d.muskeln = [];
  exEditOffen = { d:d, vorher:JSON.stringify(d), lesen:function(){}, speichern:function(){} };
  var ex0 = exEditOffen;
  var artX = function(){ return d.art === "wdh" ? "wdh" : "zeit"; };   // ältere eigene Übungen ohne Art laufen weiter nach Zeit
  function draw(){
    app.innerHTML =
      topbar(t(isNew ? "exNewTitle" : "exEditTitle"), { back:"#library" }) +
      '<div class="card">'+
        '<label for="x-name">'+t("exName")+'</label>'+
        '<input type="text" id="x-name" value="'+esc(d.name)+'" maxlength="40" placeholder="'+esc(t("exName"))+'">'+
        '<label>'+t("exFocus")+' <span class="lbl-hint">'+esc(t("exFocusHint"))+'</span></label>'+
        '<div class="sp-chips">'+LIB_CATS.map(function(cc){
          return '<button type="button" class="lib-chip'+(d.cats.indexOf(cc.id)>-1?' active':'')+'" data-xcat="'+cc.id+'" aria-pressed="'+(d.cats.indexOf(cc.id)>-1)+'">'+catIcon(cc.id)+esc(tplText(cc))+'</button>';
        }).join("")+'</div>'+
        '<label>'+t("exMuskeln")+' <span class="lbl-hint">'+esc(t("exMuskelnHint"))+'</span></label>'+
        '<div class="sp-chips">'+MUSKEL_GRP.map(function(g){
          var an = d.muskeln.indexOf(g.id) > -1;
          return '<button type="button" class="lib-chip'+(an ? ' active' : '')+'" data-xmg="'+g.id+'" aria-pressed="'+an+'">'+esc(t(g.key))+'</button>';
        }).join("")+'</div>'+
        '<label>'+t("exEquip")+'</label>'+
        '<div class="sp-chips">'+exEditGeraete(d).map(function(x){
          return '<button type="button" class="lib-chip'+(x.an ? ' active' : '')+'" data-xequip="'+x.id+'" aria-pressed="'+x.an+'">'+svgIcon(x.ico)+esc(x.name)+'</button>';
        }).join("")+'</div>'+
      '</div>'+
      '<div class="card">'+
        toggleRow("x-side", t("exPerSide"), t("exPerSideDesc"), d.perSide)+
        '<label>'+t("exArt")+'</label>'+
        '<div class="seg-row" role="group" aria-label="'+esc(t("exArt"))+'">'+
          '<button type="button" data-xart="wdh" class="'+(artX() === "wdh" ? 'active' : '')+'" aria-pressed="'+(artX() === "wdh")+'">'+esc(t("planEinheitWdh"))+'</button>'+
          '<button type="button" data-xart="zeit" class="'+(artX() === "zeit" ? 'active' : '')+'" aria-pressed="'+(artX() === "zeit")+'">'+esc(t("planEinheitZeit"))+'</button></div>'+
        '<label>'+t(artX() === "wdh" ? "exRecoWdh" : "exReco")+'</label>'+
        '<div class="tm-grid"><div><label>'+t(artX() === "wdh" ? "planSaetze" : "tmReps")+'</label>'+stepperHTML("x-reps", d.reps, 1, 30, 1)+'</div>'+
        (artX() === "wdh" ? '<div><label class="gross-anf">'+t("stReps")+'</label>'+stepperHTML("x-wdh", d.wdh || 10, 1, 100, 1)+'</div>' : '<div><label>'+t("tmWork")+'</label>'+stepperHTML("x-work", d.work, 5, 600, 5)+'</div>')+
        '<div><label>'+t("tmRest")+'</label>'+stepperHTML("x-rest", d.rest, 0, 300, 5)+'</div></div>'+
        '<label for="x-hint">'+t("exHint")+'</label>'+
        '<input type="text" id="x-hint" value="'+esc(d.hint||"")+'" maxlength="80" placeholder="'+esc(t("exHintPh"))+'">'+
      '</div>'+
      '<button class="btn btn-primary" data-xsave>'+ICON_SAVE+' '+t("exSave")+'</button>'+
      (isNew ? '' : '<button class="btn btn-secondary" data-xshare>'+ICON_SHARE+' '+t("share")+'</button>')+
      (isNew ? '' : '<button class="btn btn-danger" data-xdel>'+ICON_TRASH+' '+t("exDelete")+'</button>')+
      '<div style="height:60px"></div>';
    var zur = app.querySelector("[data-back]");   // Zurück fragt erst nach (Speichern, Verwerfen)
    if(zur){ zur.removeAttribute("data-back"); zur.addEventListener("click", function(){ if(!exEditVerlassenFrage()){ exEditOffen = null; goBack("#library"); } }); }
    bindCommon();
    var nameIn = app.querySelector("#x-name"), hintIn = app.querySelector("#x-hint");
    nameIn.addEventListener("input", function(){ d.name = nameIn.value; });
    hintIn.addEventListener("input", function(){ d.hint = hintIn.value; });
    function lesen(){
      d.reps = parseInt(app.querySelector("#x-reps").value)||1;
      var wk = app.querySelector("#x-work"), wd = app.querySelector("#x-wdh");
      if(wk) d.work = parseInt(wk.value)||5;
      if(wd) d.wdh = parseInt(wd.value)||10;
      d.rest = parseInt(app.querySelector("#x-rest").value)||0;
    }
    ex0.lesen = function(){ if(app.querySelector("#x-reps")) lesen(); };
    ex0.speichern = function(){ app.querySelector("[data-xsave]").click(); };
    bindSteppers(app.querySelector(".tm-grid"), lesen);
    bindToggle("x-side", function(v){ d.perSide = v; });
    app.querySelectorAll("[data-xcat]").forEach(function(b){ b.addEventListener("click", function(){
      lesen(); d.cats = selToggle(d.cats, b.getAttribute("data-xcat")); var y = window.scrollY; draw(); window.scrollTo(0, y);
    }); });
    app.querySelectorAll("[data-xmg]").forEach(function(b){ b.addEventListener("click", function(){
      lesen(); var g = b.getAttribute("data-xmg"), i = d.muskeln.indexOf(g); if(i > -1) d.muskeln.splice(i, 1); else d.muskeln.push(g); var y = window.scrollY; draw(); window.scrollTo(0, y);
    }); });
    app.querySelectorAll("[data-xart]").forEach(function(b){ b.addEventListener("click", function(){
      lesen(); d.art = b.getAttribute("data-xart"); if(d.art === "wdh" && d.rest < 60) d.rest = 60; var y = window.scrollY; draw(); window.scrollTo(0, y);
    }); });
    app.querySelectorAll("[data-xequip]").forEach(function(b){ b.addEventListener("click", function(){
      lesen(); exEditGeraetTipp(d, b.getAttribute("data-xequip")); var y = window.scrollY; draw(); window.scrollTo(0, y);
    }); });
    app.querySelector("[data-xsave]").addEventListener("click", function(){
      lesen();
      d.name = (d.name || "").trim();
      if(!d.name){ showToast(t("exNameMissing")); nameIn.focus(); return; }
      d.hint = (d.hint || "").trim();
      if(!state.db.customEx) state.db.customEx = [];
      if(isNew){ d.id = "my-"+uid(); state.db.customEx.push(d); }
      else {
        for(var i=0;i<state.db.customEx.length;i++) if(state.db.customEx[i].id===id) state.db.customEx[i] = d;
      }
      exEditOffen = null;
      save(); syncCustomEx();
      showToast(t("exSaved"));
      goBack("#library");
    });
    var shr = app.querySelector("[data-xshare]");
    if(shr) shr.addEventListener("click", function(){ uebungTeilen(id); });
    var del = app.querySelector("[data-xdel]");
    if(del) del.addEventListener("click", function(){
      confirmSheet(t("exDeleteQ"), t("exDeleteText"), t("del"), function(){
        deleteCustomExNow(id);
        goBack("#library");
      });
    });
  }
  draw();
  ex0.lesen(); ex0.vorher = JSON.stringify(d);
}

/* ============ Kurzes Trainings-Gedächtnis ============ */
/* Kein Verlauf und keine Statistik mehr (Kalender, Streak & Co. wurden entfernt). Gemerkt werden
   nur die Übungen der letzten Tage, damit „Überrasch mich“ sie meiden kann, und die Dauer für die
   schlanke Wochenzeile auf der Startseite:
   state.db.history = [{ at, ex:[Übungs-IDs], dur:Sekunden }], ältere Einträge als 14 Tage fallen weg. */
function bereichVonQuelle(src){
  var ty = src && src.type;
  if(ty === "studio") return "timer";
  if(ty === "workout" || ty === "block") return "intervall";   // eigene Timer-Workouts und Blöcke
  if(ty === "libworkout"){ var lw = findLibWorkout(src.id); return libIstWarmDehn(lw) ? "warm" : "lib"; }
  if(ty === "mine"){ var mw = (state.db.myWorkouts || []).filter(function(x){ return x.id === src.id; })[0]; return mw && (mw.ws === "warm" || mw.ws === "dehn") ? "warm" : "lib"; }
  if(ty === "exercise") return exIsMobility(src.id) ? "warm" : "lib";
  return "lib";
}
/* Wochensummen für die Statistik: Einträge, die aus dem Kurz-Verlauf fallen, wandern als Summe in settings.statW[Montag] = { bn, bs, a:{ bereich:{ n, s } } } (über Jahre) -
   so bleibt der Fortschritt über Monate sichtbar, ohne einzelne Trainings aufzubewahren. Nur lokal. */
/* Test 19, B: woher ein Timer-Workout kommt – nur der Termin mit derselben Quelle wird abgehakt */
function timerQuelle(src){
  if(src && src.type === "workout") return "tw:"+src.id;
  var r = ""; try{ r = programmRefAusQuelle(src); }catch(e){}
  return r || "?";
}
var TIMER_AB = 50;   // abgebrochen zählt ein Workout für seinen Termin erst ab der Hälfte (wie ein Satz-Training von der Uhr)
/* aus einem Termin gestartet: genau diesen merken (auch nachgeholt an einem anderen Tag), wenn das Workout dazu passt */
function timerTerminMerken(e){
  if(typeof kalTerminAktiv === "undefined" || !kalTerminAktiv || Date.now() - kalTerminAktiv.at > 43200000) return;
  var k = kalFinde(kalTerminAktiv.id);
  if(k && kalTimerPasst(k, e)){ e.tm = k.id; kalTerminAktiv = null; }
}
function logHistory(partial){
  if(!playerState || playerState.logged || blocTimerSpeichern(partial)) return;
  if(playerState.frei && playerState.frei.fertig){ playerState.logged = true; return; }   // Freies Training: es zählen die eingetragenen Sätze
  var steps = playerState.steps, idx = playerState.idx, ex = [], work = 0, dur = 0, iv = 0;
  steps.slice(0, idx+1).forEach(function(st, i){
    if(i < idx || st.phase === "done") dur += st.duration || 0;
    if(st.phase === "work" && i < idx) iv++;   // erledigte Arbeitsphasen (Intervalle)
    if(st.phase!=="work" || !st.ex) return;
    work += st.duration;
    if(ex.indexOf(st.ex) < 0) ex.push(st.ex);
  });
  if(partial && work < 60) return;   // kurz reingeschnuppert zählt nicht
  playerState.logged = true;
  pruneHistory(state.db);
  var eintrag = { at:Date.now(), ex:ex, dur:dur, b:bereichVonQuelle(playerState.source), q:timerQuelle(playerState.source) };
  if(eintrag.b === "intervall") eintrag.iv = iv;   // Meine Woche zeigt die Intervalle der Woche (Kevin 15.12.)
  if(partial){ var soll = steps.reduce(function(a, st){ return a + (st.duration || 0); }, 0); eintrag.p = soll ? Math.min(99, Math.round(100*dur/soll)) : 0; if(eintrag.p < TIMER_AB) eintrag.f = 1; }
  timerTerminMerken(eintrag);
  state.db.history.push(eintrag);
  save();
}
/* B-06: eine Zählregel für Heute (Meine Woche), Fortschritt (Kacheln, Wochenreihe) und alles, was Trainings zählt.
   Ein Satz-Training zählt erst, wenn es gespeichert ist (Verlaufseintrag mit studio, aber an dem Tag kein gespeichertes Training → zählt nirgends). */
function verlaufGezaehlt(){
  var gespeichert = {}; (typeof einheitenListe === "function" ? einheitenListe() : []).forEach(function(x){ if(x && x.tag) gespeichert[x.tag] = 1; });
  return (state.db.history || []).filter(function(e){ return e && !(e.studio && !gespeichert[kalTagKey(e.at)]); });
}
/* Übungen der letzten n Tage (für den Generator) */
/* Wochenzeile: welche Tage (Mo–So) trainiert, wie oft und wie lange - ohne Statistik, nur ein Blick */
function wocheDaten(basis){   // basis: ein Tag der gewünschten Woche (Voreinstellung: heute)
  var d = basis ? new Date(basis) : new Date(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);   // Montag 0:00
  var start = d.getTime(), schluessel = [];
  /* Test 26, F1: Tage über das Kalenderdatum, nicht über feste 24 Stunden - die Herbstwoche hat 169 Stunden, sonst fiele Sonntag 23:20 aus der Woche */
  for(var k = 0; k < 7; k++){ var dk = new Date(start); dk.setDate(dk.getDate() + k); schluessel.push(kalTagKey(dk)); }
  var tage = [0,0,0,0,0,0,0], min = [0,0,0,0,0,0,0], n = 0, sek = 0;
  /* Test 7 S6: ein abgebrochenes Satz-Training (Verlaufseintrag mit studio, aber nichts gespeichert) zählt wie im Kalender nicht als Training */
  besucheAlle(verlaufGezaehlt()).forEach(function(b){   // ein Besuch = ein Training (Timer bis 2 Stunden Abstand, die Zwischenzeit zählt mit)
    if(b.von < start) return;
    var tag = schluessel.indexOf(kalTagKey(b.von));
    if(tag < 0) return;
    tage[tag] = 1; n++; sek += b.s; min[tag] += b.s/60;
  });
  var hi = schluessel.indexOf(kalTagKey(Date.now()));
  return { tage:tage, min:min, n:n, sek:sek, heute:hi >= 0 && hi <= 6 ? hi : -1, start:start };
}
/* Meine Woche als Karte: Tage (gefüllt = trainiert, Ring = im Kalender geplant), Anzahl, Dauer, Geplantes. Auf der Startseite führt sie in den Kalender;
   im Kalender (opt.kal) steht dieselbe Karte oben, ein Tipp auf einen Tag springt dorthin. opt: { basis, titel, kal } */
function wocheHTML(opt){
  opt = opt || {};
  var w = wocheDaten(opt.basis), namen = t("weekDays").split(" "), plan = [0,0,0,0,0,0,0], keys = [], geplant = 0;
  for(var i = 0; i < 7; i++){
    var dd = new Date(w.start); dd.setHours(12, 0, 0, 0); dd.setDate(dd.getDate() + i);
    keys.push(typeof kalTagKey === "function" ? kalTagKey(dd) : "");
    if(typeof kalAn === "function"){ plan[i] = kalAn(keys[i]).filter(function(e){ return !kalErledigt(e); }).length; geplant += plan[i]; }
  }
  var dauer = w.sek >= 60 ? " · "+fmtDuration(Math.round(w.sek/60)*60) : "";   // unter einer Minute keine Zeitangabe
  var teile = [];
  if(w.n) teile.push((w.n === 1 ? t("weekOne") : t("weekN", { n:w.n }))+dauer);
  if(geplant) teile.push(t("kalGeplant", { n:geplant }));
  var summe = teile.length ? teile.join(" · ") : t("weekNone"), titel = opt.titel || t("weekTitle");
  var tage = w.tage.map(function(an, i){
    return '<span class="wo-tag'+(an ? ' an' : '')+(plan[i] && !an ? ' plan' : '')+(i === w.heute ? ' heute' : '')+'"'+(opt.kal ? ' data-kalgoto="'+keys[i]+'" role="button" tabindex="0"' : '')+'><i></i><small>'+esc(namen[i] || "")+'</small></span>';
  }).join("");
  if(!opt.kal && stilNeu()) return schwingenHTML(w, keys, titel, summe, geplant, plan);
  var kopf = '<span class="wo-links"><b class="wo-titel">'+esc(titel)+'</b><span class="wo-summe">'+esc(summe)+'</span></span>';
  if(opt.kal) return '<div class="woche woche-kal">'+kopf+'<span class="wo-tage">'+tage+'</span></div>';
  return '<div class="woche woche-link" data-wocheauf="1" role="button" tabindex="0" aria-label="'+esc(titel+": "+summe+" – "+t("tabKalender"))+'">'+kopf+
    '<span class="wo-tage" aria-hidden="true">'+tage+'</span><span class="wo-chev" aria-hidden="true">&#8250;</span></div>';
}
/* Geschätzte Minuten eines Lauf- bzw. Fahrt-Termins (Test 21, B): mit Strecke = km × Ø-Pace der letzten 5 eigenen Läufe (ohne Intervalle),
   ersatzweise die Ziel-Pace, sonst 6:30 /km bzw. 2:30 /km beim Rad; ohne Strecke die geplanten Minuten. 0 = nicht bekannt */
function kalLaufMin(e){
  if(!(e.km > 0)) return (typeof kalGehMin === "function" && kalGehMin(e)) || e.min || 0;
  var rad = !!e.rad, l = (state.db.settings.runs || []).filter(function(x){
    return (rad ? runIstRad(x) : runIstLauf(x)) && !runHatIv(x) && x.dist >= 1000 && x.dur > 0; }).sort(function(a, b){ return a.at - b.at; }).slice(-5);
  var dur = 0, dist = 0; l.forEach(function(x){ dur += x.dur; dist += x.dist; });
  var z = !rad && typeof runZielEinst === "function" ? runZielEinst() : null;
  var sProKm = dist ? dur/dist : z && z.pace > 0 ? z.pace : rad ? 150 : 390;   // dur in ms, dist in m: ms/m = s/km
  return e.km*sProKm/60;
}
/* Meine Woche (Kevin 15.12.): Wochenwerte je Disziplin neben Trainings und Geplant - gestemmtes Gewicht (Volumen der gespeicherten Trainings,
   kg × Wdh. der Arbeitssätze), Kilometer je Art (Laufen, Rad, Gehen) und Intervalle (erledigte Arbeitsphasen der Timer-Workouts).
   Nur, was es in dieser Woche gibt; blass davor steht der Wert der Vorwoche. start: Montag 0:00 der Woche */
function wochePlus(start, n){ var d = new Date(start); d.setDate(d.getDate() + n); return d.getTime(); }   // ganze Tage weiter, auch über die Zeitumstellung
function wocheWerte(start){
  var ende = wochePlus(start, 7), r = { kg:0, lauf:0, rad:0, geh:0, iv:0 };
  einheitenListe().forEach(function(x){ if(x && x.at >= start && x.at < ende) r.kg += +x.vol || 0; });
  (state.db.settings.runs || []).forEach(function(x){
    if(!x || !(x.at >= start && x.at < ende) || !(x.dist > 0)) return;
    r[x.art === "rad" ? "rad" : x.art === "gehen" ? "geh" : "lauf"] += x.dist;   // wie runIstRad / runIstGeh
  });
  (state.db.history || []).forEach(function(e){ if(e && e.b === "intervall" && e.at >= start && e.at < ende) r.iv += verlaufIntervalle(e); });
  return r;
}
/* Wochenauswertung zum Aufklappen: wocheWerte plus Drücken/Ziehen (Muskelzonen der Übungen im Kurz-Verlauf dieser Woche) */
function wocheDetail(start){
  var r = wocheWerte(start), ende = wochePlus(start, 7), ids = [];
  (state.db.history || []).forEach(function(e){ if(e && e.at >= start && e.at < ende && e.ex) e.ex.forEach(function(id){ ids.push(id); }); });
  var b = typeof ddBalance === "function" ? ddBalance(ids) : { push:0, pull:0 };
  r.push = b.push; r.pull = b.pull;
  return r;
}
var wocheMehrAuf = false;   // Wochenauswertung auf Heute aufgeklappt (nur innerhalb des Besuchs)
/* zeit: Trainingszeit in Sekunden [diese, letzte, beste Woche] – erste Zeile, mit feinen Strichen in den Linienfarben (Kevin 2026-12-25) */
function wocheMehrHTML(start, best, bestLetzte, zeit){
  var komma = currentLang() === "en" ? "." : ",", sp = [wocheDetail(start), wocheDetail(wochePlus(start, -7)), best ? (best.d || null) : null];
  function dez(v, st){ return (Math.round(v*Math.pow(10, st))/Math.pow(10, st)).toFixed(st).replace(".", komma); }
  var tonnen = sp.some(function(r){ return r && r.kg >= 1000; });
  var zeilen = [
    [t("schwGestemmt")+(tonnen ? " (t)" : " (kg)"), function(r){ return r.kg > 0 ? (tonnen ? dez(r.kg/1000, 1) : String(Math.round(r.kg))) : "–"; }],
    [t("schwIntervalle"), function(r){ return r.iv > 0 ? String(Math.round(r.iv)) : "–"; }],
    [t("schwKm")+" (km)", function(r){ return r.lauf > 0 ? dez(r.lauf/1000, 1) : "–"; }],
    [t("schwDZ"), function(r){ var g = r.push + r.pull; return g > 0 ? (Math.round(r.pull*100/g))+" : "+(100 - Math.round(r.pull*100/g)) : "–"; }]
  ];
  var kopf = '<span></span><span class="sm-k a">'+esc(t("schwDiese"))+'</span><span class="sm-k b">'+esc(t("schwLetzte"))+'</span><span class="sm-k c">'+esc(t(bestLetzte ? "schwBesteLetzte" : "schwBeste"))+'</span>';
  var out = '<div class="schw-mehr-raster">'+kopf, zMax = Math.max.apply(null, zeit.map(function(s){ return s || 0; }));
  out += '<b class="sm-l sm-z">'+esc(t("schwZeit"))+'</b>'+zeit.map(function(s, i){
    var m = Math.round((s || 0)/60);
    return '<span class="sm-z'+(i === 0 ? ' sm-a' : '')+'">'+(m > 0 ? Math.floor(m/60)+":"+(m%60 < 10 ? "0" : "")+m%60+'<small>'+esc(t("schwStd"))+'</small><i class="'+"abc".charAt(i)+'" style="width:'+Math.max(6, Math.round(100*s/zMax))+'%"></i>' : "–")+'</span>';
  }).join("");
  zeilen.forEach(function(z){
    out += '<b class="sm-l">'+esc(z[0])+'</b>'+sp.map(function(r, i){ return '<span class="'+(i === 0 ? 'sm-a' : '')+'">'+(r ? esc(z[1](r)) : "–")+'</span>'; }).join("");
  });
  return out+'</div>';
}
/* Intervalle eines Timer-Eintrags: seit 2026-12-15 gespeichert (iv), ältere Einträge aus dem Timer-Workout geschätzt (bei Abbruch anteilig) */
function verlaufIntervalle(e){
  if(e.iv >= 0) return e.iv;
  var q = String(e.q || ""), w = q.indexOf("tw:") === 0 ? findWorkout(q.slice(3)) : null, n = 0;
  if(!w) return 0;
  try { n = buildSteps(w).filter(function(st){ return st.phase === "work"; }).length; } catch(err){ return 0; }
  return e.p ? Math.round(n*e.p/100) : n;
}
function wochePlusHTML(start){
  var jetzt = wocheWerte(start), vor = wocheWerte(wochePlus(start, -7)), komma = currentLang() === "en" ? "." : ",", out = "";
  function zahl(v, st){ return (st ? (Math.round(v*Math.pow(10, st))/Math.pow(10, st)).toFixed(st) : String(Math.round(v))).replace(".", komma); }
  function wert(k, label){
    var a = jetzt[k], b = vor[k];
    if(!(a > 0)) return;   // nur, was es diese Woche gibt
    var tx, einh = "", fa, fb;
    if(k === "kg"){ var tonnen = Math.max(a, b) >= 1000; einh = tonnen ? "t" : "kg"; fa = tonnen ? zahl(a/1000, a >= 100000 ? 0 : 1) : zahl(a); fb = tonnen ? zahl(b/1000, b >= 100000 ? 0 : 1) : zahl(b); }
    else if(k === "iv"){ fa = zahl(a); fb = zahl(b); }
    else { einh = "km"; fa = zahl(a/1000, a >= 100000 ? 0 : 1); fb = zahl(b/1000, b >= 100000 ? 0 : 1); }
    tx = b > 0 ? t("schwVorwoche", { w:fb+(einh ? " "+einh : "") }) : "";
    out += '<div class="plus"'+(tx ? ' title="'+esc(tx)+'"' : '')+'><b>'+(b > 0 ? '<i>'+esc(fb)+'</i>' : '')+esc(fa)+(einh ? '<small>'+esc(einh)+'</small>' : '')+'</b><span>'+esc(t(label))+'</span></div>';
  }
  wert("kg", "schwGestemmt"); wert("lauf", "schwLaufen"); wert("rad", "schwRad"); wert("geh", "schwGehen"); wert("iv", "schwIntervalle");
  return out;
}
/* Beste Woche (Kevin 18.12., statt der vorletzten): die abgeschlossene Woche mit der meisten Trainingszeit. Der Kurz-Verlauf reicht nur 31 Tage,
   darum merkt sich settings.besteWoche den Stand; solange die Woche noch im Verlauf liegt, wird sie neu gerechnet (Gelöschtes zählt dann nicht mehr). */
function wocheBeste(start){
  var s = state.db.settings, grenze = Date.now() - histKeepDays()*86400000, alt = s.besteWoche;
  var b = alt && alt.sek > 0 && alt.start < grenze && Array.isArray(alt.min) ? alt : null;
  for(var k = 1; k <= 4; k++){
    var x = wocheDaten(new Date(start - (7*k - 3)*86400000));
    if(x.start >= grenze && x.n && (!b || x.sek > b.sek)) b = { start:x.start, min:x.min.map(function(m){ return Math.round(m); }), sek:Math.round(x.sek), d:wocheDetail(x.start) };
  }
  if(JSON.stringify(b) !== JSON.stringify(alt || null)){ if(b) s.besteWoche = b; else delete s.besteWoche; save(); }
  return b;
}
/* Test-Design „Neu“: Meine Woche als Schwingen - Minuten je Tag als weiche Fläche, darunter die zwei Wochen davor; heute Geplantes gestrichelt.
   Gleiche Daten wie die Tagespunkte (ein Besuch = ein Training), ein Tipp führt wie bisher in den Kalender. */
/* Test 27, G5: geplante Minuten eines Trainingsplan-Termins – die beim Anlegen gewählte Dauer, sonst die Summe der Teile */
function progTerminMin(e){
  var pg = e && (e.prog || e.art === "programm") ? programmFinde(e.prog ? e.prog.id : e.ref) : null;
  if(!pg) return 0;
  var assi = pg.assi || (pg.gruppe && typeof paGruppe === "function" ? (paGruppe(pg.gruppe).filter(function(q){ return q.assi; })[0] || {}).assi : null);
  if(assi && +assi.dauer > 0) return +assi.dauer;
  var sek = (pg.items || []).reduce(function(x, ref){ var o = progEintrag(ref); try { return x + (o.art ? kalDauerOrt(o).sek : 0); } catch(err){ return x; } }, 0);
  return Math.round(sek/60);
}
function schwingenHTML(w, keys, titel, summe, geplant, plan){
  var namen = t("weekDays").split(" "), d2 = new Date(w.start - 4*86400000);
  var wv = wocheDaten(d2), best = wocheBeste(w.start), gleich = !!best && best.start === wv.start, vor1 = wv.min, vor2 = best ? best.min : [0,0,0,0,0,0,0], jetzt = w.min.slice();
  var heuteMin = 0;
  if(w.heute > -1 && typeof kalAn === "function") kalAn(keys[w.heute]).filter(function(e){ return !kalErledigt(e); }).forEach(function(e){
    var sek = 0; try { sek = kalDauerOrt(e).sek; } catch(err){}
    var lauf = !sek && e.art === "run" ? kalLaufMin(e) : 0, prog = !sek && !lauf ? progTerminMin(e) : 0;
    heuteMin += sek ? sek/60 : lauf || prog || e.min || 30;
  });
  heuteMin = Math.round(heuteMin);
  var W = 320, H = 118, B = H - 12, maxV = Math.max(40, Math.max.apply(null, jetzt.concat(vor1, vor2, [jetzt[w.heute] + heuteMin || 0])));
  function x(i){ return 14 + i*(W - 28)/6; }
  function y(v){ return B - Math.min(v, maxV)/maxV*(H - 34); }
  function kurve(p){
    var d = "M"+p[0][0]+" "+p[0][1];
    for(var i = 0; i < p.length - 1; i++){
      var p0 = p[i-1] || p[i], p1 = p[i], p2 = p[i+1], p3 = p[i+2] || p2;
      d += " C"+(p1[0]+(p2[0]-p0[0])/6).toFixed(1)+" "+Math.min(B, p1[1]+(p2[1]-p0[1])/6).toFixed(1)+","+(p2[0]-(p3[0]-p1[0])/6).toFixed(1)+" "+Math.min(B, p2[1]-(p3[1]-p1[1])/6).toFixed(1)+","+p2[0].toFixed(1)+" "+p2[1].toFixed(1);
    }
    return d;
  }
  function pkt(v){ return v.map(function(m, i){ return [x(i), y(m)]; }); }
  function flaeche(v, fill, stroke, sw){ var k = kurve(pkt(v)); return '<path d="'+k+' L'+x(6)+' '+B+' L'+x(0)+' '+B+'Z" fill="'+fill+'"/><path d="'+k+'" fill="none" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linecap="round"/>'; }
  var bis = w.heute > -1 ? w.heute : 6, ist = jetzt.map(function(m, i){ return i > bis ? 0 : m; });
  var svg = '<svg class="schw-svg" viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><defs>'+
    '<linearGradient id="schwA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".32"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient>'+
    '<linearGradient id="schwB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--schw-alt)" stop-opacity=".26"/><stop offset="1" stop-color="var(--schw-alt)" stop-opacity="0"/></linearGradient></defs>'+
    /* Strichdicken wie im Favoriten-Rad: 1 und 1.8. Beste Woche in der Farbe der letzten, fein gestrichelt; die letzte bleibt immer durchgezogen (Kevin 2026-12-25) */
    (best && !gleich ? '<path class="schw-best" d="'+kurve(pkt(vor2))+'" fill="none" stroke="var(--schw-alt)" stroke-width="1.1" stroke-dasharray="3 2.5"/>' : "") +
    flaeche(vor1, "url(#schwB)", "var(--schw-alt)", 1) +
    flaeche(ist, "url(#schwA)", "var(--accent)", 1.8);
  if(heuteMin && w.heute > -1){
    var b = [x(w.heute), y(ist[w.heute] + heuteMin)], a = ist[w.heute] >= 1 || !w.heute ? [x(w.heute), y(ist[w.heute])] : [x(w.heute-1), y(ist[w.heute-1])];
    svg += '<path d="M'+a[0]+' '+a[1]+' L'+b[0]+' '+b[1]+'" stroke="var(--schw-plan)" stroke-width="1.4" stroke-dasharray="3 4" fill="none"/>'+
      '<circle cx="'+b[0]+'" cy="'+b[1]+'" r="3.8" fill="var(--schw-punkt)" stroke="var(--accent)" stroke-width="1.2" stroke-dasharray="2 2"/>'+
      // mittig über dem Punkt, sonst liegt die Schrift auf der Kurve der letzten Woche; am Rand und neben der Zahl von heute seitlich
      '<text x="'+(!w.heute ? b[0]+8 : w.heute === 6 ? b[0]+6 : ist[w.heute] >= 1 ? b[0]-6 : b[0])+'" y="'+(b[1]-9)+'" text-anchor="'+(!w.heute ? 'start' : w.heute === 6 || ist[w.heute] >= 1 ? 'end' : 'middle')+'" class="schw-t2">'+esc(t("schwHeute", { n:heuteMin }))+'</text>';
  }
  ist.forEach(function(m, i){ if(m >= 1 && i <= bis) svg += '<circle cx="'+x(i)+'" cy="'+y(m)+'" r="3.4" fill="var(--schw-punkt)" stroke="var(--accent)" stroke-width="1.5"/><text x="'+x(i)+'" y="'+(y(m)-10)+'" text-anchor="middle" class="schw-t">'+Math.round(m)+'′</text>'; });
  svg += '</svg>';
  var std = Math.floor(w.sek/3600), mi = Math.round((w.sek % 3600)/60), plus = "";   // Kevin 2026-12-22: Gewicht und Intervalle nur noch in der aufgeklappten Wochenauswertung
  var gross = w.sek >= 3600 ? std+":"+(mi < 10 ? "0" : "")+mi : String(Math.round(w.sek/60)), einh = w.sek >= 3600 ? t("schwStd") : t("schwMin");
  /* Geplante Tage (Kalender, noch nicht erledigt) bekommen einen Kreis um den Buchstaben (Kevin 2026-12-07) */
  var tage = namen.map(function(n, i){ var k = (i === w.heute ? 'h' : '')+(plan && plan[i] ? ' p' : ''); return '<span'+(k ? ' class="'+k.trim()+'"' : '')+(plan && plan[i] ? ' title="'+esc(t("schwGeplant"))+'"' : '')+'>'+esc(n)+'</span>'; }).join("");
  return '<div class="woche woche-link schwingen'+(wocheMehrAuf ? ' auf' : '')+'" data-wocheauf="1" role="button" tabindex="0" aria-expanded="'+wocheMehrAuf+'" aria-label="'+esc(titel+": "+summe+" – "+t(wocheMehrAuf ? "schwMehrZu" : "schwMehrAuf"))+'">'+
    (w.n
      ? '<div class="schw-kopf'+(plus ? ' mit-plus' : '')+'"><div><div class="schw-k">'+esc(titel)+'</div><div class="schw-gross">'+gross+'<small>'+esc(einh)+'</small></div></div>'+
        '<div class="schw-stat"><div><b>'+w.n+'</b><span>'+esc(t("schwTrainings"))+'</span></div><div><b>'+geplant+'</b><span>'+esc(t("schwGeplant"))+'</span></div>'+plus+'</div></div>'
      // Idee 2 (Kevin 14.12.): ohne Training in dieser Woche keine große Null, sondern „Neue Woche“ mit dem Geplanten bzw. dem Wochenziel
      : '<div class="schw-kopf schw-neuwoche"><div><div class="schw-k">'+esc(titel)+'</div><div class="schw-neu">'+esc(t("schwNeueWoche"))+'</div>'+
        '<div class="schw-neu-sub">'+esc(geplant ? t(geplant === 1 ? "schwNeuGeplant1" : "schwNeuGeplant", { n:geplant }) : t("schwNeuZiel", { n:clamp(Math.round(+state.db.settings.wochenZiel) || 3, 1, 7) }))+'</div></div></div>')+
    svg+'<div class="schw-tage">'+tage+'</div>'+
    '<div class="schw-leg"><span><i class="a"></i>'+esc(t("schwDiese"))+'</span><span><i class="b"></i>'+esc(t(gleich ? "schwBesteLetzte" : "schwLetzte"))+'</span>'+(best && !gleich ? '<span><i class="c"></i>'+esc(t("schwBeste"))+'</span>' : "")+(geplant ? '<span><i class="p"></i>'+esc(t("schwGeplant").toLowerCase())+'</span>' : '')+'</div>'+
    '<div class="schw-mehr"><div>'+wocheMehrHTML(w.start, best, gleich, [w.sek, wv.sek, best ? best.sek : 0])+'</div></div><div class="schw-griff" aria-hidden="true"><svg viewBox="0 0 24 12"><path d="M6 3l6 6 6-6"/></svg></div></div>';
}
/* ============ Statistik ============
   Alles aus den lokal gespeicherten Daten, nichts verlässt das Gerät. Zeigt nur Bereiche, die im Fokus (Einstellungen) eingeschaltet sind;
   der in den letzten 4 Wochen am meisten genutzte steht oben. Grundlage: Kurz-Verlauf (31 Tage) + Wochensummen (statW), bei Run die Läufe selbst. */
var statKalOffen = false;   // Kalender startet zugeklappt (nur innerhalb des Besuchs gemerkt)
var statOffen = {};   // auf- oder zugeklappte Karten (WHO, Bereiche) innerhalb des Besuchs; ohne Eintrag gilt die Voreinstellung
var statFortAnz = 6;   // wie viele Kacheln im Logbuch stehen (Mehr anzeigen: +12)
/* Große Bestätigung nach „Satz eintragen“: Haken und Satz in der Bildschirmmitte, verschwindet von selbst (fängt keine Berührungen ab) */
function satzFeedback(n, text, rekord){
  var alt = document.getElementById("satz-fb"); if(alt) alt.remove();
  var d = document.createElement("div");
  d.id = "satz-fb"; d.className = "satz-fb"+(rekord ? " rekord" : ""); d.setAttribute("role", "status");
  d.innerHTML = '<div class="sfb-haken">'+(rekord ? '★' : '✓')+'</div><div class="sfb-text"><b>'+esc(t("stSatzGespeichert", { n:n }))+'</b><span>'+esc(text)+'</span>'+
    (rekord ? '<em>'+esc(t("stSatzRekord"))+'</em>' : '')+'</div>';
  document.body.appendChild(d);
  setTimeout(function(){ d.classList.add("weg"); }, 900);
  setTimeout(function(){ d.remove(); }, 1300);
}
/* Logbuch (Path › Deep Dive, zugeklappt): Fortschritt je Übung - erstes gegen heutiges Bestgewicht (ohne Gewicht: Wiederholungen) als Kacheln mit der bewegten Figur.
   Die Chips filtern nach Rubrik (Brust, Rücken … wie im Übungskatalog) und zeigen, wo wie viel geschafft ist; ein Tipp auf die Kachel öffnet die Auswertung der Übung,
   „Schließen“ führt wieder zu den Kacheln (ein Schritt zurück). */
var statFortGr = "";   // gewählte Rubrik des Logbuchs ("" = alle)
function statFortRubrik(ex){ var g = katGruppeVon(ex); return g === "eigene" ? (katBereichEigene(ex) || "eigene") : g; }
function statFortRubrikName(id){ var g = KAT_GRUPPEN.filter(function(x){ return x.id === id; })[0]; return g ? t(g.key) : t("stOwn"); }
var statFortModus = "gew";   // Verlauf im Logbuch: "gew" (Top-Gewicht) | "wdh" (Wiederholungen) | "vol" (Volumen)
var statFortGran = "woche";   // Zeitraum je Balken: "woche" | "monat" | "jahr"
/* Verlauf über die Zeit (wie „Verlauf“ im Fortschritt): je Woche/Monat/Jahr das schwerste Arbeitsgewicht, die Wiederholungen oder das Volumen aller Übungen der gewählten Rubrik */
function statFortVerlaufHTML(){
  var alle = studioAlle(), logs = [];
  Object.keys(alle).forEach(function(id){
    var ex = findExercise(id); if(!ex || (statFortGr && statFortRubrik(ex) !== statFortGr)) return;
    ((alle[id] && alle[id].log) || []).forEach(function(l){ if(arbeitsSaetze(l).length) logs.push(l); });
  });
  if(!logs.length) return "";
  var fr = Math.min.apply(null, logs.map(function(l){ return l.at; })), mo = new Date(); mo.setHours(0, 0, 0, 0); mo.setDate(mo.getDate() - (mo.getDay() + 6) % 7);
  /* Test 23, A: Trainings nach „heute“ (Datum am Handy zurückgestellt, Sicherung von einem Gerät mit falschem Datum) – die Wochen laufen bis zum letzten Training */
  var bisW = new Date(Math.max(mo.getTime(), Math.max.apply(null, logs.map(function(l){ return l.at; })))); bisW.setHours(0, 0, 0, 0); bisW.setDate(bisW.getDate() - (bisW.getDay() + 6) % 7);
  var weeks = [], wk = new Date(Math.min(fr, mo.getTime())); wk.setHours(0, 0, 0, 0); wk.setDate(wk.getDate() - (wk.getDay() + 6) % 7);
  for(; wk.getTime() <= bisW.getTime() && weeks.length < 1040; wk.setDate(wk.getDate() + 7)) weeks.push({ ab:wk.getTime(), n:0, s:0, a:{} });
  var reihe = statBuckets(statFortGran === "woche" ? weeks.slice(-104) : weeks, statFortGran, statFortGran === "woche" ? 8 : statFortGran === "monat" ? 6 : 3);
  var vals = reihe.map(function(b){
    var top = 0, wdh = 0, vol = 0;
    logs.forEach(function(l){
      if(l.at < b.ab || l.at >= b.bis) return;
      arbeitsSaetze(l).forEach(function(x){
        if(x[0] > top) top = x[0];
        if(x[4] !== 1){ wdh += x[1]; vol += x[0]*x[1]; }   // Haltezeiten (Sekunden) zählen nicht als Wiederholungen
      });
    });
    return statFortModus === "gew" ? top : statFortModus === "wdh" ? wdh : vol;
  });
  function kurz(v){ return statFortModus === "vol" && v >= 1000 ? String(Math.round(v/100)/10).replace(".", ",")+"t" : statFortModus === "gew" ? studioKg(Math.round(v*10)/10) : String(Math.round(v)); }
  function knopf(attr, wert, aktivWert, text){ return '<button type="button" data-'+attr+'="'+wert+'" class="'+(aktivWert === wert ? 'active' : '')+'">'+esc(text)+'</button>'; }
  var einheit = t(statFortGran === "woche" ? "statUWoche" : statFortGran === "monat" ? "statUMonat" : "statUJahr");
  return '<div class="sk-kopf sf-verlauf"><b>'+esc(t("statVerlauf"))+'</b><span class="stat-seg">'+
      knopf("sfmod", "gew", statFortModus, t("statFortMod_gew"))+knopf("sfmod", "wdh", statFortModus, t("wdhKurz"))+knopf("sfmod", "vol", statFortModus, t("statFortMod_vol"))+'</span></div>'+
    '<div class="sk-kopf stat-gran"><span class="stat-seg">'+knopf("sfgran", "woche", statFortGran, t("statGranWoche"))+knopf("sfgran", "monat", statFortGran, t("statGranMonat"))+knopf("sfgran", "jahr", statFortGran, t("statGranJahr"))+'</span></div>'+
    statBalken(vals, reihe.map(function(b){ return b.label; }), kurz, null, true)+
    '<div class="sk-unter">'+esc(t("statFortHint_"+statFortModus, { u:einheit })+" – "+t("statWischen"))+'</div>';
}
function statFortschrittHTML(){
  var alle = studioAlle(), l = [];
  Object.keys(alle).forEach(function(id){
    var ex = findExercise(id), log = ((alle[id] && alle[id].log) || []).filter(function(x){ return arbeitsSaetze(x).length; });
    if(!ex || log.length < 2) return;
    var ohneKg = !log.some(function(r){ return arbeitsSaetze(r).some(function(x){ return x[0] > 0; }); }), zeit = ohneKg && logNachZeit(log);   // Halteübung: Sekunden statt Wdh. (Test 3, P5)
    if(ohneKg){ log = log.filter(function(r){ return rundeNachZeit(r) === zeit; }); if(log.length < 2) return; }   // nur Gleiches vergleichen
    /* Mit Gewicht zählt das geschätzte 1RM (nur Sätze ab 3 Wdh.): erste Runde gegen den Stand jetzt (beste der letzten zwei Runden).
       So gilt „schwerer, aber nur noch 1 Wiederholung“ nicht als gesteigert. */
    var erst = studioBestwerte(log.slice(0, 1)), jetzt = studioBestwerte(log.slice(-2)), best = studioBestwerte(log), mitKg = best.kg > 0;
    for(var j = log.length - 1; mitKg && j >= 0 && !(erst.rm3 > 0); j--) erst = studioBestwerte(log.slice(0, log.length - j));   // nie 0 als Messwert (Test 2, N2): erste Runde mit gültigem Wert
    for(var j2 = log.length - 3; mitKg && j2 >= 0 && !(jetzt.rm3 > 0); j2--) jetzt = studioBestwerte(log.slice(j2, j2 + 1));   // „jetzt“: letzte Runde mit gültigem Wert
    // Volumen der letzten Runde gegen die davor mit demselben Arbeitsgewicht: mehr Wdh. bei gleichem Gewicht soll sichtbar sein (das 1RM ist bei 12 gedeckelt)
    var lz = log[log.length-1], lv = log[log.length-2], volP = 0;
    if(mitKg && lz && lv && rundeArbeitsKg(lz) === rundeArbeitsKg(lv) && studioVolumen(lv) > 0) volP = Math.round((studioVolumen(lz)/studioVolumen(lv) - 1)*100);
    if(studioAssistiert(id)){   // assistiert: Unterstützung erste Runde → jetzt; weniger ist besser (Test 4, Q4)
      var u0 = rundeArbeitsKg(log[0]) || 0, u1 = rundeArbeitsKg(log[log.length-1]) || 0, kdA = koerperDaten();
      // mit Körpergewicht: effektive Last (Körpergewicht minus Unterstützung), sonst die Unterstützung selbst (fachliche Prüfung Test 4)
      l.push({ id:id, ex:ex, name:tplText(ex.name), gr:statFortRubrik(ex), n:log.length, mitKg:true, assist:true, von:u1, bis:u0,
        anzVon:kdA ? Math.max(0, kdA.kg - u0) : u0, anzBis:kdA ? Math.max(0, kdA.kg - u1) : u1, effektiv:!!kdA, at:log[log.length-1].at });
      return;
    }
    var fw = zeit ? "sek" : "wdh", reihe = log.slice(-12).map(function(r){ var b = studioBestwerte([r]); return mitKg ? b.rm3 || 0 : b[fw] || 0; }).filter(function(v){ return v > 0; });   // Idee 5: Mini-Linie erste → jetzt
    l.push({ id:id, ex:ex, name:tplText(ex.name), gr:statFortRubrik(ex), n:log.length, reihe:reihe, mitKg:mitKg, volP:volP, zeit:zeit, von:mitKg ? Math.round(erst.rm3*10)/10 : erst[fw], bis:mitKg ? Math.round(jetzt.rm3*10)/10 : jetzt[fw], best:mitKg ? jetzt.rm3 > erst.rm3 && jetzt.rm3 >= best.rm3 : jetzt[fw] > erst[fw] && jetzt[fw] >= best[fw], at:log[log.length-1].at });
  });
  /* Vorschau im zugeklappten Logbuch (2026-12-22): die drei größten Steigerungen seit der ersten Runde, erst ab drei Runden je Übung (eine einzelne gute Runde ist noch kein Verlauf) */
  function auf(x){ return x.bis > x.von && (!x.mitKg || x.von > 0); }
  var stark = l.filter(function(x){ return !x.assist && x.n >= 3 && x.von > 0 && auf(x); }).map(function(x){ return { x:x, p:Math.round((x.bis - x.von)/x.von*100) }; })
    .filter(function(q){ return q.p >= 1; }).sort(function(a, b){ return b.p - a.p || b.x.n - a.x.n; }).slice(0, 3);
  var kopf = '<summary><b>'+esc(t("statFort"))+'</b><span class="sk-sub">'+esc(stark.length ? t("statFortVon", { b:l.filter(auf).length, n:l.length }) : t("statFortSub"))+'</span><span class="sk-chev">'+ICON_CHEV+'</span>'+
    (stark.length ? '<span class="sf-vorschau">'+stark.map(function(q){ return '<span><b>'+esc(q.x.name.replace(/\s*\([^)]*\)\s*$/, ""))+'</b>'+sfMiniLinie(q.x.reihe)+'<em>+'+q.p+' %</em></span>'; }).join("")+'</span>' : '')+'</summary>';
  var tag = '<details class="card stat-karte stat-kal stat-falt stat-fort" data-statfalt="logbuch"'+(statOffen.logbuch ? ' open' : '')+'>';
  if(!l.length) return tag+kopf+'<div class="sk-unter">'+esc(t("statFortLeer"))+'</div></details>';
  // Rubriken, in denen es etwas zu sehen gibt (Reihenfolge wie im Übungskatalog)
  var rub = KAT_GRUPPEN.map(function(g){ return g.id; }).concat(["eigene"]).filter(function(id){ return l.some(function(x){ return x.gr === id; }); });
  if(rub.indexOf(statFortGr) < 0) statFortGr = "";
  var chips = filterChip("data-sfgr", "", !statFortGr, "", t("statFortAlle")+" · "+l.length)+rub.map(function(id){
    return filterChip("data-sfgr", id, statFortGr === id, "", statFortRubrikName(id)+" · "+l.filter(function(x){ return x.gr === id; }).length); }).join("");
  var sicht = (statFortGr ? l.filter(function(x){ return x.gr === statFortGr; }) : l).sort(function(a, b){ return b.at - a.at; });
  var besser = sicht.filter(function(x){ return x.bis > x.von && (!x.mitKg || x.von > 0); }).length;
  var kacheln = sicht.slice(0, statFortAnz).map(function(x){
    var fehlt = x.mitKg && (!(x.von > 0) || !(x.bis > 0));   // kein gültiger Messwert: „–“, nie 0 (fachliche Prüfung Test 2)
    var d = fehlt ? 0 : Math.round((x.bis - x.von)*100)/100, p = x.von > 0 ? Math.round(d/x.von*100) : 0, einheit = x.mitKg ? " kg" : x.zeit ? " s" : " "+t("wdhKurz");
    var volAuf = !fehlt && d <= 0 && x.volP > 0;   // 1RM gleich, aber mehr geschafft: Volumen zeigen
    if(volAuf) d = 0.0001;
    var delta = x.assist ? (d > 0 ? (x.effektiv ? "+" : "−")+studioKg(d)+" kg" : d < 0 ? (x.effektiv ? "−" : "+")+studioKg(-d)+" kg" : t("statFortGleich")) : fehlt ? "–" : volAuf ? t("statFortVol", { p:x.volP }) : d > 0 ? "+"+studioKg(d)+einheit+(p ? " (+"+p+" %)" : "") : d < 0 ? "−"+studioKg(-d)+einheit : t("statFortGleich");
    return uebKachel({ bild:x.id, name:x.name, attr:'data-sfuebung="'+esc(x.id)+'"', cat:studioFarbe(x.ex), ico:exSymbol(x.ex), innen:exFavBtn(x.id),
      unter:sfMiniLinie(x.reihe)+'<span class="st-sub an">'+esc(x.assist ? t(x.effektiv ? "statFortEffektiv" : "statFortAssist")+" "+studioKg(x.anzVon)+" → "+studioKg(x.anzBis)+" kg" : (x.mitKg ? t("statFort1rm")+" " : "")+(x.von > 0 || !x.mitKg ? studioKg(x.von) : "–")+" → ")+(x.assist ? '' : (x.best ? '<b class="sf-best">' : '')+esc((x.bis > 0 || !x.mitKg ? studioKg(x.bis) : "–")+einheit)+(x.best ? '</b>' : ''))+'</span><span class="sf-delta'+(d > 0 ? ' auf' : d < 0 ? ' ab' : '')+'">'+esc(delta)+'</span>'+
        '<span class="sf-einh">'+esc((statFortGr ? "" : statFortRubrikName(x.gr)+" · ")+t("statFortEinh", { n:x.n }))+'</span>' });
  }).join("");
  var rest = sicht.length - statFortAnz;
  return tag+kopf+'<div class="fc-chips sf-chips">'+chips+'</div>'+
    statFortVerlaufHTML()+
    '<div class="sk-unter sf-summe">'+esc(t("statFortSumme", { n:sicht.length, b:besser }))+'</div>'+
    '<div class="fig-grid">'+kacheln+'</div>'+
    (rest > 0 ? '<button type="button" class="btn btn-secondary tr-mehr" data-sfmehr>'+esc(t("trMehr", { n:rest }))+'</button>' : '')+'</details>';
}
/* Tipps im Logbuch: Übung öffnen (Auswertung), Rubrik wählen, mehr anzeigen, auf-/zuklappen; neu() zeichnet die Seite neu */
function statFortBinden(neu){
  kachelKlick(app, ".stat-fort [data-sfuebung]", function(el){ openStudioStats(el.getAttribute("data-sfuebung")); });
  app.querySelectorAll(".stat-fort [data-exfav]").forEach(function(b){ b.addEventListener("click", function(e){ e.stopPropagation(); exFavTipp(b.getAttribute("data-exfav"), neu); }); });
  app.querySelectorAll("[data-sfgr]").forEach(function(b){ b.addEventListener("click", function(){ statFortGr = b.getAttribute("data-sfgr"); statFortAnz = 6; neu(); }); });
  var m = app.querySelector("[data-sfmehr]");
  if(m) m.addEventListener("click", function(){ statFortAnz += 12; neu(); });
  app.querySelectorAll("[data-sfmod]").forEach(function(b){ b.addEventListener("click", function(){ statFortModus = b.getAttribute("data-sfmod"); neu(); }); });
  app.querySelectorAll("[data-sfgran]").forEach(function(b){ b.addEventListener("click", function(){ statFortGran = b.getAttribute("data-sfgran"); neu(); }); });
  function ans(){ app.querySelectorAll(".stat-fort .bscroll").forEach(function(b){ b.scrollLeft = b.scrollWidth; }); }   // neuester Zeitraum rechts im Blick
  var d = app.querySelector('details[data-statfalt="logbuch"]');
  if(d) d.addEventListener("toggle", function(){ statOffen.logbuch = d.open; if(d.open) ans(); });
  if(d && d.open) ans();
}
var statModus = "zeit";   // Verlauf-Diagramm: "zeit" | "n"
var statGran = "woche";   // Zeitraum je Balken: "woche" | "monat" | "jahr"
function statTage(n){ return n <= 0 ? t("statHeute") : n === 1 ? t("statGestern") : t("statVorTagen", { n:n }); }
/* Air (lib) und Studio (timer) sind seit dem Workout-Bereich eine Karte; gespeichert wird weiter getrennt, die Statistik fasst beim Anzeigen zusammen */
function statGruppe(k){ return k === "lib" || k === "timer" ? "katalog" : k; }
function statGruppen(keys){ var out = []; keys.forEach(function(k){ var g = statGruppe(k); if(out.indexOf(g) < 0) out.push(g); }); return out; }
/* Ein „Besuch“ (= ein Training): alle Timer-Einträge, zwischen denen höchstens BESUCH_LUECKE liegt; die Zeit läuft vom ersten Start bis zum Ende des letzten.
   Spanne eines Eintrags: Studio und Run speichern den Start (at), Air und Mobility das Ende. Läufe zählen immer einzeln. */
function besucheAlle(list){
  var lauf = list.filter(function(e){ return bereichVonEintrag(e) === "run"; }).map(function(e){ return besuche([e])[0]; });
  return besuche(list.filter(function(e){ return bereichVonEintrag(e) !== "run"; })).concat(lauf).sort(function(a, b){ return a.von - b.von; });
}
function statWochenReihe(n, aktiv){
  var mo = new Date(); mo.setHours(0, 0, 0, 0); mo.setDate(mo.getDate() - (mo.getDay() + 6) % 7);
  var sw = state.db.settings.statW || {}, out = [], idx = {};
  var ohneRun = ["lib", "intervall", "timer", "warm"].every(function(k){ return aktiv.indexOf(k) > -1; });
  for(var i = n-1; i >= 0; i--){
    var d = new Date(mo); d.setDate(d.getDate() - 7*i); var key = wocheKey(d.getTime()), src = sw[key] || {}, ar = src.a || {}, w = { key:key, ab:d.getTime(), n:0, s:0, a:{} };
    Object.keys(ar).forEach(function(b){ if(aktiv.indexOf(b) > -1){ var g = statGruppe(b), x = w.a[g] || (w.a[g] = { n:0, s:0 }); x.n += ar[b].n || 0; x.s += ar[b].s || 0; } });
    if(ohneRun && src.bn != null){   // archivierte Besuche (alle Bereiche außer Run zusammengefasst)
      w.n = src.bn; w.s = src.bs || 0;
      if(aktiv.indexOf("run") > -1 && ar.run){ w.n += ar.run.n || 0; w.s += ar.run.s || 0; }
    } else Object.keys(w.a).forEach(function(b){ w.n += w.a[b].n; w.s += w.a[b].s; });
    idx[key] = w; out.push(w);
  }
  var live = verlaufGezaehlt().filter(function(e){ return aktiv.indexOf(bereichVonEintrag(e)) > -1; });   // B-06
  statGruppen(aktiv).forEach(function(k){
    besuche(live.filter(function(e){ return statGruppe(bereichVonEintrag(e)) === k; })).forEach(function(b){
      var w = idx[wocheKey(b.von)]; if(!w) return;
      var a = w.a[k] || (w.a[k] = { n:0, s:0 }); a.n++; a.s += b.s;
    });
  });
  besucheAlle(live).forEach(function(b){ var w = idx[wocheKey(b.von)]; if(w){ w.n++; w.s += b.s; } });
  return out;
}
/* Wochen zu Balken je Woche/Monat/Jahr zusammenfassen (Monat/Jahr nach dem Montag der Woche); davor leere Balken, damit mindestens minN da sind */
function statBuckets(weeks, gran, minN){
  var out = [], lang = currentLang() === "en" ? "en-GB" : "de-DE", dayMs = 86400000;
  if(gran === "woche"){
    out = weeks.map(function(w){ var d = new Date(w.ab); var e = new Date(w.ab); e.setDate(e.getDate() + 7); return { ab:w.ab, bis:e.getTime(), n:w.n, s:w.s, a:w.a, label:d.getDate()+"."+(d.getMonth()+1)+"." }; });
  } else {
    var idx = {};
    weeks.forEach(function(w){
      var d = new Date(w.ab), key = gran === "jahr" ? String(d.getFullYear()) : d.getFullYear()+"-"+d.getMonth();
      var b = idx[key];
      if(!b){
        var ab = gran === "jahr" ? new Date(d.getFullYear(), 0, 1) : new Date(d.getFullYear(), d.getMonth(), 1), bis = gran === "jahr" ? new Date(d.getFullYear()+1, 0, 1) : new Date(d.getFullYear(), d.getMonth()+1, 1);
        b = idx[key] = { ab:ab.getTime(), bis:bis.getTime(), n:0, s:0, a:{}, label:gran === "jahr" ? String(d.getFullYear()) : d.toLocaleDateString(lang, { month:"short" }).replace(".", "")+" "+String(d.getFullYear()).slice(-2) };
        out.push(b);
      }
      b.n += w.n; b.s += w.s;
      Object.keys(w.a).forEach(function(k){ var x = b.a[k] || (b.a[k] = { n:0, s:0 }); x.n += w.a[k].n; x.s += w.a[k].s; });
    });
  }
  if(!out.length && minN){   // Test 23, A: keine Woche (alles in der Zukunft): mit dem laufenden Zeitraum beginnen
    var h = new Date(); h.setHours(0, 0, 0, 0);
    if(gran === "woche") h.setDate(h.getDate() - (h.getDay() + 6) % 7); else if(gran === "monat") h.setDate(1); else h.setMonth(0, 1);
    var hb = new Date(h); if(gran === "woche") hb.setDate(hb.getDate() + 7); else if(gran === "monat") hb.setMonth(hb.getMonth() + 1); else hb.setFullYear(hb.getFullYear() + 1);
    out.push({ ab:h.getTime(), bis:hb.getTime(), n:0, s:0, a:{}, label:gran === "jahr" ? String(h.getFullYear()) : "" });
  }
  while(out.length < (minN || 0)){   // links auffüllen
    var f = out[0], ab = new Date(f.ab);
    if(gran === "woche") ab.setDate(ab.getDate() - 7); else if(gran === "monat") ab.setMonth(ab.getMonth() - 1); else ab.setFullYear(ab.getFullYear() - 1);
    var lab = gran === "woche" ? ab.getDate()+"."+(ab.getMonth()+1)+"." : gran === "jahr" ? String(ab.getFullYear()) : ab.toLocaleDateString(lang, { month:"short" }).replace(".", "")+" "+String(ab.getFullYear()).slice(-2);
    out.unshift({ ab:ab.getTime(), bis:f.ab, n:0, s:0, a:{}, label:lab });
  }
  if(gran !== "jahr" && out.length) out[out.length-1].label = t("statJetzt");
  return out;
}
/* Balkendiagramm: vals (Zahlen), labels (Text darunter), kurz (Text über dem Balken); der letzte Balken ist der laufende Zeitraum */
function statBalken(vals, labels, kurz, farbe, best){   // best: der höchste Balken (zuletzt erreicht) ist als Bestwert markiert
  var mx = Math.max.apply(null, vals.concat([1])), bi = best ? vals.lastIndexOf(Math.max.apply(null, vals.concat([0.0001]))) : -1;
  return '<div class="bscroll"><div class="bchart'+(farbe ? ' farbe' : '')+'"'+(farbe ? ' style="--c:'+farbe+'"' : '')+'>'+vals.map(function(v, i){
    return '<div class="bc'+(i === vals.length-1 ? ' jetzt' : '')+(i === bi ? ' best' : '')+(v ? '' : ' leer')+'" style="--i:'+Math.max(0, i - Math.max(0, vals.length - 12))+'"><span class="bw">'+(v ? esc(kurz(v)) : "")+'</span><span class="bs"><i style="height:'+(v ? Math.max(5, Math.round(100*v/mx)) : 0)+'%"></i></span><small>'+esc(labels[i])+'</small></div>';
  }).join("")+'</div></div>';
}
/* Idee 5: kleine Linie je Übung (erste → jetzt), ohne Achsen und Bestenliste; der letzte Punkt in Orange */
function sfMiniLinie(v){
  if(!v || v.length < 2) return "";
  var mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), sp = Math.max(mx - mn, mx*.05 || 1), W = 72, H = 20;
  var p = v.map(function(x, i){ return [(3 + i*(W - 6)/(v.length - 1)).toFixed(1), (H - 3 - (x - mn)/sp*(H - 6)).toFixed(1)]; }), l = p[p.length - 1];
  return '<svg class="sf-mini" viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><polyline points="'+p.map(function(q){ return q.join(","); }).join(" ")+'" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'+
    '<circle cx="'+l[0]+'" cy="'+l[1]+'" r="2.6" fill="var(--accent)"/></svg>';
}
/* Kopfkarte von Fortschritt (Idee 5, Kevin 14.12.; überarbeitet 2026-12-22): oben die Plan-Wochen am Stück mit dem nächsten Schritt, darunter die weiche Wochenkurve
   (Minuten je Woche, 4 oder 12 Wochen; Wochenziel geschafft = Punkt gefüllt, beste Woche = goldener Ring wie auf Heute).
   Die laufende Woche ist noch nicht fertig und zählt deshalb nicht als Absturz: Sie wächst als Balken, gestrichelt steht, wo sie mit dem Wochenziel landet
   (gleiche Zeichen wie das heute Geplante in „Meine Woche“). z: die Zahl „serie“ aus statModule */
function fkKurveWahl(wochen){   // gewählt oder von selbst: ab 6 Trainingswochen die lange Sicht
  var n = state.db.settings.fkKurveN;
  return n === 12 || n === 4 ? n : (wochen || []).slice(-12).filter(function(x){ return x.n; }).length >= 6 ? 12 : 4;
}
function fkHeldSatz(z){   // der nächste Schritt in einem Satz; ohne Druck, wenn die Woche dafür zu kurz ist
  var offen = Math.max(0, z.ziel - z.nWoche), rest = 7 - (new Date().getDay() + 6) % 7;
  if(!offen) return t("fkHeldDa");
  if(offen > rest) return t("fkHeldJedes");
  if(z.pw) return t(offen === 1 ? "fkHeldNoch1" : "fkHeldNoch", { n:offen, w:z.pw + 1 });
  return t(offen === 1 ? "fkHeldStart1" : "fkHeldStart", { n:offen });
}
function fkKurveHTML(wochen, ziel, z){
  var n = fkKurveWahl(wochen), w = (wochen || []).slice(-n), L = w.length - 1, da = w.some(function(x){ return x.n; });
  if(L < 0 || !z) return "";
  var W = 320, akt = w[L], fertig = akt.n >= ziel, erste = 0;
  while(erste < L && !w[erste].n) erste++;   // vor dem ersten Training keine Null-Linie
  var H = erste < L ? 132 : 104, B = H - 18;   // ohne fertige Woche niedriger, sonst steht viel Leere da
  /* Wo die Woche mit dem Wochenziel landet: eigene Minuten je Training der letzten Wochen × Wochenziel */
  var vor = (wochen || []).slice(-9, -1).filter(function(x){ return x.n; }), basis = vor.length ? vor : akt.n ? [akt] : [];
  var proTr = basis.length ? basis.reduce(function(a, x){ return a + x.s; }, 0)/60/basis.reduce(function(a, x){ return a + x.n; }, 0) : 40;
  var istMin = akt.s/60, sollMin = fertig ? istMin : istMin + Math.max(1, ziel - akt.n)*proTr;
  var mx = Math.max(30, sollMin, Math.max.apply(null, w.map(function(x){ return x.s/60; })));
  function x(i){ return 14 + i*(W - 28)/Math.max(1, L); }
  function y(m){ return B - m/mx*(H - 48); }
  function kurve(p){
    var d = "M"+p[0][0].toFixed(1)+" "+p[0][1].toFixed(1);
    for(var i = 0; i < p.length - 1; i++){
      var p0 = p[i-1] || p[i], p1 = p[i], p2 = p[i+1], p3 = p[i+2] || p2;
      d += " C"+(p1[0]+(p2[0]-p0[0])/6).toFixed(1)+" "+Math.min(B, p1[1]+(p2[1]-p0[1])/6).toFixed(1)+","+(p2[0]-(p3[0]-p1[0])/6).toFixed(1)+" "+Math.min(B, p2[1]-(p3[1]-p1[1])/6).toFixed(1)+","+p2[0].toFixed(1)+" "+p2[1].toFixed(1);
    }
    return d;
  }
  var lang0 = currentLang() === "en" ? "en-GB" : "de-DE";
  function datum(ms){ return new Date(ms).toLocaleDateString(lang0, { day:"numeric", month:"numeric" }); }
  var p = w.map(function(q, i){ return [x(i), y(q.s/60)]; }), voll = p.slice(erste, L), zp = [x(L), y(sollMin)];
  /* beste Woche über alle abgeschlossenen Wochen; nur markiert, wenn sie im Bild ist */
  var best = -1, fw = (wochen || []).slice(0, -1).filter(function(q){ return q.n; }), top = fw.reduce(function(a, q){ return !a || q.s >= a.s ? q : a; }, null);
  if(fw.length >= 3) w.forEach(function(q, i){ if(i < L && q === top) best = i; });
  var svg = '<svg class="fk-kurve-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(t("fkKurveTitel"))+'"><defs><linearGradient id="fkKv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".5"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>'+
    '<path d="M'+x(0)+' '+B+'H'+x(L)+'" class="fk-grund"/>'+w.slice(0, erste).map(function(q, i){ return '<circle cx="'+x(i).toFixed(1)+'" cy="'+B+'" r="2" class="fk-leer"/>'; }).join("");
  if(voll.length > 1) svg += '<path d="'+kurve(voll)+' L'+voll[voll.length-1][0].toFixed(1)+' '+B+' L'+voll[0][0].toFixed(1)+' '+B+'Z" fill="url(#fkKv)" class="fk-flaeche"/><path d="'+kurve(voll)+'" pathLength="1" class="fk-linie"/>';
  if(fertig) svg += '<path d="M'+x(L)+' '+B+'V'+p[L][1].toFixed(1)+'" pathLength="1" class="fk-stand"/>';   // geschafft: voller Balken mit vollem Punkt, die Woche kann noch wachsen
  else {
    if(L > erste) svg += '<path d="M'+p[L-1][0].toFixed(1)+' '+p[L-1][1].toFixed(1)+' L'+zp[0].toFixed(1)+' '+zp[1].toFixed(1)+' V'+B+' H'+p[L-1][0].toFixed(1)+'Z" fill="url(#fkKv)" class="fk-flaeche fk-blass"/>'+
      '<path d="M'+p[L-1][0].toFixed(1)+' '+p[L-1][1].toFixed(1)+' L'+(zp[0] - 6).toFixed(1)+' '+(zp[1] + (p[L-1][1] - zp[1])*6/Math.max(6, x(L) - p[L-1][0])).toFixed(1)+'" class="fk-soll"/>';
    svg += '<path d="M'+x(L)+' '+B+'V'+Math.min(B, zp[1] + 10).toFixed(1)+'" class="fk-spur"/>';
    if(istMin >= 1) svg += '<path d="M'+x(L)+' '+B+'V'+p[L][1].toFixed(1)+'" pathLength="1" class="fk-stand"/>';
    var tl = x(L) - 80, oben = p.slice(erste, L).filter(function(q){ return q[0] > tl; }).reduce(function(a, q){ return Math.min(a, q[1]); }, zp[1]);   // Beschriftung über Linie und Kreis, nie darauf
    if(L > erste && p[L-1][0] <= tl) oben = Math.min(oben, p[L-1][1] + (zp[1] - p[L-1][1])*(tl - p[L-1][0])/(x(L) - p[L-1][0]) + 5);
    svg += '<circle cx="'+zp[0]+'" cy="'+zp[1].toFixed(1)+'" r="6" class="fk-zielpunkt"/>'+
      '<text x="'+(zp[0] + 6)+'" y="'+(oben - 14).toFixed(1)+'" text-anchor="end" class="schw-t2">'+esc(t(ziel === 1 ? "fkHeldZiel1" : "fkHeldZiel", { n:ziel }))+'</text>';
  }
  for(var i = erste; i <= L; i++){
    if(i === L && !fertig) break;
    var ok = w[i].n >= ziel;
    if(i === best) svg += '<circle cx="'+p[i][0].toFixed(1)+'" cy="'+p[i][1].toFixed(1)+'" r="8" class="fk-gold"/>';
    svg += '<circle cx="'+p[i][0].toFixed(1)+'" cy="'+p[i][1].toFixed(1)+'" r="'+(i === L ? 5 : n === 12 ? 3.2 : 4)+'" class="fk-pkt'+(ok ? ' voll' : '')+'"/>';
  }
  svg += '<text x="'+x(0)+'" y="'+(H - 2)+'" class="schw-t2">'+esc(datum(w[0].ab))+'</text><text x="'+(x(L) + 6)+'" y="'+(H - 2)+'" text-anchor="end" class="schw-t2">'+esc(t("fkKurveJetzt"))+'</text></svg>';
  /* Rekord steht klein neben der großen Zahl */
  var rekord = z.pw >= 2 && z.pw >= z.pwBest ? '<em class="fk-rekord">★ '+esc(t("fkHeldRekord"))+'</em>'
    : z.pwBest > z.pw ? '<em>'+esc(t(z.pwBest === 1 ? "fkRekordWoche1" : "fkRekordWochen", { n:z.pwBest }))+'</em>' : "";
  function gz(n, text){ return '<span class="fk-gross"><b class="schw-gross">'+n+'</b><span>'+rekord+'<i>'+esc(text)+'</i></span></span>'; }
  var gross = z.pw ? gz(z.pw, t(z.pw === 1 ? "fkHeldStueck1" : "fkHeldStueck"))
    : z.nWoche ? gz(z.nWoche, t(ziel === 1 ? "fkHeldVon1" : "fkHeldVon", { z:ziel }))
    : '<span class="schw-neu">'+esc(t("schwNeueWoche"))+'</span>'+(rekord ? '<span class="fk-gross">'+rekord+'</span>' : '');
  var m = Math.round(istMin), bs = best > -1 ? w[best].s : 0;
  function zeit(s){ var mi = Math.round(s/60); return mi >= 60 ? Math.floor(mi/60)+":"+("0"+mi%60).slice(-2)+" "+t("schwStd") : mi+" "+t("schwMin"); }
  return '<section class="card fk-kurve"><div class="fk-kurve-kopf"><button type="button" class="fk-held" data-zahl="serie" aria-label="'+esc(t("fk_serie")+": "+(z.leer || z.wert+" "+z.einheit))+'">'+
      '<span class="schw-k">'+esc(t("fkKurveTitel"))+'</span>'+gross+'</button>'+
    '<span class="stat-seg">'+[4, 12].map(function(k){ return '<button type="button" data-fkkurve="'+k+'" class="'+(n === k ? 'active' : '')+'">'+esc(t("fkKurveW", { n:k }))+'</button>'; }).join("")+'</span></div>'+
    '<p class="fk-schritt">'+esc(fkHeldSatz(z))+'</p>'+
    (akt.n ? '<small>'+esc(t(akt.n === 1 ? "fkKurveSub1" : "fkKurveSub", { m:m, n:akt.n }))+'</small>' : '')+svg+
    (da && w.some(function(q){ return q.n >= ziel; }) ? '<div class="fk-kurve-leg"><span><i class="voll"></i>'+esc(t("fkKurveZiel"))+'</span>'+(best > -1 ? '<span><i class="gold"></i>'+esc(t("schwBeste")+" "+zeit(bs))+'</span>' : '')+'</div>' : '')+'</section>';   // Test 27, G14: Legende nur mit vollem Punkt
}
/* Marken: die nächste runde Zahl (1, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 150 …). In den letzten 7 Tagen erreicht: die Marke steht in Gold; sonst zeigt ein feiner Strich den Weg zur nächsten.
   v: Stand jetzt, vor: Stand vor 7 Tagen, text(m): Beschriftung. Alles aus den vorhandenen Daten gerechnet, nichts wird gespeichert */
function fkMarken(bis){
  var l = [1, 5], k = 10;
  while(l[l.length-1] <= bis){ [1, 1.5, 2, 2.5, 3, 4, 5, 7.5].forEach(function(f){ l.push(f*k); }); k *= 10; }
  return l;
}
function fkMarke(v, vor, text){
  if(!(v > 0)) return null;
  var l = fkMarken(v), auf = l.filter(function(m){ return m <= v; }).pop() || 0, ziel = l.filter(function(m){ return m > v; })[0];
  var weiter = { da:false, p:Math.max(3, Math.min(97, Math.round(100*v/ziel))), text:text(ziel) };
  return auf && vor < auf ? { da:true, p:100, text:text(auf), weiter:weiter } : weiter;
}
function statPz(sek){ var s = Math.round(sek); return Math.floor(s/60)+":"+("0"+s%60).slice(-2); }
function statMin(sek){ return sek > 0 && sek < 30 ? "<1" : String(Math.round(sek/60)); }
/* Pace-Verlauf der letzten Läufe als Linie (schneller = höher) */
function statPaceSvg(runs){
  var p = runs.map(function(x){ return x.dur/1000/(x.dist/1000); }), mn = Math.min.apply(null, p), mx = Math.max.apply(null, p), W = Math.max(300, p.length*40 + 28), H = 120, px = 14, py = 18;
  var sp = Math.max(mx - mn, 10);
  function xy(v, i){ return [(px + (p.length === 1 ? (W - 2*px)/2 : i*(W - 2*px)/(p.length - 1))).toFixed(1), (py + (v - mn)/sp*(H - 2*py)).toFixed(1)]; }   // kleine Pace (schnell) = oben
  var pts = p.map(function(v, i){ return xy(v, i); }), last = pts[pts.length-1];
  return '<div class="bscroll"><svg class="stat-linie" style="width:'+W+'px" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(t("statPaceTitel"))+'">'+
    '<line x1="'+px+'" x2="'+(W-px)+'" y1="'+(H-py/2)+'" y2="'+(H-py/2)+'" class="sl-basis"/>'+
    '<polyline points="'+pts.map(function(q){ return q.join(","); }).join(" ")+'" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'+
    pts.map(function(q, i){ return '<circle cx="'+q[0]+'" cy="'+q[1]+'" r="'+(i === pts.length-1 ? 5 : 3)+'" class="'+(i === pts.length-1 ? 'sl-jetzt' : 'sl-punkt')+'"/>'; }).join("")+
    '<text x="'+Math.min(+last[0], W-px)+'" y="'+Math.max(10, +last[1]-9)+'" text-anchor="end" class="sl-text">'+esc(statPz(p[p.length-1]))+'</text></svg></div>';
}
/* ---------- Körperdaten und Ruheumsatz (optional; alles lokal) ----------
   Der Ruheumsatz je Stunde (Mifflin-St Jeor, ohne Größe und Geschlecht 1 kcal je kg und Stunde): Die Kalorien-Schätzung für Läufe und Radfahrten (runKcal in js/16-lauf.js)
   rechnet seit der Prüfung vom 2026-11-16 netto und braucht ihn nicht mehr; der Einheitstest prüft damit nur, dass die Formel zur Protein-Seite passt.
   Eine grobe Schätzung; Krafttraining und Co. werden nicht geschätzt (zu ungenau). */
function koerperDaten(){
  var k = state.db.settings.koerper || {}, kg = +k.kg;
  if(!(kg >= 30 && kg <= 250)) return null;
  return { kg:kg, cm:+k.cm || 0, alter:+k.alter || 0, sex:k.sex || "", pal:+k.pal || 0, geh:(+k.gehPace >= 5 && +k.gehPace <= 20) ? +k.gehPace : 8.5 };
}
/* Die eine Ruheumsatz-Formel (Mifflin-St Jeor, kcal je Tag) für Protein-Seite und Kalorien-Schätzung: ohne Angabe zum Geschlecht der Mittelwert beider Formeln.
   Voraussetzung (Größe 120–230 cm) prüfen die Aufrufer; sie entscheiden auch, ab welchem Alter gerechnet wird. */
function grundumsatzMifflin(kd, alter){
  return 10*kd.kg + 6.25*kd.cm - 5*alter + (kd.sex === "m" ? 5 : kd.sex === "w" ? -161 : -78);
}
function kcalProStunde(kd){
  if(kd.cm >= 120 && kd.cm <= 230){
    var bmr = grundumsatzMifflin(kd, kd.alter >= 10 ? kd.alter : 35);
    if(bmr > 600) return bmr/24;
  }
  return kd.kg;
}
/* ---------- „Mehr Einblicke“: eine zugeklappte Karte mit Volumen, letzten Rekorden, Drücken : Ziehen und Anstrengung (nur wenn Daten da sind) ---------- */
function statEinblickeHTML(voll){
  var tag = 86400000, jetzt = Date.now(), liste = einheitenListe(), teile = [], lang = currentLang() === "en" ? "en-GB" : "de-DE";
  // Volumen je Woche (kg × Wiederholungen der Arbeitssätze) aus den gespeicherten Trainings
  var wochen = voll.slice(-8), vals = wochen.map(function(w){
    return liste.filter(function(x){ return x.at >= w.ab && x.at < w.ab + 7*tag; }).reduce(function(a, x){ return a + (+x.vol || 0); }, 0);
  });
  if(vals.some(function(v){ return v > 0; })){
    var labels = wochen.map(function(w, i){ var d = new Date(w.ab); return i === wochen.length - 1 ? t("statJetzt") : d.getDate()+"."+(d.getMonth()+1)+"."; });
    teile.push('<div class="sk-unter titel">'+esc(t("statEinVol"))+'</div>'+
      statBalken(vals, labels, function(v){ return v >= 1000 ? String(Math.round(v/100)/10).replace(".", ",")+"t" : String(Math.round(v)); })+
      '<div class="sk-unter">'+esc(t("statEinVolHint"))+'</div>');
  }
  // letzte Rekorde: die schwerste Arbeitsserie der Übung an dem Tag
  var rek = [];
  liste.slice().sort(function(a, b){ return b.at - a.at; }).forEach(function(x){
    (x.ex || []).forEach(function(e){
      if(!e.rekord || rek.length >= 5) return;
      var ex = findExercise(e.id), best = null;
      arbeitsSaetze(e).forEach(function(s){ if(!best || s[0] > best[0] || (s[0] === best[0] && s[1] > best[1])) best = s; });
      if(ex && best) rek.push({ name:tplText(ex.name), satz:satzText([best[0], best[1], "n", 0, best[4], best[5]]), at:x.at });
    });
  });
  if(rek.length){
    teile.push('<div class="sk-unter titel">'+esc(t("statEinRek"))+'</div><div class="rekorde">'+rek.map(function(r){
      return '<div><span>'+esc(r.name)+'</span><b>'+esc(r.satz)+' ★</b><small>'+esc(new Date(r.at).toLocaleDateString(lang, { day:"numeric", month:"short" }))+'</small></div>'; }).join("")+'</div>');
  }
  // Drücken : Ziehen der letzten 4 Wochen (Arbeitssätze); ein Praxishinweis, kein Muss
  var push = 0, pull = 0, rpeSumme = 0, rpeAnz = 0;
  liste.filter(function(x){ return x.at >= jetzt - 28*tag; }).forEach(function(x){
    (x.ex || []).forEach(function(e){
      var ex = findExercise(e.id); if(!ex) return;
      var n = arbeitsSaetze(e).length;
      if(typeof ddBalance === "function" && n){   // Test 15, C: dieselbe Regel wie die Balance im Reiter Körper (Muskelzonen), hier nach Sätzen gewichtet
        var bz = ddBalance([e.id]); push += bz.push*n; pull += bz.pull*n;
      } else { var mu = exProfile(ex).pattern; if(mu === "push") push += n; else if(mu === "pull") pull += n; }
      arbeitsSaetze(e).forEach(function(s){ if(s[3] > 0){ rpeSumme += s[3]; rpeAnz++; } });
    });
  });
  if(push + pull >= 8){
    var anteil = Math.round(100*push/(push + pull)), r = pull ? push/pull : 9;
    teile.push('<div class="sk-unter titel">'+esc(t("statEinBalance"))+'</div>'+
      '<div class="who-zeile"><span>'+esc(t("statEinDruecken"))+" : "+esc(t("statEinZiehen"))+'</span><b>'+anteil+' % : '+(100 - anteil)+' %</b><i class="who-bar"><u style="width:'+anteil+'%"></u></i></div>'+
      '<div class="sk-unter">'+esc(t(r > 1.4 ? "statEinPush" : r < 0.7 ? "statEinPull" : "statEinGut"))+'</div>');
  }
  if(anstrengungModus() && rpeAnz >= 6){
    teile.push('<div class="sk-unter titel">'+esc(t("statEinRpe"))+'</div><div class="chips-stat"><span><b>'+esc(anstrengungText(Math.round(rpeSumme/rpeAnz*10)/10).replace(".", currentLang() === "en" ? "." : ","))+'</b><small>'+esc(t("statEinRpeHint"))+'</small></span></div>');
  }
  if(!teile.length) return "";
  return '<details class="card stat-karte stat-kal stat-falt" data-statfalt="einblicke"'+(statOffen.einblicke ? ' open' : '')+'><summary><b>'+esc(t("statEinTitel"))+'</b>'+
    '<span class="sk-sub">'+esc(t("statEinSub"))+'</span><span class="sk-chev">'+ICON_CHEV+'</span></summary>'+teile.join("")+'</details>';
}
/* Die Auswertungen der Seite Fortschritt als einzelne Kacheln: gibt { M: { id: HTML }, bind(neu) } zurück; welche davon zu sehen sind und in welcher Reihenfolge,
   bestimmt js/24-fortschritt.js (settings.fortschrittKacheln). */
function statModule(){
  var s = state.db.settings, jetzt = Date.now(), tag = 86400000, runs = s.runs || [];
  pruneHistory(state.db);
  var aktiv = BEREICH_KEYS.filter(function(k){ return !fokusAus(k); });
  var hist = verlaufGezaehlt().filter(function(e){ return aktiv.indexOf(bereichVonEintrag(e)) > -1; });   // B-06: dieselbe Regel wie Heute
  function eintraege(k, tage){ return hist.filter(function(e){ return statGruppe(bereichVonEintrag(e)) === k && e.at >= jetzt - tage*tag; }); }
  function bes(k, tage){ return besuche(hist.filter(function(e){ return statGruppe(bereichVonEintrag(e)) === k; })).filter(function(b){ return b.von >= jetzt - tage*tag; }); }
  function summe(l){ return l.reduce(function(a, b){ return a + b.s; }, 0); }
  function dauer(sek){ return sek >= 60 ? fmtDuration(Math.round(sek/60)*60) : sek > 0 ? "<1 Min" : "–"; }
  var besA = besucheAlle(hist);
  var montag = new Date(); montag.setHours(0, 0, 0, 0); montag.setDate(montag.getDate() - (montag.getDay() + 6) % 7); montag = montag.getTime();
  function trainingsTage(von, bis){   // verschiedene Tage mit Training (nicht Einheiten): ein Tag zählt einmal, egal wie viele Trainings
    var o = {}; besA.forEach(function(b){ if(b.von >= von && b.von < bis){ var dd = new Date(b.von); o[dd.getFullYear()+"-"+dd.getMonth()+"-"+dd.getDate()] = 1; } });
    return Object.keys(o).length;
  }
  var n7 = trainingsTage(montag, jetzt + tag), nV = trainingsTage(montag - 7*tag, montag);   // Trainingstage diese Woche (ab Montag) und in der Woche davor
  var ziel = clamp(Math.round(+s.wochenZiel) || 3, 1, 7);
  var fr = jetzt;
  Object.keys(s.statW || {}).forEach(function(k){ var tt = new Date(k+"T00:00:00").getTime(); if(tt < fr) fr = tt; });
  (state.db.history || []).forEach(function(e){ if(e && e.at < fr) fr = e.at; });
  if(aktiv.indexOf("run") > -1) runs.forEach(function(x){ if(x.at < fr) fr = x.at; });
  var voll = statWochenReihe(Math.min(1040, Math.max(8, Math.ceil((jetzt - fr)/(7*tag)) + 1)), aktiv);   // alle Wochen, soweit Daten da sind
  var reihe = statBuckets(statGran === "woche" ? voll.slice(-104) : voll, statGran, statGran === "woche" ? 8 : statGran === "monat" ? 6 : 3);
  var gesamt = voll.reduce(function(a, w){ return a + w.n; }, 0);
  var serie = 0, si = voll.length - 1;
  if(si >= 0 && !voll[si].n) si--;
  while(si >= 0 && voll[si].n){ serie++; si--; }
  var einheit = t(statGran === "woche" ? "statUWoche" : statGran === "monat" ? "statUMonat" : "statUJahr");
  var labels = reihe.map(function(b){ return b.label; });
  var M = {};
  // Zahlen-Kacheln: Tage am Stück, gehobenes Gewicht, Trainingstage, Trainingszeit, Kilometer, Höhenmeter
  var lang0 = currentLang() === "en" ? "en-GB" : "de-DE";
  function tagKey(ms){ var d0 = new Date(ms); return d0.getFullYear()+"-"+d0.getMonth()+"-"+d0.getDate(); }
  // Trainingstage: Verlauf (Kurzgedächtnis) plus die dauerhaft gespeicherten Trainings und Läufe - sonst „vergisst“ die Kachel nach ein paar Wochen
  var tageSet = {}; besA.forEach(function(b){ tageSet[tagKey(b.von)] = 1; });
  einheitenListe().forEach(function(x){ if(x && x.at) tageSet[tagKey(x.at)] = 1; });
  (Array.isArray(s.histAlt) ? s.histAlt : []).forEach(function(a){ if(a && aktiv.indexOf(a[2]) > -1) tageSet[tagKey(eintragSpanne({ at:a[0], dur:a[1], b:a[2] })[0])] = 1; });   // Test 19, A: ältere Timer-Workouts
  if(aktiv.indexOf("run") > -1) runs.forEach(function(x){ if(x && x.at) tageSet[tagKey(x.at)] = 1; });
  var cur = new Date(); cur.setHours(12, 0, 0, 0);
  var folgeTage = 0, heuteDa = !!tageSet[tagKey(cur.getTime())];
  if(!heuteDa) cur.setDate(cur.getDate() - 1);
  while(tageSet[tagKey(cur.getTime())]){ folgeTage++; cur.setDate(cur.getDate() - 1); }
  var bestFolge = 0, laufF = 0, vorTag = 0;
  Object.keys(tageSet).map(function(k){ var q = k.split("-"); return new Date(+q[0], +q[1], +q[2], 12).getTime(); }).sort(function(a, b){ return a - b; }).forEach(function(ms){
    laufF = vorTag && Math.round((ms - vorTag)/tag) === 1 ? laufF + 1 : 1; if(laufF > bestFolge) bestFolge = laufF; vorTag = ms;
  });
  // Zahlen auf einen Blick (oben auf Fortschritt): Tage am Stück, Trainingstage, Trainingszeit, gehobenes Gewicht, Kilometer, Höhenmeter; Antippen zeigt den Verlauf (zahlGraph)
  var kgGesamt = einheitenListe().reduce(function(a, x){ return a + (+x.vol || 0); }, 0);
  var zeitGesamt = voll.reduce(function(a, w){ return a + w.s; }, 0);
  var fahrten = runs.filter(runIstLauf), radL = runs.filter(runIstRad), hmL = fahrten.concat(radL);   // Kilometer je Bereich (Run, Bike), Höhenmeter aus beiden, ohne Gänge (Test 17, E)
  function sumK(l, k){ return l.reduce(function(a, x){ return a + (+x[k] || 0); }, 0); }
  var kmGesamt = sumK(fahrten, "dist"), hmGesamt = sumK(hmL, "hm");
  var Z = [];
  /* Idee 1 (Kevin 14.12.): statt „Tage am Stück“ zählt BLOC Wochen, in denen das eigene Wochenziel geschafft wurde.
     Die laufende Woche zählt mit, sobald sie geschafft ist; solange sie offen ist, bricht sie die Serie nicht. */
  var pw = 0, pwBest = 0, pwLauf = 0, wi = voll.length - 1, wocheDa = wi >= 0 && voll[wi].n >= ziel;
  if(wi >= 0 && !wocheDa) wi--;
  while(wi >= 0 && voll[wi].n >= ziel){ pw++; wi--; }
  voll.forEach(function(w){ pwLauf = w.n >= ziel ? pwLauf + 1 : 0; if(pwLauf > pwBest) pwBest = pwLauf; });
  pwBest = Math.max(pwBest, pw);
  var nWoche = voll.length ? voll[voll.length - 1].n : 0;
  Z.push({ id:"serie", pw:pw, pwBest:pwBest, nWoche:nWoche, ziel:ziel, ico:'<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', titel:t("fk_serie"), wert:String(pw), einheit:t(pw === 1 ? "fkWoche" : "fkWochen"),
    leer:pw ? "" : t("fkSerieLeer", { z:ziel }),
    sub:pw ? (wocheDa ? t("fkWocheDa") : t("fkWocheNoch", { n:Math.max(0, ziel - nWoche) })) : t("fkSerieLeer", { z:ziel }),
    sub2:pwBest > pw ? t(pwBest === 1 ? "fkRekordWoche1" : "fkRekordWochen", { n:pwBest }) : "" });
  Z.push({ id:"tage", ico:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>', titel:t("fk_tage"), wert:String(Object.keys(tageSet).length), einheit:t(Object.keys(tageSet).length === 1 ? "fkTag" : "fkTage"), sub:(function(n){ return t(n === 1 ? "fkTageSub1" : "fkTageSub", { n:n }); })(trainingsGesamt(gesamt, besA)),
    leer:Object.keys(tageSet).length ? "" : t("fkTageLeer") });
  Z.push({ id:"zeit", ico:'<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M9.5 3h5"/>', titel:t("fk_zeit"),
    wert:zeitGesamt >= 3600 ? (Math.round(zeitGesamt/360)/10).toLocaleString(lang0) : String(Math.round(zeitGesamt/60)), einheit:zeitGesamt >= 3600 ? t("fkStunden") : "min", sub:t("fkZeitSub"), leer:zeitGesamt >= 60 ? "" : t("fkTageLeer") });
  Z.push({ id:"kg", ico:'<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>', titel:t("fk_kg"),
    wert:kgGesamt >= 10000 ? (Math.round(kgGesamt/100)/10).toLocaleString(lang0) : Math.round(kgGesamt).toLocaleString(lang0), einheit:kgGesamt >= 10000 ? "t" : "kg",
    sub:kgGesamt > 0 ? (kgGesamt >= 10000 ? t("fkKgSubKg", { kg:Math.round(kgGesamt).toLocaleString(lang0) }) : t("fkKgSub", { t:(Math.round(kgGesamt/100)/10).toLocaleString(lang0) })) : t("fkKgLeer"), leer:kgGesamt > 0 ? "" : t("fkKgLeerKurz") });
  if(aktiv.indexOf("run") > -1 && fahrten.length) Z.push({ id:"km", ico:'<circle cx="14" cy="4.5" r="2"/><path d="M6 21l3-6 3 2v5M9 15l1-4 4-1 2 3 3 1M10 11L8 8"/>', titel:t("fk_km"), wert:runKm(kmGesamt), einheit:"km", sub:t("fkKmSub", { n:fahrten.length }) });
  if(aktiv.indexOf("run") > -1 && radL.length) Z.push({ id:"radkm", ico:HOME_ICON.bike, titel:t("fk_radkm"), wert:runKm(sumK(radL, "dist")), einheit:"km", sub:t("fkRadkmSub", { n:radL.length }) });
  if(aktiv.indexOf("run") > -1 && hmGesamt > 0) Z.push({ id:"hm", ico:'<path d="M3 19l6-10 4 6 3-4 5 8z"/>', titel:t("fk_hm"), wert:Math.round(hmGesamt).toLocaleString(lang0), einheit:"m", sub:t("fkHmSub") });
  /* Marken je Zahl (js oben: fkMarke): Stand jetzt gegen den Stand vor 7 Tagen */
  var ab7 = jetzt - 7*tag;
  function vor7(l, f){ return l.reduce(function(a, x){ return a + (x && x.at < ab7 ? +x[f] || 0 : 0); }, 0); }
  var zeit7 = besA.reduce(function(a, b){ return a + (b.von >= ab7 ? b.s : 0); }, 0), tage7 = Object.keys(tageSet).filter(function(k){ var q = k.split("-"); return new Date(+q[0], +q[1], +q[2], 12).getTime() < ab7; }).length;
  function zahlM(m){ return m.toLocaleString(lang0); }
  var MARKE = {
    tage:function(){ return fkMarke(Object.keys(tageSet).length, tage7, function(m){ return m+" "+t(m === 1 ? "fkTag" : "fkTage"); }); },
    zeit:function(){ return fkMarke(zeitGesamt/3600, (zeitGesamt - zeit7)/3600, function(m){ return zahlM(m)+" "+t("schwStd"); }); },
    kg:function(){ return fkMarke(kgGesamt, vor7(einheitenListe(), "vol"), function(m){ return m >= 10000 ? zahlM(m/1000)+" t" : zahlM(m)+" kg"; }); },
    km:function(){ return fkMarke(kmGesamt/1000, vor7(fahrten, "dist")/1000, function(m){ return zahlM(m)+" km"; }); },
    radkm:function(){ return fkMarke(sumK(radL, "dist")/1000, vor7(radL, "dist")/1000, function(m){ return zahlM(m)+" km"; }); },
    hm:function(){ return fkMarke(hmGesamt, vor7(hmL, "hm"), function(m){ return zahlM(m)+" m"; }); }
  };
  Z.forEach(function(z){ if(MARKE[z.id] && !z.leer) z.marke = MARKE[z.id](); });
  var gold = ["kg", "km", "radkm", "tage", "zeit", "hm"].filter(function(id){ return Z.some(function(z){ return z.id === id && z.marke && z.marke.da; }); })[0];   // Gold bleibt besonders: höchstens eine
  Z.forEach(function(z){ if(z.marke && z.marke.da && z.id !== gold) z.marke = z.marke.weiter; });
  /* Verlauf zu einer Zahl: Balken je Woche, Monat oder Jahr (gran); nutzt die gleichen Zeiträume wie das Diagramm „Verlauf“ */
  function zahlGraph(id, gran){
    var b = statBuckets(gran === "woche" ? voll.slice(-104) : voll, gran, gran === "woche" ? 8 : gran === "monat" ? 6 : 3);
    var u = t(gran === "woche" ? "statUWoche" : gran === "monat" ? "statUMonat" : "statUJahr");
    function je(liste, feld){ return b.map(function(x){ return liste.filter(function(e){ return e.at >= x.ab && e.at < x.bis; }).reduce(function(a, e){ return a + (+e[feld] || 0); }, 0); }); }
    var tageMs = Object.keys(tageSet).map(function(k){ var q = k.split("-"); return { at:new Date(+q[0], +q[1], +q[2], 12).getTime(), n:1 }; });
    var vals, kurz = function(v){ return String(Math.round(v*10)/10); };
    if(id === "serie") vals = b.map(function(x){ return x.n; });
    else if(id === "tage"){ vals = b.map(function(x){ return x.n; }); }
    else if(id === "zeit"){ vals = b.map(function(x){ return x.s; }); kurz = statMin; }
    else if(id === "kg"){ vals = je(einheitenListe(), "vol"); kurz = function(v){ return Math.round(v).toLocaleString(lang0); }; }
    else if(id === "km" || id === "radkm"){ vals = je((id === "km" ? fahrten : radL).map(function(x){ return { at:x.at, d:x.dist || 0 }; }), "d"); kurz = function(v){ return runKm(v).replace(/[,.]00$/, ""); }; }
    else { vals = je(hmL, "hm"); kurz = function(v){ return String(Math.round(v)); }; }
    return { html:statBalken(vals, b.map(function(x){ return x.label; }), kurz), hinweis:t("fkGraph_"+id, { u:u }), hatDaten:vals.some(function(v){ return v > 0; }) };
  }
  M.logbuch = statFortschrittHTML();   // Gewichte und Verläufe je Übung bzw. Maschine
  // Willkommen / Kopf
  if(!gesamt && !(aktiv.indexOf("run") > -1 && runs.length)){
    M.woche = '<div class="card stat-hero leer"><div class="sh-text">'+esc(t("statStart"))+'</div>'+
      statBalken([0, 0, 0, 0, 0, 0, 0, 0], labels.slice(-8), function(){ return ""; }).replace('class="bchart"', 'class="bchart geist"')+'</div>';
  } else {
    var delta = n7 > nV ? t("statMehr", { n:n7 - nV }) : n7 === nV ? (n7 ? t("statGleich") : "") : t("statWeniger", { n:nV });
    var anteil = Math.min(1, n7/ziel), R = 74, U = 2*Math.PI*R, geschafft = n7 >= ziel;
    M.woche = '<div class="card stat-hero'+(geschafft ? ' geschafft' : '')+'"><div class="stat-ring" style="--u:'+U.toFixed(1)+';--p:'+(U*anteil).toFixed(1)+'">'+
      '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="'+R+'" class="sr-bg"/>'+(anteil > 0 ? '<circle cx="100" cy="100" r="'+R+'" class="sr-bar" transform="rotate(-90 100 100)"/>' : '')+'</svg>'+
      '<div class="sr-mitte"><b>'+n7+'</b><small>'+esc(t("statRing", { z:ziel }))+'</small></div></div>'+
      '<div class="sh-text">'+esc(t(geschafft ? "statZielGeschafft" : "statHeroWoche"))+'</div>'+
      '<div class="sh-chips">'+(delta ? '<span class="sh-delta'+(n7 > nV ? ' auf' : '')+'">'+(n7 > nV ? svgIcon('<path d="M6 15l6-6 6 6"/>') : '')+esc(delta)+'</span>' : '')+
        (serie >= 2 ? '<span class="sh-serie">'+svgIcon('<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>')+esc(t("statSerie", { n:serie }))+'</span>' : '')+'</div>'+
      '<div class="sh-ziel"><span>'+esc(t("statZiel"))+'</span><button type="button" data-ziel="-1" aria-label="−">&minus;</button><b>'+ziel+'</b><button type="button" data-ziel="1" aria-label="+">&plus;</button></div></div>';
    // Bewegungsempfehlung (WHO 2020 und Nationale Empfehlungen 2016): Orientierung, keine Diagnose
    var woche = besA.filter(function(b){ return b.von >= montag && Object.keys(b.areas).some(function(k){ return k !== "warm"; }); }), kraftTage = {}, minWo = 0;
    woche.forEach(function(b){ minWo += b.s/60; if(b.areas.lib || b.areas.timer){ var dd = new Date(b.von); kraftTage[dd.getFullYear()+"-"+dd.getMonth()+"-"+dd.getDate()] = 1; } });
    var nKraft = Object.keys(kraftTage).length, nMin = Math.round(minWo);
    function whoZeile(label, wert, ziel, text){ var p = Math.min(100, Math.round(100*wert/ziel)); return '<div class="who-zeile'+(wert >= ziel ? ' ok' : '')+'"><span>'+esc(label)+'</span><b>'+esc(text)+(wert >= ziel ? ' ✓' : '')+'</b><i class="who-bar"><u style="width:'+p+'%"></u></i></div>'; }
    // zugeklappt: oben steht nur die Zusammenfassung („95 / 150 min · 1 / 2“), die Einzelheiten und die Quelle erst beim Aufklappen
    M.who = '<details class="card stat-karte stat-who stat-kal stat-falt" data-statfalt="who"'+(statOffen.who ? ' open' : '')+'><summary><b>'+esc(t("statWhoTitel"))+'</b>'+
      '<span class="sk-sub">'+esc(nMin+" / 150 min · "+nKraft+" / 2")+'</span><span class="sk-chev">'+ICON_CHEV+'</span></summary>'+
      whoZeile(t("statWhoMin"), nMin, 150, nMin+" / 150 min")+whoZeile(t("statWhoKraft"), nKraft, 2, nKraft+" / 2")+
      '<div class="sk-unter">'+esc(t("statWhoHint"))+' <a class="sk-link" href="quellen.html#belegt" target="_blank" rel="noopener">'+esc(t("sourcesLink"))+'</a></div></details>';
    // Verlauf: Woche / Monat / Jahr, nach links wischen für früher
    var zeit = statModus === "zeit";
    function knopf(attr, wert, aktivWert, text){ return '<button type="button" data-'+attr+'="'+wert+'" class="'+(aktivWert === wert ? 'active' : '')+'">'+esc(text)+'</button>'; }
    M.verlauf = '<div class="card stat-karte"><div class="sk-kopf"><b>'+esc(t("statVerlauf"))+'</b><span class="stat-seg">'+
      knopf("statmodus", "zeit", statModus, t("statModusZeit"))+knopf("statmodus", "n", statModus, t("statModusN"))+'</span></div>'+
      '<div class="sk-kopf stat-gran"><span class="stat-seg">'+knopf("statgran", "woche", statGran, t("statGranWoche"))+knopf("statgran", "monat", statGran, t("statGranMonat"))+knopf("statgran", "jahr", statGran, t("statGranJahr"))+'</span></div>'+
      statBalken(reihe.map(function(b){ return zeit ? b.s : b.n; }), labels, function(v){ return zeit ? statMin(v) : String(v); })+
      '<div class="sk-unter">'+esc(t(zeit ? "statMinHint" : "statNHint", { u:einheit })+" – "+t("statWischen"))+'</div>'+
      '<div class="sk-unter">'+esc(t("statBesuchHint"))+'</div></div>';
    // Rückblick „Dein Monat“: die letzten 4 Wochen gegen die 4 davor (aus den Wochensummen, alles lokal); freundlich formuliert, ohne Druck
    var w4 = voll.slice(-4), w4V = voll.slice(-8, -4), r28 = besA.filter(function(b){ return b.von >= jetzt - 28*tag; });
    function sumN(l){ return l.reduce(function(a, w){ return a + w.n; }, 0); }
    function sumS(l){ return l.reduce(function(a, w){ return a + w.s; }, 0); }
    if(sumN(w4) > 0){
      var tgR = sumN(w4), tgV = sumN(w4V), wtR = [0, 0, 0, 0, 0, 0, 0], zaehlR = {}, rekR = 0, bestR = null;
      r28.forEach(function(b){ wtR[(new Date(b.von).getDay() + 6) % 7]++; });
      var wtI = wtR.indexOf(Math.max.apply(null, wtR)), wtN = t("statWochentage").split(" ");
      hist.forEach(function(e){ if(e.at >= jetzt - 28*tag) (e.ex || []).forEach(function(id){ zaehlR[id] = (zaehlR[id] || 0) + 1; }); });
      Object.keys(zaehlR).forEach(function(id){ if(findExercise(id) && (!bestR || zaehlR[id] > zaehlR[bestR])) bestR = id; });
      einheitenListe().forEach(function(x){ if(x.at >= jetzt - 28*tag) rekR += +x.rek || 0; });
      var meil = [5, 10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000].filter(function(m){ return gesamt >= m && gesamt - m <= 2; }).pop();
      var satzR = tgV && tgR > tgV ? (tgR - tgV === 1 ? t("statRueckPlus1") : t("statRueckPlus", { n:tgR - tgV })) : tgV && tgR === tgV ? t("statRueckGleich") : (tgR === 1 ? t("statRueckBasis1") : t("statRueckBasis", { n:tgR }));
      var chipsR = [[String(tgR), t("statRueckTage")], [dauer(sumS(w4)), t("statRueckZeit")]];
      if(r28.length >= 3) chipsR.push([wtN[wtI] || "–", t("statRueckTag")]);
      var kd = koerperDaten(), kcalR = 0;
      if(kd){
        var a4 = {}; w4.forEach(function(w){ Object.keys(w.a).forEach(function(g){ a4[g] = (a4[g] || 0) + (w.a[g].s || 0); }); });
        // Krafttraining & Co. werden nicht mehr geschätzt (zu ungenau); nur Läufe und Radfahrten, jede Einheit für sich (Rad mit der Rad-Rechnung, siehe runKcal)
        kcalR = runs.filter(function(x){ return x.at >= jetzt - 28*tag; }).reduce(function(a, x){ return a + runKcal(x.dist, x.dur/1000, runIstRad(x), x.hm); }, 0);
        if(kcalR > 0) chipsR.push(["≈ "+kcalR.toLocaleString(currentLang() === "en" ? "en-GB" : "de-DE"), t("statRueckKcal")]);
      }
      if(rekR) chipsR.push([rekR+" ★", t("statRueckRek")]);
      M.rueckblick = '<div class="card stat-karte"><div class="sk-kopf"><b>'+esc(t("statRueck"))+'</b></div>'+
        (meil ? '<div class="sh-chips" style="margin:2px 0 8px"><span class="sh-serie">'+svgIcon('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>')+esc(t("statMeilenstein", { n:meil }))+'</span></div>' : '')+
        '<div class="chips-stat">'+chipsR.map(function(c){ return '<span><b>'+esc(c[0])+'</b><small>'+esc(c[1])+'</small></span>'; }).join("")+'</div>'+
        '<div class="sk-unter">'+esc(satzR)+(bestR && zaehlR[bestR] >= 2 ? " "+esc(t("statRueckUebung", { name:tplText(findExercise(bestR).name), n:zaehlR[bestR] })) : "")+'</div>'+
        (kd ? (kcalR > 0 ? infoKopf(t("runKcalInfo"), t("runKcalHint"), "kalorienanzeige") : "") : '<button type="button" class="kh-mehr" data-koerper>'+esc(t("statKcalLink"))+' &#8250;</button>')+'</div>';
    }
    // Kalender: letzte 4 Wochen (Tag = Start des Trainings)
    var tage = {}, mo = new Date(); mo.setHours(0, 0, 0, 0); mo.setDate(mo.getDate() - (mo.getDay() + 6) % 7 - 21);
    besA.forEach(function(b){ var d = new Date(b.von); var k = d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate(); tage[k] = (tage[k] || 0) + b.s; });
    var namen = t("weekDays").split(" "), heute = new Date(); heute.setHours(0, 0, 0, 0);
    var zellen = "", aktTage = 0;
    for(var i = 0; i < 28; i++){
      var d = new Date(mo); d.setDate(d.getDate() + i);
      var sek = tage[d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate()] || 0, zukunft = d.getTime() > heute.getTime(), lv = sek <= 0 ? 0 : sek < 1200 ? 1 : sek < 2700 ? 2 : 3;
      if(sek > 0 && !zukunft) aktTage++;
      zellen += '<i class="hz l'+lv+(zukunft ? ' z' : '')+(d.getTime() === heute.getTime() ? ' heute' : '')+'" title="'+esc(d.getDate()+"."+(d.getMonth()+1)+". "+(sek ? statMin(sek)+" min" : ""))+'"></i>';
    }
    M.kalender = '<details class="card stat-karte stat-kal" data-statkal'+(statKalOffen ? ' open' : '')+'><summary><b>'+esc(t("statKalender"))+'</b><span class="sk-sub">'+esc(t("statTageAktiv", { n:aktTage }))+'</span><span class="sk-chev">'+ICON_CHEV+'</span></summary>'+
      '<div class="heat"><div class="heat-tage">'+namen.map(function(x){ return '<small>'+esc(x)+'</small>'; }).join("")+'</div><div class="heat-raster">'+zellen+'</div>'+
      '<div class="heat-legende"><small>'+esc(t("statWeniger2"))+'</small><i class="hz l0"></i><i class="hz l1"></i><i class="hz l2"></i><i class="hz l3"></i><small>'+esc(t("statMehr2"))+'</small></div></div></details>';
  }
  if(aktiv.indexOf("run") > -1){ M.lauf_best = runAuswBest(); M.lauf_pacing = runAuswPacing(); M.lauf_regel = runAuswRegel(); M.lauf_trend = runAuswTrend(); M.lauf_puls = runAuswPuls(); M.lauf_mh = runAuswMh(); M.rad_fahrten = radAuswFahrten(); M.rad_best = radAuswBest(); M.rad_puls = radAuswPuls(); }   // Läufer-Auswertungen (js/16-lauf.js); leer = Kachel zeigt „noch keine Daten“
  M.blocs = statBlocsHTML();   // die trainierten BLOCs im Verlauf (Anzahl, zuletzt, Volumen)
  M.trainings = statTrainingsHTML();   // zuletzt gespeicherte Trainings (Training speichern auf Plan-Seite, Karte und im Timer)
  M.einblicke = statEinblickeHTML(voll);   // Mehr Einblicke (zugeklappt): Volumen, Rekorde, Drücken : Ziehen
  // Bereiche wie auf der Startseite: Workout, dann Mobility & Stretch, danach der Timer, Run zuletzt
  var folge = statGruppen(aktiv).map(function(k, i){ return { k:k, n:bes(k, 28).length, i:i }; }).sort(function(a, b){
    var fix = function(k){ return k === "katalog" ? 0 : k === "warm" ? 1 : k === "run" ? 3 : 2; };
    return fix(a.k) - fix(b.k) || b.n - a.n || a.i - b.i;
  });
  var radAt = {}, laufR = runs.filter(function(x){ return !runIstRad(x); }); radL.forEach(function(x){ radAt[x.at] = 1; });   // Fahrten stehen im Verlauf als Run, gehören aber zu Bike
  folge.forEach(function(r, ri){
    var k = r.k, d = bereichDaten(k), l = bes(k, 28).filter(function(b){ return k !== "run" || !radAt[b.von]; }), letzte = l.length ? Math.max.apply(null, l.map(function(b){ return b.bis; })) : 0;
    var vk = reihe.map(function(b){ return (b.a[k] || {}).s || 0; });
    var tageSeit = letzte ? Math.floor((new Date(jetzt).setHours(0, 0, 0, 0) - new Date(letzte).setHours(0, 0, 0, 0))/tag + 0.5) : 0;
    var fahrt = fahrten, gaenge = runs.filter(runIstGeh), kmS = function(q){ return runKm(q.reduce(function(a, x){ return a + x.dist; }, 0)); };   // Gänge getrennt (Test 17, E)
    var sub = k === "run" && laufR.length ? (fahrt.length ? t("statRunSub", { n:fahrt.length, km:kmS(fahrt) }) : t("statGehSub", { n:gaenge.length, km:kmS(gaenge) }))
      : l.length ? t("statBereichSub", { n:l.length, z:dauer(summe(l)) })+" · "+statTage(tageSeit) : t("statNichts");
    var chipsK = k === "run" && laufR.length ? [[String(fahrt.length), t("statLaeufe")], [kmS(fahrt), "km"], [letzte ? statTage(tageSeit) : "–", t("statZuletzt")]]
      : l.length ? [[String(l.length), t("statChipTrainings")], [dauer(summe(l)), t("statChipZeit")], [statTage(tageSeit), t("statZuletzt")]] : null;
    // Der meistgenutzte Bereich steht aufgeklappt, die übrigen sind zu (Zusammenfassung bleibt sichtbar); merkt sich, was du auf- oder zugeklappt hast
    var bOffen = statOffen["b-"+k] !== undefined ? statOffen["b-"+k] : ri === 0 && l.length > 0;
    var h = '<details class="card stat-karte stat-bereichkarte stat-kal stat-falt" data-statfalt="b-'+esc(k)+'" style="--c:'+d[3]+'"'+(bOffen ? ' open' : '')+'><summary><b class="sb-name"><i></i>'+esc(d[1])+'</b>'+
      '<span class="sk-sub">'+esc(l.length || (k === "run" && laufR.length) ? sub : t("statNichts"))+'</span><span class="sk-chev">'+ICON_CHEV+'</span></summary>'+
      (chipsK ? '<div class="chips-stat">'+chipsK.map(function(c){ return '<span><b>'+esc(c[0])+'</b><small>'+esc(c[1])+'</small></span>'; }).join("")+'</div>' : '');
    if(k !== "run" && vk.some(function(v){ return v > 0; })) h += statBalken(vk, labels, statMin, d[3]);
    if(k === "run" && laufR.length){
      var laeufe = runs.filter(runIstLauf);   // Pace und Rekorde nur aus den Läufen, nicht aus Radfahrten und Gängen
      var gut = laeufe.filter(function(x){ return x.dist >= 1000; }).sort(function(a, b){ return a.at - b.at; }), letzteL = gut.slice(-60);
      var wk = reihe.map(function(b){ return fahrt.filter(function(x){ return x.at >= b.ab && x.at < b.bis; }).reduce(function(a, x){ return a + x.dist; }, 0); });
      if(gaenge.length) h += '<div class="sk-unter">'+esc(t("statGehSub", { n:gaenge.length, km:kmS(gaenge) }))+'</div>';
      if(wk.some(function(v){ return v > 0; })) h += '<div class="sk-unter titel">'+esc(t("statKmPro", { u:einheit }))+'</div>'+statBalken(wk, labels, function(v){ return runKm(v).replace(/[,.]00$/, ""); }, d[3]);
      if(letzteL.length >= 2){
        h += '<div class="sk-unter titel">'+esc(t("statPaceTitel"))+'</div>'+statPaceSvg(letzteL);
        var pace = letzteL.slice(-12).map(function(x){ return x.dur/1000/(x.dist/1000); }), halb2 = Math.max(1, Math.floor(pace.length/2));
        var davor = pace.slice(0, pace.length - halb2), neu = pace.slice(-halb2);
        function avg(a){ return a.reduce(function(x, y){ return x + y; }, 0)/a.length; }
        var diff = avg(davor) - avg(neu);
        if(letzteL.length >= 4) h += '<div class="sk-unter">'+esc(diff > 5 ? t("statPaceBesser", { z:statPz(diff) }) : diff < -5 ? t("statPaceLangsamer", { z:statPz(-diff) }) : t("statPaceGleich"))+'</div>';   // erst ab vier Läufen und 5 s Unterschied: Strecke, Wetter und Tagesform schwanken stark
      }
      var rek = [];
      var l1 = laeufe.reduce(function(m, x){ return !m || x.dist > m.dist ? x : m; }, null);
      if(l1) rek.push([t("statRekLang"), runKm(l1.dist)+" km", l1.at]);
      var bk = null; laeufe.forEach(function(x){ var b = runBesterKm(x); if(b !== null && (!bk || b < bk.v)) bk = { v:b, at:x.at }; });
      if(bk) rek.push([t("statRekKm"), fmtUhrRund(bk.v)+" /km", bk.at]);
      var bp = gut.reduce(function(m, x){ return !m || x.dur/x.dist < m.dur/m.dist ? x : m; }, null);
      if(bp) rek.push([t("statRekPace"), runPace(bp.dur/1000, bp.dist)+" /km", bp.at]);
      if(rek.length) h += '<div class="sk-unter titel">'+esc(t("statRekorde"))+'</div><div class="rekorde">'+rek.map(function(x){
        return '<div><span>'+esc(x[0])+'</span><b>'+esc(x[1])+'</b><small>'+esc(new Date(x[2]).toLocaleDateString(currentLang() === "en" ? "en-GB" : "de-DE", { day:"numeric", month:"short" }))+'</small></div>'; }).join("")+'</div>';
    }
    h += '</details>'; M["b-"+k] = h;
  });
  function bind(neu){
    app.querySelectorAll("[data-statfalt]").forEach(function(d){
      d.addEventListener("toggle", function(){ statOffen[d.getAttribute("data-statfalt")] = d.open; });
    });
    app.querySelectorAll("[data-sfuebung]:not(.stat-fort [data-sfuebung])").forEach(function(b){ b.addEventListener("click", function(){ openStudioStats(b.getAttribute("data-sfuebung")); }); });
    app.querySelectorAll(".bscroll").forEach(function(b){ b.scrollLeft = b.scrollWidth; });
    var kal = app.querySelector("[data-statkal]");
    if(kal) kal.addEventListener("toggle", function(){ statKalOffen = kal.open; });
    app.querySelectorAll("[data-statmodus]").forEach(function(b){ b.addEventListener("click", function(){ statModus = b.getAttribute("data-statmodus"); neu(); }); });
    app.querySelectorAll("[data-ziel]").forEach(function(b){ b.addEventListener("click", function(){ s.wochenZiel = clamp(ziel + (+b.getAttribute("data-ziel")), 1, 7); save(); neu(); }); });
    app.querySelectorAll("[data-statgran]").forEach(function(b){ b.addEventListener("click", function(){ statGran = b.getAttribute("data-statgran"); neu(); }); });
    app.querySelectorAll("[data-koerper]").forEach(function(b){ b.addEventListener("click", function(){ openKoerperSheet(neu); }); });
    statTrainingsBinden(neu);
    statFortBinden(neu);   // Logbuch: Gewichte und Verläufe je Übung
  }
  return { M:M, zahlen:Z, graph:zahlGraph, wochen:voll, ziel:ziel, bind:bind, bereiche:folge.map(function(r){ return r.k; }) };
}
function recentExercises(days){
  var since = Date.now() - days*86400000, out = {};
  (state.db.history || []).forEach(function(e){ if(e.at >= since) (e.ex||[]).forEach(function(id){ out[id] = true; }); });
  return out;
}

/* (Rest der Verlauf-Logik steht in 12-uebung-statistik.js) */

/* ============ Training speichern (den Tag tracken) ============
   Jeder Satz steht sofort im Protokoll der Übung; „Training speichern“ legt dazu den Tag als Ganzes ab: Übungen mit ihren Sätzen, Volumen, Dauer,
   Rekorde und eine Notiz - jederzeit auch mitten im Workout (Plan-Seite, Übungskarte, Ende des Timers). Je Plan und Tag gibt es einen Eintrag; erneutes
   Speichern aktualisiert ihn. Ohne Plan zählt alles, was heute eingetragen wurde („Freies Training“).
   Daten: settings.einheiten = [{ id, at, tag:"JJJJ-MM-TT", plan:Plan-ID oder "", name, ex:[{ id, s:[[kg, wdh, typ?]], rekord }], saetze, vol, dauer, rek, notiz }] -
   nur auf dem Gerät, höchstens 1000 Einträge. */
/* „Trainings insgesamt“ (Test 3, P6, Entscheidung Kevin): ein TrainingsBLOC ist ein Training, auch wenn er aus mehreren BLOCs besteht.
   Für die Tage im Verlauf zählen die gespeicherten Trainings (je TrainingsBLOC einmal, x.prog) statt der Besuche; ältere Wochen bleiben, wie sie archiviert sind. */
function trainingsGesamt(gesamt, besA){
  besA = besA || [];
  var keys = {}, tage = {};
  var liste = einheitenListe().filter(function(x){ return x && x.tag && (x.ex || []).length; }), mitProg = {};
  liste.forEach(function(x){ if(einheitProg(x)) mitProg[x.tag] = 1; });
  liste.forEach(function(x){
    var pr = einheitProg(x); tage[x.tag] = 1;
    if(!pr && x.plan && !stPlanFind(x.plan) && mitProg[x.tag]) return;   // BLOC inzwischen gelöscht: gehörte zum TrainingsBLOC dieses Tages
    keys[x.tag+"|"+(pr || x.id)] = 1;
  });
  if(!liste.length) return gesamt;
  /* Test 11 (V5 aus Test 10): gespeicherte Trainings zählen je TrainingsBLOC einmal - auch in archivierten Wochen. Dazu kommen Läufe und Besuche an Tagen ohne gespeichertes Training. */
  var frei = besA.filter(function(b){ return (b.areas && b.areas.run) || !tage[einheitTagKey(b.von)]; }).length;
  var sw = state.db.settings.statW || {}, jeWoche = {}, archivExtra = 0;
  liste.forEach(function(x){ var w = wocheKey(x.at || kalTagDatum(x.tag).getTime()); jeWoche[w] = (jeWoche[w] || 0) + 1; });
  Object.keys(sw).forEach(function(w){ var q = sw[w] || {}; archivExtra += Math.max(0, (q.bn || 0) - (jeWoche[w] || 0)) + ((q.a && q.a.run && q.a.run.n) || 0); });
  return Object.keys(keys).length + frei + Math.min(archivExtra, Math.max(0, gesamt - besA.length));
}
/* Test 10, V5: zu welchem TrainingsBLOC ein gespeichertes Training gehört - auch wenn es ohne geöffneten TrainingsBLOC gespeichert wurde (zuerst der Termin dieses Tages) */
function einheitProg(x){
  if(x.prog) return x.prog;
  if(!x.plan || typeof programmListe !== "function") return "";
  var teil = "plan:"+x.plan, l = programmListe().filter(function(p){ return (p.items || []).indexOf(teil) > -1; });
  if(!l.length) return "";
  var am = kalListe().filter(function(e){ return e.tag === x.tag && e.prog && l.some(function(p){ return p.id === e.prog.id; }); })[0];
  return am ? am.prog.id : l[0].id;
}
function einheitenListe(){ var s = state.db.settings; return Array.isArray(s.einheiten) ? s.einheiten : (s.einheiten = []); }
function einheitTagKey(ts){
  var d = new Date(ts || Date.now());
  return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);
}
/* Wohin gehört das, was gerade trainiert wird: in den geöffneten Plan (wenn die Übung darin steht), sonst ins freie Training des Tages */
function trainingFrei(){   // freies Training: alles, was in der offenen Runde eingetragen wurde - ohne die offenen Runden eines angefangenen BLOCs
  var alle = studioAlle();
  return { plan:null, ids:Object.keys(alle).filter(function(k){
    var z = studioOffen({ log:rundenGetrennt(alle[k].log, null) });
    return z && z.s.length && findExercise(k);
  }) };
}
function trainingKontext(id){
  var p = stPlanAktiv ? stPlanFind(stPlanAktiv) : null;
  if(p && (!id || stPlanIds(p).indexOf(id) > -1)) return { plan:p, ids:stPlanIds(p) };
  return trainingFrei();
}
/* Gespeichertes Training von heute zu diesem Plan, das noch offen ist (ältere Einträge ohne zu). Seit 2026-11-12 schließt das Speichern das Training (zu).
   Test 22 (Kevin 2026-12-09): ein zweites Training desselben BLOC am selben Tag wird nach Inhalt zugeordnet: enthält es nur Übungen, die im ersten
   noch keine Sätze haben, wird es angehängt (einheitAnhaengen, eine Einheit, Meldung mit „Als eigenes Training“); hat eine Übung dort schon Sätze, ist es ein neues Training.
   Über Mitternacht zählt das erste Training noch bis EINHEIT_NACH nach dem Speichern als „derselbe Tag“ (Test 11, E). */
var EINHEIT_NACH = 45*60000;
function einheitHeute(plan){
  var key = einheitTagKey(), pid = plan ? plan.id : "", gef = null;
  einheitenListe().forEach(function(x){ if(x.tag === key && (x.plan || "") === pid && !x.zu) gef = x; });
  return gef;
}
function einheitAnhaengen(plan, d){
  var pid = plan ? plan.id : "", ids = plan ? stPlanIds(plan) : trainingFrei().ids, key = einheitTagKey(uhrMitBloc(plan, function(){ return trainingStart(ids); }) || Date.now()), gef = null;
  einheitenListe().forEach(function(x){ if(x && (x.plan || "") === pid && x.zu && (x.tag === key || Date.now() - (x.zuAt || 0) < EINHEIT_NACH)) gef = x; });   // auch über Mitternacht (Test 11, E)
  if(!gef) return null;
  d = d || trainingHeuteVon({ plan:plan, ids:ids });
  var schon = {}; (gef.ex || []).forEach(function(y){ schon[y.id] = y.s.length ? 2 : 1; });
  if(d.ex.length && d.ex.some(function(x){ return x.s.length ? schon[x.id] === 2 : schon[x.id] === 1; })) return null;   // eine Übung hat dort schon Sätze: neues Training (noch nichts Neues: das gespeicherte gilt, „Aktualisieren“)
  return gef;
}
/* „Als eigenes Training“: das zuletzt angehängte Training wieder herauslösen (Sätze, Volumen, Verlauf) */
var einheitAnhangRueck = null;
function einheitAnhangTrennen(){
  var r = einheitAnhangRueck, l = einheitenListe();
  einheitAnhangRueck = null;
  var x = r ? l.filter(function(q){ return q && q.id === r.id; })[0] : null;
  if(!x) return null;
  var alt = JSON.parse(r.vorher);
  Object.keys(x).forEach(function(k){ delete x[k]; }); Object.assign(x, alt);
  var e = { id:uid(), tag:r.tag, plan:x.plan || "", at:Math.max(r.at, (x.at || 0) + 1), name:x.name || "", ex:r.d.ex, saetze:r.d.saetze, vol:r.d.vol, wdh:r.d.wdh, dauer:r.d.dauer, rek:r.d.rek, zu:true, zuAt:r.at };
  if(r.notiz) e.notiz = r.notiz;
  var pr = einheitProg(e); if(pr) e.prog = pr;
  l.push(e); l.sort(function(a, b){ return (a.at || 0) - (b.at || 0); });
  save();
  return e;
}
function einheitAnhangMelden(von){
  var zeit = new Date(von).toLocaleTimeString(currentLang() === "en" ? "en-GB" : "de-DE", { hour:"2-digit", minute:"2-digit" });
  toastKnopf(t("trAngehaengt", { z:zeit }), t("trEigenes"), function(){ if(einheitAnhangTrennen()){ showToast(t("trGetrennt")); render(); } }, 7000).querySelector("button").setAttribute("data-treigen", "");
}
/* Was in der offenen Runde zu den Übungen eingetragen wurde (Sätze aus Karte und Timer; Übungen ohne Gewicht zählen mit, wenn sie seit dem letzten Speichern im Verlauf stehen).
   Die Dauer zählt nur die Verlaufseinträge seit dem letzten Speichern (settings.rundeZu) - die Pause zwischen zwei Trainings zählt nicht. */
function trainingStart(ids){   // Beginn der offenen Runden (0: keine)
  var m = 0;
  ids.forEach(function(id){ var l = studioOffen(studioEintrag(id)); if(l && l.s.length && (!m || l.at < m)) m = l.at; });
  return m;
}
/* Test 11, D: mit „Später weiter“ verlassene Trainings, die nicht mehr offen sind, werden an ihrem Starttag als Training eingetragen - nichts bleibt halb liegen.
   Nur Runden mit l.letzte (neues Format): alte Daten bleiben unberührt. */
function trainingsNachtragen(){
  var alle = studioAlle(), g = {}, liste = einheitenListe();
  Object.keys(alle).forEach(function(id){
    ((alle[id] && alle[id].log) || []).forEach(function(l){
      if(!l || l.zu || !l.letzte || !(l.s || []).length || rundeNochOffen(l)) return;
      var tag = einheitTagKey(l.at), key = (l.b || "")+"|"+tag, x = g[key] || (g[key] = { id:uid(), tag:tag, plan:l.b || "", ex:[], saetze:0, vol:0, wdh:0, rek:0, von:l.at, at:l.letzte, zu:true, nachgetragen:true });
      if(l.uhr && !x.uhr) x.uhr = l.uhr;   // Sätze von der Uhr: spätere Nachzügler finden dieses Training wieder (js/26-uhr.js)
      x.ex.push({ id:id, s:JSON.parse(JSON.stringify(l.s)), rekord:false });
      x.saetze += arbeitsSaetze(l).length; x.vol += studioVolumen(l, id); x.wdh += studioWdhSumme(l);
      x.von = Math.min(x.von, l.at); x.at = Math.max(x.at, l.letzte);
      l.zu = true; l.zuAt = l.letzte;
    });
    studioLogKuerzen(alle[id]);
  });
  var neu = Object.keys(g);
  if(!neu.length) return 0;
  neu.forEach(function(k0){
    var x = g[k0], p = x.plan ? stPlanFind(x.plan) : null;
    x.vol = Math.round(x.vol); x.dauer = Math.round((x.at - x.von)/1000); x.zuAt = x.at; x.name = p ? p.name : ""; delete x.von;
    var pr = einheitProg(x); if(pr) x.prog = pr;
    liste.push(x);
  });
  liste.sort(function(a, b){ return (a.at || 0) - (b.at || 0); });
  if(liste.length > 1000) liste.splice(0, liste.length - 1000);
  save();
  return neu.length;
}
/* Ein noch nicht gespeichertes Training zum Fortsetzen (Startseite): der BLOC mit dem jüngsten offenen Satz */
function trainingOffenInfo(){
  var best = null;
  stPlaene().forEach(function(p){
    if(p.entwurf) return;
    var n = 0, zuletzt = 0;
    stPlanIds(p).forEach(function(id){
      var e = studioEintragAlle(id), log = (e && e.log) || [];
      for(var i = log.length - 1; i >= 0; i--){
        if(log[i].b !== p.id) continue;
        if(log[i].letzte && rundeNochOffen(log[i]) && log[i].s.length){ n += log[i].s.length; zuletzt = Math.max(zuletzt, log[i].letzte); }
        break;
      }
    });
    if(n && (!best || zuletzt > best.zuletzt)) best = { p:p, n:n, zuletzt:zuletzt };
  });
  return best;
}
/* Zwei Trainings nebeneinander (angefangener BLOC und Freies Training, 31.12.): der Verlauf zählt die ganze Zeit in einem Eintrag. Jedem gehört dann nur die Zeit
   seiner eigenen Runden (Lücken bis 5 Minuten sind Pausen und zählen mit; längere bis STUDIO_LUECKE nur, wenn in der Zeit kein anderes Training lief). Was ein inzwischen gespeichertes Training davon belegt hat, zählt nur dort. */
function rundenDauer(runden){
  var alle = studioAlle(), fremd = [];
  Object.keys(alle).forEach(function(id){ ((alle[id] && alle[id].log) || []).slice(-12).forEach(function(l){ if(l && (l.s || []).length && runden.indexOf(l) < 0) fremd.push(l); }); });
  function pause(a, b){ return b - a < 300000 || (b - a <= STUDIO_LUECKE && !fremd.some(function(l){ return l.at < b && (l.letzte || l.at) > a - 60000; })); }
  var bis = 0, ms = 0, von = Math.min.apply(null, runden.map(function(l){ return l.at; }));
  runden.map(function(l){ return [l.at, (l.letzte || l.at) + 60000]; }).sort(function(a, b){ return a[0] - b[0]; }).forEach(function(z){
    if(z[1] <= bis) return;
    ms += z[1] - (bis && pause(bis, z[0]) ? bis : z[0]); bis = z[1];
  });
  einheitenListe().forEach(function(x){
    if(x && x.zu && x.von >= von && x.von < bis) ms -= Math.max(0, Math.min(bis, x.von + (x.dauer || 0)*1000) - x.von);
  });
  return Math.max(60, ms/1000);
}
function nebenherOffen(runden){   // offene Runden, die zu einem anderen Training gehören
  var alle = studioAlle();
  return Object.keys(alle).some(function(id){ return ((alle[id] && alle[id].log) || []).slice(-6).some(function(l){ return l && !l.zu && l.letzte && (l.s || []).length && runden.indexOf(l) < 0 && rundeNochOffen(l); }); });
}
function trainingHeute(ids){
  var runden = [], heute = studioTag(Date.now()), hist = state.db.history || [], inHist = {}, ex = [], saetze = 0, vol = 0, rek = 0, dauer = 0, wdh = 0;
  var zu = +state.db.settings.rundeZu || 0; if(studioTag(zu) !== heute) zu = 0;
  var start = trainingStart(ids);   // über Mitternacht: auch die Einträge seit dem Start zählen
  function neu(h){ return h && (studioTag(h.at) === heute || (start && h.at >= start)) && (h.studio || h.at) >= zu; }
  hist.forEach(function(h){ if(neu(h)) (h.ex || []).forEach(function(id){ inHist[id] = true; }); });
  ids.forEach(function(id){
    var e = studioEintrag(id), g = studioEintragAlle(id), log = (g && g.log) || [], l = studioOffen(e), i = l ? log.indexOf(l) : -1;   // Rekorde: gegen die ganze Übung
    if(l && l.s.length){
      runden.push(l);
      var vor = studioBestwerteGesamt(id, log, i), jetzt = studioBestwerte([l]);
      var rekord = (i > 0 || !!(g && g.best)) && !studioAssistiert(id) && !l.leicht && studioIstRekord(jetzt, vor);
      ex.push({ id:id, s:JSON.parse(JSON.stringify(l.s)), rekord:rekord });
      saetze += arbeitsSaetze(l).length; vol += studioVolumen(l, id); wdh += studioWdhSumme(l); if(rekord) rek++;
    } else if(inHist[id]) ex.push({ id:id, s:[], rekord:false });
  });
  hist.forEach(function(h){
    if(!neu(h)) return;
    if(h.studio || (h.ex || []).some(function(id){ return ids.indexOf(id) > -1; })) dauer += +h.dur || 0;
  });
  if(runden.length && ((zu && start < zu) || nebenherOffen(runden))) dauer = rundenDauer(runden);
  return { ex:ex, saetze:saetze, vol:Math.round(vol), wdh:wdh, rek:rek, dauer:Math.round(dauer) };
}
/* Es gilt immer der BLOC des Trainings (k.plan, sonst freies Training), nicht der zufällig geöffnete: sonst griffe das Speichern nach den Runden des anderen Trainings */
function trainingHeuteVon(k){ return uhrMitBloc(k.plan, function(){ return trainingHeute(k.ids); }); }
function trainingSpeichern(k, notiz, still){ return uhrMitBloc(k.plan, function(){ return trainingSpeichernJetzt(k, notiz, still); }); }
function trainingSpeichernJetzt(k, notiz, still){   // still: nachgeführt (trainingNachSatz), ohne Meldung
  var d = trainingHeute(k.ids);
  if(!d.ex.length) return null;
  if(!still) studioStandardAus(d.ex.map(function(x){ return x.id; }));   // Kevin 31.12.: das Gewicht ist der neue Standard der Übung
  if(k.plan && k.plan.entwurf){ delete k.plan.entwurf; k.plan.updatedAt = Date.now(); }   // ein noch nicht gespeicherter Plan kommt mit dem Training unter Meine
  var l = einheitenListe(), vorh = einheitHeute(k.plan), dran = vorh ? null : einheitAnhaengen(k.plan, d);
  if(dran){   // Teil-Training: nur Übungen, die im ersten Training noch fehlten - anhängen (Sätze je Übung dazu, Summen addieren)
    einheitAnhangRueck = { id:dran.id, vorher:JSON.stringify(dran), d:JSON.parse(JSON.stringify(d)), tag:einheitTagKey(trainingStart(k.ids) || Date.now()), at:Date.now(), notiz:notiz != null && String(notiz).trim() ? String(notiz).trim() : "" };
    var vonErst = dran.von || (dran.zuAt || dran.at || Date.now()) - Math.max(0, dran.dauer || 0)*1000;   // Beginn des ersten Teils für die Meldung „An Training von …“
    d.ex.forEach(function(x){
      var a = null; dran.ex.forEach(function(y){ if(y.id === x.id) a = y; });
      if(a){ a.s = a.s.concat(x.s); a.rekord = a.rekord || x.rekord; } else dran.ex.push(x);
    });
    dran.saetze += d.saetze; dran.vol += d.vol; dran.wdh = (dran.wdh || 0) + d.wdh; dran.dauer = (dran.dauer || 0) + d.dauer; dran.rek = (dran.rek || 0) + d.rek;
    var sidD = uhrRundenVerbinden(k.ids);
    if(sidD && !dran.uhr){ dran.uhr = sidD; dran.handy = 1; }
    uhrGespeichertMelden(sidD);
    dran.at = Date.now(); dran.zuAt = Date.now();
    if(notiz != null && String(notiz).trim()) dran.notiz = String(notiz).trim();
    if(save()) setTimeout(function(){ einheitAnhangMelden(vonErst); }, 700);   // nach der eigenen Meldung „gespeichert“
    return dran;
  }
  /* Test 23, F: auch beim Aktualisieren eines offenen Trainings von heute melden, wenn nur Übungen dazukommen, die dort noch keine Sätze hatten
     (die anderen unverändert) – mit „Als eigenes Training“, das die neuen Übungen wieder herauslöst */
  var anhang = null;
  if(vorh && !still){
    var hatte = {}; (vorh.ex || []).forEach(function(y){ if(y.s.length) hatte[y.id] = y.s.length; });
    var neuEx = d.ex.filter(function(x){ return x.s.length && !hatte[x.id]; }), gleichAlt = Object.keys(hatte).every(function(id){ return d.ex.some(function(x){ return x.id === id && x.s.length === hatte[id]; }); });
    if(Object.keys(hatte).length && neuEx.length && gleichAlt){
      function plus(a, b){ return Math.max(0, (a || 0) - (b || 0)); }
      anhang = { id:vorh.id, vorher:JSON.stringify(vorh), tag:einheitTagKey(Date.now()), at:Date.now(), notiz:"",
        d:{ ex:JSON.parse(JSON.stringify(neuEx)), saetze:plus(d.saetze, vorh.saetze), vol:plus(d.vol, vorh.vol), wdh:plus(d.wdh, vorh.wdh), dauer:plus(d.dauer, vorh.dauer), rek:plus(d.rek, vorh.rek) },
        von:vorh.von || (vorh.zuAt || vorh.at || Date.now()) - Math.max(0, vorh.dauer || 0)*1000 };
    }
  }
  var e = vorh || { id:uid(), tag:einheitTagKey(trainingStart(k.ids) || Date.now()), plan:k.plan ? k.plan.id : "", von:trainingStart(k.ids) || Date.now() };   // Test 11, E: das Training behält seinen Starttag (von: Beginn, für „An Training von …“)
  e.at = Date.now(); e.name = k.plan ? k.plan.name : ""; e.ex = d.ex; e.saetze = d.saetze; e.vol = d.vol; e.wdh = d.wdh; e.dauer = d.dauer; e.rek = d.rek;
  var pk = k.plan && typeof programmKontextFuer === "function" ? programmKontextFuer("plan:"+k.plan.id) : null;
  if(!(pk && pk.p) && einheitProg(e)) e.prog = einheitProg(e);
  if(pk && pk.p) e.prog = pk.p.id;   // gehört zu einem TrainingsBLOC: zählt mit dessen anderen BLOCs als ein Training
  if(!vorh && typeof kalTerminAktiv !== "undefined" && kalTerminAktiv && Date.now() - kalTerminAktiv.at < 43200000 && typeof kalFinde === "function" && kalFinde(kalTerminAktiv.id)){ if(kalTerminPasst(kalFinde(kalTerminAktiv.id), k.plan ? k.plan.id : "")) e.termin = kalTerminAktiv.id; kalTerminAktiv = null; }   // Test 15/16, A: das Training merkt sich den gestarteten Termin, wenn der BLOC dazu passt
  var sid = uhrRundenVerbinden(k.ids);
  if(sid){ e.uhr = sid; e.handy = 1; }
  uhrGespeichertMelden(sid);
  e.zu = true; e.zuAt = Date.now();   // abgeschlossen: weitere Sätze sind ein neues Training (siehe einheitHeute)
  if(notiz != null) e.notiz = String(notiz).trim();
  if(!vorh) l.push(e);
  if(l.length > 1000) l.splice(0, l.length - 1000);
  if(save() && anhang){ einheitAnhangRueck = anhang; setTimeout(function(){ einheitAnhangMelden(anhang.von); }, 700); }
  return e;
}
/* Nach jedem eingetragenen Satz: noch offene gespeicherte Trainings von heute (ältere Einträge), in denen die Übung vorkommt, führen sich selbst nach */
function trainingNachSatz(id){
  var key = einheitTagKey();
  einheitenListe().slice().forEach(function(x){
    if(x.tag !== key || x.zu) return;
    var p = x.plan ? stPlanFind(x.plan) : null;
    if(x.plan && !p) return;   // der Plan wurde gelöscht: der Eintrag bleibt, wie er war
    var drin = p ? stPlanIds(p).indexOf(id) > -1 : x.ex.some(function(a){ return a.id === id; });
    if(drin) trainingSpeichern(p ? { plan:p, ids:stPlanIds(p) } : trainingFrei(), null, true);
  });
}
/* Test 30, 2 und 3: Volumen und Wiederholungen schon gespeicherter Trainings mit Zeit-Sätzen einmalig neu rechnen (Sekunden zählten dort mit). Die Sätze bleiben, wie sie sind. */
function einheitenZeitNeu(){
  var s = state.db.settings, n = 0; if(s.einheitenZeit) return 0;
  einheitenListe().forEach(function(x){
    if(!x || !(x.ex || []).some(function(e){ return (e.s || []).some(function(q){ return q[4] === 1; }); })) return;
    x.vol = Math.round(x.ex.reduce(function(v, e){ return v + studioVolumen({ s:e.s || [] }, e.id); }, 0));
    x.wdh = x.ex.reduce(function(v, e){ return v + studioWdhSumme({ s:e.s || [] }); }, 0); n++;
  });
  s.einheitenZeit = 1; save();
  return n;
}
function trLeisteText(s, u){ return satzName(s)+" · "+planAnzahl(u); }   // „9 Sätze · 3 Übungen“
function trainingZahlenHTML(d){
  var zahlen = [[String(d.ex.length), t("trUebungen")], [String(d.saetze), t("stSetsAll")], [studioKg(d.vol)+" kg", t("stVolGesamt")],
    [d.dauer ? fmtDuration(d.dauer >= 60 ? Math.round(d.dauer/60)*60 : d.dauer) : "–", t("trDauer")], [String(d.rek), t("stRekord")], !d.wdh && einheitZeit(d.ex) ? [zeitSummeKurz(einheitZeit(d.ex)), t("stZeitGesamt")] : [String(d.wdh || 0), t("stWdhGesamt")]];
  return '<div class="st-stats-zahlen">'+zahlen.map(function(z){ return '<div><b>'+esc(z[0])+'</b><span>'+esc(z[1])+'</span></div>'; }).join("")+'</div>';
}
/* Name einer Übung im Logbuch; eine inzwischen gelöschte eigene Übung behält ihren alten Namen (Test 26) */
function exNameVerlauf(id){ var e = findExercise(id), g = state.db.settings.exGeloescht; return e ? tplText(e.name) : g && typeof g[id] === "string" ? g[id] : id; }
function trainingUebungenHTML(ex){
  return ex.map(function(x){
    var e = findExercise(x.id);
    return '<div class="st-v-zeile"><span>'+esc(exNameVerlauf(x.id))+(x.rekord ? '<i class="st-rekord" title="'+esc(t("stRekord"))+'">★</i>' : '')+'</span>'+
      '<b>'+esc(x.s.length ? x.s.map(satzText).join(" · ") : "✓")+'</b></div>';
  }).join("");
}
/* Fenster „Training speichern“: Zusammenfassung des heutigen Trainings, Notiz, Speichern; k = trainingKontext(…), nachher läuft nach dem Speichern */
function openTrainingSpeichern(k, nachher){
  var root = document.getElementById("overlayRoot"), d = trainingHeuteVon(k), vorh = einheitHeute(k.plan) || einheitAnhaengen(k.plan, d);
  var name = k.plan ? k.plan.name : t("trFrei");
  function zu(){ root.innerHTML = ""; }
  if(!d.ex.length){
    root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet tr-sheet" role="dialog" aria-label="'+esc(t("trTitel"))+'"><h3>'+esc(t("trTitel"))+SEP+esc(name)+'</h3>'+
      '<p>'+esc(t("trLeer"))+'</p><button type="button" class="btn btn-secondary" data-cancel>'+esc(t("close"))+'</button></div></div>';
  } else {
    root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet tr-sheet" role="dialog" aria-label="'+esc(t("trTitel"))+'">'+
      '<h3>'+esc(t("trTitel"))+SEP+esc(name)+'</h3>'+
      (vorh ? '<p class="tr-schon">'+esc(t("trSchon"))+'</p>' : '')+
      trainingZahlenHTML(d)+trainingUebungenHTML(d.ex)+
      '<label for="tr-notiz" style="margin-top:12px">'+esc(t("stNote"))+'</label>'+
      '<textarea id="tr-notiz" rows="2" placeholder="'+esc(t("trNotizPh"))+'">'+esc(vorh && vorh.notiz || "")+'</textarea>'+
      '<div class="btn-row"><button class="btn btn-secondary" data-cancel>'+esc(t("cancel"))+'</button>'+
      '<button class="btn btn-primary" data-trok>✓ '+esc(t(vorh ? "trAktual" : "trSpeichern"))+'</button></div></div></div>';
    root.querySelector("[data-trok]").addEventListener("click", function(){
      trainingSpeichern(k, root.querySelector("#tr-notiz").value);
      satzBasisSetzen(k.ids, k.plan);   // das Satz-Training beginnt danach von vorn
      zu();
      if(saveOk){ showToast(t("trGespeichert")); speicherGeprueft = 0; } else speicherVollMelden();   // Test 23, E
      if(nachher) nachher();
    });
  }
  root.querySelector("[data-cancel]").addEventListener("click", zu);
  root.querySelector(".confirm-overlay").addEventListener("click", function(ev){ if(ev.target.classList.contains("confirm-overlay")) zu(); });
}
/* Leiste unten (Plan-Seite, Übungskarte): zeigt, was heute drin ist, und speichert */
function trainingLeisteHTML(k){
  var d = trainingHeuteVon(k), vorh = einheitHeute(k.plan) || einheitAnhaengen(k.plan, d);   // Teil-Training: „Aktualisieren“ hängt die neuen Sätze an
  return '<div class="wb-leiste tr-leiste"><div class="wb-leiste-in"><span>'+
    (d.ex.length ? '<b>'+esc(trLeisteText(d.saetze, d.ex.length))+'</b>' : esc(t("trNochNichts")))+(vorh && !d.ex.length ? ' · '+esc(t("trGespeichertKurz")) : '')+'</span>'+
    '<span class="wb-knoepfe"><button type="button" class="btn btn-primary" data-trsave>✓ '+esc(t(vorh ? "trAktual" : "trSpeichern"))+'</button></span></div></div>';
}
function trainingLeisteBinden(k, nachher){
  var b = app.querySelector("[data-trsave]");
  if(b) b.addEventListener("click", function(){ openTrainingSpeichern(k, nachher); });
}
function trainingsZeilenHTML(l){
  return l.map(function(x){
    var tag = new Date(x.tag+"T12:00:00").toLocaleDateString(currentLang(), { weekday:"short", day:"numeric", month:"numeric" });
    var thumb = ortThumbHTML(x.ex.map(function(a){ return a.id; }));
    return '<button type="button" class="tr-zeile" data-trdetail="'+esc(x.id)+'">'+thumb+'<span class="tr-links"><b>'+esc(tag)+'</b><small>'+esc(x.name || t("trFrei"))+'</small></span>'+
      '<span class="tr-rechts">'+esc(trLeisteText(x.saetze, x.ex.length)+(x.dauer >= 60 ? " · "+Math.round(x.dauer/60)+" min" : "")+(x.rek ? " · ★ "+x.rek : ""))+'</span></button>';
  }).join("");
}
/* Statistik: die zuletzt gespeicherten Trainings */
/* Gespeichert werden bis zu 1000 Trainings; angezeigt wird zuerst nur ein Stück (Statistik 10, Meine 15), „Mehr anzeigen“ holt jeweils 20 weitere */
var trAnzahl = { stat:10, meine:15 };
function trMehrHTML(key, gesamt){
  var rest = gesamt - trAnzahl[key];
  return rest > 0 ? '<button type="button" class="btn btn-secondary tr-mehr" data-trmehr="'+key+'">'+esc(t("trMehr", { n:rest }))+'</button>' : "";
}
/* BLOCs im Verlauf (Fortschritt): je BLOC, den du mit Sätzen trainiert und gespeichert hast, wie oft, wann zuletzt und wie sich das Volumen (Gewicht × Wiederholungen der Arbeitssätze)
   zwischen dem ersten und dem letzten der letzten fünf Trainings verändert hat. Nur Beschreibung, keine Bewertung; die Verteilung auf Muskelgruppen steht im Deep Dive. */
function statBlocsHTML(){
  var by = {}, lang = currentLang() === "en" ? "en-GB" : "de-DE";
  einheitenListe().forEach(function(x){ if(x && x.plan) (by[x.plan] = by[x.plan] || []).push(x); });
  var ids = Object.keys(by).map(function(id){ by[id].sort(function(a, b){ return a.at - b.at; }); return id; })
    .sort(function(a, b){ return by[b][by[b].length - 1].at - by[a][by[a].length - 1].at; }).slice(0, 6);
  if(!ids.length) return "";
  var zeilen = ids.map(function(id){
    var l = by[id], letzte = l[l.length - 1], p = stPlanFind(id), name = p ? p.name : (letzte.name || t("trFrei"));
    var fuenf = l.slice(-5).filter(function(x){ return +x.vol > 0; }), pct = null;
    if(fuenf.length >= 2) pct = Math.round((fuenf[fuenf.length - 1].vol - fuenf[0].vol)*100/fuenf[0].vol);
    var trend = pct === null ? '<span class="bf-trend">–</span>' : '<span class="bf-trend '+(pct > 0 ? 'plus' : pct < 0 ? 'minus' : '')+'">'+(pct > 0 ? '+' : pct < 0 ? '−' : '')+Math.abs(pct)+' %</span>';
    return '<div class="bloc-fz"><span class="bf-name"><b>'+esc(name)+'</b><small>'+esc(t("statBlocN", { n:l.length })+" · "+t("statBlocZuletzt", { d:new Date(letzte.at).toLocaleDateString(lang, { day:"numeric", month:"short" }) }))+'</small></span>'+trend+'</div>';
  }).join("");
  return '<div class="card stat-karte"><div class="sk-kopf"><b>'+esc(t("statBlocsTitel"))+'</b><span class="sk-sub">'+esc(t("statBlocsSub"))+'</span></div>'+zeilen+'<div class="sk-unter">'+esc(t("statBlocsHinweis"))+'</div></div>';
}
/* Gespeicherte Trainings (Fortschritt): eingeklappt, innen nach Muskelgruppe und Übung geordnet (nicht nach Workout oder BLOC): je Übung wie oft trainiert, wann zuletzt und der
   schwerste Arbeitssatz (★ = Rekord dabei); Antippen öffnet den Verlauf der Übung. Die Muskelgruppe ist die mit dem größten Anteil der Übung (mgVerteilung). Wer ein einzelnes Training
   ansehen, ergänzen oder löschen will, findet es unten unter „Einzelne Trainings nach Datum“. */
function exAnzText(n){ return n === 1 ? t("exCount1") : t("exCount", { n:n }); }   // „1 Übung“ statt „1 Übungen“
function statTrainingsHTML(){
  var alle = einheitenListe().slice().sort(function(a, b){ return b.at - a.at; });
  if(!alle.length) return "";
  var lang = currentLang() === "en" ? "en-GB" : "de-DE", jeEx = {};
  alle.forEach(function(x){
    (x.ex || []).forEach(function(e){
      if(!e || !findExercise(e.id)) return;
      var j = jeEx[e.id] = jeEx[e.id] || { id:e.id, n:0, letzte:0, best:null, rek:false };
      j.n++; if(x.at > j.letzte) j.letzte = x.at;
      arbeitsSaetze(e).forEach(function(s){ if(!j.best || s[0] > j.best[0] || (s[0] === j.best[0] && s[1] > j.best[1])) j.best = s; });
      if(e.rekord) j.rek = true;
    });
  });
  var gr = {};
  Object.keys(jeEx).forEach(function(id){
    var v = mgVerteilung(findExercise(id)), best = "", bw = 0;
    MUSKEL_GRP.forEach(function(g){ if((v[g.id] || 0) > bw){ bw = v[g.id]; best = g.id; } });
    if(!best) best = "beine";
    (gr[best] = gr[best] || []).push(jeEx[id]);
  });
  var gruppen = MUSKEL_GRP.filter(function(g){ return gr[g.id]; }).map(function(g){
    var l = gr[g.id].sort(function(a, b){ return b.n - a.n || b.letzte - a.letzte; });
    return '<details class="tr-gr" data-statfalt="trg-'+g.id+'"'+(statOffen["trg-"+g.id] ? ' open' : '')+'><summary><b>'+esc(t(g.key))+'</b><span class="sk-sub">'+esc(exAnzText(l.length))+'</span><span class="sk-chev">'+ICON_CHEV+'</span></summary>'+
      l.map(function(j){
        var ex = findExercise(j.id);
        return '<button type="button" class="tr-ex" data-sfuebung="'+esc(j.id)+'"><span class="te-name"><b>'+esc(tplText(ex.name))+'</b><small>'+esc(t("statBlocN", { n:j.n })+" · "+t("statBlocZuletzt", { d:new Date(j.letzte).toLocaleDateString(lang, { day:"numeric", month:"short" }) }))+'</small></span>'+
          '<span class="te-best">'+(j.best ? esc(satzText([j.best[0], j.best[1], "n", 0, j.best[4], j.best[5]]))+(j.rek ? ' ★' : '') : '–')+'</span></button>';
      }).join("")+'</details>';
  }).join("");
  return '<details class="card stat-karte stat-kal stat-falt stat-trainings" data-statfalt="trainings"'+(statOffen.trainings ? ' open' : '')+'><summary><b>'+esc(t("trStatTitel"))+'</b><span class="sk-sub">'+esc(t("trStatSub", { n:alle.length }))+'</span><span class="sk-chev">'+ICON_CHEV+'</span></summary>'+
    gruppen+
    '<details class="tr-gr" data-statfalt="trg-datum"'+(statOffen["trg-datum"] ? ' open' : '')+'><summary><b>'+esc(t("statTrDatum"))+'</b><span class="sk-sub">'+alle.length+'</span><span class="sk-chev">'+ICON_CHEV+'</span></summary>'+
    '<button type="button" class="nt-plus" data-ntneu>+ '+esc(t("ntTitel"))+'</button>'+trainingsZeilenHTML(alle.slice(0, trAnzahl.stat))+trMehrHTML("stat", alle.length)+'</details></details>';
}
function statTrainingsBinden(neu){
  app.querySelectorAll("[data-trmehr]").forEach(function(b){
    b.addEventListener("click", function(e){ e.stopPropagation(); var k = b.getAttribute("data-trmehr"); trAnzahl[k] += 20; neu(); });
  });
  app.querySelectorAll("[data-ntneu]").forEach(function(b){ b.addEventListener("click", function(){ ntMenue(kalTagKey(Date.now()), neu); }); });
  app.querySelectorAll("[data-trdetail]").forEach(function(b){
    b.addEventListener("click", function(){
      var x = null, id = b.getAttribute("data-trdetail");
      einheitenListe().forEach(function(e){ if(e.id === id) x = e; });
      if(x) openTrainingDetail(x, neu);
    });
  });
}
/* Test 14, A: die Log-Runden, aus denen ein gespeichertes Training besteht. Zugeordnet wird über BLOC, Tag und genau gleiche Sätze (ein Training kann mehrere angehängte Runden enthalten);
   passt nicht alles, gilt die Übung als nicht zuordenbar und ihr Log bleibt unberührt. */
function einheitRunden(x, a){
  var g = studioEintragAlle(a.id), log = (g && g.log) || [], soll = a.s || [], pos = soll.length, treffer = [], tag2 = einheitTagKey(x.at);
  if(!soll.length) return [];
  // Test 15, B: von hinten (neueste Runde zuerst) bis zur Speicherzeit des Trainings - bei zwei gleichen Trainings am Tag trifft jedes seine eigene Runde
  for(var i = log.length - 1; i >= 0 && pos > 0; i--){
    var l = log[i]; if(!l || !l.s || !l.s.length || rundeNochOffen(l)) continue;
    if(l.b != null && l.b !== (x.plan || "")) continue;
    if(l.at > x.at + 60000) continue;
    var tl = einheitTagKey(l.at); if(tl !== x.tag && tl !== tag2) continue;
    if(l.s.length > pos || JSON.stringify(soll.slice(pos - l.s.length, pos)) !== JSON.stringify(l.s)) continue;
    pos -= l.s.length; treffer.unshift({ l:l, von:pos });
  }
  return pos === 0 ? treffer : [];
}
/* Arbeitsgewicht nach Löschen oder Ändern: nur wenn die neueste Runde betroffen ist; übungsweit und je BLOC mit eigenen Werten */
function einheitKgNeu(id, betroffen){
  var g = studioEintragAlle(id); if(!g || !betroffen.length) return;
  var log = g.log || [];
  function setzen(o, drin){
    var hier = betroffen.filter(drin), rest = log.filter(drin); if(!hier.length) return;
    var neu = Math.max.apply(null, hier.map(function(l){ return l.at; }));
    if(rest.some(function(l){ return l.at > neu; })) return;
    var bw = o === g && hier.map(function(l){ var q = l.b && stPlanFind(l.b); return +(q && q.werte && q.werte[id] && q.werte[id].manuell) || 0; });
    if(Math.max.apply(null, [+o.manuell || 0].concat(bw || [])) > Math.max.apply(null, hier.map(function(l){ return l.zuAt || l.letzte || l.at; }))) return;   // danach von Hand eingestellt oder neuer Standard: das bleibt
    var kg = null;
    for(var i = rest.length - 1; i >= 0 && kg == null; i--) kg = rundeArbeitsKg(rest[i]);
    if(kg == null && !rest.length) kg = hier.slice().sort(function(a, b){ return a.at - b.at; })[0].kgVor;
    if(kg == null) delete o.kg; else o.kg = kg;
  }
  setzen(g, function(){ return true; });
  stPlaene().forEach(function(p){ if(p.werte && p.werte[id]) setzen(p.werte[id], function(l){ return l.b === p.id; }); });   // freie Trainings wirken nur über den Standard auf einen BLOC (studioStandardFolgt)
  studioStandardFolgt(id, betroffen);
  var letzte = log[log.length - 1];
  if(letzte) g.zuletzt = letzte.letzte || letzte.zuAt || letzte.at; else delete g.zuletzt;
}
function einheitRekordeNeu(ids){
  einheitenListe().forEach(function(x){
    if(!(x.ex || []).some(function(a){ return ids.indexOf(a.id) > -1; })) return;
    x.rek = 0;
    x.ex.forEach(function(a){
      if(ids.indexOf(a.id) > -1){
        var tr = einheitRunden(x, a), g = studioEintragAlle(a.id), log = (g && g.log) || [];
        if(tr.length){
          var i = log.indexOf(tr[0].l), rn = tr.map(function(r){ return r.l; });
          a.rekord = (i > 0 || !!(g && g.best)) && !studioAssistiert(a.id) && !rn.some(function(l){ return l.leicht; }) && studioIstRekord(studioBestwerte(rn), studioBestwerteGesamt(a.id, log, i));
        }
      }
      if(a.rekord) x.rek++;
    });
  });
}
/* Training löschen: mit seinen Runden, dem Eintrag im Kurzverlauf und dem davon abhängigen Arbeitsgewicht. Andere Trainings bleiben. */
function einheitLoeschen(x){
  var weg = {};
  (x.ex || []).forEach(function(a){
    var tr = einheitRunden(x, a), g = studioEintragAlle(a.id);
    if(!tr.length || !g) return;
    weg[a.id] = tr.map(function(r){ return r.l; });
    g.log = g.log.filter(function(l){ return weg[a.id].indexOf(l) < 0; });
  });
  var ids = Object.keys(weg);
  ntVerlaufWeg(weg);
  ids.forEach(function(id){ einheitKgNeu(id, weg[id]); });
  state.db.settings.einheiten = einheitenListe().filter(function(e){ return e.id !== x.id; });
  einheitRekordeNeu(ids);
  save();
}
/* Satz eines gespeicherten Trainings ändern: im Training und in seiner Log-Runde */
function einheitSatzAendern(x, i, j, kg, w){
  var a = x.ex[i], s = a && a.s[j]; if(!s) return false;
  var geaendert = [];
  einheitRunden(x, a).forEach(function(r){ if(j >= r.von && j < r.von + r.l.s.length){ satzSetzen(r.l.s[j - r.von], kg, w, a.id); geaendert.push(r.l); } });
  satzSetzen(s, kg, w, a.id);
  x.saetze = x.ex.reduce(function(n, e){ return n + arbeitsSaetze({ s:e.s }).length; }, 0);   // ✕ kann dabei bestanden werden
  x.vol = Math.round(x.ex.reduce(function(v, e){ return v + studioVolumen({ s:e.s }, e.id); }, 0));
  x.wdh = x.ex.reduce(function(v, e){ return v + studioWdhSumme({ s:e.s }); }, 0);
  einheitKgNeu(a.id, geaendert);
  einheitRekordeNeu([a.id]);
  save();
  return true;
}
/* Satz eines gespeicherten Trainings löschen; mit dem letzten Satz geht die Übung. false: es war der letzte Satz des Trainings (dann das Training löschen) */
function einheitSatzLoeschen(x, i, j){
  var ex = JSON.parse(JSON.stringify(x.ex)), a = ex[i]; if(!a || !a.s[j]) return true;
  a.s.splice(j, 1); if(!a.s.length) ex.splice(i, 1);
  if(!ex.length) return false;
  trainingEintragen({ start:ntStart(x), dauer:x.dauer || 0, plan:x.plan, name:x.name, ex:ex, notiz:x.notiz }, x);
  return true;
}
function trainingUebungenAendernHTML(ex, wahl){
  return ex.map(function(x, i){
    var e = findExercise(x.id);
    return '<div class="st-v-zeile tr-v-edit"><span>'+esc(exNameVerlauf(x.id))+(x.rekord ? '<i class="st-rekord" title="'+esc(t("stRekord"))+'">★</i>' : '')+'</span>'+
      '<span class="tr-saetze">'+(x.s.length ? x.s.map(function(s, j){ var st = satzText(s), an = wahl && wahl.i === i && wahl.j === j;
        return '<button type="button" class="tr-satz'+(an ? ' an' : '')+'" data-tredit="'+i+':'+j+'" aria-pressed="'+!!an+'" aria-label="'+esc(t("satzAendern", { n:j + 1, w:st }))+'">'+esc(st)+'</button>'; }).join("") : '<b>✓</b>')+'</span></div>';
  }).join("");
}
function openTrainingDetail(x, neu, wahl){
  var root = document.getElementById("overlayRoot");
  var tag = new Date(x.tag+"T12:00:00").toLocaleDateString(currentLang(), { weekday:"long", day:"numeric", month:"long", year:"numeric" });
  var wa = wahl && x.ex[wahl.i], ws = wa && wa.s[wahl.j], wEx = wa && findExercise(wa.id), ohneKg = !!ws && !(ws[0] > 0) && (!wEx || studioNurBlock(wEx)), sek = !!ws && ws[4] === 1;
  var schritt = wa ? studioZiel(wa.id).schritt : 2.5, wSchritt = sek ? 5 : 1, wMax = sek ? (satzReps(ws) > 1 ? 3600 : 600) : 100;
  var editor = ws ? '<div class="tr-edit"><b>'+esc(t("trSatzAendern", { u:wEx ? tplText(wEx.name) : wa.id, n:wahl.j + 1 }))+'</b><div class="st-eingabe'+(ohneKg ? ' tr-eins' : '')+'">'+
      (ohneKg ? '' : '<div class="st-feld"><label for="tr-kg">'+esc(t("stKg"))+'</label><div class="stepper st-step"><button type="button" data-kgminus aria-label="&minus;">&minus;</button><input type="text" inputmode="decimal" id="tr-kg" value="'+esc(studioKg(ws[0]))+'"><button type="button" data-kgplus aria-label="&plus;">&plus;</button></div></div>')+
      '<div class="st-feld"><label for="tr-w">'+esc(t(sek ? (satzReps(ws) > 1 ? "zkGesamtS" : "planArbeit") : "stReps"))+'</label><div class="stepper st-step"><button type="button" data-wminus aria-label="&minus;">&minus;</button><input type="number" inputmode="numeric" id="tr-w" value="'+ws[1]+'"><button type="button" data-wplus aria-label="&plus;">&plus;</button></div></div>'+
    '</div><div class="btn-row mit-weg"><button type="button" class="btn btn-secondary" data-trsatzweg aria-label="'+esc(t("satzLoeschenN", { n:wahl.j + 1 }))+'">'+ICON_TRASH+'</button><button type="button" class="btn btn-secondary" data-trabbruch>'+esc(t("cancel"))+'</button><button type="button" class="btn btn-primary" data-trsatzok>'+esc(t("satzSpeichernN", { n:wahl.j + 1 }))+'</button></div></div>' : '';
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet tr-sheet" role="dialog" aria-label="'+esc(t("trTitel"))+'">'+
    '<h3>'+esc(x.name || t("trFrei"))+'</h3><p>'+esc(tag)+'</p>'+
    trainingZahlenHTML({ ex:x.ex, saetze:x.saetze, vol:x.vol, wdh:x.wdh, dauer:x.dauer, rek:x.rek })+trainingUebungenAendernHTML(x.ex, wahl)+
    (ws ? editor : '<p class="tr-satz-hinweis">'+esc(t("trSatzHinweis"))+'</p>')+
    (x.notiz ? '<p class="tr-notiz">'+esc(x.notiz)+'</p>' : '')+
    (ws ? '' : '<div class="btn-row mit-weg"><button class="btn btn-secondary" data-trdel aria-label="'+esc(t("del"))+'">'+ICON_TRASH+'</button><button class="btn btn-secondary" data-cancel>'+esc(t("close"))+'</button>'+
    '<button class="btn btn-primary" data-trbearb>'+svgIcon(ICON_EDIT)+' '+esc(t("ntAendern"))+'</button></div>')+'</div></div>';
  function zu(){ root.innerHTML = ""; }
  root.querySelector(".confirm-overlay").addEventListener("click", function(ev){ if(ev.target.classList.contains("confirm-overlay")) zu(); });
  root.querySelectorAll("[data-tredit]").forEach(function(b){ b.addEventListener("click", function(){
    var p = b.getAttribute("data-tredit").split(":"), i = +p[0], j = +p[1];
    openTrainingDetail(x, neu, wahl && wahl.i === i && wahl.j === j ? null : { i:i, j:j });
  }); });
  if(ws){
    var kgIn = root.querySelector("#tr-kg"), wIn = root.querySelector("#tr-w");
    var kgWert = function(){ if(!kgIn) return 0; var v = parseFloat(String(kgIn.value).replace(",", ".")); return isFinite(v) && v >= 0 ? Math.min(500, v) : 0; };
    var a;
    if((a = root.querySelector("[data-kgminus]"))) a.addEventListener("click", function(){ kgIn.value = studioKg(Math.max(0, kgWert() - schritt)); });
    if((a = root.querySelector("[data-kgplus]"))) a.addEventListener("click", function(){ kgIn.value = studioKg(Math.min(500, kgWert() + schritt)); });
    root.querySelector("[data-wminus]").addEventListener("click", function(){ wIn.value = Math.max(1, (parseInt(wIn.value) || 0) - wSchritt); });
    root.querySelector("[data-wplus]").addEventListener("click", function(){ wIn.value = Math.min(wMax, (parseInt(wIn.value) || 0) + wSchritt); });
    root.querySelector("[data-trabbruch]").addEventListener("click", function(){ openTrainingDetail(x, neu); });
    root.querySelector("[data-trsatzweg]").addEventListener("click", function(){
      if(!einheitSatzLoeschen(x, wahl.i, wahl.j)){ confirmSheet(t("trDelQ"), t("ntLetzter"), t("del"), function(){ einheitLoeschen(x); if(neu) neu(); }, function(){ openTrainingDetail(x, neu); }); return; }
      showToast(t("satzGeloescht")); if(neu) neu(); openTrainingDetail(x, neu);
    });
    root.querySelector("[data-trsatzok]").addEventListener("click", function(){
      if(satzFelderLeer(kgIn, wIn, sek)) return;
      var kg = kgWert(), w = Math.max(1, Math.min(wMax, parseInt(wIn.value) || 1));
      function fertig(){ einheitSatzAendern(x, wahl.i, wahl.j, kg, w); showToast(t("satzGeaendert", { n:wahl.j + 1 })); if(neu) neu(); openTrainingDetail(x, neu); }
      if(satzKgStopp(wa.id, kgIn, fertig, function(){ openTrainingDetail(x, neu, wahl); })) return;
      fertig();
    });
    return;
  }
  root.querySelector("[data-cancel]").addEventListener("click", zu);
  root.querySelector("[data-trbearb]").addEventListener("click", function(){ openNachtragen({ x:x, nachher:neu }); });
  root.querySelector("[data-trdel]").addEventListener("click", function(){
    confirmSheet(t("trDelQ"), t("trDelText"), t("del"), function(){
      einheitLoeschen(x);
      if(neu) neu();
    });
  });
}
