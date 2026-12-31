"use strict";
/* ============ Timer engine ============ */
function buildSteps(w){
  var steps = [];
  var mitGew = !!w.mitGewicht;   // Plan-Workout: Gewicht auch bei Freiluft-Übungen eintragen
  w = { id:w.id, name:w.name, items:workoutItems(w) };   // Blöcke mit Wiederholungen (times) hintereinander ausgeschrieben
  var b0 = findBlock(w.items[0] ? w.items[0].blockId : null);
  steps.push({ phase:"prep", label:"Bereit machen", duration:5, blockName: b0 ? b0.name : "", ex: b0 && b0.ex || "", kg: "", exNr:1 });
  var exNr = 0;   // die wievielte Übung (Block) im Workout - nur für die Anzeige oben
  for(var i=0;i<w.items.length;i++){
    var it = w.items[i];
    var b = findBlock(it.blockId);
    if(!b) continue;
    exNr++;
    /* Zeit-Übung aus einem BLOC (b.je, siehe zeitBlock): die Striche unter dem Kreis sind die Wiederholungen des Satzes, die Punkte oben die Sätze.
       Bei einer Wiederholung je Satz bleiben die Striche die Sätze, wie immer. Je Seite: erst alle Wiederholungen links, dann rechts. */
    var je = b.je || 0, jeSatz = je*(b.sides ? 2 : 1), satzAb = 0;
    for(var r=0;r<b.reps;r++){
      var links = je ? Math.floor(r/je) % 2 === 0 : r % 2 === 0;
      var bn = b.sides ? b.name+" · "+(links ? t("left") : t("right")) : b.name;
      var st0 = { phase:"work", label:b.name, blockName:bn, duration:b.workSec, rep:je > 1 ? r%je + 1 : r+1, totalReps:je > 1 ? je : b.reps,
                  hint:b.hint||"", ex:b.ex||"", wdh:b.wdh||0, side: b.sides ? (links ? "left" : "right") : "", stretch: exIsStretch(b.ex), kg: "", exNr:exNr };
      if(je){
        if(r % jeSatz === 0) satzAb = steps.length;
        st0.je = je; st0.satzNr = Math.floor(r/jeSatz) + 1; st0.saetze = Math.ceil(b.reps/jeSatz); st0.satzAb = satzAb; st0.seiten = b.sides ? 2 : 1;
        if((r + 1) % jeSatz === 0 || r === b.reps-1) st0.satzEnde = true;
      }
      steps.push(st0);
      var pauseS = blockPauseNach(b, r);
      if(r < b.reps-1 && (pauseS > 0 || !je)){   // Zeit-Übung mit Pause 0: der nächste Durchgang schließt direkt an
        var ru = { phase:"rest", label:b.name, blockName:b.name, duration:pauseS, rep:st0.rep, totalReps:st0.totalReps, ex:b.ex||"",
                   side:st0.side, stretch: exIsStretch(b.ex), kg: "", exNr:exNr };
        if(je){ ru.je = je; ru.satzNr = st0.satzNr; ru.saetze = st0.saetze; ru.satzPause = !!st0.satzEnde; ru.wechsel = !!b.sides && !st0.satzEnde && (r + 1) % je === 0; }
        steps.push(ru);
      }
    }
    if(i < w.items.length-1 && (it.restAfterSec>0 || it.nextBloc)){
      var nb = findBlock(w.items[i+1].blockId);
      steps.push({ phase:"blockrest", label:t("phBlockrest"), titel: it.nextBloc ? t("blocBereit", { name:it.nextBloc }) : "", blockName: nb?nb.name:"", duration:it.nextBloc ? Math.max(it.restAfterSec, 30) : it.restAfterSec, ex: nb && nb.ex || "", kg: "", exNr:exNr+1 });
    }
  }
  steps.push({ phase:"done", label:"Fertig", duration:0, exNr:exNr+1 });
  steps.exCount = exNr;
  /* Zähler oben im Timer: nur Übungseinheiten (Arbeitsphasen), Pausen zählen nicht mit.
     In Vorbereitung und Pausen steht die Nummer der nächsten Einheit. */
  var units = 0;
  steps.forEach(function(st){ if(st.phase==="work") st.unit = ++units; });
  var next = units;
  for(var k=steps.length-1;k>=0;k--){
    if(steps[k].phase==="work") next = steps[k].unit;
    else steps[k].unit = steps[k].phase==="done" ? units : next;
  }
  steps.units = units;
  return steps;
}

var playerState = null;

/* Anzeige des laufenden Timers in der Benachrichtigungsleiste (nur in der App, siehe nativTimerAnzeige):
   die kommenden Schritte mit ihrem Ende, der Dienst schaltet selbst weiter. Bei Pause steht die Restzeit fest. */
function timerAnzeigeText(st){
  var lb = phaseVars(st.phase).label, n = st.blockName ? blockNameAnzeige(st.blockName) : "";
  var z = st.phase === "work" && playerState.steps.units > 1 ? st.unit+"/"+playerState.steps.units : "";
  return [lb, n, z].filter(Boolean).join(" · ");
}
/* Alle kommenden Töne mit Wanduhr-Zeit, wie planAudio sie im Audio-Takt einplant: Phasenwechsel und 3-2-1-Countdown */
function timerToene(){
  var ps = playerState, out = [];
  if(!ps || ps.paused || !state.db.settings.sound) return out;
  function countdown(endMs, st){ for(var k = 3; k >= 1; k--){ var at = endMs - k*1000; if(st.duration > k && at >= Date.now() - 50) out.push({ at:at, art:"tick" }); } }
  var st0 = ps.steps[ps.idx]; if(!st0 || st0.phase === "done") return out;
  countdown(ps.endAt, st0);
  var tEnd = ps.endAt;
  for(var j = ps.idx + 1; j < ps.steps.length && out.length < 1900; j++){
    var st = ps.steps[j];
    out.push({ at:tEnd, art:st.phase === "done" ? "done" : st.phase });
    if(st.phase === "done") break;
    countdown(tEnd + st.duration*1000, st);
    tEnd += st.duration*1000;
  }
  return out;
}
/* Wechsel in den Hintergrund: der Dienst bekommt alle kommenden Schritte und schaltet die Anzeige selbst weiter (die Töne plant planAudio schon beim Start) */
document.addEventListener("visibilitychange", function(){
  if(!playerState || typeof IST_NATIV === "undefined" || !IST_NATIV) return;
  timerAnzeigeMelden();
});
/* Cover für die Medien-Anzeige (Uhren mit Musiksteuerung), aufgebaut wie Timer/Intervall der BLOC-Uhr-App (UhrCover.java):
   Übungsname über der Linse, darin Strichfigur, Phase und Phasenlänge, links Runde, rechts Übung, unten „Als nächstes“,
   Ring = Runden, Kreise am Rand = Übungen. Die Restzeit zählt die Uhr selbst (Fortschritt der Medien-Anzeige). */
function timerCoverFigur(ex){
  if(!ex || typeof ILLU === "undefined" || !ILLU[ex] || !ILLU[ex][0]) return "";
  return ILLU[ex][0].replace(/<mask[\s\S]*?<\/mask>/g, "").replace(/ mask="[^"]*"/g, "");
}
function timerCover(x, n, anzahl, pausiert){
  var ex = x.ex && typeof findExercise === "function" ? findExercise(x.ex) : null, name = ex ? tplText(ex.name) : (x.blockName || "");
  var fig = timerCoverFigur(x.ex), d = Math.round(x.duration || 0);
  var c = { o:fig ? name : "", f:fig, l:pausiert ? t("infoPaused") : phaseVars(x.phase).label, w:pausiert || (Math.floor(d/60)+":"+String(d%60).padStart(2, "0")),
            e:fig ? "" : name, dim:!!pausiert,
            li:{ w:(x.rep || 1)+"/"+(x.totalReps || 1), l:currentLang() === "en" ? "Round" : "Runde" } };
  if(anzahl > 1) c.re = { w:(x.exNr || 1)+"/"+anzahl, l:currentLang() === "en" ? "Exercise" : "Übung" };
  if(x.totalReps > 1) c.r = "s:"+x.totalReps+":"+x.rep;
  if(anzahl > 1) c.d = anzahl+":"+((x.exNr || 1) - 1);
  if(n){
    c.ul = t("upNext").replace(/:$/, "");
    c.uw = n.phase === "done" ? t("doneTitle") : n.phase === "work" ? (n.ex && findExercise(n.ex) ? tplText(findExercise(n.ex).name) : (n.blockName || phaseVars(n.phase).label)) : phaseVars(n.phase).label;
    if(n.duration > 0) c.uw += " · "+Math.floor(n.duration/60)+":"+String(Math.round(n.duration)%60).padStart(2, "0");
  }
  return c;
}
function timerAnzeigeMelden(){
  if(typeof nativTimerAnzeige !== "function" || !IST_NATIV) return;
  var ps = playerState, st = ps && ps.steps[ps.idx];
  if(!st || st.phase === "done"){ nativTimerAnzeige(null); return; }
  var titel = "BLOC · "+(ps.workout.name || t("tabTimer")), schritte = [], hinten = document.visibilityState === "hidden", viele = hinten ? 400 : 3;   // sichtbar meldet sich die Seite bei jedem Schritt: drei reichen, das spart bei jedem Wechsel viel Rechenzeit
  if(ps.paused){
    var s = Math.ceil(Math.max(0, ps.remainingMs)/1000);
    schritte.push({ name:timerAnzeigeText(st)+" · "+t("infoPaused")+" · "+Math.floor(s/60)+":"+String(s%60).padStart(2, "0"), ende:0,
                    cover:timerCover(st, ps.steps[ps.idx+1], ps.steps.exCount, Math.floor(s/60)+":"+String(s%60).padStart(2, "0")) });
  } else {
    var ende = ps.endAt;
    for(var i = ps.idx; i < ps.steps.length && schritte.length < viele; i++){
      var x = ps.steps[i];
      if(x.phase === "done") break;
      if(i > ps.idx) ende += x.duration*1000;
      if(x.duration > 0) schritte.push({ name:timerAnzeigeText(x), ende:ende, dauer:x.duration*1000, cover:schritte.length < 40 ? timerCover(x, ps.steps[i+1], ps.steps.exCount) : null });   // die Übergabe an Android ist auf 1 MB begrenzt
    }
  }
  var d = { titel:titel, pause:!!ps.paused, fertig:t("doneTitle"), schritte:schritte, txtPause:t("pause"), txtWeiter:t("timerWeiter") };
  nativTimerAnzeige(d);
}

function workoutForSource(source){
  if(!source) return null;
  if(source.type==="draft"){
    return coverDraft && coverDraft.items.length ? draftRun(coverDraft) : null;
  }
  if(source.type==="mine"){
    var mw = findMy(source.id), pl = mw && mw.fromPlan && (mw.items || []).some(function(x){ return !x.je; }) ? stPlanFind(mw.fromPlan) : null;
    if(pl && stPlanIds(pl).length) mw = planMw(pl);   // Kopie aus einer älteren Fassung: mit Sätzen und Wiederholungen neu anlegen
    return mw ? myRun(mw) : null;
  }
  if(source.type==="libworkout"){
    var lw = findLibWorkout(source.id);
    return lw ? libWorkoutRun(lw) : null;
  }
  if(source.type==="exercise"){
    var ex = findExercise(source.id);
    return ex ? exerciseRun(ex) : null;
  }
  if(source.type==="studio"){
    var sx = findExercise(source.id);
    return sx ? studioRun(sx) : null;
  }
  if(source.type==="block"){
    var b = findBlock(source.id);
    return b ? { id:"quick-"+b.id, name:b.name, items:[{blockId:b.id, restAfterSec:0}] } : null;
  }
  return findWorkout(source.id);
}

/* B-03: Stand des laufenden Timers (auch eines Entwurfs aus Überrasch mich / Baukasten) in den Einstellungen sichern.
   Nach einem Neustart bietet die Timer-Seite Fortsetzen, Neu starten und Verwerfen an; die schon absolvierte Zeit zählt. */
var timerMerkUhr = 0;
function timerLaufMerken(){
  var ps = playerState; if(!ps || !ps.source) return;
  var st = ps.steps[ps.idx]; if(!st || st.phase === "done") return;
  var h = (navStack.filter(function(x){ return /^#play/.test(x); }).pop() || "").replace(/^#/, "").split("/");
  var rest = ps.paused ? ps.remainingMs : Math.max(0, ps.endAt - Date.now());
  state.db.settings.timerLauf = { route:h[0] || "", id:h[1] || "", src:ps.source, idx:ps.idx, rest:Math.round(rest), at:Date.now(),
    draft:ps.source.type === "draft" && coverDraft ? JSON.parse(JSON.stringify(coverDraft)) : null, gehalten:ps.gehalten, drin:ps.satzDrin, frei:ps.frei ? 1 : 0 };
  save();
}
function timerLaufVergessen(){ if(state.db.settings.timerLauf){ delete state.db.settings.timerLauf; save(); } }
/* Gemerkten Lauf als Workout wiederherstellen (ein Entwurf kommt aus der Sicherung zurück) */
function timerLaufWorkout(l){
  if(!l || !l.src) return null;
  if(l.src.type === "draft" && l.draft) coverDraft = l.draft;
  var w = workoutForSource(l.src);
  return w && w.items.length ? w : null;
}
/* Verwerfen / Neu starten: was schon trainiert ist, kommt in den Verlauf (wie beim Abbrechen mit „Beenden“) */
function timerLaufVerbuchen(){
  var l = state.db.settings.timerLauf, w = timerLaufWorkout(l);
  timerLaufVergessen();
  if(!w || playerState) return;
  var steps = buildSteps(w);
  playerState = { workout:w, steps:steps, idx:Math.min(l.idx, steps.length - 1), source:l.src, bloc:blocTimerVon(l.src), frei:l.frei ? { fertig:Object.keys(l.drin || {}).length } : null };
  if(playerState.bloc) playerState.bloc.fertig = Object.keys(l.drin || {}).length;
  try{ logHistory(true); } finally { playerState = null; }
}
/* Fortsetzen: Timer an der gemerkten Stelle öffnen, angehalten - ein Tipp auf ▶ läuft weiter */
function timerLaufFortsetzen(){
  var l = state.db.settings.timerLauf, w = timerLaufWorkout(l);
  if(!w){ timerLaufVergessen(); return false; }
  go("#" + (l.route || "playdraft") + (l.id ? "/" + l.id : ""));
  if(!playerState) return false;
  var steps = playerState.steps, idx = Math.min(l.idx, steps.length - 1), erl = playerState.erledigt = {};
  for(var q = 0; q < idx; q++) if(steps[q].phase === "work") erl[q] = true;
  playerState.idx = idx; playerState.gehalten = l.gehalten || {}; playerState.satzDrin = l.drin || {};
  if(l.frei && !playerState.bloc) playerState.frei = { fertig:0 };
  if(playerState.bloc || playerState.frei) (playerState.bloc || playerState.frei).fertig = Object.keys(playerState.satzDrin).length;
  var dauer = (steps[idx].duration || 0)*1000, rest = Math.max(1000, Math.min(dauer, l.rest || dauer));
  enterStep(idx, { quiet:true, sprung:true, startAt:Date.now() - (dauer - rest) });
  var pb = document.getElementById("pl-playpause"); if(pb && !playerState.paused) pb.click();
  return true;
}

function startPlayer(workoutId){ launchFromSource({ type:"workout", id:workoutId }); }
function startBlockPlayer(blockId){ launchFromSource({ type:"block", id:blockId }); }

function launchFromSource(source){
  var w = workoutForSource(source);
  if(!w || !w.items.length){ go("#home"); return; }
  launchPlayer(w, source);
}

function launchPlayer(w, source){
  var steps = buildSteps(w); breiten = {};
  if(document.getElementById("satzRoot")){   // kommt der Timer aus dem Satz-Training (Weiter mit …): dessen Seite räumen, sie läge sonst über dem Timer
    studioPauseStop(); if(satzUhr){ clearInterval(satzUhr); satzUhr = 0; }
    app.innerHTML = "";
  }
  playerState = {
    workout: w, steps: steps, idx: 0,
    running: true, paused: false,
    endAt: 0, remainingMs: steps[0].duration*1000,
    tickId: null, source: source, bloc: blocTimerVon(source), frei: freiTimerVon(source)
  };
  if(playerState.bloc) stPlanAktiv = playerState.bloc.plan;   // Test 10, V1: es gelten die Werte dieses BLOCs
  document.getElementById("playerRoot").innerHTML = playerTemplate();
  leistenFarbeAbgleichen();   // Statusleiste dunkel wie der Timer
  bindPlayerControls();
  progChipBinden(document.getElementById("playerRoot"), programmRefAusQuelle(source), exitPlayer);
  var ctx = IST_NATIV ? null : audioCtx();   // noch im Tipp freischalten (iOS)
  if(ctx && ctx.state==="suspended") try{ ctx.resume(); }catch(e){}
  schedCancel();
  rememberLastRun(w, source);
  enterStep(0, { manual:true });
  requestWakeLock();
  startBgTicker();
}


/* Zuletzt gestartet: bestimmt die Reihenfolge der Favoriten auf der Startseite.
   (Die frühere Karte „Nochmal wie letztes Mal“ gibt es auf der neuen Startseite nicht mehr.) */
function rememberLastRun(w, source){
  if(!source) return;
  markFavUsed(source);
  delete state.db.settings.lastRun;
  save();
}

/* Timer: ein ruhiges Glas-Design in allen Phasen, die Farbe wechselt nicht (nur die Beschriftung sagt, was gerade ist).
   Im Dunkel tief und rauchig, im Hellen Ivory mit dunkler Schrift und Höhenlinien (Kevin 2026-12-07: „auch beim Timer einen hellen Modus“) */
function phaseVars(phase){
  var lb = { work:t("phWork"), rest:t("phRest"), blockrest:t("phBlockrest"), prep:t("phPrep") };
  if(!themeIstDunkel()) return { bg:"#f5f0e7", text:"#2b2a28", label:lb[phase] || "" };
  return { bg:"#0b0d10", text:"#f4f4f6", label:lb[phase] || "" };
}

/* Wohin gehört ein Training aus dem Timer: ein Plan-Workout zu seinem Plan, eine einzelne Übung zum geöffneten Plan oder zum freien Training des Tages */
function playerTrainingKontext(){
  var src = playerState && playerState.source, p = null;
  if(src && src.type === "mine"){ var mw = findMy(src.id); if(mw && mw.fromPlan) p = stPlanFind(mw.fromPlan); }
  if(p) return { plan:p, ids:planKetteIds(p) };   // der BLOC und die folgenden BLOCs
  return trainingKontext(src && src.type === "studio" ? src.id : null);
}
function playerTrackt(){   // im Timer gibt es kein Eintragen von Sätzen mehr (Timer = nur Zeit); gespeichert wird beim Satz-Training
  return false;
}
/* Der vom Timer erzeugte Block „Sätze à 30 s“ zeigt seinen Namen im Training nicht (er steht schon in der Liste) */
function blockNameAnzeige(n){ return /^(Sätze à|Sets of) \d+ s$/.test(n || "") ? "" : (n || ""); }
function playerTemplate(){
  var vol = Math.round((state.db.settings.volume!=null?state.db.settings.volume:1)*100);
  return '<div class="player" id="playerEl">'+
    '<div id="pl-bgs" aria-hidden="true"></div>'+
    '<div class="player-top">'+
      '<button class="exit" data-exit title="'+t("endBtn")+'">&times;</button>'+
      '<div class="pl-mitte"><div class="pl-logo" aria-hidden="true">BLOC</div><div class="ex-dots" id="pl-exkreise" role="img"></div></div>'+
      (playerTrackt() ? '<button class="exit" data-plsave title="'+esc(t("trSpeichern"))+'" aria-label="'+esc(t("trSpeichern"))+'">'+ICON_SAVE+'</button>' : '')+
      '<button class="exit" data-vol-toggle title="'+t("volume")+'">'+ICON_VOLUME+'</button>'+
    '</div>'+
    '<div class="vol-popover hidden" id="pl-vol-pop">'+ICON_VOLUME+
      '<input type="range" id="pl-vol-range" min="0" max="100" step="5" value="'+vol+'">'+
      '<span id="pl-vol-val">'+vol+'%</span>'+
    '</div>'+
    '<div class="progressbar"><div class="progressbar-fill" id="pl-progress" style="width:0%"></div></div>'+
    '<div id="pl-exdots" class="pl-leiste-wrap"></div>'+   /* Übungsleiste wie im Satz-Training (2026-11-19) */
    progChipHTML(programmRefAusQuelle(playerState && playerState.source))+
    '<div id="pl-body" class="player-mid"></div>'+
    '</div>';
}

/* Fortschrittsring (modernes Design): zwei Halbkreise, die sich hinter einer Halbmaske drehen.
   Der Ring zeigt die Restzeit ab 12 Uhr im Uhrzeigersinn; bewegt wird nur per rotate (transform),
   ein Punkt am Ende sorgt für die runde Kappe. */
/* Ring (Kevin 28.12.: „manchmal hakt noch der Timer“): jedes bewegte Teil ist eine eigene Ebene, die der Grafikchip als fertige Animation dreht
   (nur transform und opacity). Der Code setzt einmal an und gleicht jede Sekunde ab; ist er kurz beschäftigt (Übungswechsel, Speichern, Figur), läuft der Ring weiter.
   r/l: Halbbögen in je einer halben Maske, k: Kappe am laufenden Ende, a: Kappe oben, n: Kappe unten (deckt die Naht bei 6 Uhr ab, solange beide Hälften gefüllt sind) */
var RING_TEILE = {
  r:[{ transform:"rotate(180deg)" }, { transform:"rotate(180deg)", offset:.5 }, { transform:"rotate(0deg)" }],
  l:[{ transform:"rotate(180deg)", opacity:1 }, { transform:"rotate(0deg)", opacity:1, offset:.5 }, { transform:"rotate(0deg)", opacity:0, offset:.501 }, { transform:"rotate(0deg)", opacity:0 }],
  k:[{ transform:"rotate(360deg)", opacity:1 }, { transform:"rotate(.5deg)", opacity:1, offset:.9986 }, { transform:"rotate(0deg)", opacity:0 }],
  a:[{ opacity:1 }, { opacity:1, offset:.9986 }, { opacity:0 }],
  n:[{ opacity:1 }, { opacity:1, offset:.497 }, { opacity:0, offset:.498 }, { opacity:0 }]
};
function ringBogen(){
  function teil(k, inhalt){ return '<svg viewBox="0 0 120 120" data-r="'+k+'">'+inhalt+'</svg>'; }
  return '<span class="ring-h ring-re">'+teil("r", '<path class="ring-half" d="M60 114A54 54 0 0 1 60 6"/>')+'</span>'+
    '<span class="ring-h ring-li">'+teil("l", '<path class="ring-half" d="M60 6A54 54 0 0 1 60 114"/>')+'</span>'+
    teil("a", '<circle class="ring-cap" cx="60" cy="6" r="3"/>')+teil("k", '<circle class="ring-cap" cx="60" cy="6" r="3"/>')+teil("n", '<circle class="ring-cap" cx="60" cy="114" r="3"/>');
}
function ringHTML(){
  return '<div class="ring2" id="pl-ring" aria-hidden="true"><svg class="ring-spur" viewBox="0 0 120 120"><circle class="ring-bg" cx="60" cy="60" r="54"></circle></svg>'+ringBogen()+'</div>';
}
/* Ring ansetzen: Dauer und Rest in ms; laeuft = false hält ihn an. Läuft er schon richtig, passiert nichts. */
function ringLauf(host, dauer, rest, laeuft){
  if(!host) return;
  dauer = Math.max(1, dauer); rest = clamp(rest, 0, dauer);
  var soll = dauer - rest, an = host._an;
  if(!host.animate){   // sehr alte Webansicht: einmal je Sekunde setzen
    var w = rest/dauer*360;
    host.querySelectorAll("[data-r]").forEach(function(el){ var k = el.getAttribute("data-r");
      if(k !== "a" && k !== "n") el.style.transform = "rotate("+(k === "r" ? Math.min(w, 180) : k === "l" ? Math.max(0, w - 180) : w)+"deg)";
      if(k === "n") el.style.opacity = w > 181 ? 1 : 0; });
    return;
  }
  if(!an || host._dauer !== dauer){
    if(an) an.forEach(function(a){ a.cancel(); });
    an = host._an = [].map.call(host.querySelectorAll("[data-r]"), function(el){ var a = el.animate(RING_TEILE[el.getAttribute("data-r")], { duration:dauer, fill:"both" }); a.pause(); a.currentTime = soll; return a; });
    host._dauer = dauer;
  }
  an.forEach(function(a){
    if(!laeuft && a.playState !== "paused") a.pause();
    if(!laeuft || Math.abs((+a.currentTime || 0) - soll) > 60) a.currentTime = soll;
    if(laeuft && rest > 0 && a.playState !== "running") a.play();
  });
}
/* Ring im Timer auf den Stand des laufenden Schritts bringen */
function ringStand(){
  var ps = playerState, st = ps && ps.steps[ps.idx];
  if(st && st.phase !== "done") ringLauf(document.getElementById("pl-ring"), st.duration*1000, ps.paused ? ps.remainingMs : ps.endAt - Date.now(), !ps.paused);
}
/* Bis zum nächsten Wechsel der angezeigten Sekunde (ms) */
function bisSekunde(rest){ return rest > 0 ? Math.max(1, rest - (Math.ceil(rest/1000) - 1)*1000) : 1; }   // abgelaufen: gleich wieder nachsehen
var UA_FLAG_BG = "linear-gradient(rgba(0,0,0,.2), rgba(0,0,0,.2)), var(--ua-flag) center / cover no-repeat";
/* Phasenfarbe weich überblenden: neue Farbfläche blendet über der alten ein (nur opacity) */
function phaseBg(color){
  var host = document.getElementById("pl-bgs");
  if(!host) return;
  var top = host.lastElementChild;
  if(top && top.getAttribute("data-c") === color) return;
  var el = document.createElement("div");
  el.className = "pl-bg"; el.style.background = color; el.setAttribute("data-c", color);
  host.appendChild(el);
  var alte = Array.prototype.slice.call(host.children, 0, -1);
  setTimeout(function(){ alte.forEach(function(o){ o.remove(); }); }, 650);
}

function stepBodyHTML(step){
  if(step.phase==="done"){
    var total = fmtDuration(workoutDuration(playerState.workout));
    return '<div class="done-screen"><h2>'+t("doneTitle")+'</h2><p>'+esc(playerState.workout.name)+' &middot; '+total+'</p>'+
      '<div class="btn-row" style="width:100%;max-width:300px;">'+
        '<button class="btn btn-secondary" data-again>'+ICON_RESTART+' '+t("again")+'</button>'+
        '<button class="btn btn-primary" data-finish>'+t("finish")+'</button>'+
      '</div></div>';
  }
  var pv = phaseVars(step.phase);
  var repInfo = step.totalReps ? '<div class="rep-dots" id="pl-dots"></div>' : "";
  // Vorbereitung und Blockpause: die Figur macht die kommende Übung vor und steht im Mittelpunkt
  var vorschau = (step.phase==="blockrest" || step.phase==="prep") && step.ex && ILLU[step.ex];
  /* Übung je Seite: die Figur zeigt die Seite, die dran ist - in der Vorschau die erste Seite der kommenden Übung (illuSeitenModus) */
  var folge = playerState.steps[playerState.idx + 1], vorschauSeite = folge && folge.ex === step.ex ? folge.side : "";
  var timeHTML = '<div class="ring-wrap'+(vorschau ? ' mit-figur' : '')+'" id="pl-ringwrap">'+ringHTML()+
        (vorschau ? illuHTML(step.ex, "pl-vorschau", false, vorschauSeite) : '')+'<div class="time" id="pl-time">'+esc(fmtTime(step.duration))+'</div></div>';
  var phLabel = step.titel || pv.label;
  if(step.stretch){
    if(step.phase==="work") phLabel = t("phHold");
    else if(step.phase==="rest") phLabel = t(step.side ? "phSwitch" : "phRelax");
  }
  if(step.wechsel) phLabel = t("phSwitch");
  /* pl-a / pl-b sind im Hochformat unsichtbar (display:contents) - im Querformat
     steht die Uhr links, Beschriftung und Tasten rechts daneben */
  return '<div class="pl-a"><div class="phase-label">'+phLabel+'</div>'+
    '<div class="block-label">'+esc(blockNameAnzeige(step.blockName))+
      (step.ex && EX_INFO[step.ex] ? ' <button type="button" class="info-btn" data-plinfo="'+step.ex+'" title="'+t("info")+'" aria-label="'+t("info")+'">i</button>' : '')+(step.kg ? '<small class="pl-kg">'+esc(step.kg)+'</small>' : '')+'</div>'+
    (step.kg && step.ex && step.phase !== "done" ? '<button type="button" class="pl-kg-btn" data-plkg="'+step.ex+'">'+esc(t("stSetDone"))+'</button>' : '')+
    (step.phase==="work" && step.ex && ILLU[step.ex] ? illuHTML(step.ex, "pl-illu", false, step.side) : step.phase==="rest" && step.ex && ILLU[step.ex] ? '<div class="pl-illu pl-illu-leer" aria-hidden="true"></div>' : "")+   // Test 30, 9: in der Pause bleibt ihr Platz frei, Kreis und Knöpfe springen nicht
    '</div>'+   // Hinweis zur Übung steht in der Info (ⓘ), im Timer bleibt es ruhig
    timeHTML+
    '<div class="pl-b">'+repInfo+
    '<div class="next-up" id="pl-next"></div>'+
    '<div class="player-controls">'+
      '<button class="ctrl-btn" data-skip title="'+t("skip")+'">'+ICON_SKIP+'</button>'+
      '<button class="ctrl-btn main" id="pl-playpause" title="'+t("pause")+'"><span>'+ICON_PAUSE+'</span></button>'+
      '<button class="ctrl-btn" data-restart title="'+t("restartPhase")+'">'+ICON_RESTART+'</button>'+
    '</div></div>';
}

function nextStepPreview(idx){
  var steps = playerState.steps;
  if(idx+1 >= steps.length) return "";
  var n = steps[idx+1];
  if(n.phase==="done") return t("thenDone");
  function welche(st){ return st.phase==="prep" || st.phase==="blockrest" ? st.blockName : st.label; }
  if(welche(n) === welche(steps[idx])) return "";
  var time = " ("+fmtTime(n.duration)+")";
  /* Bei Arbeitsphasen nur der Blockname - „Als nächstes: Los!“ klänge holprig */
  if(n.phase==="work") return t("upNext")+" "+esc(n.blockName||"")+time;
  return t("upNext")+" "+phaseVars(n.phase).label+(n.blockName? SEP+esc(n.blockName):"")+time;
}

/* opt.manual: Start/Weiter - Signalton sofort spielen und Tonplan neu erstellen.
   Sonst (Zeit abgelaufen) kam der Signalton schon aus dem Tonplan.
   opt.startAt: wann der Schritt eigentlich begann (Date.now()-Skala) - beim Aufholen
   nach dem Hintergrund liegt das in der Vergangenheit, die Restzeit stimmt trotzdem.
   opt.quiet: keine Vibration/Ansage (übersprungene Schritte im Hintergrund) */
function enterStep(idx, opt){
  opt = opt || {};
  var steps = playerState.steps;
  if(idx >= steps.length) idx = steps.length-1;
  /* Erledigte Sätze für die Übungsleiste: was durchlaufen oder per „Weiter“ beendet wurde; beim Springen über die Leiste (opt.sprung) zählt nichts */
  var erl = playerState.erledigt || (playerState.erledigt = {});
  if(!opt.sprung && playerState.idx != null) for(var q0 = playerState.idx; q0 < idx; q0++) if(steps[q0] && steps[q0].phase === "work"){
    zeitSatzSchritt(q0, q0 === playerState.idx ? (playerState.paused ? playerState.remainingMs : playerState.endAt - Date.now()) : 0);
    erl[q0] = true;
  }
  playerState.idx = idx;
  var step = steps[idx];
  var el = document.getElementById("playerEl");
  var pv = phaseVars(step.phase);
  el.style.setProperty("--phase-bg", pv.bg);
  el.style.setProperty("--phase-text", pv.text);
  el.setAttribute("data-phase", step.phase); el.classList.toggle("fig-platz", step.phase === "rest" && !!step.ex && !!ILLU[step.ex]);
  // Ukraine Twist: während der ganzen Übung die wehende Flagge als Hintergrund
  var ua = /^(weighted-)?russian-twists?$/.test(step.ex || "") && (step.phase === "work" || step.phase === "rest");
  el.classList.toggle("ua", ua);
  if(ua) el.style.setProperty("--phase-text", "#ffffff");
  phaseBg(ua ? UA_FLAG_BG : pv.bg);
  var body = document.getElementById("pl-body");
  body.innerHTML = stepBodyHTML(step);
  var zweit = body.classList.contains("step-in");   // neuer Schritt blendet ein: zwei gleiche Animationen im Wechsel – so muss der Browser zum Neustarten nicht zwischendurch das Layout rechnen
  body.classList.toggle("step-in", !zweit); body.classList.toggle("step-in2", zweit);
  // Fitnessstudio-Übung im Timer: Satz direkt eintragen (Gewicht × Wiederholungen); danach steht der neue letzte Satz unter dem Namen
  var kgBtn = document.querySelector("#pl-body [data-plkg]");
  if(kgBtn) kgBtn.addEventListener("click", function(){
    var exId = kgBtn.getAttribute("data-plkg");
    openGewichtSheet(exId, function(){
      var txt = gymSatzText(exId, !!playerState.workout.mitGewicht);
      playerState.steps.forEach(function(s){ if(s.ex === exId) s.kg = txt; });
      var el = document.querySelector("#pl-body .pl-kg"); if(el) el.textContent = txt;
    });
  });
  var infoBtn = document.querySelector("#pl-body [data-plinfo]");
  if(infoBtn) infoBtn.addEventListener("click", function(){ openExInfo(infoBtn.getAttribute("data-plinfo"), true); });
  updateExDots(step);

  if(step.phase!=="done"){
    playerState.endAt = (opt.startAt || Date.now()) + step.duration*1000;
    clearTimeout(timerMerkUhr); timerMerkUhr = setTimeout(timerLaufMerken, 450);   // B-03: Stand sichern (übersteht Neuladen und Abstürze); erst wenn der neue Schritt eingeblendet ist
    playerState.remainingMs = playerState.endAt - Date.now();
    playerState.paused = false;
    document.getElementById("pl-next").innerHTML = nextStepPreview(idx);
    updateDots(step);
    if(opt.manual){ phaseBeep(step.phase); planAudio(true); }
    else planAudio(false);
    if(!opt.quiet){
      vibrate(step.phase==="work" ? [40] : [20,60,20]);
      if(step.phase!=="work") announceStep(idx);
    }
    bindPlayPause();
    tickLoop();
    timerAnzeigeMelden();
  } else {
    if(!playerState.satz) timerLaufVergessen();
    releaseWakeLock();
    stopBgTicker();
    timerAnzeigeMelden();
    if(opt.manual) phaseBeep("done");
    logHistory(false);
    announceStep(idx);
    vibrate([60,80,60,80,120]);
    var doneBody = document.getElementById("pl-body");
    if(playerState.satz){   // aus dem Satz-Training: kurz „Geschafft“, dann von selbst zurück
      var lauf = playerState;
      doneBody.querySelector(".done-screen h2").textContent = satzIvEndeText(lauf.satz);
      doneBody.querySelector(".done-screen p").textContent = lauf.workout.name;
      doneBody.querySelector(".btn-row").innerHTML = '<button class="btn btn-primary" data-finish>'+esc(t("satzZurueckTraining"))+'</button>';
      doneBody.querySelector("[data-finish]").addEventListener("click", exitPlayer);
      setTimeout(function(){ if(playerState === lauf) exitPlayer(); }, 2500);
      updateProgress();
      return;
    }
    var satzTimer = playerState.bloc || playerState.frei;
    if(satzTimer && satzTimer.fertig){ var dp = doneBody.querySelector(".done-screen p"); if(dp) dp.textContent = playerState.workout.name+" · "+t("satzIvEingetragen", { n:satzName(satzTimer.fertig) }); }
    if(playerState.progWeiter === undefined) playerState.progWeiter = programmWeiter(programmRefAusQuelle(playerState.source));
    var pw = playerState.progWeiter, pwBtn = null;
    if(pw){
      var reihe = doneBody.querySelector(".btn-row"); reihe.style.flexWrap = "wrap";   // drei Knöpfe: „Weiter mit …“ oben über die ganze Breite, nichts angeschnitten
      reihe.insertAdjacentHTML("afterbegin", '<button class="btn btn-primary" data-progweiter style="width:100%;flex:1 1 100%">'+esc(t("progWeiter", { n:pw.name }))+' ›</button>');
      var h2 = doneBody.querySelector(".done-screen h2"); if(h2) h2.textContent = t("doneTeil");   // im Trainingsplan ist das nur ein Teil (z. B. Aufwärmen), nicht das ganze Workout
      pwBtn = doneBody.querySelector("[data-progweiter]");
      pwBtn.addEventListener("click", function(){ exitPlayer(); pw.start(true); });
    }
    var finishBtn = doneBody.querySelector("[data-finish]");
    if(finishBtn) finishBtn.addEventListener("click", exitPlayer);
    var againBtn = doneBody.querySelector("[data-again]");
    if(againBtn) againBtn.addEventListener("click", function(){
      var source = playerState.source;
      tickStop();
      launchFromSource(source);
    });
  }
  updateProgress();
}

/* Breiten im Timer ändern sich nur mit dem Fenster: einmal messen statt bei jedem Schritt (Messen direkt nach dem Umbau erzwingt jedes Mal ein eigenes Layout) */
var breiten = {};   // geleert beim Start (launchPlayer) und wenn sich das Fenster ändert (resize in js/20-walzen-start.js)
function breiteGemerkt(was, messen){ return breiten[was] || (breiten[was] = messen()); }
function updateDots(step){
  var wrap = document.getElementById("pl-dots");
  if(!wrap) return;
  /* So groß wie der Platz erlaubt (bis 34 px); bei vielen Wiederholungen kleiner, notfalls zweireihig */
  var n = step.totalReps, gap = n > 12 ? 6 : 10;
  var avail = Math.min(breiteGemerkt("punkte", function(){ return wrap.parentNode.clientWidth || wrap.closest(".player-mid").clientWidth; }) - 70, 340);   // pl-b ist im Hochformat display:contents
  var size = Math.max(14, Math.min(34, Math.floor((avail - (n-1)*gap)/n)));
  wrap.style.gap = gap+"px";
  var html = "";
  var cur = step.phase === "rest" ? step.rep+1 : step.rep;   // Pause: der kommende Satz blinkt, der gerade geschaffte ist erledigt
  for(var i=1;i<=n;i++){
    var cls = i<cur ? "done" : (i===cur ? "now":"");
    html += '<span class="'+cls+'" style="width:'+size+'px;height:'+size+'px;border-radius:'+Math.max(3, Math.round(size*.15))+'px"></span>';
  }
  wrap.innerHTML = html;
}

/* Oben: Übungsleiste wie im Satz-Training (2026-11-19, Kevin: einheitlich) - je Übung Name, „x / y Sätze“ bzw. „fertig ✓“ und Fortschrittsbalken.
   Ein Tipp springt zu der Übung (mit ihrer Vorbereitung bzw. Blockpause davor). Nur bei Workouts mit mehreren Übungen. */
function playerUebungen(){
  var steps = playerState.steps;
  if(steps._uebungen) return steps._uebungen;
  var l = [];
  steps.forEach(function(st, i){
    if(st.phase !== "work" || !st.exNr) return;
    var u = l[st.exNr - 1];
    if(!u){
      var ex = st.ex && findExercise(st.ex), nm = ex ? tplText(ex.name).replace(/\s*\([^)]*\)\s*$/, "") : blockNameAnzeige(st.label || "");
      u = l[st.exNr - 1] = { nr:st.exNr, name:nm || t("rundeNr", { n:st.exNr }), erste:i, works:[] };
    }
    if(!st.je || st.satzEnde) u.works.push(i);   // Zeit-Übung: „x / y Sätze“ zählt ganze Sätze
  });
  l = l.filter(Boolean);
  l.forEach(function(u){ var s0 = steps[u.erste - 1]; if(s0 && (s0.phase === "blockrest" || s0.phase === "prep") && s0.exNr === u.nr) u.start = u.erste - 1; else u.start = u.erste; });
  steps._uebungen = l;
  return l;
}
/* Kevin 2026-11-19: reine Timer (ohne Übungen) wie früher mit Kreisen in der Kopfzeile, Workouts mit Übungen mit der Übungsleiste */
function updateExKreise(step){
  var wrap = document.getElementById("pl-exkreise");
  if(!wrap) return;
  var n = playerState.steps.exCount || 0;
  if(n < 2 || n > 30){ wrap.innerHTML = ""; wrap.style.display = "none"; return; }
  var cur = step.exNr || 1;
  kreiseZeichnen(wrap, n, cur, step.phase === "blockrest" || step.phase === "prep", t("exOf", { i:Math.min(cur, n), n:n }));
}
/* Zeit-Übung mit mehreren Wiederholungen: oben ein Punkt je Satz, wie die Runden beim eigenen Timer */
function updateSatzPunkte(step){
  var wrap = document.getElementById("pl-exkreise"); if(!wrap) return;
  var st = step.je ? step : playerState.steps[playerState.idx + 1], n = st && st.je > 1 ? st.saetze : 0;
  if(!(n > 1) || n > 30){ wrap.innerHTML = ""; wrap.style.display = "none"; return; }
  var bald = step.phase !== "work" && (!step.je || step.satzPause), cur = st.satzNr + (step.satzPause ? 1 : 0);
  kreiseZeichnen(wrap, n, cur, bald, t("satzNr", { n:Math.min(cur, n) })+" / "+n);
}
function kreiseZeichnen(wrap, n, cur, bald, text){
  wrap.style.display = "";
  var avail = Math.max(60, (breiteGemerkt("kreise", function(){ return wrap.parentNode.clientWidth; }) || 220) - 4), gap = n > 12 ? 5 : 8;
  var size = Math.max(6, Math.min(14, Math.floor((avail - (n-1)*gap)/n)));
  wrap.setAttribute("aria-label", text);
  wrap.style.gap = gap+"px";
  var html = "";
  for(var i=1;i<=n;i++){
    var cls = i < cur ? "done" : i === cur ? "now"+(bald ? " bald" : "") : "";
    html += '<span class="'+cls+'" style="width:'+size+'px;height:'+size+'px"></span>';
  }
  wrap.innerHTML = html;
}
function playerMitUebungen(){ return playerState.steps.some(function(st){ return st.phase === "work" && st.ex; }); }
function updateExDots(step){
  var wrap = document.getElementById("pl-exdots");
  if(!wrap) return;
  var l = playerUebungen(), n = l.length, mitEx = playerMitUebungen();
  var kreise = document.getElementById("pl-exkreise");
  if(!mitEx){ wrap.innerHTML = ""; wrap.style.display = "none"; updateExKreise(step); return; }
  if(kreise) updateSatzPunkte(step);
  if(n < 2 || n > 40){ wrap.innerHTML = ""; wrap.style.display = "none"; return; }
  wrap.style.display = "";
  var cur = step.exNr || 1;
  var pills = l.map(function(u){
    var erl = playerState.erledigt || {}, done = u.works.filter(function(w){ return erl[w]; }).length, alle = done >= u.works.length;
    var cls = "satz-punkt satz-tab" + (alle ? " fertig" : "") + (u.nr === cur ? " an" : "");
    return '<button type="button" class="'+cls+'" data-plgo="'+u.start+'" aria-label="'+esc(u.nr+". "+u.name+", "+t(alle ? "satzPillSaetzeOk" : "satzPillSaetze", { n:done, m:u.works.length }))+'">'+u.nr+
      '<i class="satz-pill-bar"><em style="width:'+Math.round(done/Math.max(1, u.works.length)*100)+'%"></em></i></button>';
  }).join("");
  var ps = playerState, x = ps.leisteX || 0;   // Stelle der alten Leiste (beim Wischen gemerkt)
  wrap.innerHTML = '<div class="satz-punkte satz-leiste">'+pills+'</div>';   // wie im Satz-Training: Nummer und Balken
  var leiste = wrap.querySelector(".satz-leiste"), an = leiste.querySelector(".an");
  requestAnimationFrame(function(){   // gesammelt mit dem Layout des neuen Schritts
    if(x) leiste.scrollLeft = x;
    leiste.addEventListener("scroll", function(){ ps.leisteX = leiste.scrollLeft; }, { passive:true });
    if(an) leiste.scrollTo({ left:Math.max(0, an.offsetLeft - (leiste.clientWidth - an.offsetWidth)/2), behavior:"smooth" });
  });
}

function updateProgress(){
  var steps = playerState.steps;
  var totalDur = 0, elapsed = 0;
  for(var i=0;i<steps.length-1;i++){ totalDur += steps[i].duration; }
  for(i=0;i<playerState.idx;i++){ elapsed += steps[i].duration; }
  var step = steps[playerState.idx];
  if(step && step.phase!=="done"){
    var doneMs = (step.duration*1000 - Math.max(0,playerState.remainingMs));
    elapsed += doneMs/1000;
  } else {
    elapsed = totalDur;
  }
  var pct = totalDur>0 ? Math.min(100, elapsed/totalDur*100) : 100;
  var bar = document.getElementById("pl-progress");
  if(bar) bar.style.width = pct+"%";
}

