"use strict";
/* ============ BLOC auf der Uhr (Wear OS) ============
   Die Handy-App schickt der Uhr, was sie zum Auswählen braucht: Programm (Play), Favoriten, BLOCs und Katalog (Workout, Mobility & Stretch),
   Timer, dazu die Strichfiguren der Übungen. Weg: BlocUhrPlugin → Wear-OS-Verbindung (Data Layer, Pfad /bloc/uhr) – direkt zwischen
   Handy und Uhr, ohne Konto und ohne Server. Gebaut wird nur in der App; die Uhr wählt aus und startet.
   Zurück kommen eingetragene Sätze (Satz für Satz) und „Training fertig“: die App holt sie beim Öffnen ab, trägt sie beim BLOC und am Tag des Trainings ein
   und speichert es wie „Training speichern“. Auf der Uhr gelöscht wird erst, wenn das hier gesichert ist (bestaetigen).
   Nur in der Android-App; im Browser passiert hier nichts. */
var uhrSyncTimer = 0, uhrLetztesJson = "", uhrBautGerade = false;

function uhrExName(id){ var ex = findExercise(id); return ex ? tplText(ex.name) : ""; }

/* Timer-Schritte wie im Player (buildSteps), schlank für die Uhr */
function uhrSchritte(run){ return uhrSchritteAus(buildSteps(run)); }
function uhrSchritteAus(st){
  var out = [], z = uhrSatzStand(st);
  st.forEach(function(s, i){
    var ph = s.phase === "blockrest" ? "rest" : s.phase;
    var o = { ph:ph, d:Math.round(s.duration || 0), name:s.ex ? uhrExName(s.ex)+(s.wdh ? " · "+wdhZielText(s.wdh).replace("\u00a0", " ") : "") : "", fig:s.ex || "", block:(s.blockName || "").replace(/\u00a0/g, " "),
               r:s.rep || 1, n:s.totalReps || 1 };
    if(z[i]) o.z = z[i];
    out.push(o);
  });
  return out;
}
/* Test 31, 4: Zeit-Übungen eines BLOCs zeigen auf der Uhr Satz und Wiederholung statt „Runde“. Je Schritt z = [Satz, von, Wiederholung, von, Seite (1 links, 2 rechts)];
   die letzten drei nur, wenn es etwas zu zeigen gibt. Pausen zählen wie im Satz-Training schon zum nächsten Satz. Im Supersatz ist jede Runde ein Satz.
   Eigene Timer haben kein z und behalten „Runde“; ältere Uhr-Fassungen überlesen es. */
function uhrSatzStand(st){
  var bloc = 0, nr = {}, von = {}, satz = [], out = [], kVor = null, exVor = null;
  st.forEach(function(s, i){
    if(s.phase === "blockrest" && s.titel) bloc++;   // ab hier der folgende BLOC
    if(s.phase !== "work" || !s.je) return;
    var k = bloc+"|"+s.ex;
    if(kVor !== k || exVor !== s.exNr){ nr[k] = von[k] || 0; von[k] = nr[k] + s.saetze; kVor = k; exVor = s.exNr; }
    satz[i] = { k:k, nr:nr[k] + s.satzNr, s:s };
  });
  st.forEach(function(s, i){
    var j = i; while(j < st.length && !satz[j] && st[j].phase !== "work") j++;
    if(s.phase === "done") for(j = i - 1; j >= 0 && st[j].phase !== "work"; j--);
    var x = satz[j]; if(!x) return;
    var z = [x.nr, von[x.k]], a = x.s, seite = a.side === "left" ? 1 : a.side === "right" ? 2 : 0;
    if((a.je > 1 || seite) && !s.satzPause && s.phase !== "blockrest" && s.phase !== "done") z.push(a.je > 1 ? a.rep : 1, a.je, seite);
    out[i] = z;
  });
  return out;
}

/* Test 17, B: die Werte (Ziel, Gewicht, Pause, zuletzt) gehören zum BLOC – er gilt hier kurz als geöffnet, wie in planPayload */
function uhrMitBloc(p, fn){
  var alt = stPlanAktiv;
  stPlanAktiv = p ? p.id : null;
  try{ return fn(); } finally { stPlanAktiv = alt; }
}
function uhrWorkout(ref, figuren){
  if(ref === "frei") return uhrFrei(figuren);
  var plan = String(ref).indexOf("plan:") === 0 ? stPlanFind(ref.slice(5)) : null;
  return uhrMitBloc(plan, function(){ return uhrWorkoutBauen(ref, figuren); });
}
/* Test 20, L: einfacher Gewichtsvorschlag – die Uhr zeigt den Wert vor Satz 1 und lässt ihn annehmen oder ablehnen. Plateau, Variante und Zeit bleiben am Handy (null). */
function uhrTippWerte(id, tp){
  if(!tp || studioNachZeit(id) || !satzTippAmKg(tp) || !satzTippDirekt(tp) || !(tp.kg >= 0)) return null;
  var e = studioEintrag(id) || {}, z = studioZiel(id), o = { tippKg:tp.kg, tippWdh:z.wdh, tippSaetze:z.saetze };
  if((tp.art === "kg" || tp.art === "runter") && e.zielBasis) o.tippWdh = e.zielBasis;
  if(tp.art === "kg" && e.satzPlus) o.tippSaetze = e.satzPlus;
  return o;
}
/* Antwort der Uhr auf einen Vorschlag: { art:"tipp", workout, uebung, kg, ja, id, at }; jede nur einmal (settings.uhrTipps) */
function uhrTippAntwort(o){
  var s = state.db.settings, l = Array.isArray(s.uhrTipps) ? s.uhrTipps : (s.uhrTipps = []), key = String(o.id || ""), id = exIdNeu(String(o.uebung || "")), p = uhrPlan(o.workout);
  if(!key || l.indexOf(key) > -1) return false;
  l.push(key); if(l.length > 80) l.splice(0, l.length - 80);
  if(!p || !findExercise(id) || stPlanIds(p).indexOf(id) < 0) return false;
  return uhrMitBloc(p, function(){
    var alt = studioTippsWartend, tp = studioTipps(stPlanIds(p), planLeichtHeute(p.id), false)[id], w;
    studioTippsWartend = alt;
    w = uhrTippWerte(id, tp);
    if(!w || Math.abs(w.tippKg - (+o.kg || 0)) > 0.01) return false;   // inzwischen erledigt oder ein anderer Vorschlag
    if(+o.ja) studioTippUebernehmen(id, tp); else studioTippAblehnen(id);
    if(typeof satzKontext !== "undefined" && satzKontext && satzKontext.tipps) delete satzKontext.tipps[id];
    return true;
  });
}
/* Tage (ab heute, zwei Wochen), an denen dieser BLOC in einer Leichtwoche steht */
function uhrLeichtTage(planId){
  var l = [], d = new Date();
  for(var i = 0; i < 14; i++){ var k = kalTagKey(kalPlus(d, i)); if(planLeichtAm(planId, k)) l.push(k); }
  return l;
}
/* BLOC „Mit Timer“: wie planMw, aber ohne zu speichern (die Uhr darf nichts verändern) und immer mit dem heutigen Stand, nicht mit der Kopie vom letzten Start (Test 30, 15) */
function uhrPlanRun(p){
  var vorh = (state.db.myWorkouts || []).filter(function(x){ return x.fromPlan === p.id; })[0];
  return myRun({ id:vorh ? vorh.id : "uhr-"+p.id, name:p.name, mode:"individual", reps:6, work:30, rest:10, blockRest:p.blockRest != null ? p.blockRest : 60, items:planMitItems(p), fromPlan:p.id });
}
/* Eine Übung für „Satz für Satz“ auf der Uhr, mit den Werten des gerade geltenden BLOCs (uhrMitBloc) */
function uhrUebung(id, figuren){
  var ex = findExercise(id), z = studioZiel(id), b = studioBereich(id), l = studioLetzte(id, true), koerper = studioNurBlock(ex), zeit = studioNachZeit(id);
  figuren[id] = 1;
  /* schritt/pause/mitKg/zeit: was die Uhr zum Ändern braucht (Test 17, D); tipp: auf dem Handy wartet ein Vorschlag */
  var u = { id:id, name:uhrExName(id), fig:id, saetze:z.saetze, wdh:zeit ? studioTimer(id).work : z.wdh, kg:koerper ? 0 : studioArbeitsKg(id), zuletzt:l ? studioLetzteText(l) : "",
            schritt:z.schritt, pause:satzPauseSek(id), mitKg:koerper ? 0 : 1 };
  /* Test 30, 14/15: n × wdh Sekunden je Satz mit np Sekunden dazwischen, seite = links und rechts. Ältere Uhr-Fassungen überlesen diese Felder. */
  if(zeit){ var tz = studioTimer(id); u.zeit = 1; if(tz.n > 1){ u.n = tz.n; u.np = tz.np; } } else u.ziel = b.min+"–"+b.max;
  if(ex && ex.perSide) u.seite = 1;
  return u;
}
/* Freies Training auf der Uhr (Kevin 02.01.2027): die Übungen mit Stern als eine Liste, kein BLOC gilt. frei = 1: die Uhr zeigt erst die Liste, jede Übung ist einzeln wählbar,
   und das Training endet nie von selbst. Dehnübungen haben keine Sätze und fehlen. Sätze kommen mit workout "frei" zurück (uhrSatzEintragen). null = keine Übung mit Stern */
var UHR_FREI_MAX = 60;
function uhrFrei(figuren){
  return uhrMitBloc(null, function(){
    var ids = freiIds().filter(function(id){ return !exIsStretch(id); }).slice(0, UHR_FREI_MAX);
    if(!ids.length) return null;
    return { id:"frei", name:t("trFrei"), info:planAnzahl(ids.length), art:"saetze", frei:1, uebungen:ids.map(function(id){ return uhrUebung(id, figuren); }) };
  });
}
function uhrWorkoutBauen(ref, figuren){
  try{
    var o = kalAufloesen(progEintrag(ref));
    if(!o.ok) return null;
    var w = { id:ref, name:o.name, info:o.sub || "" }, run = null;
    if(ref.indexOf("plan:") === 0){
      var p = stPlanFind(ref.slice(5));
      if(!p) return null;
      if(planStartArt(p) === "timer") run = uhrPlanRun(p);
      else {
        w.art = "saetze";
        var leicht = uhrLeichtTage(p.id), wartendAlt = studioTippsWartend, tipps = studioTipps(stPlanIds(p), planLeichtHeute(p.id), false);
        studioTippsWartend = wartendAlt;
        if(leicht.length) w.leicht = leicht;
        w.uebungen = stPlanIds(p).map(function(id){
          var u = uhrUebung(id, figuren), blk = planBlockVon(p, id), tw = uhrTippWerte(id, tipps[id]);
          if(blk) u.bl = String(blk.b);   // Übungen mit derselben Kennung sind ein Supersatz oder Zirkel
          if(leicht.length) u.saetzeLeicht = leichtSaetze(u.saetze);
          if(tipps[id]) u.tipp = 1;
          if(tw) Object.keys(tw).forEach(function(k){ u[k] = tw[k]; });
          return u;
        });
        return w;
      }
    }
    else if(ref.indexOf("my:") === 0){ var mw = findMy(ref.slice(3)); if(mw) run = myRun(mw); }
    else if(ref.indexOf("lib:") === 0){ var lw = findLibWorkout(ref.slice(4)); if(lw) run = libWorkoutRun(lw); }
    else if(ref.indexOf("tw:") === 0){ run = findWorkout(ref.slice(3)); }
    if(!run || !run.items) return null;
    w.art = "timer";
    w.schritte = uhrSchritte(run);
    w.schritte.forEach(function(s){ if(s.fig) figuren[s.fig] = 1; });
    return w;
  }catch(e){ return null; }
}

/* Was ein Kalendereintrag startet (wie kalStarten): { ref, pg, i } oder null (Run, Sport, Zufall laufen nicht auf der Uhr) */
function uhrTerminRef(e){
  if(!e || e.art === "sport" || e.art === "run") return null;
  var pg = e.prog ? programmFinde(e.prog.id) : null;
  if(pg && e.art === "programm" && e.prog.i >= 0 && pg.items.length > 1){ var te = e.tag === kalTagKey(Date.now()) ? kalTeil(e) : null; return uhrKette(pg, te && te.pg === pg ? te.i : e.prog.i, true); }
  if(pg && pg.items[e.prog.i]) return uhrRefOk({ ref:pg.items[e.prog.i], pg:pg, i:e.prog.i });
  if(e.art === "programm"){ pg = programmFinde(e.ref); if(!pg || !pg.items.length) return null; var i = (pg.pos || 0) % pg.items.length; return uhrRefOk({ ref:pg.items[i], pg:pg, i:i }); }
  var vor = { plan:"plan:", workout:"my:", lib:"lib:", timer:"tw:" }[e.art];
  return vor ? { ref:vor+e.ref, pg:null, i:-1 } : null;
}
/* Test 20, D: ab Teil i bis zum Hauptteil, dazu das Dehnen danach (ganz). ref = der Hauptteil, kette = [alle Teile ab hier], teile = Teile insgesamt. */
function uhrKette(pg, i, ganz){
  var h = progHaupt(pg), m = i;
  while(m < pg.items.length && h.length && h.indexOf(pg.items[m]) < 0) m++;
  if(m >= pg.items.length) m = i;
  if(!uhrRefOk({ ref:pg.items[m] })) m = i;
  var x = uhrRefOk({ ref:pg.items[m], pg:pg, i:m }), bis = m + 1, l;
  while(ganz && bis < pg.items.length && h.indexOf(pg.items[bis]) < 0) bis++;
  l = pg.items.slice(i, bis).filter(function(r){ return !!uhrRefOk({ ref:r }); });
  if(x && l.length > 1){ x.kette = l; x.teile = pg.items.length; }
  return x;
}
function uhrRefOk(x){ return /^(plan|my|lib|tw):/.test(x.ref) ? x : null; }
/* Heute auf der Uhr = heute auf der Startseite: ein angefangenes Training, sonst der erste offene Termin von heute (Test 17, C) */
function uhrHeute(){
  var offen = trainingOffenInfo();
  if(offen){
    var ref = "plan:"+offen.p.id, l = progSortiert().filter(function(p){ return (p.items || []).indexOf(ref) > -1; })[0];
    return { ref:ref, pg:l || null, i:l ? l.items.indexOf(ref) : -1 };
  }
  var r = null;
  heroHeutige().forEach(function(e){ if(!r) r = uhrTerminRef(e); });
  return r;
}
/* „run“ oder „rad“ in einem Trainingsplan ohne eigene Werte: Gang- und Radtage des Plan-Assistenten haben eine Dauer */
function kalLaufEigen(le){ return le.gehenMin ? Object.assign({}, le, { gehen:true, min:le.gehenMin }) : le.radMin ? Object.assign({}, le, { min:le.radMin }) : le; }
/* Test 20, E: Run- und Bike-Termine (heute und zwei Wochen) mit ihrem Ziel; die Uhr zeigt den von heute unter Play, ein Tippen startet ihn („termin“ im Startbefehl) */
function uhrLaufTermine(){
  var l = [], d = new Date();
  for(var n = 0; n < 14; n++){
    var key = kalTagKey(kalPlus(d, n)), st = kalStatus(key), da = false;
    kalAn(key).forEach(function(e){
      var le = da || st[e.id] ? null : kalLaufTeil(e);
      if(!le || !kalAufloesen(le).ok) return;
      if(le.ls){ var ux = laufSetupUhr(laufSetupFinde(le.ls)); l.push({ tag:key, id:e.id, rad:ux.rad, typ:ux.typ, n:ux.n, u:ux.u, w:ux.w }); da = true; return; }
      if(le !== e) le = kalLaufEigen(le);
      var z = kalRunZiel(le), o = kalAufloesen(le), w = {};
      if(z.km > 0) w.zielKm = z.km; else if(z.min > 0) w.zielMin = z.min;
      if(z.gehen){ w.art = "gehen"; w.min = z.min; }
      if(z.riv) ["n", "wert", "pWert", "ein", "aus"].forEach(function(k){ w[k] = z.riv[k]; w[k+"_f"] = "zeit"; });
      l.push({ tag:key, id:e.id, rad:z.rad ? 1 : 0, typ:runTypStart(z, z.rad ? "rad" : "lauf"), n:z.name, u:o.sub, w:w });
      da = true;
    });
  }
  return l;
}
function uhrDaten(){
  var figuren = {}, gesehen = {};
  function liste(refs){ return refs.map(function(r){ return uhrWorkout(r, figuren); }).filter(Boolean); }
  var lw = pgListen("workout"), lm = pgListen("mobility"), ls = pgListen("stretch");
  var favRefs = [];
  [lw, lm, ls].forEach(function(l){ l.favs.forEach(function(r){ gesehen[r] = 1; }); });
  /* in der Reihenfolge der App; dazu Timer mit Stern (tw:, Tools › Timer), die pgListen nicht kennt */
  (state.db.settings.favs || []).forEach(function(k){
    var tw = /^tw:/.test(k) ? findWorkout(k.slice(3)) : null;
    if(gesehen[k] === 1 || (tw && tw.items && tw.items.length && !gesehen[k])){ gesehen[k] = 2; favRefs.push(k); }
  });
  /* Katalog mit Rubriken wie auf dem Handy (Ganzkörper, Brust …): w.g = Name der Rubrik; die Uhr gruppiert danach und zeigt die Übungsfiguren */
  function katalog(l, name){
    var r = [];
    l.katalog.forEach(function(g){ liste(g.refs).forEach(function(w){ w.g = name || g.name; r.push(w); }); });
    return r.slice(0, 150);
  }
  var d = {
    v:1,
    hell:themeIstDunkel() ? 0 : 1,   // „Design: Wie Handy“ auf der Uhr
    ton:state.db.settings.sound === false ? 0 : 1,   // Signaltöne sind auf dem Handy aus: auch die Uhr lässt das Handy nicht tönen
    lang:currentLang() === "en" ? "en" : "de",   // Test 18, C: die Uhr zeigt ihre Texte in der Sprache der App
    grenze:coachModus() !== "aus" && runHrMax() ? Math.round(COACH_ANTEIL*runHrMax()) : 0,   // Coach, wenn die Uhr allein läuft
    hfmax:(typeof runHrMax === "function" && runHrMax()) ? Math.round(runHrMax()) : 190,
    favoriten:liste(favRefs),
    frei:uhrWorkout("frei", figuren),
    workout:{ blocs:liste(lw.blocs), katalog:katalog(lw) },
    mobility:{ blocs:liste(lm.blocs.concat(ls.blocs)), katalog:katalog(lm, "Mobility").concat(katalog(ls, "Stretch")) },
    timer:liste((state.db.workouts || []).filter(function(x){ return x.items && x.items.length; }).map(function(x){ return "tw:"+x.id; }))
  };
  // Play: was die Startseite für heute zeigt (Test 17, C); ohne Termin heute der aktive Trainingsplan
  var h = uhrHeute(), hw = h ? uhrWorkout(h.ref, figuren) : null, progs = typeof progSortiert === "function" ? progSortiert() : [];
  if(!hw) h = null;
  var pg = h && h.pg ? h.pg : progs.filter(function(p){ return p.items && p.items.length; })[0];
  if(pg || hw){
    var items = pg ? pg.items : [], i = h ? h.i : -1;
    if(!h && pg && !progAktiv(pg)){ i = (pg.pos || 0) % items.length; h = uhrKette(pg, i, false); if(h){ i = h.i; hw = uhrWorkout(h.ref, figuren); } }   // Plan ohne Termine im Kalender: weiter mit dem nächsten Eintrag
    d.programm = { name:pg ? pg.name : hw.name, info:pg ? t(items.length === 1 ? "progMeta1" : "progMeta", { n:items.length }) : hw.info, tag:kalTagKey(Date.now()), tage:[] };
    if(hw) d.programm.heute = hw;
    var eigene = {}, heuteD = new Date();
    function teile(x, ziel){   // Kette: die Kennungen der Teile; was noch nicht da ist, kommt in den Vorrat
      if(!x || !x.kette) return;
      ziel.kette = x.kette.filter(function(r){ if(hw && r === hw.id) return true; return !!(eigene[r] || (eigene[r] = uhrWorkout(r, figuren))); });
      ziel.teile = x.teile;
    }
    if(hw) teile(h, d.programm);
    items.forEach(function(ref, k){
      if(hw && (k === i || (h && h.kette && h.kette.indexOf(ref) > -1))) return;
      var w = uhrWorkout(ref, figuren);
      if(w) d.programm.tage.push({ name:(k + 1)+" · "+w.name, info:w.info, w:w });
    });
    // die nächsten Tage: bleibt die App zu, zeigt die Uhr morgen trotzdem den richtigen BLOC
    d.programm.termine = [];
    for(var n = 1; n < 14; n++){
      var key = kalTagKey(kalPlus(heuteD, n)), st = kalStatus(key), tw = null;
      var tx = null;
      kalAn(key).forEach(function(e){ if(tw || st[e.id]) return; var x = uhrTerminRef(e); if(x){ tw = eigene[x.ref] || (eigene[x.ref] = uhrWorkout(x.ref, figuren)); tx = x; } });
      if(tw){ var te = { tag:key, id:tw.id }; teile(tx, te); d.programm.termine.push(te); }
    }
    d.programm.vorrat = Object.keys(eigene).map(function(r){ return eigene[r]; }).filter(Boolean);
  }
  d.laufTermine = uhrLaufTermine();
  d.laufFavs = (state.db.settings.favs || []).map(function(k){ var x = /^ls:/.test(k) ? laufSetupFinde(k) : null; return x ? laufSetupUhr(x) : null; }).filter(Boolean).map(function(x){ delete x.w; return x; });   // Favoriten: Lauf- und Fahrtarten mit ihren Werten
  var ae = runAnsageEinst(); d.ansage = { je:ae.every, was:ae.inhalt };   // die Uhr sagt allein dasselbe an wie das Handy
  d.lauf = uhrLaufArten(false);
  d.rad = uhrLaufArten(true);
  d.figuren = {};
  function schlank(s){ return s ? s.replace(/<mask[\s\S]*?<\/mask>/g, "").replace(/ mask="[^"]*"/g, "") : null; }   // Masken braucht die Uhr nicht
  Object.keys(figuren).forEach(function(id){ if(ILLU_POSES[id] && ILLU[id]) d.figuren[id] = [schlank(ILLU[id][0]), schlank(ILLU[id][1])]; });
  return d;
}

/* Laufarten bzw. Fahrtarten mit ihrer Vorgabe: die Uhr zeigt sie unter Run und Bike, lässt die Werte ändern und startet damit (Befehl „start:{…}“).
   Feld: { k:Schlüssel, l:Name, f:min|km|zeit|m|pace|anz|wahl, v, lo, hi, st, o:[[Wert, Text] …], w:[Schlüssel, Wert] = nur sichtbar, wenn } */
function uhrLaufArten(rad){ return (rad ? RAD_TYPEN : RUN_TYPEN).map(function(typ){ return uhrLaufArt(rad, typ); }); }
function uhrLaufArt(rad, typ){
  function feld(k, l, f, v, lo, hi, st, w){ var o = { k:k, l:l, f:f, v:v, lo:lo, hi:hi, st:st }; if(w) o.w = w; return o; }
  function zs(v, l){ return { k:"art", l:l || t("rtVorgabe"), f:"wahl", v:v, o:[["min", t("ivZeitW")], ["km", t("ivStreckeW")]] }; }
  function strecke(v){ return [zs(v.art), feld("min", t("ivZeitW"), "min", v.min, rad ? 5 : 5, rad ? 480 : 300, 5, ["art", "min"]),
    rad ? feld("km", t("ivStreckeW"), "km", runReglerVonKm(v.km, true) || 5, 5, 200, 5, ["art", "km"]) : feld("km", t("ivStreckeW"), "km", Math.max(1, runReglerVonKm(v.km)), 1, 42, 1, ["art", "km"])]; }
  function dauer(k, l, art, v, lo0){ return art === "m" ? feld(k, l, "m", v, lo0 ? 0 : 50, 10000, v >= 2000 ? 500 : 50) : feld(k, l, "zeit", v, lo0 ? 0 : 15, 3600, lo0 ? 60 : 15); }
    var v = rad ? radVorgabe(typ) : runVorgabe(typ), f = [];
    if(typ === "locker" || typ === "lang") f = strecke(v);
    else if(rad && radIstIv(typ)) f = [feld("n", t("ivAnzahl"), "anz", v.n, 1, 30, 1), dauer("wert", t("ivJe"), "s", v.wert), dauer("pWert", t("ivPause"), "s", v.pWert), dauer("ein", t("radEin"), "s", v.ein, 1), dauer("aus", t("radAus"), "s", v.aus, 1)];
    else if(typ === "tempo") f = [feld("pace", t("ivPace"), "pace", v.pace, 180, 900, 5)];
    else if(typ === "intervall") f = [feld("n", t("ivAnzahl"), "anz", v.n, 1, 30, 1), dauer("wert", t("ivJe"), v.art, v.wert), feld("pace", t("ivPace"), "pace", v.pace, 180, 600, 5), dauer("pWert", t("ivPause"), v.pArt, v.pWert), dauer("ein", t("ivEin"), v.eArt, v.ein, 1), dauer("aus", t("ivAus"), v.aArt, v.aus, 1)];
    else if(typ === "gehen"){ var e = runIvEinst(); f = [{ k:"art", l:t("rtVorgabe"), f:"wahl", v:v.art, o:[["gehen", t("rtNurGehen")], ["gehlauf", t("rtGehLauf")]] }, feld("min", t("ivZeitW"), "min", v.min, 5, 300, 5, ["art", "gehen"]), feld("lauf", t("runIvLaufS"), "zeit", e.lauf, 10, 900, 10, ["art", "gehlauf"]), feld("geh", t("runIvGehS"), "zeit", e.geh, 10, 900, 10, ["art", "gehlauf"])]; }
    return { typ:typ, n:t((rad ? "rad_" : "rt_")+typ), u:typ === "frei" ? t((rad ? "rads_" : "rts_")+typ) : rad ? radVorgabeText(typ) : runVorgabeText(typ), akt:typ === (rad ? radTyp() : runTyp()) ? 1 : 0, f:f };
}
/* Auf der Uhr gewählte Laufart samt Werten übernehmen; alles geht durch dieselben Grenzen wie auf dem Handy */
function uhrVorgabe(rad, typ, werte){
  if((rad ? RAD_TYPEN : RUN_TYPEN).indexOf(typ) < 0) return false;
  if(rad) radTypSetzen(typ); else runTypSetzen(typ);
  if(!werte || typeof werte !== "object" || !Object.keys(werte).length) return true;
  var v = JSON.parse(JSON.stringify(rad ? radVorgabe(typ) : runVorgabe(typ)));
  Object.keys(werte).forEach(function(k){
    var x = werte[k];
    if(!(k in v)) return;
    if(k === "art"){ if(typeof x === "string") v.art = x; }
    else if(isFinite(+x)) v[k] = k === "km" ? runZielVonRegler(Math.round(+x), rad) : Math.round(+x);
  });
  if(rad) radVorgabeSetzen(typ, radIstIv(typ) ? radSauber(typ, v) : v);
  else {
    if(typ === "gehen"){ var e = runIvEinst(); state.db.settings.runIv = { an:v.art === "gehlauf", lauf:clamp(Math.round(+werte.lauf) || e.lauf, 10, 900), geh:clamp(Math.round(+werte.geh) || e.geh, 10, 900) }; }
    runVorgabeSetzen(typ, typ === "intervall" ? ivSauber(v) : v);
  }
  return true;
}

/* Nach Änderungen (gebündelt) an die Uhr schicken; gleiche Daten werden nicht erneut geschickt */
function uhrSync(sofort){
  if(!IST_NATIV) return;
  clearTimeout(uhrSyncTimer);
  uhrSyncTimer = setTimeout(function(){
    var pl = nativPlugin("BlocUhr");
    if(!pl) return;
    var json, d = null;
    uhrBautGerade = true;
    try{ d = uhrDaten(); json = JSON.stringify(d); }catch(e){ json = ""; }
    uhrBautGerade = false;
    if(!json) return;
    garminSync(d, false);
    if(json === uhrLetztesJson) return;
    uhrLetztesJson = json;
    pl.senden({ json:json }).catch(function(){ uhrLetztesJson = ""; });
  }, sofort ? 300 : 3000);
}

/* ---------- Garmin (Connect IQ) ----------
   Die Garmin bekommt nicht die ganzen Uhr-Daten (rund 1 MB mit Schritten und Figuren), sondern ein Verzeichnis fürs Menü (etwa 17 KB):
   Eintrag e = [id, Name, Info, "s" (Sätze) | "t" (Timer)]; Katalog als [[Rubrik, [e …]] …]. Ein Workout holt sich die Uhr erst beim Start (Befehl „w:id“).
   Weg: BlocGarminPlugin → Garmin Connect → Uhr, ohne Konto und Server. docs/GARMIN-PLAN.md, Abschnitt 11. */
/* Zustimmung (2026-12-31): Über Garmin Connect gehen Fitness- und Gesundheitsdaten (Maximalpuls) an eine fremde App. Darum schickt BLOC nichts, bevor die Person
   zugestimmt hat. Gefragt wird erst, wenn sich die BLOC-App auf einer Garmin meldet; wer nur eine Garmin gekoppelt hat, sieht nichts. Ändern: Einstellungen › App.
   Nur auf diesem Gerät (nicht in der Sicherung): "1" = ja, "0" = nein, "leer" = nach „Alle Daten löschen“ noch den leeren Stand schicken, dann verfällt die Zustimmung. */
var GARMIN_OK = "bloc-garmin-ok", garminWartet = [], garminFrageUhr = 0;
function garminZustimmung(){ try{ return localStorage.getItem(GARMIN_OK) || ""; }catch(e){ return ""; } }
function garminErlaubt(){ var z = garminZustimmung(); return z === "1" || z === "leer"; }
function garminSetzen(ja){
  try{ localStorage.setItem(GARMIN_OK, ja ? "1" : "0"); }catch(e){ return; }
  clearTimeout(garminFrageUhr); garminFrageUhr = 0; garminLetztesJson = "";
  var l = garminWartet; garminWartet = [];
  if(!ja){ garminFolge++; garminWFolge++; clearTimeout(garminWUhr); garminLaufAm = 0; return; }   // auch was gerade unterwegs ist, bricht ab
  garminSync(null, true);
  l.forEach(garminVonUhr);
}
/* Meldung der Uhr ohne Zustimmung: Sätze und Läufe aufheben (die Uhr behält sie bis zur Bestätigung ohnehin), Lauf-Befehle nicht – sie wären nach der Antwort veraltet */
function garminOhneZustimmung(o){
  if(garminZustimmung() === "0") return;
  if((o.art === "ein" || o.art === "lt") && garminWartet.length < 300) garminWartet.push(o);
  var ov = document.getElementById("overlayRoot");
  if(!garminFrageUhr || (garminFrageUhr === -1 && !(ov && ov.innerHTML))) garminFragen();   // -1 = Frage steht da (oder wurde von etwas anderem verdeckt)
}
function garminFragen(){
  garminFrageUhr = 0;
  if(garminZustimmung()) return;
  var ov = document.getElementById("overlayRoot"), seite = parseHash()[0] || "home";
  if(document.hidden || run || runVor || !ov || ov.innerHTML || /^play|^satz$/.test(seite)){ garminFrageUhr = setTimeout(garminFragen, 2000); return; }   // nie mitten im Training
  garminFrageUhr = -1;
  confirmSheet(t("garminFrageT"), t("garminFrageText"), t("garminFrageJa"), function(){ garminSetzen(true); showToast(t("garminHallo")); },
    function(){ garminSetzen(false); showToast(t("garminFrageSpaeter")); }, t("garminFrageNein"));
  var ok = ov.querySelector("[data-ok]"); if(ok){ ok.style.background = "var(--accent)"; ok.style.color = "var(--accent-text, #fff)"; }
}
var garminLetztesJson = "";
/* Test 30, 16: welche Workouts die Garmin geholt hat (höchstens 10, wie viele sie aufhebt) und mit welchem Stand; ändert sich eines (Training, Gewicht, Übung), geht es von selbst hin */
var GARMIN_W = "bloc-garmin-w", garminWAm = 0, garminWId = "";
function garminStand(){ try{ var l = JSON.parse(localStorage.getItem(GARMIN_W) || "[]"); return Array.isArray(l) ? l : []; }catch(e){ return []; } }
function garminPruefzahl(s){ var h = 5381; for(var i = 0; i < s.length; i++) h = (h*33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36)+"."+s.length; }
function garminMerken(ref, h){
  var l = garminStand().filter(function(x){ return x[0] !== ref; }); if(h) l.unshift([ref, h]);
  try{ localStorage.setItem(GARMIN_W, JSON.stringify(l.filter(function(x, i){ return i < 10 || x[0] === "frei"; }))); }catch(e){}
}
function garminWorkoutsNeu(){
  return garminStand().filter(function(x){ return /^(plan|my|tw):|^frei$/.test(x[0]); }).map(function(x){
    var l = garminWorkoutTeile(x[0]); return l[0].fehlt || garminPruefzahl(JSON.stringify(l)) === x[1] ? null : { ref:x[0], l:l };
  }).filter(Boolean);
}
function garminEintrag(w){ return w ? [String(w.id), String(w.name || ""), String(w.info || ""), w.art === "saetze" ? "s" : "t"] : null; }
function garminFreiEintrag(u){
  return [u.id, u.name, u.saetze+" × "+(u.n > 1 ? u.n+"×" : "")+u.wdh+(u.zeit ? " s" : "")+(u.mitKg && u.kg > 0 ? " · "+String(u.kg).replace(".", currentLang() === "en" ? "." : ",")+" kg" : "")];
}
function garminRubriken(l){
  var pos = {}, r = [];
  l.forEach(function(w){ if(!(w.g in pos)){ pos[w.g] = r.length; r.push([w.g, []]); } r[pos[w.g]][1].push(garminEintrag(w)); });
  return r;
}
function garminIndex(d){
  var x = { v:1, hell:d.hell, lang:d.lang, hfmax:d.hfmax, grenze:d.grenze, ton:d.ton, tag:kalTagKey(Date.now()),
    fav:d.favoriten.map(garminEintrag), wb:d.workout.blocs.map(garminEintrag), wk:garminRubriken(d.workout.katalog),
    mb:d.mobility.blocs.map(garminEintrag), mk:garminRubriken(d.mobility.katalog), tm:d.timer.map(garminEintrag),
    lauf:d.lauf, rad:d.rad, lfav:d.laufFavs, lt:d.laufTermine, ansage:d.ansage };
  if(d.programm){
    var p = d.programm, vorrat = {};
    (p.vorrat || []).forEach(function(w){ vorrat[w.id] = w; });
    x.p = { n:p.name, i:p.info || "", tag:p.tag, h:garminEintrag(p.heute),
      t:(p.tage || []).map(function(t){ var e = garminEintrag(t.w); if(e){ e[1] = t.name; e[2] = t.info || e[2]; } return e; }).filter(Boolean),
      tm:(p.termine || []).map(function(t){ var w = vorrat[t.id] || (p.heute && p.heute.id === t.id ? p.heute : null); return w ? [t.tag, garminEintrag(w)] : null; }).filter(Boolean) };
  }
  return x;
}
/* Connect IQ weist große Nachrichten ab (FAILURE_MESSAGE_TOO_LARGE, gemessen bei rund 18 KB): der Katalog (wk, mk) geht in Stücken hinterher */
var GARMIN_TEIL = 5000, garminFolge = 0;
function garminNachrichten(d){
  var x = garminIndex(d), kat = { wk:x.wk, mk:x.mk, fr:d.frei ? [["", d.frei.uebungen.map(garminFreiEintrag)]] : [] };   // fr: Freies Training, je Übung [Kennung, Name, Angaben]
  delete x.wk; delete x.mk;
  var l = [{ art:"index", d:x }];
  ["wk", "mk", "fr"].forEach(function(k){
    var teile = [[]], n = 0;
    kat[k].forEach(function(rubrik){ rubrik[1].forEach(function(e){
      var lang = JSON.stringify(e).length, t = teile[teile.length-1];
      if(n + lang > GARMIN_TEIL && t.length){ t = []; teile.push(t); n = 0; }
      var r = t[t.length-1];
      if(!r || r[0] !== rubrik[0]){ r = [rubrik[0], []]; t.push(r); }
      r[1].push(e); n += lang;
    }); });
    teile.forEach(function(t, i){ l.push({ art:"kat", k:k, i:i, n:teile.length, r:t }); });
  });
  return l;
}
/* geänderte Workouts nacheinander nachschicken, nie während Verzeichnis und Katalog unterwegs sind */
var garminWUhr = 0, garminIdxBis = 0;
function garminWorkoutsSchicken(){
  if(Date.now() < garminIdxBis){ garminWUhr = setTimeout(garminWorkoutsSchicken, 1500); return; }
  var alt = uhrBautGerade, x = null; uhrBautGerade = true;
  try{ x = garminWorkoutsNeu()[0]; }catch(e){} finally { uhrBautGerade = alt; }
  if(x) garminWorkoutSenden(x.ref, x.l).then(function(ok){ if(ok) garminWUhr = setTimeout(garminWorkoutsSchicken, 1200); });
}
/* An die Garmin schicken, wenn sich etwas geändert hat (oder die Uhr fragt: sofort = true) */
function garminSync(d, sofort){
  var gp = garminErlaubt() && IST_NATIV && nativPlugin("BlocGarmin");
  if(!gp || typeof gp.daten !== "function") return;
  try{
    if(!d){ uhrBautGerade = true; try{ d = uhrDaten(); } finally { uhrBautGerade = false; } }
    var liste = garminNachrichten(d), json = JSON.stringify(liste);
    clearTimeout(garminWUhr); garminWUhr = setTimeout(garminWorkoutsSchicken, 1500);
    if(!sofort && json === garminLetztesJson) return;
    garminLetztesJson = json;
    var folge = ++garminFolge;   // ein neuerer Stand bricht den älteren ab
    (function weiter(i){
      if(folge !== garminFolge) return;
      if(i >= liste.length){ if(garminZustimmung() === "leer") try{ localStorage.removeItem(GARMIN_OK); }catch(e){} return; }
      garminIdxBis = Date.now() + 2500;
      gp.daten({ json:JSON.stringify(liste[i]) }).then(function(){ setTimeout(function(){ weiter(i+1); }, 1200); }).catch(function(){ garminLetztesJson = ""; });
    })(0);
  }catch(e){}
}
/* Strichfigur für die Garmin (Monkey C liest kein SVG): je Teil [0 = Linie | 1 = Kreis, Dicke·10, Deckkraft·100, Zahlen·10 …]
   Linie: x,y,x,y …; Kreis: cx,cy,r. Gleiche Regeln wie Figur.java der Wear-Uhr (lb blass, tr/br/nk/ip Dicken, Masken weg, nur gerade Linien). */
function garminPose(svg){
  if(!svg) return null;
  var out = [], s = String(svg).replace(/<mask[\s\S]*?<\/mask>/g, ""), re = /<(path|circle)([^>]*)\/>/g, m;
  function z(v){ return Math.round((+v || 0) * 10); }
  while((m = re.exec(s))){
    var at = {}, ra = /([a-z-]+)="([^"]*)"/g, a;
    while((a = ra.exec(m[2]))) at[a[1]] = a[2];
    var kl = at["class"] || "", dicke = 5.2, deck = 1;
    if(kl.indexOf("lb") > -1) deck = 0.55;
    if(kl.indexOf("tr") > -1) dicke = 8.4;
    if(kl.indexOf("br") > -1) dicke = 11;
    if(kl.indexOf("nk") > -1) dicke = 4.4;
    if(kl.indexOf("ip") > -1){ dicke = 3.4; deck = 0.75; }
    if(m[1] === "circle"){ out.push([1, 0, Math.round(deck*100), z(at.cx), z(at.cy), z(at.r)]); continue; }
    garminLinien(at.d).forEach(function(l){ if(l.length >= 4) out.push([0, Math.round(dicke*10), Math.round(deck*100)].concat(l)); });
  }
  return out;
}
/* Pfad (M, L, H, V, auch relativ) in Linienzüge; jedes M beginnt einen neuen */
function garminLinien(d){
  var tok = String(d || "").match(/[A-Za-z]|-?[0-9]*\.?[0-9]+(?:e-?[0-9]+)?/g) || [], l = [], cur = null, cmd = "M", x = 0, y = 0, i = 0;
  function n(k){ return parseFloat(tok[k]); }
  function punkt(){ cur.push(Math.round(x*10), Math.round(y*10)); }
  while(i < tok.length){
    var t = tok[i];
    if(/[A-Za-z]/.test(t)){ cmd = t; i++; continue; }
    var paar = "MLml".indexOf(cmd) > -1;
    if(paar && (i + 1 >= tok.length || /[A-Za-z]/.test(tok[i+1]))){ i++; continue; }
    if(cmd === "M" || cmd === "m"){ x = cmd === "M" ? n(i) : x + n(i); y = cmd === "M" ? n(i+1) : y + n(i+1); cur = []; l.push(cur); punkt(); i += 2; cmd = cmd === "M" ? "L" : "l"; continue; }
    if(!cur){ cur = []; l.push(cur); punkt(); }
    if(cmd === "L"){ x = n(i); y = n(i+1); i += 2; }
    else if(cmd === "l"){ x += n(i); y += n(i+1); i += 2; }
    else if(cmd === "H"){ x = n(i); i++; }
    else if(cmd === "h"){ x += n(i); i++; }
    else if(cmd === "V"){ y = n(i); i++; }
    else if(cmd === "v"){ y += n(i); i++; }
    else { i++; continue; }
    punkt();
  }
  return l;
}
/* Ein Workout für die Garmin, wenn sie es startet ({ art:"w", id }): wie für Wear, Timer-Schritte als Listen [ph, d, Name, Figur, Block, Runde, Runden, z (uhrSatzStand)], Figuren als Punktlisten */
function garminWorkoutGanz(ref){
  var fig = {}, w = null, alt = uhrBautGerade;
  uhrBautGerade = true;
  try{ w = uhrWorkout(String(ref), fig); }catch(e){ w = null; } finally { uhrBautGerade = alt; }
  if(!w) return { art:"workout", id:String(ref), fehlt:1 };
  if(w.schritte){ w.s = w.schritte.map(function(s){ return [s.ph, s.d, s.name, s.fig, s.block, s.r, s.n].concat(s.z ? [s.z] : []); }); delete w.schritte; }
  var f = {};
  Object.keys(fig).forEach(function(id){ if(ILLU_POSES[id] && ILLU[id]) f[id] = [garminPose(ILLU[id][0]), garminPose(ILLU[id][1])]; });
  return { art:"workout", id:String(ref), w:w, fig:f };
}
/* Test 30, 17: große Workouts gehen in Stücken: Teil 0 = { art:"wt", id, i:0, n, w (ohne Schritte), nm:[Texte] }, danach Schritte mit Nummern statt Texten ({ s:[[ph, d, Name, Figur, Block, r, n]] })
   und Figuren ({ fig }). Kleine bleiben eine Nachricht wie bisher, damit ältere Uhr-Fassungen sie weiter verstehen. */
var GARMIN_GANZ = 10000;
function garminWorkoutTeile(ref){
  var o = garminWorkoutGanz(ref);
  if(!o.w || JSON.stringify(o).length <= GARMIN_GANZ) return [o];
  var w = Object.assign({}, o.w), nm = [], pos = {}, l = [], teil = null, lang = 0;
  function nr(x){ x = String(x == null ? "" : x); if(!(("_"+x) in pos)){ pos["_"+x] = nm.length; nm.push(x); } return pos["_"+x]; }
  function dazu(k, v, name){
    var n = JSON.stringify(v).length + (name ? name.length + 4 : 1);
    if(!teil || !teil[k] || lang + n > GARMIN_TEIL){ teil = { art:"wt", id:o.id }; teil[k] = name ? {} : []; l.push(teil); lang = 0; }
    if(name) teil[k][name] = v; else teil[k].push(v);
    lang += n;
  }
  delete w.s;
  (o.w.s || []).forEach(function(x){ dazu("s", [x[0], x[1], nr(x[2]), nr(x[3]), nr(x[4]), x[5], x[6]].concat(x.slice(7))); });
  Object.keys(o.fig).forEach(function(id){ dazu("fig", o.fig[id], id); });
  l.unshift({ art:"wt", id:o.id, w:w, nm:nm });
  l.forEach(function(x, i){ x.i = i; x.n = l.length; });
  return l;
}
function garminWorkout(ref){ return garminWorkoutTeile(ref)[0]; }
/* Workout schicken, Stück für Stück. Liefert true, wenn alles übergeben ist; dann merkt sich BLOC den Stand (garminMerken) */
var garminWFolge = 0;
function garminWorkoutSenden(ref, l){
  var gp = garminErlaubt() && IST_NATIV && nativPlugin("BlocGarmin"), folge = ++garminWFolge; ref = String(ref);
  if(!gp || typeof gp.daten !== "function") return Promise.resolve(false);
  l = l || garminWorkoutTeile(ref); garminWId = ref;
  return new Promise(function(fertig){
    (function weiter(i){
      if(folge !== garminWFolge) return fertig(false);
      if(i >= l.length){ garminMerken(ref, l[0].fehlt ? "" : garminPruefzahl(JSON.stringify(l))); return fertig(true); }
      garminWAm = Date.now();
      gp.daten({ json:JSON.stringify(l[i]) }).then(function(){ setTimeout(function(){ weiter(i + 1); }, l.length > 1 ? 700 : 0); }, function(){ fertig(false); });
    })(0);
  });
}
/* Garmin Connect meldet einen Fehler zu einem eben geschickten Workout: der Uhr sagen, was los ist, statt sie warten zu lassen. Ältere Fassungen zeigen dann „Workout nicht gefunden“ */
function garminFehler(status){
  if(!garminWId || Date.now() - garminWAm > 20000) return false;
  var id = garminWId; garminWId = ""; garminWFolge++; clearTimeout(garminWUhr);
  if(/NOT_CONNECTED|INVALID_DEVICE/.test(String(status))){ if(garminStand().some(function(x){ return x[0] === id; })) garminMerken(id, "?"); return false; }   // Uhr weg: beim nächsten Abgleich noch einmal
  garminMerken(id, "");
  garminSenden({ art:"workout", id:id, fehlt:1, text:t(/TOO_LARGE/.test(String(status)) ? "garminZuGross" : "garminNochmal") });
  return true;
}
function garminSenden(o){
  var gp = garminErlaubt() && IST_NATIV && nativPlugin("BlocGarmin");
  if(gp && typeof gp.daten === "function") return gp.daten({ json:JSON.stringify(o) }).catch(function(){});
}
/* Einträge der Garmin (Sätze, „fertig“, „verwerfen“, Vorschlag, Timer – dieselben Objekte wie von Wear) übernehmen; danach bestätigen, erst dann löscht die Uhr sie */
function garminEintraege(l){
  l = (Array.isArray(l) ? l : []).filter(function(x){ return x && x.k && x.o && typeof x.o === "object"; });
  if(!l.length) return;
  var texte = l.map(function(x){ return x.o; }), erg = uhrUebernehmen(texte);
  if(save() === false) return;   // Speicher voll: auf der Uhr liegen lassen
  uhrNachUebernahme(texte, erg);
  garminSenden({ art:"ok", k:l.map(function(x){ return String(x.k); }) });
}
/* Lauf der Garmin ohne Handy, in Stücken: { art:"lt", id, i, n, f:[Punkte], kopf (Teil 0) }. Sind alle da, wird er wie ein Wear-Lauf übernommen
   (uhrLaeufeUebernehmen) und mit { art:"lok", id } bestätigt; erst dann löscht die Uhr ihn. Fehlt ein Stück, schickt die Uhr später alles neu. */
var garminTeile = {};
function garminLaufTeil(o){
  var id = String(o.id || ""), n = Math.round(+o.n) || 0, i = Math.round(+o.i);
  if(!id || n < 1 || !(i >= 0 && i < n) || !Array.isArray(o.f)) return;
  var x = garminTeile[id];
  if(!x || x.n !== n || i === 0) x = garminTeile[id] = { n:n, t:{}, kopf:null };
  if(o.kopf && typeof o.kopf === "object") x.kopf = o.kopf;
  x.t[i] = o.f;
  if(!x.kopf || Object.keys(x.t).length < n) return;
  delete garminTeile[id];
  if(run) return;   // erst die laufende Aufzeichnung zu Ende; die Uhr schickt ihn später erneut
  var f = [];
  for(var k = 0; k < n; k++) f = f.concat(x.t[k] || []);
  var lauf = Object.assign({}, x.kopf, { f:f }), erg = uhrLaeufeUebernehmen([{ json:JSON.stringify(lauf), uri:id }]);
  if(erg.fertig.indexOf(id) > -1) garminSenden({ art:"lok", id:id });
  if(erg.neu.length){
    var d = erg.neu[erg.neu.length-1];
    showToast(uhrLaufMeldung(d));
    setTimeout(function(){ uhrLaufZeigen(d); }, 1200);
    var seite = parseHash()[0] || "home", ov = document.getElementById("overlayRoot");
    if(["home", "kalender", "stats", "run", "bike"].indexOf(seite) > -1 && !runVor && !(ov && ov.innerHTML)){ var y = window.scrollY; render(); window.scrollTo(0, y); }
  }
}
/* Nachricht der Garmin: stand = Verzeichnis schicken; w = ein Workout; ein = Einträge; b = Lauf-Befehl (wie Wear /bloc/lauf/befehl); lt = Lauf der Uhr; hallo = Test */
var garminLaufAm = 0;
function garminVonUhr(o){
  if(!o || typeof o !== "object") return;
  if(!garminErlaubt()) return garminOhneZustimmung(o);
  garminLaufAm = Date.now();   // die Garmin-App ist offen: Live-Stand eines Laufs geht auch an sie
  if(o.art === "stand"){ garminSync(null, true); uhrLaufSenden(); }
  else if(o.art === "b" && typeof o.b === "string") uhrBefehl(o.b === "start" && o.o && typeof o.o === "object" ? "start:"+JSON.stringify(o.o) : o.b);
  else if(o.art === "lt") garminLaufTeil(o);
  else if(o.art === "w" && o.id) garminWorkoutSenden(o.id).then(function(){ clearTimeout(garminWUhr); garminWUhr = setTimeout(garminWorkoutsSchicken, 3000); });
  else if(o.art === "ein") garminEintraege(o.l);
  else if(o.art === "hallo") showToast(t("garminHallo"));
}

/* ---------- Sätze von der Uhr (Test 17, A) ----------
   Ein Satz von der Uhr: { workout, uebung, name, satz, wdh, kg, at, sid, zeit }; „Training fertig“: { art:"fertig", workout, sid, at }.
   sid = ein Training auf der Uhr (ältere Uhr-Fassung ohne sid: BLOC und Tag). Die Sätze kommen in Runden am Tag des Trainings (l.at) beim richtigen BLOC (l.b), l.uhr = sid.
   Gespeichert wird das Training (settings.einheiten, x.uhr = sid) mit „fertig“, wenn alle Ziel-Sätze drin sind oder 45 Minuten kein Satz mehr kam; sonst bleibt es offen („Training fortsetzen“).
   Derselbe Satz (workout + uebung + satz + at) kommt höchstens einmal; kommt er mit anderen Werten, wurde er auf der Uhr korrigiert.
   settings.uhrEin = [[Schlüssel, kg, wdh, sid, at] …] (schon übernommen), settings.uhrRest = Sätze, deren Übung es hier (noch) nicht gibt. */
var UHR_FERTIG_MS = 45*60000, UHR_EIN_MAX = 400;
function uhrPlan(ref){ return String(ref || "").indexOf("plan:") === 0 ? stPlanFind(String(ref).slice(5)) : null; }
/* Test 23, B: der Schlüssel kommt aus der Original-Zeit der Uhr (s.k); geht die Uhr mehr als 5 min vor, wird nur die Zeit für Tag und Reihenfolge begrenzt.
   Sonst wäre der Schlüssel bei jeder Lieferung neu und derselbe Satz käme mehrfach dazu. */
function uhrSatzKey(s){ return [s.workout, s.uebung, s.satz, s.k != null ? s.k : s.at].join("|"); }
/* Test 27, G13: Werte, die kein echter Satz sein können (Gewicht unter 0 oder über 500 kg, keine Wiederholung) */
function uhrSatzUnmoeglich(o){
  var kg = o.kg == null || o.kg === "" ? 0 : +o.kg, w = +o.wdh;
  return !isFinite(kg) || kg < 0 || kg > 500 || !isFinite(w) || Math.round(w) < 1;
}
function uhrSatzSauber(o){
  var orig = Math.round(+o.at), at = orig, jetzt = Date.now();
  if(!(at > 0 && at <= jetzt + 300000)) at = jetzt;
  return { workout:String(o.workout || ""), uebung:exIdNeu(String(o.uebung || "")), satz:Math.round(+o.satz) || 0, zeit:!!o.zeit,
           kg:Math.max(0, Math.min(500, Math.round((+o.kg || 0)*100)/100)), wdh:Math.max(1, Math.min(o.zeit ? 3600 : 100, Math.round(+o.wdh) || 1)),
           x:!!(o.zeit && +o.x), n:o.zeit ? Math.max(1, Math.min(30, Math.round(+o.n) || 1)) : 1, soll:Math.max(0, Math.min(3600, Math.round(+o.soll) || 0)),
           at:at, k:orig > 0 ? orig : 0, sid:String(o.sid || (String(o.workout || "")+"|"+kalTagKey(orig > 0 ? Math.min(orig, jetzt + 86400000) : at))) };
}
/* alle Runden eines Uhr-Trainings: [{ id, l }] in der Reihenfolge des Trainings */
function uhrRunden(sid){
  var r = [], alle = studioAlle();
  Object.keys(alle).forEach(function(id){ ((alle[id] && alle[id].log) || []).forEach(function(l){ if(l && l.uhr === sid && (l.s || []).length) r.push({ id:id, l:l }); }); });
  return r.sort(function(a, b){ return a.l.at - b.l.at; });
}
/* Test 19, D: das Handy speichert ein Training, zu dem Sätze von der Uhr gehören: die Kennung der Uhr merken (alle Runden dieses Trainings), damit „fertig“ oder ein
   später Satz der Uhr dieses Training ergänzt statt ein zweites anzulegen; die Uhr erfährt, dass es gespeichert ist. Liefert die Kennung oder "". */
function uhrRundenVerbinden(ids){
  var l = ids.map(function(id){ return studioOffen(studioEintrag(id)); }).filter(function(x){ return x && (x.s || []).length; }), mit = l.filter(function(x){ return x.uhr; }).sort(function(a, b){ return b.letzte - a.letzte; })[0];
  if(!mit) return "";
  l.forEach(function(x){ x.uhr = mit.uhr; });
  return mit.uhr;
}
function uhrGespeichertMelden(sid){ try{ if(sid && IST_NATIV) uhrHandySenden({ m:"gespeichert", sid:sid }); }catch(e){} }
function uhrEinheit(sid){ var g = null; einheitenListe().forEach(function(x){ if(x && x.uhr === sid) g = x; }); return g; }
/* Das Arbeitsgewicht folgt dem Training wie auf der Satzkarte – aber nur im BLOC des Trainings, und nur wenn seitdem nichts Neueres war */
function uhrKgSetzen(id, l, p){
  uhrMitBloc(p, function(){
    var en = studioSchreib(id), neuer = ((studioEintrag(id) || {}).log || []).some(function(x){ return x !== l && x.at > l.at && (x.s || []).length; });
    if(!neuer && !(en.manuell > l.letzte) && !(en.erhoeht > l.letzte)){ var ak = rundeArbeitsKg(l); if(ak != null) en.kg = ak; }
    en.zuletzt = Math.max(en.zuletzt || 0, l.letzte);
  });
}
function uhrSatzEintragen(s){
  var p = uhrPlan(s.workout), b = p ? p.id : null, g = studioAlle()[s.uebung] || (studioAlle()[s.uebung] = { log:[] }), log = g.log || (g.log = []);
  var l = log.filter(function(x){ return x.uhr === s.sid; })[0], x = uhrEinheit(s.sid);
  if(!l && !x){   // auf dem Handy angefangen, auf der Uhr weiter: dieselbe offene Runde
    var o = log.filter(function(q){ return !q.zu && !q.uhr && (q.b || null) === b && q.letzte && studioTag(q.at) === studioTag(s.at) && Math.abs(s.at - q.letzte) < RUNDE_OFFEN_MS; }).pop();
    if(o){ l = o; l.uhr = s.sid; }
  }
  if(!l){
    l = { at:s.at, s:[], letzte:s.at, uhr:s.sid };
    if(b) l.b = b; else if(s.workout === "frei") l.f = 1;   // wie auf dem Handy: diese offene Runde übernimmt kein BLOC (rundenGetrennt)
    var kgVor = uhrMitBloc(p, function(){ var e = studioEintrag(s.uebung); return e ? e.kg : undefined; });
    if(kgVor !== undefined) l.kgVor = kgVor;
    if(b && planLeichtAm(b, kalTagKey(s.at))) l.leicht = true;
    if(x){ l.zu = true; l.zuAt = x.zuAt; }   // Nachzügler zu einem schon gespeicherten Training
    var i = log.length; while(i > 0 && log[i-1].at > s.at) i--;   // das Protokoll bleibt zeitlich sortiert
    log.splice(i, 0, l);
  }
  if(p && !l.zu) stPlanStattMerken(p, s.uebung);
  l.s.push(s.zeit ? zeitSatzListe(s.kg, s.wdh, 0, { typ:s.x ? "x" : "n", n:s.n, soll:s.soll || s.wdh }) : [s.kg, s.wdh]);
  l.letzte = Math.max(l.letzte || 0, s.at); l.uhrBis = Math.max(l.uhrBis || 0, s.at);
  uhrKgSetzen(s.uebung, l, p);
}
/* Auf der Uhr korrigiert: der zuletzt übernommene Wert wird ersetzt (wurde er inzwischen auf dem Handy geändert, gilt das Handy) */
function uhrSatzKorrigieren(alt, s){
  var l = ((studioAlle()[s.uebung] || {}).log || []).filter(function(x){ return x.uhr === s.sid; })[0], treffer = null;
  if(l) l.s.forEach(function(q){ if(q[0] === alt[1] && q[1] === alt[2]) treffer = q; });
  alt[1] = s.kg; alt[2] = s.wdh;
  if(!treffer) return false;
  satzSetzen(treffer, s.kg, s.wdh, s.uebung);   // ein nicht bestandener Satz ist mit der vollen Zeit bestanden
  uhrKgSetzen(s.uebung, l, uhrPlan(s.workout));
  return true;
}
/* Wochenzeile und Statistik: ein Verlaufseintrag je Uhr-Training, am Tag des Trainings; mit dem Handy angefangen wird verlängert */
function uhrVerlauf(sid, von, bis, ids){
  var hs = state.db.history || (state.db.history = []), zu = +state.db.settings.rundeZu || 0, e = hs.filter(function(h){ return h && h.uhr === sid; })[0];
  if(!e) e = hs.filter(function(h){ return h && h.studio && !h.uhr && studioTag(h.studio) === studioTag(von) && !(h.studio < zu && von > zu) && !(h.studio > zu && von < zu) &&
    von <= h.studio + (h.dur || 60)*1000 + STUDIO_LUECKE && bis >= h.studio - STUDIO_LUECKE; }).pop();
  if(!e){ e = { at:von, ex:[], dur:0, studio:von, b:"timer" }; hs.push(e); }
  var ende = Math.max(bis, e.studio + Math.max(0, (e.dur || 60) - 60)*1000);
  e.uhr = sid; e.studio = Math.min(e.studio, von); e.at = Math.min(e.at, von);
  ids.forEach(function(id){ if(e.ex.indexOf(id) < 0) e.ex.push(id); });
  e.dur = Math.round((ende - e.studio)/1000) + 60;
  hs.sort(function(a, q){ return (a.at || 0) - (q.at || 0); });
}
/* Alle Ziel-Sätze des BLOCs geschafft? (Leichtwoche: deren Satzzahl) */
function uhrAllesDrin(p, runden){
  if(!p) return false;
  var n = {}, leicht = runden.some(function(r){ return r.l.leicht; });
  runden.forEach(function(r){ n[r.id] = (n[r.id] || 0) + gemachteSaetze(r.l).length; });
  return uhrMitBloc(p, function(){ return stPlanIds(p).every(function(id){ var z = studioZiel(id).saetze; return (n[id] || 0) >= (leicht ? leichtSaetze(z) : z); }); });
}
/* Anteil der geschafften Ziel-Sätze (0 bis 1); ohne BLOC 1 */
var UHR_TERMIN_AB = 0.5;   // Test 18, B: ohne „fertig“ von der Uhr hakt ein Training den Termin erst ab der Hälfte der Sätze ab
function uhrZaehlung(p, runden){
  var n = {}, leicht = runden.some(function(r){ return r.l.leicht; }), ist = 0, soll = 0;
  runden.forEach(function(r){ n[r.id] = (n[r.id] || 0) + gemachteSaetze(r.l).length; });
  if(p) uhrMitBloc(p, function(){ stPlanIds(p).forEach(function(id){ var z = studioZiel(id).saetze; z = leicht ? leichtSaetze(z) : z; soll += z; ist += Math.min(z, n[id] || 0); }); });
  return { ist:ist, soll:soll };
}
function uhrAnteil(p, runden){ var z = uhrZaehlung(p, runden); return z.soll > 0 ? z.ist/z.soll : 1; }
/* Der Termin im Kalender, zu dem das Training gehört (Tag des Trainings, passender BLOC) */
function uhrTermin(x){
  var st = kalStatus(x.tag), l = kalAn(x.tag).filter(function(e){ return x.plan && ["workout", "lib", "timer", "zufall"].indexOf(e.art) < 0 && kalTerminPasst(e, x.plan); });
  function genau(e){ var pg = e.prog ? programmFinde(e.prog.id) : null; return pg && pg.items[e.prog.i] === "plan:"+x.plan ? 0 : 1; }
  return l.filter(function(e){ return !st[e.id]; }).sort(function(a, b){ return genau(a) - genau(b); })[0] || null;
}
/* Wie „Training speichern“ – am Tag des Trainings. Ein schon gespeichertes Uhr-Training wird neu gerechnet (Nachzügler, Korrektur). Liefert nur ein neues.
   auto: von selbst gespeichert (45 Minuten kein Satz), nicht auf der Uhr abgeschlossen: unter der Hälfte der Sätze bleibt der Termin offen
   (x.terminOffen) und BLOC fragt nach (x.terminFrage, uhrTerminFragen). */
function uhrSpeichern(sid, auto){
  var r = uhrRunden(sid);
  if(!r.length) return null;
  var b = r[0].l.b || "", p = b ? stPlanFind(b) : null, tag = studioTag(r[0].l.at), x = uhrEinheit(sid), neu = !x;
  var frei = !b && r.some(function(q){ return q.l.f; });
  if(neu && (b || frei)){   // auf dem Handy begonnene Übungen desselben Trainings gehören dazu
    Object.keys(studioAlle()).forEach(function(id){ ((studioAlle()[id] || {}).log || []).forEach(function(l){ if(!l.zu && !l.uhr && l.letzte && (b ? l.b === b : l.b == null && l.f) && studioTag(l.at) === tag && (l.s || []).length) l.uhr = sid; }); });
    r = uhrRunden(sid);
  }
  var von = Math.min.apply(null, r.map(function(q){ return q.l.at; })), bis = Math.max.apply(null, r.map(function(q){ return q.l.letzte || q.l.at; }));
  if(neu) x = { id:uid(), tag:einheitTagKey(von), plan:b, uhr:sid };
  x.name = p ? p.name : x.name || ""; x.ex = []; x.saetze = 0; x.vol = 0; x.wdh = 0; x.rek = 0;
  r.forEach(function(q){
    var g = studioEintragAlle(q.id), i = g.log.indexOf(q.l), vor = studioBestwerteGesamt(q.id, g.log, i);
    var rekord = (i > 0 || !!g.best) && !studioAssistiert(q.id) && !q.l.leicht && studioIstRekord(studioBestwerte([q.l]), vor), a = x.ex.filter(function(y){ return y.id === q.id; })[0];
    if(a){ a.s = a.s.concat(JSON.parse(JSON.stringify(q.l.s))); a.rekord = a.rekord || rekord; }
    else x.ex.push({ id:q.id, s:JSON.parse(JSON.stringify(q.l.s)), rekord:rekord });
    x.saetze += arbeitsSaetze(q.l).length; x.vol += studioVolumen(q.l, q.id); x.wdh += studioWdhSumme(q.l); if(rekord) x.rek++;
    if(!q.l.leicht && g.log[g.log.length-1] === q.l) uhrMitBloc(p, function(){ studioStandard(q.id, q.l); });   // neuestes Training: sein Gewicht ist der neue Standard
    if(!q.l.zu){ q.l.zu = true; q.l.zuAt = bis; }
  });
  x.vol = Math.round(x.vol); x.dauer = Math.round((bis - von)/1000) + 60; x.at = bis; x.zu = true; x.zuAt = bis;
  uhrVerlauf(sid, von, bis, r.map(function(q){ return q.id; }));
  r.forEach(function(q){ studioLogKuerzen(studioEintragAlle(q.id)); });
  if(studioTag(bis) === studioTag(Date.now())) state.db.settings.rundeZu = Math.max(+state.db.settings.rundeZu || 0, bis);   // weitere Sätze heute sind ein neues Training
  var l = einheitenListe();
  if(neu){
    var pr = einheitProg(x), te = uhrTermin(x);
    if(te){
      if(auto && uhrAnteil(p, r) < UHR_TERMIN_AB){ x.terminOffen = te.id; x.terminFrage = 1; } else x.termin = te.id;
      if(te.prog) pr = te.prog.id;
    }
    if(pr) x.prog = pr;
    l.push(x);
    if(te && kalTerminAktiv && kalTerminAktiv.id === te.id) kalTerminAktiv = null;
    if(l.length > 1000) l.splice(0, l.length - 1000);
  }
  else if(x.terminOffen && (!auto || uhrAnteil(p, r) >= UHR_TERMIN_AB)) uhrTerminErledigt(x);   // Nachzügler: jetzt reicht es
  l.sort(function(q, w){ return (q.at || 0) - (w.at || 0); });
  return neu ? x : null;
}
function uhrTerminErledigt(x){ x.termin = x.terminOffen; delete x.terminOffen; delete x.terminFrage; }
/* „Training von der Uhr unvollständig: erledigt?“ – einmal je Training, nur wenn gerade kein anderes Fenster offen ist und kein Training läuft */
function uhrTerminFragen(){
  var root = document.getElementById("overlayRoot"), seite = parseHash()[0] || "home";
  if(!root || root.innerHTML || ["home", "kalender", "stats", "training", "koerper"].indexOf(seite) < 0) return false;
  var x = einheitenListe().filter(function(q){ return q && q.terminFrage; }).pop();
  if(!x) return false;
  if(!kalFinde(x.terminOffen)){ delete x.terminOffen; delete x.terminFrage; save(); return false; }
  var p = x.plan ? stPlanFind(x.plan) : null, z = uhrZaehlung(p, uhrRunden(x.uhr));
  var titel = t(x.uhr ? "uhrUnvollTitel" : "kalTeilTitel");   // ohne Uhr: BLOC „Mit Timer“ abgebrochen (blocTimerSpeichern)
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet" role="dialog" aria-label="'+esc(titel)+'"><h3>'+esc(titel)+'</h3>'+
    '<p>'+esc(x.uhr ? t("uhrUnvollText", { n:z.ist, m:z.soll, b:x.name || t("trFrei"), d:kalTagText(x.tag) }) : t("kalTeilText", { b:x.name || t("trFrei"), p:x.anteil || 0, d:kalTagText(x.tag) }))+'</p>'+
    '<div class="btn-row"><button class="btn btn-secondary" data-uhroffen>'+esc(t("uhrUnvollNein"))+'</button><button class="btn btn-primary" data-uhrerledigt>'+esc(t("uhrUnvollJa"))+'</button></div></div></div>';
  function zu(ja){
    root.innerHTML = "";
    if(ja) uhrTerminErledigt(x); else delete x.terminFrage;   // offen: der Termin bleibt offen, das Training zählt ohne Termin
    save(); render();
  }
  root.querySelector("[data-uhrerledigt]").addEventListener("click", function(){ zu(true); });
  root.querySelector("[data-uhroffen]").addEventListener("click", function(){ zu(false); });
  return true;
}
/* Auf der Uhr ohne Speichern verlassen: die Sätze der Uhr wieder entfernen; auf dem Handy eingetragene und andere Trainings bleiben.
   settings.uhrWeg merkt die Kennung: kommt ein Satz dieses Trainings erst später an, wird er nicht übernommen. */
function uhrVerwerfen(sid){
  var s = state.db.settings, weg = Array.isArray(s.uhrWeg) ? s.uhrWeg : (s.uhrWeg = []);
  if(weg.indexOf(sid) < 0){ weg.push(sid); if(weg.length > 30) weg.splice(0, weg.length - 30); }
  var ein = (s.uhrEin || []).filter(function(e){ return e[3] === sid; }), r = uhrRunden(sid), x = uhrEinheit(sid), n = 0;
  if(x && x.handy) return 0;   // am Handy bewusst gespeichert: bleibt
  if(!r.length) return 0;
  r.forEach(function(q){ n += q.l.s.length; });
  if(x && ein.length >= n && r.every(function(q){ return q.l.s.every(function(z){ return ein.some(function(e){ return e[0].split("|")[1] === q.id && e[1] === z[0] && e[2] === z[1]; }); }); })){ einheitLoeschen(x); state.db.history = (state.db.history || []).filter(function(h){ return !h || h.uhr !== sid; }); return n; }
  var entfernt = 0;
  r.forEach(function(q){
    var g = studioEintragAlle(q.id);
    ein.filter(function(e){ return e[0].split("|")[1] === q.id; }).forEach(function(e){
      for(var i = q.l.s.length - 1; i >= 0; i--) if(q.l.s[i][0] === e[1] && q.l.s[i][1] === e[2]){ q.l.s.splice(i, 1); entfernt++; break; }
    });
    if(!q.l.s.length){ g.log = g.log.filter(function(l){ return l !== q.l; }); einheitKgNeu(q.id, [q.l]); }
    else if(!x){ delete q.l.uhr; delete q.l.uhrBis; }   // was bleibt, ist vom Handy
  });
  var rest = uhrRunden(sid);
  if(x && rest.length) uhrSpeichern(sid, true);
  else if(x) s.einheiten = einheitenListe().filter(function(e){ return e.id !== x.id; });
  state.db.history = (state.db.history || []).filter(function(h){
    if(!h || h.uhr !== sid) return true;
    if(r.every(function(q){ return !q.l.s.length; })) return false;
    h.ex = h.ex.filter(function(id){ return !r.some(function(q){ return q.id === id && !q.l.s.length; }); });
    if(!rest.length) delete h.uhr;
    return true;
  });
  return entfernt;
}
/* Timer oder Intervall nur auf der Uhr: ein Eintrag im Verlauf wie logHistory (Wochenzeile, Statistik, Körperkarte). Jeder nur einmal (settings.uhrTimer).
   Abgebrochen zählt erst ab 60 Sekunden Übungszeit. Übungen, die es hier nicht gibt, fallen weg. */
/* Test 30, 1: ein BLOC „Mit Timer“ trägt seine Sätze auch von der Uhr ein. o.h = gehaltene Zehntelsekunden je beendetem Arbeits-Schritt, o.hn = Arbeits-Schritte insgesamt.
   Liefert die Sätze im Format der Uhr (leer = schon übernommen) oder null: ältere Uhr-Fassung, BLOC inzwischen geändert oder kein ganzer Satz – dann bleibt es beim Eintrag im Verlauf. */
function uhrTimerSaetze(o){
  var p = uhrPlan(o.workout), s = state.db.settings, l = Array.isArray(s.uhrTimer) ? s.uhrTimer : (s.uhrTimer = []), id = String(o.id || "");
  if(!p || !id || !Array.isArray(o.h) || progTeilNeben("plan:"+p.id)) return null;
  if(l.indexOf(id) > -1) return [];
  return uhrMitBloc(p, function(){
    var st = buildSteps(uhrPlanRun(p)), work = st.filter(function(x){ return x.phase === "work"; }).length, k = 0, cum = 0, r = [], nr = {}, held = {};
    if(work !== Math.round(+o.hn) || o.h.length > work) return null;
    var ende = Math.round(+o.at) > 0 ? Math.min(Math.round(+o.at), Date.now()) : Date.now(), gesamt = clamp(Math.round(+o.dauer) || 0, 0, 6*3600);
    st.forEach(function(x, i){
      cum += x.duration || 0; if(x.phase !== "work" || k >= o.h.length) return;
      held[i] = Math.max(0, Math.min((x.duration || 0)*1000, (+o.h[k++] || 0)*100));
      if(!x.je || !x.satzEnde || exIsStretch(x.ex)) return;
      var ist = 0, soll = 0; for(var q = x.satzAb; q <= i; q++) if(st[q].phase === "work"){ ist += held[q] || 0; soll += st[q].duration*1000; }
      var w = zeitSatzWert(ist, soll, x.seiten, x.je); if(!w) return;
      nr[x.ex] = (nr[x.ex] || 0) + 1;
      var e = { workout:o.workout, uebung:x.ex, satz:nr[x.ex], wdh:w.sek, kg:studioNurBlock(findExercise(x.ex)) ? 0 : studioArbeitsKg(x.ex) || 0, at:ende - Math.max(0, gesamt - cum)*1000, sid:id, zeit:1, n:w.n, soll:w.soll };
      if(w.typ === "x") e.x = 1;
      r.push(e);
    });
    if(!r.length) return null;
    l.push(id); if(l.length > 80) l.splice(0, l.length - 80);
    return r;
  });
}
function uhrTimerEintragen(o){
  var s = state.db.settings, l = Array.isArray(s.uhrTimer) ? s.uhrTimer : (s.uhrTimer = []), id = String(o.id || ""), at = Math.round(+o.at), jetzt = Date.now();
  if(!id || l.indexOf(id) > -1) return false;
  l.push(id); if(l.length > 80) l.splice(0, l.length - 80);
  if(!(at > 0 && at <= jetzt + 300000)) at = jetzt;
  var ex = (Array.isArray(o.ex) ? o.ex : []).map(String).filter(function(x, i, a){ return findExercise(x) && a.indexOf(x) === i; }), dur = clamp(Math.round(+o.dauer) || 0, 0, 6*3600);
  if(!dur || (!o.fertig && !(+o.arbeit >= 60))) return false;
  var ref = String(o.workout || ""), k = ref.slice(0, ref.indexOf(":")), rest = ref.slice(ref.indexOf(":") + 1), quelle = null;
  if(k === "lib") quelle = { type:"libworkout", id:rest };
  else if(k === "my") quelle = { type:"mine", id:rest };
  else if(k === "tw") quelle = { type:"workout", id:rest };
  else if(k === "plan"){ var mw = (state.db.myWorkouts || []).filter(function(x){ return x.fromPlan === rest; })[0]; if(mw) quelle = { type:"mine", id:mw.id }; }
  var b; try{ b = bereichVonQuelle(quelle); }catch(e){ b = "timer"; }
  pruneHistory(state.db);
  var ein = { at:at, ex:ex, dur:dur, b:b || "timer", q:/^(lib|my|tw|plan):./.test(ref) ? ref : "?" };
  if(!o.fertig){   // wie viel vom Workout geschafft wurde
    var alt = uhrBautGerade, uw = null; uhrBautGerade = true;
    try{ uw = uhrWorkout(ref, {}); }catch(e){} finally{ uhrBautGerade = alt; }
    var soll = uw && uw.schritte ? uw.schritte.reduce(function(a, x){ return a + (x.d || 0); }, 0) : 0;
    ein.p = soll ? Math.min(99, Math.round(100*dur/soll)) : 99;
    if(ein.p < TIMER_AB) ein.f = 1;
  }
  if(k === "my"){ var mq = findMy(rest); if(mq && mq.fromPlan) ein.q = "plan:"+mq.fromPlan; }
  state.db.history.push(ein);
  state.db.history.sort(function(x, y){ return (x.at || 0) - (y.at || 0); });
  if(o.fertig && k !== "tw"){ try{ if(uhrImPlan(ref)) programmWeiter(ref); }catch(e){} }   // im Trainingsplan geht es beim nächsten Eintrag weiter
  return true;
}
function uhrImPlan(ref){ return progSortiert().some(function(p){ return (p.items || []).indexOf(ref) > -1; }); }
/* Nachrichten der Uhr (JSON-Texte) übernehmen: { n:Sätze, korrigiert, trainings:[neu gespeicherte], rest:Sätze ohne passende Übung } */
function uhrUebernehmen(texte){
  var s = state.db.settings, ein = Array.isArray(s.uhrEin) ? s.uhrEin : (s.uhrEin = []), saetze = [], fertig = {}, beruehrt = {}, rest = [], erg = { n:0, korrigiert:0, trainings:[], rest:0, verworfen:0, timer:0 }, weg = {}, zuEnde = {};
  (Array.isArray(s.uhrWeg) ? s.uhrWeg : []).forEach(function(sid){ weg[sid] = 1; });
  var altRest = Array.isArray(s.uhrRest) ? s.uhrRest : [], verworfen = [];
  altRest.concat(texte || []).forEach(function(txt){
    var o; try{ o = typeof txt === "string" ? JSON.parse(txt) : txt; }catch(e){ return; }
    if(!o || typeof o !== "object") return;
    if(o.art === "laufstopp"){ if(uhrLaufStopp(o)) erg.lauf = 1; return; }
    if(o.art === "timer"){
      var ts = uhrTimerSaetze(o);
      if(ts){ ts.forEach(function(q){ saetze.push({ o:q, x:uhrSatzSauber(q) }); }); if(ts.length){ zuEnde[ts[0].sid] = 1; if(o.fertig) fertig[ts[0].sid] = Math.round(+o.at) || Date.now(); } }
      else if(uhrTimerEintragen(o)) erg.timer++;
      return;
    }
    if(o.art === "tipp"){ if(uhrTippAntwort(o)) erg.tipp = 1; return; }
    if(o.art === "verwerfen"){ if(o.sid){ verworfen.push(String(o.sid)); weg[o.sid] = 1; } return; }
    if(o.art === "fertig"){ var f = uhrSatzSauber(o); fertig[f.sid] = f.at; return; }
    if(!o.uebung) return;
    if(uhrSatzUnmoeglich(o)){ erg.unmoeglich = (erg.unmoeglich || 0) + 1; return; }   // Test 27, G13: nicht still auf 0–500 kg bzw. 1 Wdh. biegen, sondern verwerfen und melden
    saetze.push({ o:o, x:uhrSatzSauber(o) });
  });
  saetze = saetze.filter(function(q){ return !weg[q.x.sid]; });
  Object.keys(fertig).forEach(function(sid){ if(weg[sid]) delete fertig[sid]; });
  verworfen.forEach(function(sid){ erg.verworfen += uhrVerwerfen(sid); });
  saetze.sort(function(a, b){ return a.x.at - b.x.at || a.x.satz - b.x.satz; });
  saetze.forEach(function(q){
    var x = q.x, key = uhrSatzKey(x), da = ein.filter(function(y){ return y[0] === key; })[0];
    if(!findExercise(x.uebung)){   // Übung gibt es hier nicht (mehr): aufheben, nicht verlieren
      var vorh = rest.map(function(y){ return uhrSatzKey(uhrSatzSauber(y)); }).indexOf(key);
      if(vorh > -1) rest[vorh] = q.o; else rest.push(q.o);
      return;
    }
    if(da){
      if(da[1] === x.kg && da[2] === x.wdh) return;   // doppelt geliefert
      if(uhrSatzKorrigieren(da, x)){ erg.korrigiert++; beruehrt[x.sid] = Math.max(beruehrt[x.sid] || 0, x.at); }
      return;
    }
    uhrSatzEintragen(x);
    ein.push([key, x.kg, x.wdh, x.sid, x.at]);
    beruehrt[x.sid] = Math.max(beruehrt[x.sid] || 0, x.at);
    erg.n++;
  });
  if(ein.length > UHR_EIN_MAX) ein.splice(0, ein.length - UHR_EIN_MAX);
  erg.rest = Math.max(0, rest.length - altRest.length);
  if(rest.length) s.uhrRest = rest.slice(-200); else delete s.uhrRest;
  /* Welche Uhr-Trainings sind zu Ende? Auch früher übernommene, die noch offen sind */
  var offen = {};
  Object.keys(studioAlle()).forEach(function(id){ ((studioAlle()[id] || {}).log || []).forEach(function(l){ if(l && l.uhr && !l.zu && (l.s || []).length) offen[l.uhr] = 1; }); });
  Object.keys(beruehrt).concat(Object.keys(offen), Object.keys(fertig)).filter(function(sid, i, l){ return l.indexOf(sid) === i; }).forEach(function(sid){
    var r = uhrRunden(sid);
    if(!r.length) return;
    var von = Math.min.apply(null, r.map(function(q){ return q.l.at; })), bis = Math.max.apply(null, r.map(function(q){ return q.l.letzte || q.l.at; })), p = r[0].l.b ? stPlanFind(r[0].l.b) : null;
    var handy = r.some(function(q){ return (q.l.letzte || 0) > (q.l.uhrBis || 0); });   // auf dem Handy weitertrainiert: dann speichert das Handy
    var da = uhrEinheit(sid);
    if(da){ if(beruehrt[sid] || (fertig[sid] && !da.handy)) uhrSpeichern(sid, !fertig[sid]); return; }   // Test 19, D: am Handy gespeichert – „fertig“ legt nichts Zweites an, nur Nachzügler kommen dazu
    if(fertig[sid] || zuEnde[sid] || (!handy && (uhrAllesDrin(p, r) || Date.now() - bis > UHR_FERTIG_MS))){ var x = uhrSpeichern(sid, !fertig[sid]); if(x) erg.trainings.push(x); }
    else if(beruehrt[sid]) uhrVerlauf(sid, von, bis, r.map(function(q){ return q.id; }));
  });
  return erg;
}
/* Sätze, die auf der Uhr eingetragen wurden, abholen und übernehmen; erst danach darf die Uhr-Verbindung sie löschen */
function uhrSaetzeAbholen(){
  if(!IST_NATIV) return Promise.resolve(null);
  var pl = nativPlugin("BlocUhr");
  if(!pl) return Promise.resolve(null);
  return pl.abholen().then(function(r){
    var l = (r && r.saetze) || [], uris = (r && r.uris) || [], erg = uhrUebernehmen(l);
    if(save() === false){ speicherVollMelden(); return erg; }   // Speicher voll: auf der Uhr liegen lassen, nichts als übernommen melden (Test 23, E)
    if(l.length && typeof pl.bestaetigen === "function") pl.bestaetigen({ eintraege:l.map(function(j, i){ return { uri:uris[i] || "", json:j }; }) }).catch(function(){});
    uhrNachUebernahme(l, erg);
    return erg;
  }).catch(function(e){ console.error("BLOC: Sätze von der Uhr", e); return null; });
}
/* Nach dem Übernehmen (Wear und Garmin): Satz-Seite, Meldung, Startseite neu, Rückfragen */
function uhrNachUebernahme(l, erg){
    if(erg.n || erg.korrigiert || erg.verworfen || erg.tipp) uhrSatzSeite(l);
    var uhrMeldung = function(m){ showToast(erg.unmoeglich ? m+" · "+t("uhrUnmoeglich", { n:erg.unmoeglich }) : m); };   // Test 27, G13: verworfene Uhr-Sätze immer nennen
    if(erg.trainings.length){ var x = erg.trainings[erg.trainings.length-1]; uhrMeldung(t("uhrTraining", { n:x.name || t("trFrei"), d:kalTagText(x.tag) })); }
    else if(erg.n) uhrMeldung(erg.n === 1 ? t("uhrSaetze1") : t("uhrSaetze", { n:erg.n }));
    else if(erg.timer) uhrMeldung(t("uhrTimerDa"));
    else if(erg.verworfen) uhrMeldung(t("uhrVerworfen"));
    else if(erg.rest) uhrMeldung(t("uhrUnbekannt", { n:erg.rest }));
    else if(erg.unmoeglich) showToast(t("uhrUnmoeglich", { n:erg.unmoeglich }));
    if(erg.n || erg.korrigiert || erg.verworfen || erg.timer || erg.lauf || erg.trainings.length){   // Startseite und Kalender zeigen es gleich
      var seite = parseHash()[0] || "home", ov = document.getElementById("overlayRoot");
      if(["home", "kalender", "stats", "frei"].indexOf(seite) > -1 && !(ov && ov.innerHTML)){ var y = window.scrollY; render(); window.scrollTo(0, y); }
    }
    if(!uhrTerminFragen()) kalTimerFragen();
}

if(IST_NATIV){
  /* save() umhüllen: jede gespeicherte Änderung (Favoriten, BLOCs, Programme, Timer) erreicht die Uhr */
  var uhrSaveOrig = save;
  save = function(){ var r = uhrSaveOrig.apply(this, arguments); if(!uhrBautGerade) uhrSync(false); return r; };
  speichereDB = save;
  document.addEventListener("visibilitychange", function(){ if(!document.hidden){ uhrSaetzeAbholen().then(uhrLaeufeHolen); uhrSync(true); } });
  setTimeout(function(){ uhrSaetzeAbholen().then(uhrLaeufeHolen); uhrSync(true); }, 2500);   // erst ein liegen gebliebener Stopp, dann die Läufe
  setTimeout(function(){ if(state.db.settings.sound !== false) klangNativ("klangStand", {}); }, 3000);   // Klang und Lautstärke merken und laden: der erste Ton kommt sofort, und ein Timer der Uhr klingt über Handy oder Box genauso (UhrTonService)
}

/* ---------- Lauf: Uhr als Anzeige und Fernbedienung (Variante A) ----------
   Das Handy misst GPS, Strecke und Tempo; die Uhr zeigt Zeit, km und Pace live und steuert Start, Pause/Weiter, Stopp (speichern) und Abbrechen.
   Nachrichten gehen nur, solange ein Lauf vorbereitet wird oder läuft (und einmal am Ende). */
var uhrLaufAktiv = false, uhrLaufLetzt = 0, uhrLaufId = "";
/* Zusammenfassung für die Uhr, wenn die letzte Aufzeichnung gespeichert wurde */
function uhrLaufSumme(){
  var x = uhrLaufId ? runById(uhrLaufId) : null;
  return x ? { rad:runIstRad(x) ? 1 : 0, km:runKm(x.dist), ms:x.dur, schnitt:runTempo(x, x.dur/1000, x.dist) } : null;
}
function uhrLaufStand(){
  if(typeof runVor !== "undefined" && runVor) return { lauf:1, vor:Math.max(1, Math.ceil((runVor.ende - Date.now())/1000)) };
  if(typeof run === "undefined" || !run) return null;
  var r = run, sek = runZeit(r)/1000;
  return { lauf:1, pause:!!r.pauseAb, auto:!!r.auto, ms:Math.round(runZeit(r)), km:runKm(r.dist),
           pace:r.verlauf && r.verlauf.length > 1 ? runTempoJetzt(r) : runTempo(r, sek, r.dist), einheit:runTempoEinheit(r),
           gps:r.fehler ? 0 : 1, rad:runIstRad(r) ? 1 : 0, typ:r.typ && r.typ !== "frei" ? t((runIstRad(r) ? "rad_" : "rt_")+r.typ) : "", ab:uhrLaufAb(r), jagd:laeuferAbstand(r), weg:uhrLaufWeg(r.pts), coach:coachStand(r) };   // jagd: Läufer mit der Zielpace, + Meter voraus, − zurück
}
/* Intervalle: „Intervall 2 von 6 · 0:45“ */
function uhrLaufAb(r){
  var c = r.ab ? abAkt(r) : null, rad = runIstRad(r);
  if(!c) return "";
  var k = c.a === "iv" ? t("ivKopf", { n:c.n, m:r.ab.n }) : t(c.a === "pause" ? (rad ? "radPause" : c.g === "geh" ? "ivGehpause" : "ivTrabpause") : c.a === "ein" ? (rad ? "radEin" : "ivEin") : (rad ? "radAus" : "ivAus"));
  return k+" · "+(c.s ? fmtUhr(Math.max(0, Math.ceil((r.ab.t0 + c.s*1000 - runZeit(r))/1000))*1000) : Math.max(0, Math.round((r.ab.d0 + c.m - r.dist)/10)*10)+" m");
}
/* Strecke für die Uhr: höchstens 90 Punkte, auf 0–1000 gebracht (Seitenverhältnis bleibt): [x, y, x, y, …] */
function uhrLaufWeg(pts){
  if(!pts || pts.length < 2) return [];
  var st = Math.max(1, Math.ceil(pts.length/89)), l = pts.filter(function(p, i){ return i % st === 0; });
  if(l[l.length-1] !== pts[pts.length-1]) l.push(pts[pts.length-1]);
  var mx = Math.cos(pts[0][0]*Math.PI/180), q = l.map(function(p){ return [p[1]*mx, -p[0]]; });
  var xs = q.map(function(p){ return p[0]; }), ys = q.map(function(p){ return p[1]; }), x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys);
  var g = Math.max(Math.max.apply(null, xs) - x0, Math.max.apply(null, ys) - y0);
  if(!(g > 0)) return [];
  return q.reduce(function(a, p){ a.push(Math.round((p[0] - x0)/g*1000), Math.round((p[1] - y0)/g*1000)); return a; }, []);
}
var garminLaufLetzt = 0, garminWegNr = 0;
function uhrLaufSenden(ende){
  if(!IST_NATIV) return;
  var pl = nativPlugin("BlocUhr");
  var s = ende ? { lauf:0, gespeichert:ende === "gespeichert", kurz:ende === "kurz" ? 1 : 0 } : uhrLaufStand(), sum;
  if(!s && !uhrLaufAktiv) return;
  if(!s) s = { lauf:0 };   // auf dem Handy beendet
  if(s.lauf === 0 && ende !== "verworfen" && (sum = uhrLaufSumme())){ s.gespeichert = true; s.sum = sum; }
  uhrLaufId = run ? run.id : "";   // Vorlauf oder Ende: die Werte gehören nur zu diesem einen Lauf
  uhrLaufAktiv = s.lauf === 1;
  if(s.lauf === 0) setTimeout(uhrLaeufeHolen, 3000);   // während der Aufzeichnung blieb alles von der Uhr liegen
  uhrLaufLetzt = Date.now();
  garminLaufSenden(s);
  if(pl && typeof pl.laufLive === "function") pl.laufLive({ json:JSON.stringify(s) }).catch(function(){});
}
/* Live-Stand auch an die Garmin, solange ihre BLOC-App offen ist (sie meldet sich beim Öffnen und mit jedem Befehl).
   Bluetooth über Garmin Connect ist langsam: höchstens alle 2,5 s, die Strecke nur jedes vierte Mal. */
function garminLaufSenden(s){
  if(!garminLaufAm || Date.now() - garminLaufAm > 4*3600000) return;
  if(s.lauf === 1 && !s.vor && Date.now() - garminLaufLetzt < 2500) return;
  garminLaufLetzt = Date.now();
  var g = Object.assign({}, s);
  if(g.weg && (garminWegNr++ % 4)) delete g.weg;
  if(g.coach == null) delete g.coach;
  if(g.jagd == null) delete g.jagd;
  garminSenden({ art:"lauf", d:g });
}
/* Stopp der Uhr, der liegen blieb (Nachricht /bloc/satz/laufstopp-…): BLOC schlief oder war beendet. { at, weg:1 = verwerfen } */
function uhrLaufStopp(o){
  var at = +o.at, live = state.db.settings.runLive;
  if(!(at > 0)) return false;
  if(run){
    if(run.start >= at) return false;   // gehört zu einer früheren Aufzeichnung
    runKuerzen(run, at);
    uhrLaufSenden(runBeenden(!o.weg) ? "gespeichert" : o.weg ? "verworfen" : "kurz");
    return true;
  }
  if(!live || live.start >= at) return false;
  if(o.weg){ delete state.db.settings.runLive; return true; }
  return !!runLiveSichern();
}
/* Befehle von der Uhr */
var uhrStartWartet = null;
function uhrBefehl(b){
  try{
    if(b.indexOf("p:") === 0){ coachPulsNeu(b.slice(2)); return; }   // Puls der Uhr für den Coach
    if(b === "stand"){ uhrLaufSenden(); uhrModusSenden(true, false); return; }
    if(b.indexOf("s:pause:") === 0){ var pl0 = uhrSatzOffen(), sek = Math.round(+b.slice(8)) || 0, pid = studioPause ? studioPause.id : pl0 ? uhrSatzUe(pl0) : ""; if(pl0 && sek > 0 && pid) studioPauseStart(pid, Math.min(900, sek)); else if(pl0) studioPauseStop(); return; }
    if(b.indexOf("t:") === 0){ uhrTimerBefehl(b.slice(2)); return; }
    if(b === "vor:halt" || b === "vor:weiter"){   // die Uhr fragt im Countdown „Start abbrechen?“ und meldet sich alle 10 s; bleibt sie weg, läuft er nach 30 s weiter
      if(runVor && b === "vor:halt") runVor.uhrHalt = { rest:runVor.uhrHalt ? runVor.uhrHalt.rest : Math.max(1000, runVor.ende - Date.now()), bis:Date.now() + 30000 };
      else if(runVor && runVor.uhrHalt){ runVor.ende = Date.now() + runVor.uhrHalt.rest; runVor.uhrHalt = null; runVor.piep = null; }
      uhrLaufSenden();
      return;
    }
    if(b === "start" || b.indexOf("start:") === 0){
      if((typeof run !== "undefined" && run) || (typeof runVor !== "undefined" && runVor)){ uhrLaufSenden(); return; }
      var o = {}; try{ o = JSON.parse(b.slice(6)) || {}; }catch(e){ o = {}; }
      // kam zu spät: die Uhr zeichnet längst selbst auf. Über den Hinweis „Lauf auf der Garmin gestartet“ (o.tipp) bis 3 min: solange die Uhr noch GPS sucht, übernimmt das Handy, sonst bricht die Uhr den Start hier ab
      if(o.at && Date.now() - o.at > (o.tipp ? 180000 : 8000)) return;
      if(document.hidden){   // BLOC ist nicht vorne: Android gibt dann keinen Standort frei, die Uhr misst nach 5 s selbst
        if(o.tipp && !uhrStartWartet){   // angetippt: die App kommt gerade nach vorn
          uhrStartWartet = function(){ document.removeEventListener("visibilitychange", uhrStartWartet); uhrStartWartet = null; if(!document.hidden) uhrBefehl(b); };
          document.addEventListener("visibilitychange", uhrStartWartet);
          setTimeout(function(){ if(uhrStartWartet){ document.removeEventListener("visibilitychange", uhrStartWartet); uhrStartWartet = null; } }, 10000);
        }
        return;
      }
      var rad = o.art === "rad" || (!o.art && runArt() === "rad");
      uhrStartAm = Date.now();
      var te = o.termin ? kalLaufTeil(kalFinde(String(o.termin))) : null;   // Termin von heute (Test 20, E): sein Ziel gilt, die eingestellte Laufart bleibt
      if(te && te.art === "run") rad = !!te.rad; else te = null;
      runBereich(rad);
      if(o.typ && !te) uhrVorgabe(rad, o.typ, o.v);
      if(te && te.pg) progKontext = { pid:te.pg, i:te.i };
      if(te && te.ls && laufSetupFinde(te.ls)){ laufSetupAnwenden(laufSetupFinde(te.ls)); te = null; }   // Setup aus dem Trainingsplan: seine Werte gelten
      if(te && te.pg) te = kalLaufEigen(te);
      runGeplant = te ? kalRunZiel(te) : rad ? radZielAusTyp() : runZielAusTyp();
      go(rad ? "#bike" : "#run");
      setTimeout(function(){ runStart(); uhrLaufSenden(); }, 300);
      return;
    }
    if(b === "pause" && run && !run.pauseAb) runPause();
    else if(b === "weiter" && run && run.pauseAb) runPause();
    else if(b === "stopp" && run){ uhrLaufSenden(runBeenden(true) ? "gespeichert" : "kurz"); return; }   // „gespeichert“ nur, wenn es stimmt
    else if(b === "abbrechen"){
      if(runVor){ runVorStop(); runWachen(false); runSeiteNeu(); }
      else if(run) runBeenden(false);
      uhrLaufSenden("verworfen");
      return;
    }
    uhrLaufSenden();
  }catch(e){}
}

/* ---------- Läufe und Fahrten der Uhr ohne Handy ----------
   Die Uhr schickt rohe Messpunkte: { id, start, ende, art, typ, werte, p:[[von, bis] Pausen], f:[[dt, dLat·1e7, dLon·1e7, acc·10, speed·100|-1, alt·10?, altAcc·10?] …] }.
   Hier läuft derselbe Weg wie live (runPunkt mit Filter, Kilometerzeiten, Höhenmetern und Intervallen), nur mit den Zeiten der Uhr und ohne Töne. */
function uhrLaufRechnen(o, vor){   // vor: Handy-Teil, an den angeknüpft wird (Strecke, Zeit und Kilometerzeiten laufen weiter)
  if(!o || !(+o.start > 0) || !(+o.ende > +o.start) || !Array.isArray(o.f)) return null;
  var rad = o.art === "rad", typ = (rad ? RAD_TYPEN : RUN_TYPEN).indexOf(o.typ) > -1 ? o.typ : "frei", w = o.werte && typeof o.werte === "object" ? o.werte : {}, ab = null, iv = null;
  if(rad && radIstIv(typ) && +w.n > 0){ var v = radSauber(typ, Object.assign({}, w, { bl:1 })); ab = { plan:radPlan(v), n:v.n, i:0, d0:0, t0:0, st:abGuete(), log:[], sperre:0, gef:radGefuehl(typ) }; }
  else if(!rad && typ === "intervall" && +w.n > 0){
    function ein(k, st){ return w[k+"_f"] === "m" ? "m" : w[k+"_f"] ? "s" : st; }
    ab = abNeu(ivSauber(Object.assign({}, runVorgabe("intervall"), { n:w.n, wert:w.wert, art:ein("wert", "s"), pace:w.pace || 0, pWert:w.pWert, pArt:ein("pWert", "s"), ein:w.ein || 0, eArt:ein("ein", "s"), aus:w.aus || 0, aArt:ein("aus", "s") })));
  }
  else if(typ === "gehen" && w.art === "gehlauf") iv = { lauf:clamp(Math.round(+w.lauf) || 60, 10, 900), geh:clamp(Math.round(+w.geh) || 60, 10, 900) };
  var alt = run, r = { id:String(o.id || "uhr"+o.start), start:+o.start, pauseAb:0, pausenMs:0, dist:0, pts:[], letzte:null, splits:[], tZ:0, verlauf:[], gps:null, fehler:0, stumm:true, nachtrag:true, gesagt:[], n:0, sumAcc:0, hm:0, alt:null, hRef:null, hasAlt:false,
    lastMove:0, auto:false, art:rad ? "rad" : o.art === "gehen" ? "gehen" : "lauf", iv:null, ziel:null, typ:typ, ab:ab };
  var p = (Array.isArray(o.p) ? o.p : []).map(function(q){ return [+q[0], +q[1]]; }).filter(function(q){ return q[1] > q[0] && q[0] >= r.start && q[1] <= +o.ende; }).sort(function(a, b){ return a[0] - b[0]; }), pi = 0, ts = r.start, la = 0, lo = 0;
  function pausenBis(x){ while(pi < p.length && p[pi][1] <= x){ r.pausenMs += p[pi][1] - p[pi][0]; r.letzte = null; r.kal = null; pi++; } }
  if(vor){ r.start = vor.at; r.pausenMs = +o.start - vor.at - vor.dur; r.dist = vor.dist; r.splits = (vor.splits || []).slice(); r.tZ = vor.dur; r.hm = vor.hm || 0; r.hasAlt = vor.hm != null; }
  run = r;
  try{
    o.f.forEach(function(q){
      ts += +q[0]; la += +q[1]; lo += +q[2];
      if(!isFinite(ts + la + lo) || ts > +o.ende + 1000) return;
      pausenBis(ts);
      if(pi < p.length && ts >= p[pi][0]) return;   // mitten in einer Pause
      r.uhrJetzt = ts;
      runPunkt(la/1e7, lo/1e7, q[3]/10, ts, q[4] >= 0 ? q[4]/100 : null, q.length > 5 ? q[5]/10 : null, q.length > 6 && q[6] > 0 ? q[6]/10 : null);
    });
    pausenBis(+o.ende);
    r.uhrJetzt = +o.ende;
    var dauer = runZeit(r);
    if(r.ab) abPruefen(r, r.dist, r.tZ, r.dist, dauer);
    return { id:r.id, start:r.start, dur:dauer, dist:r.dist, pts:r.pts, splits:r.splits, hm:r.hasAlt ? r.hm : null, pause:r.pausenMs, iv:iv, art:r.art, ende:+o.ende, pausenL:p, typ:r.typ, ab:abEnde(r) };
  } finally { run = alt; }
}
/* Ersatz: die Uhr hat nur gemessen, weil sie das Handy nicht mehr hörte. Hat das Handy die Zeit doch selbst aufgezeichnet, zählt dessen Aufzeichnung. */
function uhrErsatzDoppelt(o){
  if(!o.werte || !o.werte.ersatz) return false;
  return (state.db.settings.runs || []).some(function(q){ return q && (q.abbr ? q.at <= +o.start && q.abbr >= +o.ende - 10000 : q.at <= +o.start + 60000 && q.at + q.dur + (q.pause || 0) >= +o.ende - 120000); });
}
/* Handy-Teil und Uhr-Rest verbinden (Kevin, 2026-12-01): Das Handy fiel mitten im Lauf aus (x.abbr), die Uhr maß weiter. Beides wird ein Lauf.
   Passt nur ohne eigenes Ende am Handy, bei gleicher Art und höchstens 15 min Lücke. Die Lücke wird nicht geschätzt: sie zählt weder als Strecke noch als Zeit. */
var UHR_LUECKE = 900000;
function uhrTeilPasst(o, art, at, bis){ return (art === "rad") === (o.art === "rad") && at < +o.start && bis < +o.ende && +o.start - bis <= UHR_LUECKE; }
function uhrHandyTeil(o){
  var s = state.db.settings, l = s.runLive;
  if(!o.werte || !o.werte.ersatz) return null;
  if(l && l.dist >= 50 && uhrTeilPasst(o, l.art, l.start, l.at)) runLiveSichern();   // liegt noch als Sicherung da: erst in den Verlauf
  return (s.runs || []).filter(function(q){ return q && q.abbr && uhrTeilPasst(o, q.art, q.at, q.abbr); }).sort(function(a, b){ return b.abbr - a.abbr; })[0] || null;
}
/* Was die Uhr gemessen hat, während auch das Handy noch lief, fällt weg */
function uhrAbZeit(o, ab){
  if(+o.start > ab) return o;
  var ts = +o.start, la = 0, lo = 0, f = [], t0 = 0;
  o.f.forEach(function(q){
    ts += +q[0]; la += +q[1]; lo += +q[2];
    if(ts <= ab) return;
    if(!t0){ t0 = ts; f.push([0, la, lo].concat(q.slice(3))); } else f.push(q);
  });
  return t0 ? Object.assign({}, o, { start:t0, f:f, p:(Array.isArray(o.p) ? o.p : []).filter(function(q){ return +q[1] > t0; }).map(function(q){ return [Math.max(t0, +q[0]), +q[1]]; }) }) : null;
}
/* Rückgabe: verbundener Lauf, false = nichts Verwertbares im Rest, null = Speicher voll */
function uhrRestAnhaengen(x, o){
  o = Array.isArray(o.f) ? uhrAbZeit(o, x.abbr) : null;
  var d = o && uhrLaufRechnen(Object.assign({}, o, { art:x.art || "lauf", typ:"frei" }), x);
  if(!d || d.dist - x.dist < 50) return false;
  var vorher = JSON.stringify(x), h = (state.db.history || []).filter(function(e){ return e && e.b === "run" && e.at === x.at; })[0], hDur = h && h.dur;
  var pts = runAusduennen(d.pts, 2.5), sek = Math.round((+o.start - x.abbr)/1000), tE = x.pts.length ? x.pts[x.pts.length-1][2] : null, t0 = Math.max(Math.round(x.dur/1000), tE == null ? 0 : tE) + 1;
  pts.forEach(function(p){ p[2] = Math.max(t0, p[2]); });
  var absP = [], weg = 0;   // Pausen des Handy-Teils als Uhrzeit, für den Puls
  (x.pz || []).forEach(function(q){ var von = x.at + q[0]*1000 + weg; absP.push([von, von + q[1]*1000]); weg += q[1]*1000; });
  absP = absP.concat([[x.abbr, +o.start]], d.pausenL);
  x.pz = (x.pz || []).concat(sek > 0 ? [[Math.round(x.dur/1000), sek]] : [], runPausenListe(+o.start - x.dur, d.pausenL));
  x.naht = { t:t0, s:Math.max(0, sek) };
  x.pts = x.pts.concat(pts); x.splits = d.splits; x.dist = Math.round(d.dist); x.dur = Math.round(d.dur); x.pause = Math.round(d.pause);
  if(d.hm != null) x.hm = Math.round(d.hm);
  delete x.abbr; delete x.hrLeer;
  if(IST_NATIV && state.db.settings.pulsHC) x.hrOffen = { bis:+o.ende, p:absP };   // Puls über den ganzen Lauf neu holen
  if(h) h.dur = Math.round(x.dur/1000);
  var ok = save();
  if(!ok){ runBestandSchlank(8, 30); ok = save(); }
  if(!ok){
    var alt = JSON.parse(vorher); Object.keys(x).forEach(function(k){ delete x[k]; }); Object.assign(x, alt); if(h) h.dur = hDur;
    showToast(t("runSpeicherVoll"));
    return null;
  }
  if(x.hrOffen) setTimeout(function(){ runPulsHolen(x, false); }, 1500);
  return x;
}
/* Test 22, A: derselbe Lauf gleichzeitig auf Handy und Uhr. Überschneidet sich der Uhr-Lauf zeitlich zu mindestens 50 % mit einem Handy-Lauf
   derselben Art (Run bzw. Bike), entsteht kein zweiter Lauf: Strecke und Route kommen vom Gerät mit mehr GPS-Punkten, der Puls von der Uhr (Health Connect). */
function uhrLaufEnde(q){ return q.abbr || q.at + q.dur + (q.pause || 0); }
function uhrHandyDoppel(o){
  var von = +o.start, bis = +o.ende, rad = o.art === "rad";
  if(!(bis > von)) return null;
  var best = null, bestU = 0;
  (state.db.settings.runs || []).forEach(function(q){
    if(!q || q.uhrId || runIstRad(q) !== rad) return;
    var u = Math.min(bis, uhrLaufEnde(q)) - Math.max(von, q.at);
    if(u >= .5*(bis - von) && u > bestU){ best = q; bestU = u; }
  });
  return best;
}
function uhrMitHandyZusammen(q, o, id){
  var d = uhrLaufRechnen(o);
  if(d && d.dist >= 50 && runAusduennen(d.pts, 2.5).length > (q.pts || []).length){   // die Uhr hat die bessere Spur: ihre Strecke, Zeiten und Route
    var h = (state.db.history || []).filter(function(e){ return e && e.b === "run" && e.at === q.at; })[0];
    q.at = d.start; q.dur = Math.round(d.dur); q.dist = Math.round(d.dist); q.pts = runAusduennen(d.pts, 2.5); q.splits = d.splits;
    if(d.hm != null && isFinite(d.hm)) q.hm = Math.max(0, Math.round(d.hm)); else delete q.hm;
    if(d.pause > 1000) q.pause = Math.round(d.pause); else delete q.pause;
    var pz = runPausenListe(d.start, d.pausenL); if(pz.length) q.pz = pz; else delete q.pz;
    delete q.abbr; delete q.naht;
    if(h){ h.at = q.at; h.dur = Math.round(q.dur/1000); }
  }
  q.uhrId = id;   // gemerkt: dieselben Uhr-Daten noch einmal ändern nichts (Abgleich über settings.uhrLaeufe)
  if(IST_NATIV && state.db.settings.pulsHC && !q.hr){ delete q.hrLeer; q.hrOffen = { bis:Math.max(uhrLaufEnde(q), +o.ende), p:[] }; }   // Puls der Uhr über die ganze Zeit
  return q;
}
/* { neu:[Läufe], fertig:[uri] } – fertig heißt gesichert (oder schon da bzw. unbrauchbar), dann darf die Übertragung weg */
function uhrLaeufeUebernehmen(l){
  var s = state.db.settings, erg = { neu:[], fertig:[] };
  (l || []).forEach(function(x){
    var o; try{ o = JSON.parse(x.json); }catch(e){ erg.fertig.push(x.uri); return; }
    var id = String(o.id || "uhr"+o.start);
    if((s.runs || []).some(function(q){ return q && q.id === id; }) || (s.uhrLaeufe || []).indexOf(id) > -1){ erg.fertig.push(x.uri); return; }
    if(uhrErsatzDoppelt(o)){ erg.fertig.push(x.uri); return; }
    function merken(){ var ul = s.uhrLaeufe || (s.uhrLaeufe = []); ul.push(id); if(ul.length > 60) ul.splice(0, ul.length - 60); save(); }   // gelöschte kommen nicht wieder
    var teil = uhrHandyTeil(o), v;
    if(teil){
      try{ v = uhrRestAnhaengen(teil, o); }catch(e){ console.error("BLOC: Rest der Uhr", e); return; }
      if(v === null) return;   // Speicher voll: auf der Uhr liegen lassen
      if(v){ merken(); erg.neu.push(v); }
      erg.fertig.push(x.uri);
      return;
    }
    var doppel = uhrHandyDoppel(o);
    if(doppel){
      var vorher = JSON.stringify(doppel), hv = JSON.stringify(state.db.history || []);
      try{ uhrMitHandyZusammen(doppel, o, id); }catch(e){ console.error("BLOC: Lauf der Uhr zusammenführen", e); return; }
      var ul = s.uhrLaeufe || (s.uhrLaeufe = []); ul.push(id); if(ul.length > 60) ul.splice(0, ul.length - 60);
      if(!save()){   // Speicher voll: nichts ändern, auf der Uhr liegen lassen
        var alt = JSON.parse(vorher); Object.keys(doppel).forEach(function(k){ delete doppel[k]; }); Object.assign(doppel, alt); state.db.history = JSON.parse(hv); ul.pop();
        return;
      }
      if(doppel.hrOffen) setTimeout(function(){ runPulsHolen(doppel, false); }, 1500);
      erg.neu.push(Object.assign({}, doppel, { zus:1 })); erg.fertig.push(x.uri);   // Kopie mit Merker für die Meldung, der gespeicherte Lauf bleibt sauber
      return;
    }
    var d = null; try{ d = uhrLaufRechnen(o); }catch(e){ console.error("BLOC: Lauf der Uhr", e); return; }   // bei einem Fehler bleibt er liegen
    if(!d || d.dist < 50){ erg.fertig.push(x.uri); return; }
    if(!runSpeichern(d)) return;   // Speicher voll: auf der Uhr liegen lassen
    merken();
    erg.neu.push(d); erg.fertig.push(x.uri);
  });
  return erg;
}
function uhrLaufMeldung(d){
  return t(d.zus ? "uhrZusammen" : d.naht ? "uhrVerbunden" : runIstRad(d) ? "uhrFahrtDa" : "uhrLaufDa", { km:runKm(d.dist) });
}
/* Übernommener Lauf: einmal „Ansehen“ anbieten, nur wenn gerade nichts anderes offen ist und nichts läuft */
function uhrLaufZeigen(d){
  var root = document.getElementById("overlayRoot"), seite = parseHash()[0] || "home";
  if(!root || root.innerHTML || run || runVor || playerState || ["home", "kalender", "stats", "run", "bike", "training"].indexOf(seite) < 0 || !runById(d.id)) return false;
  var titel = uhrLaufMeldung(d);
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet" role="dialog" aria-label="'+esc(titel)+'"><h3>'+esc(titel)+'</h3><p>'+esc(fmtUhr(d.dur)+" · "+runTempo(d, d.dur/1000, d.dist)+" "+runTempoEinheit(d))+'</p>'+
    '<div class="btn-row"><button class="btn btn-secondary" data-uhrspaeter>'+esc(t("uhrSpaeter"))+'</button><button class="btn btn-primary" data-uhransehen>'+esc(t("uhrAnsehen"))+'</button></div></div></div>';
  root.querySelector("[data-uhrspaeter]").addEventListener("click", function(){ root.innerHTML = ""; });
  root.querySelector("[data-uhransehen]").addEventListener("click", function(){ root.innerHTML = ""; runNeu = d.id; go("#rundetail/"+d.id); });
  return true;
}
var uhrLaeufeGerade = false;
function uhrLaeufeHolen(){
  var pl = IST_NATIV && nativPlugin("BlocUhr");
  if(!pl || typeof pl.laeufe !== "function" || uhrLaeufeGerade) return Promise.resolve(null);
  uhrLaeufeGerade = true;
  return pl.laeufe().then(function(r){
    if(run) return null;   // erst die laufende Aufzeichnung zu Ende
    var erg = uhrLaeufeUebernehmen(r && r.laeufe);
    setTimeout(function(){ erg.fertig.forEach(function(u){ if(typeof pl.laufWeg === "function") pl.laufWeg({ uri:u }).catch(function(){}); }); }, 60000);   // der WebView schreibt verzögert auf die Platte: auf der Uhr erst löschen, wenn es sicher liegt
    if(erg.neu.length){
      var d = erg.neu[erg.neu.length-1];
      setTimeout(function(){ uhrLaufZeigen(d); }, 1200);
      showToast(uhrLaufMeldung(d));
      var seite = parseHash()[0] || "home", ov = document.getElementById("overlayRoot");
      if(["home", "kalender", "stats", "run", "bike"].indexOf(seite) > -1 && !run && !runVor && !(ov && ov.innerHTML)){ var y = window.scrollY; render(); window.scrollTo(0, y); }
    }
    return erg;
  }).catch(function(e){ console.error("BLOC: Läufe von der Uhr", e); return null; }).then(function(x){ uhrLaeufeGerade = false; return x; });
}

/* ---------- Training vom Handy auf der Uhr ----------
   Startet auf dem Handy ein Lauf, ein Timer oder ein Satz-Training, öffnet sich BLOC auf der Uhr und zeigt dasselbe (Nachrichten unter /bloc/handy).
   Timer: die Uhr bekommt alle Schritte und zählt selbst; abgeglichen wird bei jeder Änderung und alle 10 s. Befehle zurück: t:pause, t:weiter, t:skip, t:neu, t:ende.
   Satz für Satz: BLOC, Sätze je Übung, aktuelle Übung und Restpause; auf der Uhr eingetragene Sätze kommen wie bisher (/bloc/satz). */
var uhrModusKey = "", uhrModusSig = "", uhrModusAm = 0, uhrModusNeuBis = 0, uhrStartAm = 0, uhrTimerNr = 0;
function uhrSatzOffen(){ return document.getElementById("satzRoot") && satzKontext.plan ? satzKontext.plan : null; }
function uhrModus(){
  if((typeof run !== "undefined" && run) || (typeof runVor !== "undefined" && runVor)) return { key:"lauf", sig:"" };
  var ps = playerState;
  if(ps && ps.steps[ps.idx] && ps.steps[ps.idx].phase !== "done"){
    if(!ps.uhrKey) ps.uhrKey = "timer:"+Date.now()+"-"+(++uhrTimerNr);
    return { key:ps.uhrKey, sig:ps.idx+"|"+(ps.paused ? "p"+Math.round(ps.remainingMs/500) : Math.round(ps.endAt/500)) };
  }
  var p = uhrSatzOffen();
  if(!p) return { key:"", sig:"" };
  var n = uhrSatzZahlen(p);
  return { key:"saetze:"+p.id, sig:JSON.stringify(n)+"|"+uhrSatzUe(p)+"|"+(studioPause ? studioPause.ende : 0) };
}
function uhrSatzZahlen(p){ var n = {}; satzListe(p).forEach(function(id){ var h = satzHeute(id); n[id] = h ? h.s.length : 0; }); return n; }
function uhrSatzVerfehlt(p){ var n = {}; satzListe(p).forEach(function(id){ var h = satzHeute(id), x = h ? h.s.filter(satzVerfehlt).length : 0; if(x) n[id] = x; }); return n; }   // Test 31, 5: davon nicht bestanden
function uhrSatzUe(p){ var l = document.querySelectorAll("#satzRoot .satz-punkt"), ids = satzListe(p), i = -1; Array.prototype.forEach.call(l, function(d, k){ if(d.classList.contains("an")) i = k; }); return ids[i] || ""; }
function uhrModusDaten(voll){
  var ps = playerState, p;
  if(ps && ps.uhrKey && ps.uhrKey === uhrModusKey){
    var d = { m:"timer", key:ps.uhrKey, name:ps.workout.name || t("tabTimer"), i:ps.idx, rest:Math.round(Math.max(0, ps.paused ? ps.remainingMs : ps.endAt - Date.now())), pause:ps.paused ? 1 : 0 };
    if(voll) d.s = uhrSchritteAus(ps.steps).slice(0, 700);
    return d;
  }
  if((p = uhrSatzOffen()) && uhrModusKey === "saetze:"+p.id){
    var alt = uhrBautGerade, w; uhrBautGerade = true;
    try{ w = uhrWorkout("plan:"+p.id, {}); } finally { uhrBautGerade = alt; }
    if(!w || w.art !== "saetze") return null;
    return { m:"saetze", key:uhrModusKey, w:w, n:uhrSatzZahlen(p), x:uhrSatzVerfehlt(p), ue:uhrSatzUe(p), rest:studioPause ? Math.max(0, Math.round((studioPause.ende - Date.now())/1000)) : 0 };
  }
  return null;
}
function uhrHandySenden(o){
  var pl = nativPlugin("BlocUhr");
  if(pl && o && typeof pl.laufLive === "function") pl.laufLive({ json:JSON.stringify(o), pfad:"/bloc/handy" }).catch(function(){});
}
function uhrModusSenden(voll, neu){
  if(!uhrModusKey || uhrModusKey === "lauf") return;
  var d = uhrModusDaten(voll);
  if(d && neu) d.neu = 1;
  uhrModusAm = Date.now();
  uhrHandySenden(d);
}
function uhrModusTick(){
  var m = uhrModus(), jetzt = Date.now();
  if(m.key !== uhrModusKey){
    var alt = uhrModusKey, ps = playerState, o = trainingOffenInfo();
    if(alt && alt !== "lauf") uhrHandySenden({ m:"aus", key:alt, fertig:ps && ps.uhrKey === alt && ps.steps[ps.idx].phase === "done" ? 1 : 0, offen:o && "saetze:"+o.p.id === alt ? 1 : 0 });
    uhrModusKey = m.key; uhrModusSig = m.sig;
    if(!m.key) return;
    uhrModusNeuBis = jetzt + 6000;
    if(jetzt - uhrStartAm > 8000){   // nicht, wenn die Uhr selbst gestartet hat
      var pl = nativPlugin("BlocUhr");
      if(pl && typeof pl.uhrOeffnen === "function") pl.uhrOeffnen().catch(function(){});
    }
    uhrModusSenden(true, true);
    setTimeout(function(){ uhrModusSenden(true, true); }, 2500);   // bis dahin ist die Uhr-App offen
    return;
  }
  if(!m.key || m.key === "lauf") return;
  if(m.sig !== uhrModusSig || jetzt - uhrModusAm > 10000){ var anders = m.sig !== uhrModusSig; uhrModusSig = m.sig; uhrModusSenden(m.key.indexOf("saetze:") === 0 || !anders, jetzt < uhrModusNeuBis); }
}
function uhrTimerBefehl(b){
  var ps = playerState, pb = document.getElementById("pl-playpause"), root = document.getElementById("playerRoot");
  if(!ps || !ps.steps[ps.idx] || ps.steps[ps.idx].phase === "done") return;
  if(b === "pause" && !ps.paused && pb) pb.click();
  else if(b === "weiter" && ps.paused && pb) pb.click();
  else if(b === "skip"){ tickStop(); enterStep(ps.idx + 1, { manual:true }); }
  else if(b === "neu"){ var x = root.querySelector("[data-restart]"); if(x) x.click(); }
  else if(b === "ende") exitPlayer();
  uhrModusTick();
}
/* Satz von der Uhr, während das Satz-Training auf dem Handy offen ist: Karte neu zeichnen und dieselbe Pause starten */
function uhrSatzSeite(texte){
  var p = uhrSatzOffen(), o = null;
  if(!p || document.querySelector("#satzRoot .satz-ende")) return;
  texte.forEach(function(x){ try{ var q = typeof x === "string" ? JSON.parse(x) : x; if(q.uebung && q.art !== "tipp" && q.workout === "plan:"+p.id && (!o || q.at > o.at)) o = q; }catch(e){} });
  var ue = o ? exIdNeu(o.uebung) : "", ids = satzListe(p), i = o ? ids.indexOf(ue) : -1;
  if(i < 0 && texte.some(function(x){ return String(x).indexOf('"verwerfen"') > -1; })){ studioPauseStop(); renderSatzTraining(p.id, Math.max(0, ids.indexOf(uhrSatzUe(p)))); return; }
  if(i < 0 && texte.some(function(x){ return String(x).indexOf('"tipp"') > -1; })){ renderSatzTraining(p.id, Math.max(0, ids.indexOf(uhrSatzUe(p)))); return; }   // Vorschlag auf der Uhr beantwortet
  if(i < 0) return;
  var nach = satzNach(ue, ids), rest = satzPauseSek(ue) - Math.max(0, Math.round((Date.now() - o.at)/1000));
  if(nach.pause && rest > 3) studioPauseStart(nach.pause, rest); else if(!nach.pause) studioPauseStop();
  renderSatzTraining(p.id, nach.i);
}
if(IST_NATIV){
  setInterval(function(){ try{ uhrModusTick(); }catch(e){} }, 1000);
  setInterval(function(){ if(uhrLaufStand() || uhrLaufAktiv) uhrLaufSenden(); }, 2000);
  (function(){
    var pl = nativPlugin("BlocUhr");
    if(!pl || typeof pl.addListener !== "function") return;
    pl.addListener("uhrBefehl", function(d){ uhrBefehl(d && d.befehl); });
    pl.addListener("uhrLauf", function(){ uhrLaeufeHolen(); });
    pl.addListener("uhrSatz", function(){ uhrSaetzeAbholen(); });   // neue Sätze, während die App offen ist
    var gp = nativPlugin("BlocGarmin");   // Garmin-Uhren, Machbarkeitstest: was von der Uhr kommt, steht kurz unten
    if(gp && typeof gp.addListener === "function") gp.addListener("garminNachricht", function(d){
      if(d && d.art === "nachricht") garminVonUhr(d.daten);
      else if(d && d.art === "fehler") garminFehler(d.status);
      else if(d && d.art === "status" && d.status === "CONNECTED") garminSync(null, true);   // Uhr wieder in Reichweite: Stand schicken
    });
  })();
}
