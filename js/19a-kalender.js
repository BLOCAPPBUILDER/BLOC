"use strict";
/* ============ Trainingskalender ============
   Wochen- oder Monatsansicht (Montag zuerst). Einträge: eigene Workouts (Nach Zeit), Pläne (Nach Sätzen), Workouts aus dem Katalog, Mobility & Stretch,
   Run (frei oder mit Ziel in km) und ein Zufallstraining („Überrasch mich“ erst am Tag selbst).
   Hinzufügen nur über „+ Hinzufügen“ am Tag (BLOC, Workout aus dem Katalog, TrainingsBLOC, Run – je ein Teil). Im Monat
   wählt ein Tipp den Tag, seine Einträge stehen unter dem Raster. Einträge verschiebt man über ihr Menü
   („Auf einen anderen Tag“). Daten: settings.kalender = { e:[{ id, tag:"JJJJ-MM-TT", art, ref, name, km, min, gehen, erledigt, at }] }
   - nur auf dem Gerät, wie alles andere. Art: workout | plan | lib | run | zufall; bei run steht rad:true für eine Radfahrt.
   „Woche kopieren“ legt alle Einträge der Woche auf die gleichen Wochentage der nächsten 1-12 Wochen. */
var kalAnsicht = "woche";      // "woche" | "monat"
var kalBasis = null;           // ein Tag der angezeigten Woche bzw. des Monats
var kalAuswahl = null;         // im Monat gewählter Tag (Einträge stehen unter dem Raster)
var KAL_FARBE = { workout:"var(--tp-color)", plan:"var(--gym-color, var(--bl-color))", lib:"var(--tp-color)", timer:"var(--accent)", run:"var(--run-color, #e5573f)", zufall:"var(--accent)", programm:"var(--accent)" };

/* ---------- Daten ---------- */
function kalListe(){
  var s = state.db.settings;
  if(!s.kalender || !Array.isArray(s.kalender.e)) s.kalender = { e:[] };
  s.kalender.e.forEach(function(e){ if(e && e.art === "programm" && !e.prog && e.ref) e.prog = { id:e.ref, i:0 }; });   // ältere Kopien ohne prog: wieder als Training startbar (Test 3, P1)
  return s.kalender.e;
}
function kalTagKey(d){
  var x = new Date(d);
  return x.getFullYear()+"-"+("0"+(x.getMonth()+1)).slice(-2)+"-"+("0"+x.getDate()).slice(-2);
}
function kalTagDatum(key){ var p = String(key).split("-"); return new Date(+p[0], +p[1]-1, +p[2], 12, 0, 0, 0); }   // Mittag: sicher gegen Sommerzeit
function kalMontag(d){ var x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
function kalPlus(d, n){ var x = new Date(d); x.setDate(x.getDate() + n); return x; }
function kalKW(d){   // ISO-Kalenderwoche
  var x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  var tag = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - tag);
  var j0 = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return Math.ceil(((x - j0)/86400000 + 1)/7);
}
function kalAn(tag){
  return kalListe().filter(function(e){ return e.tag === tag; }).sort(function(a, b){ return (a.at || 0) - (b.at || 0); });
}
function kalFinde(id){ var l = kalListe(); for(var i = 0; i < l.length; i++) if(l[i].id === id) return l[i]; return null; }
function kalHinzu(tag, o){
  var e = { id:uid(), tag:tag, art:o.art, ref:o.ref || "", name:o.name || "", km:+o.km || 0, at:Date.now() };   // erledigt fehlt: das ergibt sich aus den Trainings des Tages
  if(o.rad) e.rad = true;   // Run-Eintrag mit dem Rad statt zu Fuß
  if(o.gehen) e.gehen = true;   // Run-Eintrag „Zügiges Gehen“ (Test 17, E)
  if(+o.min > 0) e.min = +o.min;   // Zeitziel in Minuten
  if(o.rad && radRiv(o.riv)) e.riv = radRiv(o.riv);   // Rad mit Intervallen (js/16d-rad.js)
  kalListe().push(e); save();
  return e;
}
/* Erledigt ergibt sich von allein: ist an dem Tag ein Training dieser Art gelaufen (Run, sonst Workout/Plan/Timer), gilt der Eintrag
   als abgehakt - der Reihe nach, je Training einer. e.erledigt === true bzw. false ist die eigene Entscheidung (abhaken bzw. zurücknehmen). */
/* Aktivität eines Tages: aus dem Verlauf (Kurzgedächtnis, wenige Wochen) und aus den gespeicherten Trainings (settings.einheiten) und Läufen, die dauerhaft bleiben -
   so verlieren ältere Termine ihr Häkchen nicht. ein: die gespeicherten Trainings des Tages. */
function kalAktivitaet(tag){
  var h = (state.db.history || []).filter(function(x){ return x && kalTagKey(x.at) === tag; }), timer = timerAlle().filter(function(x){ return kalTagKey(x.at) === tag; });
  var ein = typeof einheitenListe === "function" ? einheitenListe().filter(function(x){ return x && x.tag === tag && (x.ex || []).length; }) : [];
  var tagL = (state.db.settings.runs || []).filter(function(x){ return x && kalTagKey(x.at) === tag; }), rad = tagL.filter(runIstRad).length;   // Fahrten stehen im Verlauf als Run und zählen nur für Bike-Termine
  /* Test 23, H: Läufe, die einen Lauf-Termin an einem anderen Tag der Woche abgehakt haben (x.termin), zählen an ihrem Tag nicht mehr */
  var weg = tagL.filter(function(x){ var e = x.termin ? kalFinde(x.termin) : null; return e && e.tag !== tag; }), wegRad = weg.filter(runIstRad).length;
  return {
    run:Math.max(0, Math.max(h.filter(function(x){ return bereichVonEintrag(x) === "run"; }).length - rad, tagL.length - rad) - (weg.length - wegRad)), rad:rad - wegRad,
    laeufe:tagL.filter(function(x){ return weg.indexOf(x) < 0; }).sort(function(a, b){ return a.at - b.at; }),
    // Satz-Trainings (Verlaufseintrag mit studio) zählen erst als erledigt, wenn sie gespeichert sind (Test 5, R1, Entscheidung: beim Speichern)
    // Timer mit bekannter Quelle (Test 19, B) werden einzeln zugeordnet, ältere ohne Quelle haken wie bisher der Reihe nach ab
    train:Math.max(besuche(timer.filter(function(x){ return !x.q; })).length, ein.length),
    timer:timer.filter(function(x){ return x.q; }), ein:ein
  };
}
/* Test 19, B und C: welche Timer-Quellen zu einem Termin passen (Katalog, eigenes Workout, Timer, BLOC im Timer-Modus, Eintrag eines Trainingsplans) */
/* Test 20, C: Hauptteile des Trainingsplans hinter einem Termin (leer: kein Trainingsplan oder nur Aufwärmen/Dehnen) */
function kalHaupt(e){ var pg = e && e.art === "programm" ? programmFinde(e.ref) : null; return pg ? progHaupt(pg) : []; }
/* Der offene Teil eines Termins mit mehreren Teilen: { pg, i, n } – die Teile davor sind heute schon gemacht („Teil 2 von 2“) */
function kalTeil(e){
  var pg = e && e.art === "programm" && e.prog && e.prog.i >= 0 ? programmFinde(e.ref) : null;
  if(!pg || pg.items.length < 2) return null;
  var a = kalAktivitaet(kalTagKey(Date.now())), i = e.prog.i;
  function gemacht(ref){
    var la = progLaufArt(ref);
    if(la) return a[la] > 0;
    return a.timer.some(function(x){ return kalTimerGenug(x) && progRefPasst(ref, x.q); }) || a.ein.some(function(x){ return x.plan && progRefPasst(ref, "plan:"+x.plan); });
  }
  var h = kalHaupt(e);
  while(i < pg.items.length - 1 && h.indexOf(pg.items[i]) < 0 && gemacht(pg.items[i])) i++;
  return { pg:pg, i:i, n:pg.items.length };
}
function kalTimerRefs(e){
  var r = [], pg = e.prog ? programmFinde(e.prog.id) : e.art === "programm" ? programmFinde(e.ref) : null, h = kalHaupt(e);
  if(h.length && !(e.prog && h.indexOf(pg.items[e.prog.i]) > -1)) return h;   // der Termin zeigt auf das Aufwärmen: es zählen die Hauptteile
  if(pg) r = e.prog && pg.items[e.prog.i] != null ? [pg.items[e.prog.i]] : pg.items.slice();
  if(e.art === "lib") r.push("lib:"+e.ref);
  else if(e.art === "timer") r.push("tw:"+e.ref);
  else if(e.art === "plan") r.push("plan:"+e.ref);
  else if(e.art === "workout"){ r.push("my:"+e.ref); var mw = findMy(e.ref); if(mw && mw.fromPlan) r.push("plan:"+mw.fromPlan); }
  return r;
}
function kalTimerPasst(e, x){
  if(!e || !x || !x.q || e.art === "sport" || e.art === "run") return false;
  if(e.art === "zufall") return true;
  return kalTimerRefs(e).some(function(r){ return progRefPasst(r, x.q); });
}
function kalTimerGenug(x){ return x.p == null || x.p >= TIMER_AB; }
/* Abgleich eines Tages: Termine mit Plan bekommen zuerst „ihr“ gespeichertes Training (gleicher BLOC), die übrigen Trainings haken der Reihe nach ab.
   frei: gespeicherte Trainings, zu denen kein Termin passt (Training ohne Plan) - die zeigt der Kalender als eigene Zeile. */
/* Test 22, D (Kevin 2026-12-09): ein BLOC aus einem laufenden Plan, an einem Tag ohne seinen Termin trainiert, hakt einen Termin dieses BLOC im Plan ab:
   den ältesten offenen vergangenen (nachgeholt), sonst den nächsten künftigen (vorgezogen). Nur innerhalb der Laufzeit des Plans (erster bis letzter Termin).
   Das Training merkt sich den Termin (x.termin, x.terminArt "nach" | "vor"); geprüft wird jedes Training einmal (x.ptg). */
var kalPlanNachLaeuft = false;
function kalPlanGruppe(e){ var p = e && e.prog && typeof programmFinde === "function" ? programmFinde(e.prog.id) : null; return p ? (p.gen && p.gruppe ? "g:"+p.gruppe : "p:"+p.id) : ""; }
/* Test 23, D (Kevin): ein Training hakt höchstens einen Termin ab; ein zweites Training desselben BLOC am selben Tag ist ein Zusatztraining („Ohne Termin“);
   nachgeholt wird der jüngste verpasste Termin der laufenden Woche, sonst der Vorwoche (Test 24, A), vorgezogen nur bis Sonntag der laufenden Woche. */
function kalSonntag(tag){ return kalTagKey(kalPlus(kalMontag(kalTagDatum(tag)), 6)); }
function kalPlanTermin(x){
  var l = kalListe();
  if(einheitenListe().some(function(y){ return y && y !== x && y.tag === x.tag && (y.plan || "") === x.plan && (y.ex || []).length && (y.at || 0) < (x.at || 0); })) return null;   // Zusatztraining
  if(l.some(function(e){ return e.tag === x.tag && (e.art === "plan" || e.art === "programm") && kalTerminPasst(e, x.plan); })) return null;   // am eigenen Tag steht ein passender Termin: wie bisher
  var spanne = {};
  l.forEach(function(e){
    if(!e.prog || e.art === "sport") return;
    var g = kalPlanGruppe(e); if(!g) return;
    var sp = spanne[g] || (spanne[g] = [e.tag, e.tag]); if(e.tag < sp[0]) sp[0] = e.tag; if(e.tag > sp[1]) sp[1] = e.tag;
  });
  var kand = l.filter(function(e){
    var sp = spanne[kalPlanGruppe(e)];
    return e.prog && e.art === "programm" && typeof e.erledigt !== "boolean" && sp && x.tag >= sp[0] && x.tag <= sp[1] && kalTerminPasst(e, x.plan);
  }).sort(function(a, b){ return a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0; });
  function frei(e){ return !kalStatus(e.tag)[e.id]; }
  /* Test 24, A (Kevin): nachgeholt wird der jüngste offene Termin dieses BLOC – erst in der laufenden Woche, dann in der Vorwoche; ältere bleiben „Verpasst“ */
  var so = kalSonntag(x.tag), vorMo = kalTagKey(kalPlus(kalMontag(kalTagDatum(x.tag)), -7));
  return kand.filter(function(e){ return e.tag < x.tag && e.tag >= vorMo && frei(e); }).reverse()[0] || kand.filter(function(e){ return e.tag > x.tag && e.tag <= so && frei(e); })[0] || null;
}
/* Test 23, H (Kevin): ein Lauf (eine Radfahrt) ohne Termin am eigenen Tag hakt den offenen Lauf-Termin (Rad-Termin) derselben Woche ab:
   erst einen verpassten (nachgeholt), sonst den nächsten (vorgezogen). Jeder Lauf höchstens einen Termin; geprüft wird jeder Lauf einmal (x.ptg). */
var kalLaufNachLaeuft = false;
function kalLaufNachholen(){
  var runs = state.db.settings.runs || [];
  if(kalLaufNachLaeuft || !runs.some(function(x){ return x && !x.ptg; })) return;
  kalLaufNachLaeuft = true;
  try{
    runs.filter(function(x){ return x && !x.ptg; }).sort(function(a, b){ return a.at - b.at; }).forEach(function(x){
      x.ptg = 1;
      if(x.termin) return;
      var tag = kalTagKey(x.at), rad = runIstRad(x), art = function(e){ return e.art === "run" && !!e.rad === rad; };
      var amTag = kalAn(tag).filter(art).length, frueher = runs.filter(function(y){ return y && y !== x && kalTagKey(y.at) === tag && runIstRad(y) === rad && y.at < x.at && !y.termin; }).length;
      if(frueher < amTag) return;   // am eigenen Tag ist ein Lauf-Termin frei: der zählt wie bisher
      var mo = kalTagKey(kalMontag(kalTagDatum(tag))), so = kalSonntag(tag);
      var kand = kalListe().filter(function(e){ return art(e) && e.tag !== tag && e.tag >= mo && e.tag <= so && typeof e.erledigt !== "boolean" && !kalStatus(e.tag)[e.id]; })
        .sort(function(a, b){ return a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0; });
      var e = kand.filter(function(q){ return q.tag < tag; })[0] || kand.filter(function(q){ return q.tag > tag; })[0];
      if(e){ x.termin = e.id; x.terminArt = e.tag < tag ? "nach" : "vor"; }
    });
  } finally { kalLaufNachLaeuft = false; }
  save();
}
function kalLaufText(x){   // „5,00 km · Locker“
  var typ = x.typ && x.typ !== "frei" ? t((runIstRad(x) ? "rad_" : "rt_")+x.typ) : "";
  return runKm(x.dist || 0)+" km"+(typ ? " · "+typ : "");
}
function kalLaufName(x){ return x.name || t("runHeuteN_"+(runIstRad(x) ? "rad" : x.art === "gehen" ? "gehen" : "lauf")); }
function kalPlanNachholen(){
  if(kalPlanNachLaeuft || typeof einheitenListe !== "function") return;
  var offen = einheitenListe().filter(function(x){ return x && x.plan && !x.termin && !x.terminOffen && !x.ptg && (x.ex || []).length; });
  if(!offen.length) return;
  kalPlanNachLaeuft = true;
  try{
    offen.sort(function(a, b){ return (a.at || 0) - (b.at || 0); }).forEach(function(x){
      x.ptg = 1;
      var e = kalPlanTermin(x);
      if(e){ x.termin = e.id; x.terminArt = e.tag < x.tag ? "nach" : "vor"; }
    });
  } finally { kalPlanNachLaeuft = false; }
  save();
}
/* Trainings dieses Tages, die einen Termin an einem anderen Tag abgehakt haben (nachgeholt oder vorgezogen): der Kalender zeigt sie am echten Tag */
function kalWoandersHTML(tag){
  if(typeof einheitenListe !== "function") return "";
  var laeufe = (state.db.settings.runs || []).filter(function(x){ var e = x && x.termin && kalTagKey(x.at) === tag ? kalFinde(x.termin) : null; return e && e.tag !== tag; }).map(function(x){
    var e = kalFinde(x.termin);
    return '<div class="kal-frei kal-frei-lauf" style="--kc:var(--run-color, #e5573f)"><i class="ke-balken"></i><span class="ke-text"><b>'+esc(kalLaufName(x))+'</b><small>'+
      esc(t(e.tag > tag ? "kalFuerVor" : "kalFuerNach", { d:kalTagKurz(e.tag) })+" · "+kalLaufText(x))+'</small></span></div>';
  }).join("");
  return laeufe+einheitenListe().filter(function(x){ var e = x && x.tag === tag && x.termin ? kalFinde(x.termin) : null; return e && e.tag !== tag && (x.ex || []).length; }).map(function(x){
    var e = kalFinde(x.termin);
    return '<div class="kal-frei" role="button" tabindex="0" data-kaltr="'+esc(x.id)+'" style="--kc:var(--text-dim)"><i class="ke-balken"></i><span class="ke-text"><b>'+esc(x.name || t("trFrei"))+'</b><small>'+
      esc(t(e.tag > tag ? "kalFuerVor" : "kalFuerNach", { d:kalTagKurz(e.tag) })+" · "+satzName(x.saetze || 0))+'</small></span></div>';
  }).join("");
}
function kalTagKurz(tag){ return kalTagDatum(tag).toLocaleDateString(currentLang() === "en" ? "en-GB" : "de-DE", { weekday:"short", day:"numeric", month:"numeric" }); }
/* Termin, den ein Training von einem anderen Tag abgehakt hat: „Vorgezogen am …“ bzw. „Nachgeholt am …“ */
function kalWoherText(e){
  if(typeof einheitenListe !== "function") return "";
  if(e.art === "run"){
    var r = (state.db.settings.runs || []).filter(function(q){ return q && q.termin === e.id && kalTagKey(q.at) !== e.tag; })[0];
    if(!r) return "";
    var rt = kalTagKey(r.at), was = t(rt < e.tag ? "kalVorgezogen" : "kalNachgeholt", { d:kalTagKurz(rt) });
    var pre = runIstRad(r) ? "rad_" : "rt_", typL = r.typ && r.typ !== "frei" ? t(pre+r.typ) : "";
    var tTyp = (runIstRad(r) ? RAD_TYPEN : RUN_TYPEN).filter(function(ty){ var lab = t(pre+ty); return ty !== "frei" && lab && (e.name || "").toLowerCase().indexOf(lab.toLowerCase()) > -1; })[0];
    if(typL) was += " · "+(tTyp && tTyp !== r.typ ? t("kalStatt", { a:typL, b:t(pre+tTyp) }) : typL);   // Laufart zählt nicht, wird aber gezeigt („Locker statt Intervalle“)
    return was;
  }
  var x = einheitenListe().filter(function(q){ return q && q.termin === e.id && q.tag !== e.tag && (q.ex || []).length; })[0];
  return x ? t(x.tag < e.tag ? "kalVorgezogen" : "kalNachgeholt", { d:kalTagKurz(x.tag) }) : "";
}
function kalAbgleich(tag){
  kalPlanNachholen(); kalLaufNachholen();
  var a = kalAktivitaet(tag), tr = a.train, rn = a.run, rd = a.rad, res = {}, offen = a.ein.slice(), liste = kalAn(tag);
  function planIds(e){
    if(e.art === "plan") return [e.ref];
    var pg = e.art === "programm" && typeof programmFinde === "function" ? programmFinde(e.ref) : null;
    var h = kalHaupt(e);
    return pg ? (h.length ? h : pg.items).filter(function(it){ return /^plan:/.test(it); }).map(function(it){ return it.slice(5); }) : [];
  }
  var passt = {}, alle = typeof einheitenListe === "function" ? einheitenListe() : [];
  // 1) Training mit gemerktem Termin (auch an anderem Tag nachgeholt): genau dieser Termin ist erledigt
  liste.forEach(function(e){
    if(e.art === "sport" || e.art === "run") return;
    var x = null;
    alle.forEach(function(z){ if(z && z.termin === e.id && (z.ex || []).length) x = z; });
    if(!x) return;
    passt[e.id] = true;
    var i = offen.indexOf(x); if(i > -1){ offen.splice(i, 1); tr--; }
  });
  // 1b) Timer-Workouts (Test 19, B): erst der gemerkte Termin (auch an einem anderen Tag nachgeholt), dann dieselbe Quelle, zuletzt „Zufall“; jedes hakt höchstens einen Termin ab
  var gemerkt = {}, frei1 = a.timer.filter(function(x){ return kalTimerGenug(x) && !(x.tm && kalFinde(x.tm)); });
  timerAlle().forEach(function(x){ if(x.tm && kalTimerGenug(x)) gemerkt[x.tm] = 1; });
  liste.forEach(function(e){ if(gemerkt[e.id] && e.art !== "sport" && e.art !== "run") passt[e.id] = true; });
  [false, true].forEach(function(zufall){
    liste.forEach(function(e){
      if(passt[e.id] || (e.art === "zufall") !== zufall) return;
      for(var i = 0; i < frei1.length; i++) if(kalTimerPasst(e, frei1[i])){ passt[e.id] = true; frei1.splice(i, 1); break; }
    });
  });
  // 2) Training eines anderen Termins (gemerkt) gehört nicht zu diesem Tag
  offen = offen.filter(function(x){ if(x.termin && kalFinde(x.termin)){ tr--; return false; } return true; });
  liste.forEach(function(e){
    if(e.art === "sport" || e.art === "run" || passt[e.id]) return;
    var ids = planIds(e);
    for(var i = 0; i < offen.length; i++) if(!offen[i].terminOffen && offen[i].plan && ids.indexOf(offen[i].plan) > -1){ passt[e.id] = true; offen.splice(i, 1); tr--; break; }
  });
  // 3) Trainings mit BLOC-Bezug haken keinen Termin ohne Bezug ab (Test 15, A)
  offen.forEach(function(x){ if(x.plan) tr--; });
  // Läufe haken zuerst Run-Termine ab, übrige einen Trainingsplan mit Lauf (Test 20, C)
  var lGemerkt = {}, verbr = { run:0, rad:0 };   // Test 23, H: Lauf-Termine, die ein Lauf von einem anderen Tag abgehakt hat; verbrauchte Läufe dieses Tages
  (state.db.settings.runs || []).forEach(function(x){ if(x && x.termin && kalTagKey(x.at) !== tag) lGemerkt[x.termin] = 1; });
  var rnFrei = rn - liste.filter(function(e){ return e.art === "run" && !e.rad && !lGemerkt[e.id]; }).length, rdFrei = rd - liste.filter(function(e){ return e.art === "run" && e.rad && !lGemerkt[e.id]; }).length;
  function lauf(e){ var h = kalHaupt(e).map(progLaufArt); if(h.indexOf("run") > -1 && rnFrei > 0){ rnFrei--; verbr.run++; return true; } if(h.indexOf("rad") > -1 && rdFrei > 0){ rdFrei--; verbr.rad++; return true; } return false; }
  function mitLauf(e){ var h = kalHaupt(e).map(progLaufArt); return h.indexOf("run") > -1 || h.indexOf("rad") > -1; }
  liste.forEach(function(e){
    var auto = false;
    if(e.art === "sport"){ res[e.id] = e.erledigt === true; return; }   // fester Termin: nur von Hand abgehakt
    if(e.art === "run"){ if(lGemerkt[e.id]) auto = true; else if(e.rad){ if(rd > 0){ rd--; verbr.rad++; auto = true; } } else if(rn > 0){ rn--; verbr.run++; auto = true; } }
    else if(passt[e.id] || lauf(e)) auto = true;
    else if(tr > 0 && planIds(e).length === 0 && !mitLauf(e)){ tr--; auto = true; var j = -1; offen.forEach(function(x, k){ if(j < 0 && !x.plan) j = k; }); if(j > -1) offen.splice(j, 1); }   // Test 6 P13: Termine mit Plan haken nur ihr eigenes Training ab, andere Einheiten erscheinen „Ohne Termin“
    res[e.id] = e.erledigt === true ? true : e.erledigt === false ? false : auto;
  });
  /* Läufe und Fahrten, die hier keinen Termin abgehakt haben: stehen „Ohne Termin“ an ihrem Tag (wie Kraft) */
  var lf = a.laeufe.filter(function(x){ return !runIstRad(x); }).slice(verbr.run).concat(a.laeufe.filter(runIstRad).slice(verbr.rad));
  return { status:res, frei:offen, laeufe:lf };
}
function kalStatus(tag){ return kalAbgleich(tag).status; }   // { Eintrags-ID: erledigt? }
function kalFreiHTML(tag){   // Trainings ohne Termin: kleine Zeile mit Häkchen
  var ab = kalAbgleich(tag);
  return ab.laeufe.map(function(x){
    return '<div class="kal-frei kal-frei-lauf" style="--kc:var(--run-color, #e5573f)"><i class="ke-balken"></i><span class="ke-text"><b>'+esc(kalLaufName(x))+'</b><small>'+
      esc(t("kalOhnePlan")+" · "+kalLaufText(x))+'</small></span></div>';
  }).join("")+ab.frei.map(function(x){
    return '<div class="kal-frei" role="button" tabindex="0" data-kaltr="'+esc(x.id)+'" style="--kc:var(--text-dim)"><i class="ke-balken"></i><span class="ke-text"><b>'+esc(x.name || t("trFrei"))+'</b><small>'+
      esc(t("kalOhnePlan")+" · "+satzName(x.saetze || 0))+'</small></span></div>';
  }).join("")+kalWoandersHTML(tag);
}
function kalErledigt(e){ return !!kalStatus(e.tag)[e.id]; }
function kalVerschiebe(id, tag){
  var e = kalFinde(id);
  if(!e || e.tag === tag) return false;
  e.tag = tag; e.at = Date.now(); save();
  return true;
}
function kalEntferne(id){
  var s = state.db.settings;
  s.kalender = { e:kalListe().filter(function(e){ return e.id !== id; }) }; save();
}
/* Anzahl der Einträge und Run-Kilometer einer Reihe von Tagen (für die Kopfzeile) */
function kalSumme(tage){
  var n = 0, km = 0, ok = 0, frei = 0;
  tage.forEach(function(tag){ var ab = kalAbgleich(tag), st = ab.status; frei += ab.frei.length + ab.laeufe.length; kalAn(tag).forEach(function(e){ n++; if(st[e.id]) ok++; if(e.art === "run") km += e.km || 0; }); });
  return { n:n, km:km, ok:ok, frei:frei };
}
/* Test 15, E: verpasst = Termin vor heute, nicht erledigt (und nicht von Hand als erledigt gesetzt) */
function kalVerpasst(e){ return e.tag < kalTagKey(Date.now()) && !kalErledigt(e) && !kalUnklar(e); }
/* Test 19, A: Timer-Termine aus der Zeit, in der der Verlauf nach einem Monat wegfiel: ob sie erledigt waren, weiß BLOC nicht mehr – weder „Verpasst“ noch erledigt */
function kalUnklar(e){
  var ab = +state.db.settings.histAltAb || 0;
  if(!ab || e.tag >= kalTagKey(ab) || typeof e.erledigt === "boolean") return false;
  if(["workout", "lib", "timer", "zufall"].indexOf(e.art) > -1) return !kalErledigt(e);
  return kalTimerRefs(e).some(function(r){ var p = /^plan:/.test(r) ? stPlanFind(r.slice(5)) : null; return p ? planStartArt(p) === "timer" : /^(lib|my|tw):/.test(r); }) && !kalErledigt(e);
}
function kalUnklarN(tage){ var n = 0; tage.forEach(function(tag){ kalAn(tag).forEach(function(e){ if(kalUnklar(e)) n++; }); }); return n; }
/* Abgebrochenes Timer-Workout unter der Hälfte: einmal fragen, ob der Termin trotzdem erledigt ist (wie uhrTerminFragen) */
function kalTimerFragen(){
  var root = document.getElementById("overlayRoot"), seite = parseHash()[0] || "home", offen = null, l = (state.db.history || []).filter(function(x){ return x && x.f; }), geaendert = false;
  if(!l.length || playerState || !root || root.innerHTML || ["home", "kalender", "stats", "training", "koerper"].indexOf(seite) < 0) return false;
  l.slice().reverse().forEach(function(x){
    if(offen) return;
    var tag = kalTagKey(x.at), st = kalStatus(tag), e = x.tm ? kalFinde(x.tm) : kalAn(tag).filter(function(k){ return !st[k.id] && k.art !== "zufall" && kalTimerPasst(k, x); })[0];
    if(e && e.tag !== tag) st = kalStatus(e.tag);
    if(e && !st[e.id] && typeof e.erledigt !== "boolean") offen = { x:x, e:e }; else { delete x.f; geaendert = true; }
  });
  if(!offen){ if(geaendert) save(); return false; }
  var o = kalAufloesen(offen.e), titel = t("kalTeilTitel");
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet" role="dialog" aria-label="'+esc(titel)+'"><h3>'+esc(titel)+'</h3><p>'+esc(t("kalTeilText", { b:o.name, p:offen.x.p || 0, d:kalTagText(offen.e.tag) }))+'</p>'+
    '<div class="btn-row"><button class="btn btn-secondary" data-kalteiloffen>'+esc(t("uhrUnvollNein"))+'</button><button class="btn btn-primary" data-kalteilok>'+esc(t("uhrUnvollJa"))+'</button></div></div></div>';
  function zu(ja){ root.innerHTML = ""; delete offen.x.f; if(ja){ offen.x.p = 100; offen.x.tm = offen.e.id; } save(); render(); }
  root.querySelector("[data-kalteilok]").addEventListener("click", function(){ zu(true); });
  root.querySelector("[data-kalteiloffen]").addEventListener("click", function(){ zu(false); });
  return true;
}
function kalVerpasstN(tage){ var n = 0; tage.forEach(function(tag){ kalAn(tag).forEach(function(e){ if(kalVerpasst(e)) n++; }); }); return n; }
/* Test 17, E: ist der Run-Termin ein Gang, und mit welchem Zeitziel (Minuten)? Ältere Termine aus dem Plan-Assistenten kennen es nur über ihren Plan (p.gehen) */
function kalGehMin(e){
  if(!e || e.art !== "run" || e.rad) return 0;
  if(e.gehen && e.min > 0) return e.min;
  var p = e.prog && e.prog.i >= 0 && typeof programmFinde === "function" ? programmFinde(e.prog.id) : null;
  return p && +p.gehen > 0 ? +p.gehen : 0;
}
function kalIstGehen(e){ return !!(e && e.gehen) || kalGehMin(e) > 0; }
/* Name, Zeile darunter und Farbe eines Eintrags; ok:false, wenn das Ziel gelöscht wurde */
/* Farbe eines Eintrags nach dem Ort seiner Übungen, wie im Katalog: Fitnessstudio rot, Freiluft blau; Mobility & Stretch grün (nur Dehnübungen) */
function kalOrtFarbe(exs){
  if(exs.length && exs.every(function(ex){ return ex.main === "stretch"; })) return "var(--ws-color)";
  return exs.length && katWoOrt(exs) === "studio" ? "var(--gym-color)" : "var(--tp-color)";
}
function kalAufloesen(e){
  var o = { name:e.name || "", sub:"", ok:true, farbe:KAL_FARBE[e.art] || "var(--accent)" };
  function exAnz(exs, dauer){ return t("exCount", { n:exs.length })+(dauer ? " · "+fmtDauerKurz(dauer) : ""); }
  if(e.art === "workout"){
    var mw = findMy(e.ref);
    if(!mw) o.ok = false;
    else {
      var exs = mw.items.map(function(it){ return findExercise(it.ex); }).filter(Boolean);
      o.name = mw.name; o.sub = exAnz(exs, workoutDuration(myRun(mw)));
      o.farbe = mw.ws ? "var(--ws-color)" : kalOrtFarbe(exs);
    }
  } else if(e.art === "plan"){
    var p = stPlanFind(e.ref);
    if(!p){ o.ok = false; if(e.name) o.name = e.name; } else { o.name = nameOder(p.name, "blocOhneNamen"); o.sub = (e.leicht && typeof pt === "function" ? pt("leichtwoche")+" · " : "")+planAnzahl(stPlanIds(p).length); o.farbe = kalOrtFarbe(stPlanIds(p).map(findExercise).filter(Boolean)); }
  } else if(e.art === "lib"){
    var lw = findLibWorkout(e.ref);
    if(!lw) o.ok = false;
    else {
      var le = lw.exercises.map(findExercise).filter(Boolean);
      o.name = tplText(lw.name); o.sub = exAnz(le, workoutDuration(libWorkoutRun(lw)));
      o.farbe = libIstWarmDehn(lw) ? "var(--ws-color)" : kalOrtFarbe(le);
    }
  } else if(e.art === "timer"){   // Timer-Workout aus Tools › Timer
    var tw = findWorkout(e.ref);
    if(!tw) o.ok = false; else { o.name = tw.name || t("untitled"); o.sub = t("timerEintrag")+" · "+fmtDuration(workoutDuration(tw)); }
  } else if(e.art === "programm"){   // ganzer Trainingsplan aus der Arena
    var pg = programmFinde(e.ref);
    if(!pg) o.ok = false; else { o.name = nameOder(pg.name); o.sub = (e.leicht && typeof pt === "function" ? pt("leichtwoche")+" · " : "")+(pg.items.length === 1 ? t("progMeta1") : t("progMeta", { n:pg.items.length })); }
  } else if(e.art === "sport"){   // anderer Sport aus dem Plan-Assistenten: fester Termin, nichts zu starten
    o.name = e.name || pt("sportName"); o.sub = pt("sportSub"); o.farbe = "var(--text-dim)";
  } else if(e.art === "run"){
    if(e.ls){   // Lauf- oder Fahrtart mit ihren Werten (Trainingsplan)
      var lx = laufSetupFinde(e.ls);
      if(!lx){ o.ok = false; o.name = t("kalFehlt"); return o; }
      o.name = laufSetupName(lx); o.sub = t(lx.rad ? "bikeTitle" : "runTitle")+" · "+laufSetupText(lx);
      return o;
    }
    o.name = e.name || t(e.rad ? "kalRadName" : "kalRunName");
    var gm = kalGehMin(e) || e.min || 0;
    if(!e.name && kalIstGehen(e)) o.name = typeof pt === "function" && gm ? pt("gehen", { m:gm }) : t("runArtGehen");
    o.sub = (e.km > 0 ? runKm(e.km*1000)+" km" : gm > 0 ? gm+" min" : t("kalRunFrei"))+(e.rad ? " · "+t("runArtRad")+(radRiv(e.riv) ? " · "+radIvName(radRiv(e.riv)) : "") : kalIstGehen(e) ? " · "+t("runArtGehen") : "");
  } else {   // zufall
    o.name = t("kalZufall"); o.sub = t("kalZufallSub");
  }
  if(!o.name) o.name = t("kalFehlt");
  return o;
}
/* Welcher Termin gerade gestartet wurde: das gespeicherte Training merkt ihn sich (x.termin), so hakt später genau dieser Termin ab - auch ein nachgeholter an einem anderen Tag */
var kalTerminAktiv = null;
function kalSatzZahl(){ var a = studioAlle(), n = 0; Object.keys(a).forEach(function(id){ (a[id].log || []).forEach(function(l){ n += (l.s || []).length; }); }); return n; }
/* Test 16, A: nur ein Training mit dem BLOC des Termins übernimmt ihn; Termine ohne festen BLOC (Workout, Zufall) gelten für das gestartete Training */
function kalTerminPasst(e, planId){
  if(!e || e.art === "sport" || e.art === "run") return false;
  if(e.art === "plan") return e.ref === planId;
  var pg = e.art === "programm" ? programmFinde(e.ref) : e.prog ? programmFinde(e.prog.id) : null;
  var h = kalHaupt(e);
  if(pg) return !!planId && (h.length ? h : pg.items).some(function(it){ return progRefPasst(it, "plan:"+planId); });
  return true;
}
/* Test 16, A: zurück auf einer Hauptseite, ohne einen Satz eingetragen: der Termin bleibt offen */
function kalTerminVerlassen(){ if(kalTerminAktiv && kalSatzZahl() <= (kalTerminAktiv.n || 0)) kalTerminAktiv = null; }
function kalStarten(e){
  if(e && e.art !== "sport") kalTerminAktiv = { id:e.id, at:Date.now(), n:kalSatzZahl() };
  if(e.prog && typeof programmFinde === "function"){   // Termin eines Trainingsplans: gleich los, das Training weiß, dass es dazugehört
    var pp = programmFinde(e.prog.id);
    if(pp && pp.items[e.prog.i] && e.art === "run"){ progKontext = { pid:pp.id, i:e.prog.i }; var pr0 = document.getElementById("playerRoot"); if(!playerState && pr0 && pr0.innerHTML) pr0.innerHTML = ""; }   // Lauftermin: Name, Kilometer und Zeitziel stehen im Termin, nicht im Plan (Test 17, E)
    else if(pp && pp.items[e.prog.i]){   // mit dem ersten offenen Teil (Test 20, C): nach dem Aufwärmen geht es mit dem Hauptteil weiter
      var te = kalTeil(e), ti = te && te.pg === pp ? te.i : e.prog.i;
      progKontext = { pid:pp.id, i:ti }; return progDirektStarten(progEintrag(pp.items[ti]));
    }
  }
  if(e.art === "programm"){ var pgm = programmFinde(e.ref); if(pgm && pgm.items.length) programmOeffnen(pgm, (pgm.pos || 0) % pgm.items.length); }   // Trainingsplan: die Einträge laufen der Reihe nach (Weiter mit …)
  else if(e.art === "workout"){ coverDraft = null; go("#cover/my/"+e.ref); }
  else if(e.art === "lib"){ coverDraft = null; go("#cover/lib/"+e.ref); }
  else if(e.art === "timer"){ if(findWorkout(e.ref)) go("#play/"+e.ref); }
  else if(e.art === "plan"){   // Test 12, A: der BLOC selbst startet (ohne Deckblatt und ohne Kopie)
    var pl = stPlanFind(e.ref);
    if(!planStartenOderHinweis(pl)) go("#studioplan/"+e.ref);
  }
  else if(e.art === "sport"){ /* fester Termin: nichts zu starten */ }
  else if(e.art === "run" && e.ls) laufSetupOeffnen(e.ls);
  else if(e.art === "run"){
    if(!e.id && !e.rad && progKontext){   // aus dem Trainingsplan gestartet (ohne Termin): Gang-Tag oder Lauf-Tag?
      var pr = programmFinde(progKontext.pid);
      if(pr && pr.items[progKontext.i] === "run" && +pr.gehen > 0) e = { art:"run", gehen:true, min:+pr.gehen, name:pt("gehen", { m:pr.gehen }) };
    }
    if(!e.id && e.rad && progKontext){ var prR = programmFinde(progKontext.pid); if(prR && +prR.radMin > 0) e = { art:"run", rad:true, min:+prR.radMin, name:pt("rad") }; }
    state.db.settings.runArt = e.rad ? "rad" : "lauf"; save();
    runGeplant = kalRunZiel(e);
    go(e.rad ? "#bike" : "#run");
  }
  else openSurprise();
}

/* Lauf oder Fahrt hinter einem Termin: der Termin selbst oder der nächste offene Teil seines Trainingsplans, der ein Lauf ist ({ art:"run", rad, ls?, pg, i }); sonst null */
function kalLaufTeil(e){
  if(!e) return null;
  if(e.art === "run") return e;
  var pg = e.art === "programm" ? programmFinde(e.ref) : null, te = pg ? kalTeil(e) : null, i = te ? te.i : e.prog && e.prog.i >= 0 ? e.prog.i : 0;
  if(!pg) return null;
  for(; i < pg.items.length; i++) if(progLaufArt(pg.items[i])) return Object.assign(progEintrag(pg.items[i]), { pg:pg.id, i:i, gehenMin:pg.items[i] === "run" ? +pg.gehen || 0 : 0, radMin:pg.items[i] === "rad" ? +pg.radMin || 0 : 0 });
  return null;
}
/* Ziel eines Run- oder Bike-Termins für den Start (runGeplant) */
function kalRunZiel(e){
  var geh = kalIstGehen(e);
  return { name:e.name || (geh ? kalAufloesen(e).name : t(e.rad ? "kalRadName" : "kalRunName")), km:e.km || 0, min:kalGehMin(e) || +e.min || 0, gehen:geh, rad:!!e.rad, riv:e.rad ? radRiv(e.riv) : null, t:Date.now() };
}

/* ---------- Ansicht ---------- */
function kalNeu(){ var y = window.scrollY; renderKalender(); window.scrollTo(0, y); }
function kalEintragHTML(e){
  var o = kalAufloesen(e);
  var vp = kalVerpasst(e), wo = kalErledigt(e) ? kalWoherText(e) : "";
  return '<div class="kal-eintrag'+(kalErledigt(e) ? ' erledigt' : '')+(vp ? ' verpasst' : '')+(o.ok ? '' : ' fehlt')+'" data-kaleid="'+esc(e.id)+'" data-kalname="'+esc(o.name)+'" style="--kc:'+o.farbe+'" role="button" tabindex="0">'+
    '<i class="ke-balken"></i><span class="ke-text"><b>'+esc(o.name)+'</b><small>'+esc((vp ? t("kalVerpasst")+" · " : "")+(wo ? wo+" · " : "")+(o.ok ? o.sub : t("kalFehlt")))+'</small></span>'+
    '</div>';
}
/* Beim Öffnen der Wochenansicht: liegt der heutige Tag unter der unteren Leiste, wird er ins Bild geholt (sonst sieht man ihn erst nach dem Scrollen) */
function kalHeuteSichtbar(){
  if(kalAnsicht === "monat" || window.scrollY > 40) return;
  var h = app.querySelector(".kal-tag.heute");
  if(!h) return;
  var r = h.getBoundingClientRect();
  if(r.bottom > window.innerHeight - 112) window.scrollTo(0, Math.max(0, window.scrollY + r.bottom - (window.innerHeight - 132)));
}
/* Eine Woche bzw. einen Monat vor (+1) oder zurück (-1); per Knopf oder Wischen. gleiten: die Seite schiebt sich kurz in die Richtung des Wischens ein */
/* B-11: Diese Woche ist leer, der Plan beginnt erst später (z. B. Plan am Sonntag angelegt): kleines i am Wochentitel, aufgezogen „Plan startet Mo, 14.12.“, Antippen springt hin */
function kalPlanStartHTML(tage, heute){
  var keys = tage.map(kalTagKey);
  if(keys.indexOf(heute) < 0 || keys.some(function(k){ return kalAn(k).length; })) return "";
  var bis = keys[6], naechst = kalListe().filter(function(e){ return e.tag > bis && (e.art === "programm" || e.prog); }).sort(function(a, b){ return a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0; })[0];
  if(!naechst) return "";
  var d = kalTagDatum(naechst.tag), lang = currentLang() === "en" ? "en-GB" : "de-DE";
  var txt = d.toLocaleDateString(lang, { weekday:"short" }).replace(/\.$/, "")+", "+d.toLocaleDateString(lang, { day:"numeric", month:"numeric" });
  return " "+infoIHTML("kal-planstart", "", { knopf:t("kalPlanStartet", { d:txt })+" ›", aktion:function(){ kalBasis = d; kalBlaettern(0, false); } });
}
function kalBlaettern(r, gleiten){
  if(!kalBasis) kalBasis = new Date();
  kalBasis = kalAnsicht === "monat" ? new Date(kalBasis.getFullYear(), kalBasis.getMonth()+r, 1, 12) : kalPlus(kalBasis, 7*r);
  renderKalender(); window.scrollTo(0, 0);
  if(gleiten){
    app.classList.remove("kal-gleit-vor", "kal-gleit-zurueck"); void app.offsetWidth;
    app.classList.add(r > 0 ? "kal-gleit-vor" : "kal-gleit-zurueck");
    vibrate(8);
    setTimeout(function(){ app.classList.remove("kal-gleit-vor", "kal-gleit-zurueck"); }, 320);
  }
}
var kalBasisHeute = "";   // Tag, an dem kalBasis zuletzt auf heute gesetzt wurde
function renderKalender(){
  var s = state.db.settings, lang = currentLang() === "en" ? "en-GB" : "de-DE";
  if(kalBasisHeute !== kalTagKey(Date.now())){ kalBasis = null; kalAuswahl = null; }   // Test 22, C: neuer Tag (App blieb im Speicher): zurück auf die aktuelle Woche
  if(!kalBasis){ kalBasis = new Date(Date.now()); kalBasisHeute = kalTagKey(Date.now()); }
  var heute = kalTagKey(Date.now()), monat = kalAnsicht === "monat";
  var namen = t("weekDays").split(" ");
  var kopfText, tage = [], html;
  if(!monat){
    var mo = kalMontag(kalBasis);
    for(var i = 0; i < 7; i++) tage.push(kalPlus(mo, i));
    var so = tage[6];
    kopfText = mo.toLocaleDateString(lang, { day:"numeric", month:"short" }).replace(/\.$/, "")+" – "+so.toLocaleDateString(lang, { day:"numeric", month:"short" }).replace(/\.$/, "");
  } else {
    var m1 = new Date(kalBasis.getFullYear(), kalBasis.getMonth(), 1, 12), start = kalMontag(m1);
    var letzter = new Date(kalBasis.getFullYear(), kalBasis.getMonth()+1, 0, 12), wochen = Math.ceil((((letzter - start)/86400000) + 1)/7);
    for(var j = 0; j < wochen*7; j++) tage.push(kalPlus(start, j));
    kopfText = m1.toLocaleDateString(lang, { month:"long", year:"numeric" });
    var imMonat = tage.filter(function(d){ return d.getMonth() === kalBasis.getMonth(); }).map(kalTagKey);
    if(!kalAuswahl || imMonat.indexOf(kalAuswahl) < 0) kalAuswahl = imMonat.indexOf(heute) > -1 ? heute : imMonat[0];   // gewählter Tag steht immer im angezeigten Monat
  }
  var sichtbar = tage.filter(function(d){ return !monat || d.getMonth() === kalBasis.getMonth(); }).map(kalTagKey);
  var sum = kalSumme(sichtbar), vpN = kalVerpasstN(sichtbar), unN = kalUnklarN(sichtbar);
  html = bereichKopfNeuHTML("kal", t("tabKalender"), t("kalKicker"), "", { klar:true, zurueck:"#home" }) +
    '<div class="card lib-tabs-card"><div class="theme-pick lib-tabs seg-2">'+
      '<button type="button" data-kalansicht="woche" class="'+(!monat ? 'active' : '')+'">'+esc(t("kalWoche"))+'</button>'+
      '<button type="button" data-kalansicht="monat" class="'+(monat ? 'active' : '')+'">'+esc(t("kalMonat"))+'</button></div></div>'+
    '<div class="kal-nav"><button type="button" class="iconbtn" data-kalnav="-1" aria-label="'+esc(t("kalZurueck"))+'">&#8249;</button>'+
      '<div class="kn-mitte">'+(monat ? '<b>'+esc(kopfText)+'</b>' : '<b>'+esc(t("kalKW", { n:kalKW(tage[0]) }))+kalPlanStartHTML(tage, heute)+'</b><small>'+esc(kopfText)+'</small>')+'</div>'+
      '<button type="button" class="iconbtn" data-kalnav="1" aria-label="'+esc(t("kalVor"))+'">&#8250;</button></div>'+
    // Woche: Summe und die zwei Knöpfe „Woche kopieren“ / „Alle Einträge löschen“ (immer da, bei leerer Woche melden sie es per Hinweis); Monat: nur die Summe
    (!monat ? (sum.km > 0 ? '<div class="kal-summe">'+esc(runKm(sum.km*1000).replace(/[,.]00$/, "")+" km Run")+'</div>' : '')+
      '<div class="kal-aktionen"><button type="button" class="btn btn-secondary kal-kopieren" data-kalkopieren>'+svgIcon('<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/>')+' '+esc(t("kalKopieren"))+'</button>'+
        // Idee 3 (Kevin 14.12.): Löschen steht nicht gleichwertig daneben, sondern klein und grau hinter dem Mülleimer (Kevin 17.12., vorher „…“) - mit Rückgängig statt Rückfrage
        '<button type="button" class="iconbtn kal-mehr" data-kalloeschen aria-label="'+esc(t("kalAlleLoeschen"))+'">'+svgIcon(P_TRASH)+'</button></div>' : '')+
    (monat ? '<div class="kal-summe">'+esc((sum.n - vpN - unN > 0 ? t("kalGeplant", { n:sum.n - vpN - unN })+(vpN ? " · "+t("kalVerpasstN", { n:vpN }) : "")+(sum.ok ? " · "+t("kalErledigtN", { n:sum.ok }) : "")+(sum.km > 0 ? " · "+runKm(sum.km*1000).replace(/[,.]00$/, "")+" km Run" : "") : sum.frei ? "" : t("kalNichtsGeplant"))+
      (sum.frei ? (sum.n ? " · " : "")+t("kalOhnePlanN", { n:sum.frei }) : ""))+'</div>' : '');
  if(!monat){
    html += tage.map(function(d, i){
      var key = kalTagKey(d), liste = kalAn(key), vorbei = key < heute;
      return '<section class="kal-tag'+(key === heute ? ' heute' : '')+(vorbei ? ' vorbei' : '')+'" data-kaltag="'+key+'">'+
        '<div class="kt-kopf"><small>'+esc(d.toLocaleDateString(lang, { weekday:"short" }).replace(/\.$/, ""))+'</small><b class="kt-nr">'+d.getDate()+'</b></div>'+
        '<div class="kt-liste">'+liste.map(kalEintragHTML).join("")+kalFreiHTML(key)+
          '<button type="button" class="kt-add" data-kaladd="'+key+'">'+svgIcon('<path d="M12 5v14M5 12h14"/>')+'<span>'+esc(t("kalAdd"))+'</span></button></div></section>';
    }).join("");
  } else {
    html += '<div class="kal-monat"><div class="km-namen">'+namen.map(function(n){ return '<small>'+esc(n)+'</small>'; }).join("")+'</div><div class="km-raster">'+
      tage.map(function(d){
        var key = kalTagKey(d), liste = kalAn(key), ausser = d.getMonth() !== kalBasis.getMonth();
        return '<button type="button" class="km-zelle'+(key === heute ? ' heute' : '')+(ausser ? ' aus' : '')+(key === kalAuswahl ? ' gewaehlt' : '')+'" data-kaltag="'+key+'" data-kaltap="'+key+'"><b>'+d.getDate()+'</b>'+
          '<span class="km-balken">'+liste.slice(0, 3).map(function(e){ return '<i class="'+(kalErledigt(e) ? 'ok' : '')+'" style="--kc:'+kalAufloesen(e).farbe+'"></i>'; }).join("")+
            (liste.length < 3 ? (function(ab){ return ab.laeufe.concat(ab.frei); })(kalAbgleich(key)).slice(0, 3 - liste.length).map(function(){ return '<i class="ok" style="--kc:var(--text-dim)"></i>'; }).join("") : '')+
            (liste.length > 3 ? '<em>+'+(liste.length-3)+'</em>' : '')+'</span></button>';
      }).join("")+'</div></div>';
  }
  if(monat){   // gewählter Tag unter dem Raster: Einträge und „Hinzufügen“, ohne die Ansicht zu wechseln
    var datum = kalTagDatum(kalAuswahl);
    html += '<section class="kal-tag kal-panel'+(kalAuswahl === heute ? ' heute' : '')+(kalAuswahl < heute ? ' vorbei' : '')+'" data-kaltag="'+kalAuswahl+'">'+
      '<div class="kt-kopf"><small>'+esc(datum.toLocaleDateString(lang, { weekday:"short" }).replace(/\.$/, ""))+'</small><b class="kt-nr">'+datum.getDate()+'</b></div>'+
      '<div class="kt-liste"><div class="kp-titel">'+esc(kalTagText(kalAuswahl))+'</div>'+kalAn(kalAuswahl).map(kalEintragHTML).join("")+kalFreiHTML(kalAuswahl)+
        '<button type="button" class="kt-add" data-kaladd="'+kalAuswahl+'">'+svgIcon('<path d="M12 5v14M5 12h14"/>')+'<span>'+esc(t("kalAdd"))+'</span></button></div></section>';
  }
  html += '<div style="height:40px"></div>';
  app.innerHTML = html;
  bindCommon();
  app.querySelectorAll("[data-kalansicht]").forEach(function(b){ b.addEventListener("click", function(){ kalAnsicht = b.getAttribute("data-kalansicht"); renderKalender(); window.scrollTo(0, 0); }); });
  app.querySelectorAll("[data-kalnav]").forEach(function(b){ b.addEventListener("click", function(){ kalBlaettern(+b.getAttribute("data-kalnav"), false); }); });
  app.querySelectorAll("[data-kalgoto]").forEach(function(el){   // Tag in der Wochenkarte: zu diesem Tag springen
    function los(){
      var z = app.querySelector('.kal-tag[data-kaltag="'+el.getAttribute("data-kalgoto")+'"]');
      if(z && z.scrollIntoView) z.scrollIntoView({ block:"center", behavior:"smooth" });
    }
    el.addEventListener("click", los);
    el.addEventListener("keydown", function(ev){ if(ev.key === "Enter" || ev.key === " "){ ev.preventDefault(); los(); } });
  });
  app.querySelectorAll("[data-kaladd]").forEach(function(b){ b.addEventListener("click", function(){ kalHinzuMenue(b.getAttribute("data-kaladd")); }); });
  var kk = app.querySelector("[data-kalkopieren]");
  if(kk) kk.addEventListener("click", function(){
    if(!sum.n){ showToast(t("kalNichtsZuKopieren")); return; }
    kalKopierenSheet(tage.map(kalTagKey), kopfText, sum.n);
  });
  var kl = app.querySelector("[data-kalloeschen]");
  if(kl) kl.addEventListener("click", function(){ kalLoeschenMenue(tage.map(kalTagKey), sum.n); });
  app.querySelectorAll("[data-kaltap]").forEach(function(b){
    b.addEventListener("click", function(){   // Monat: den Tag auswählen, die Ansicht bleibt (Einträge stehen unter dem Raster)
      var key = b.getAttribute("data-kaltap"), d = kalTagDatum(key);
      if(d.getMonth() !== kalBasis.getMonth()) kalBasis = d;   // Tag aus dem Nachbarmonat: dorthin blättern
      kalAuswahl = key; renderKalender();
      var p = app.querySelector(".kal-panel"); if(p && p.scrollIntoView) p.scrollIntoView({ block:"nearest", behavior:"smooth" });
    });
  });
  app.querySelectorAll("[data-kaltr]").forEach(function(el){   // Training ohne eigenen Termin: antippen zeigt es (ändern, löschen)
    function auf(){ var x = einheitenListe().filter(function(q){ return q.id === el.getAttribute("data-kaltr"); })[0]; if(x) openTrainingDetail(x, kalNeu); }
    el.addEventListener("click", auf);
    el.addEventListener("keydown", function(ev){ if(ev.key === "Enter" || ev.key === " "){ ev.preventDefault(); auf(); } });
  });
  app.querySelectorAll("[data-kaleid]").forEach(function(el){
    function los(){ var e = kalFinde(el.getAttribute("data-kaleid")); if(e) kalEintragMenue(e); }
    el.addEventListener("click", los);
    el.addEventListener("keydown", function(ev){ if(ev.target === el && (ev.key === "Enter" || ev.key === " ")){ ev.preventDefault(); los(); } });
  });
}

/* ---------- Menüs ---------- */
function kalTagText(tag){
  return kalTagDatum(tag).toLocaleDateString(currentLang() === "en" ? "en-GB" : "de-DE", { weekday:"long", day:"numeric", month:"long" });
}
function kalEintragMenue(e){
  var o = kalAufloesen(e), acts = [], tr = ntZumTermin(e), nq = !tr && !kalErledigt(e) && e.tag <= kalTagKey(Date.now()) ? ntTermin(e) : null;
  if(tr) acts.push({ ico:ICON_EDIT, label:t("ntAnsehen"), fn:function(){ openTrainingDetail(tr, kalNeu); } });
  if(nq) acts.push({ ico:ICON_EDIT, label:t("ntTitel"), fn:function(){ ntOeffnen(nq, e.tag, e.id, kalNeu); } });   // schon gemacht, nur nicht eingetragen
  if(kalVerpasst(e)) acts.push({ ico:P_PLAY, label:t("kalNachholen"), fn:function(){ kalVerschiebe(e.id, kalTagKey(Date.now())); kalNeu(); } });
  if(o.ok) acts.push({ ico:P_PLAY, label:t("kalStart"), fn:function(){ kalStarten(e); } });
  acts.push({ ico:ICON_EDIT, label:t("kalVerschieben"), fn:function(){ kalVerschiebenMenue(e); } });
  acts.push({ ico:P_TRASH, label:t("kalLoeschen"), danger:true, fn:function(){ kalEntferne(e.id); kalNeu(); } });
  openActionSheet(o.name+" · "+kalTagText(e.tag), acts);
}
function kalVerschiebenMenue(e){
  var mo = kalMontag(kalTagDatum(e.tag)), acts = [], lang = currentLang() === "en" ? "en-GB" : "de-DE";
  for(var i = 0; i < 7; i++){
    (function(i){
      var d = kalPlus(mo, i), key = kalTagKey(d);
      if(key === e.tag) return;
      acts.push({ ico:ICON_EDIT, label:d.toLocaleDateString(lang, { weekday:"short" }).replace(".", "")+" "+d.getDate()+"."+(d.getMonth()+1)+".", fn:function(){ kalVerschiebe(e.id, key); kalNeu(); } });
    })(i);
  }
  acts.push({ ico:ICON_EDIT, label:t("kalNaechsteWoche"), fn:function(){ kalVerschiebe(e.id, kalTagKey(kalPlus(kalTagDatum(e.tag), 7))); kalNeu(); } });
  acts.push({ ico:ICON_EDIT, label:t("kalVorherigeWoche"), fn:function(){ kalVerschiebe(e.id, kalTagKey(kalPlus(kalTagDatum(e.tag), -7))); kalNeu(); } });
  openActionSheet(t("kalVerschieben"), acts);
}
/* Auswahl mit Suche: items = [{ id, name, sub }] */
function kalPicker(titel, items, onPick, onZu){   // onZu (optional): Abbrechen oder daneben getippt
  var root = document.getElementById("overlayRoot");
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet re-pick" role="dialog" aria-label="'+esc(titel)+'">'+
    '<h3>'+esc(titel)+'</h3>'+searchHTML("", "kp", t("wsSearchPh"))+
    '<div class="re-pick-liste">'+(items.length ? items.map(function(o){
      return '<div class="list-item entry" role="button" tabindex="0" data-kpick="'+esc(o.id)+'" data-q="'+esc(o.name+" "+(o.sub || ""))+'"><div class="meta"><div class="name">'+esc(o.name)+'</div>'+
        (o.sub ? '<div class="sub">'+esc(o.sub)+'</div>' : '')+'</div></div>';
    }).join("") : '<div class="empty" style="padding:20px;">'+esc(t("kalListeLeer"))+'</div>')+
    '<div class="empty" data-noresult style="display:none;padding:20px;">'+esc(t("noResult"))+'</div></div>'+
    '<button class="btn btn-secondary" data-reclose>'+esc(t("cancel"))+'</button></div></div>';
  function zu(){ root.innerHTML = ""; }
  var box = root.querySelector(".re-pick-liste"), q = root.querySelector("#kp-q");
  q.addEventListener("input", function(){ applySearch(box, q.value); });
  root.querySelectorAll("[data-kpick]").forEach(function(b){
    function los(){ var id = b.getAttribute("data-kpick"); zu(); onPick(id); }
    b.addEventListener("click", los);
    b.addEventListener("keydown", function(e){ if(e.key === "Enter" || e.key === " "){ e.preventDefault(); los(); } });
  });
  function ab(){ zu(); if(onZu) onZu(); }
  root.querySelector("[data-reclose]").addEventListener("click", ab);
  root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) ab(); });
}
function kalRunSheet(tag, rad){
  var root = document.getElementById("overlayRoot");
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet" role="dialog" aria-label="'+esc(t(rad ? "kalRadTitel" : "kalRunTitel"))+'">'+
    '<h3>'+esc(t(rad ? "kalRadTitel" : "kalRunTitel"))+'</h3>'+
    '<label for="kr-n">'+esc(t("name"))+'</label><input type="text" id="kr-n" maxlength="40" value="'+esc(t(rad ? "kalRadName" : "kalRunName"))+'">'+
    '<label for="kr-km">'+esc(t("kalRunZiel"))+'</label><input type="number" id="kr-km" inputmode="decimal" min="0" max="300" step="0.5" value="'+(rad ? 20 : 5)+'">'+
    '<div class="tm-hint">'+esc(t("kalRunHint"))+'</div>'+
    '<div class="btn-row"><button class="btn btn-secondary" data-cancel>'+esc(t("cancel"))+'</button><button class="btn btn-primary" data-ok>'+esc(t("kalAdd"))+'</button></div></div></div>';
  function zu(){ root.innerHTML = ""; }
  var nameFeld = root.querySelector("#kr-n");
  root.querySelector("[data-cancel]").addEventListener("click", zu);
  root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) zu(); });
  root.querySelector("[data-ok]").addEventListener("click", function(){
    var km = clamp(parseFloat(String(root.querySelector("#kr-km").value).replace(",", ".")) || 0, 0, 300);
    var n = nameFeld.value.trim() || t(rad ? "kalRadName" : "kalRunName");
    zu(); kalHinzu(tag, { art:"run", name:n, km:km, rad:rad }); kalNeu();
  });
}
/* „Hinzufügen“ an einem Tag: genau ein Teil je Eintrag – BLOC (Nach Sätzen), Workout aus dem Katalog, TrainingsBLOC oder Run */
function kalHinzuMenue(tag){
  function fertig(art, ref){ kalHinzu(tag, { art:art, ref:ref }); kalNeu(); }
  openActionSheet(kalTagText(tag), (tag <= kalTagKey(Date.now()) ? [{ ico:ICON_EDIT, label:t("ntTitel"), fn:function(){ ntMenue(tag, kalNeu); } }] : []).concat([
    { ico:HOME_ICON.timer, label:t("kalBloc"), fn:function(){
      var items = stPlaene().filter(function(p){ return !p.entwurf; }).map(function(p){ return { id:p.id, name:p.name, sub:planAnzahl(stPlanIds(p).length) }; });
      kalPicker(t("kalBloc"), items, function(id){ fertig("plan", id); });
    } },
    { ico:HOME_ICON.lib, label:t("kalKat"), fn:function(){
      var items = LIB_WORKOUTS.filter(function(lw){ return !libIstWarmDehn(lw) && !libHidden("wo:"+lw.id); }).map(function(lw){
        var exs = lw.exercises.map(findExercise).filter(Boolean);
        return { id:lw.id, name:tplText(lw.name), sub:t("exCount", { n:exs.length })+" · "+fmtDauerKurz(workoutDuration(libWorkoutRun(lw))) };
      });
      kalPicker(t("kalKat"), items, function(id){ fertig("lib", id); });
    } },
    { ico:HOME_ICON.lib, label:t("kalMeineWo"), fn:function(){
      var items = (state.db.myWorkouts || []).map(normMy).filter(function(mw){ return !mw.ws; }).map(function(mw){
        var exs = mw.items.map(function(it){ return findExercise(it.ex); }).filter(Boolean);
        return { id:mw.id, name:mw.name, sub:t("exCount", { n:exs.length })+" · "+fmtDauerKurz(workoutDuration(myRun(mw))) };
      });
      kalPicker(t("kalMeineWo"), items, function(id){ fertig("workout", id); });
    } },
    { ico:HOME_ICON.warm, label:t("kalMob"), fn:function(){
      var items = [];
      (state.db.myWorkouts || []).map(normMy).filter(function(mw){ return mw.ws; }).forEach(function(mw){ items.push({ id:"w:"+mw.id, name:mw.name, sub:t("ownTag") }); });
      LIB_WORKOUTS.filter(function(lw){ return libIstWarmDehn(lw) && !libHidden("wo:"+lw.id); }).forEach(function(lw){ items.push({ id:"l:"+lw.id, name:tplText(lw.name), sub:"" }); });
      kalPicker(t("kalMob"), items, function(id){ fertig(id.charAt(0) === "w" ? "workout" : "lib", id.slice(2)); });
    } },
    { ico:P_PLUS, label:t("kalZufall"), fn:function(){ fertig("zufall", ""); } },
    { ico:'<circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="5" r="2.2"/><path d="M8.2 19h8.3a3.5 3.5 0 0 0 0-7h-9a3.5 3.5 0 0 1 0-7h8.3"/>', label:t("kalPlan"), fn:function(){
      var items = programmListe().filter(function(pg){ return pg.items.length; }).map(function(pg){ return { id:pg.id, name:pg.name, sub:pg.items.length === 1 ? t("progMeta1") : t("progMeta", { n:pg.items.length }) }; });
      kalPicker(t("kalPlan"), items, function(id){ fertig("programm", id); });
    } },
    { ico:HOME_ICON.run, label:t("kalRun"), fn:function(){ kalRunSheet(tag); } },
    { ico:HOME_ICON.bike, label:t("bikeTitle"), fn:function(){ kalRunSheet(tag, true); } }
  ]));
}

/* ---------- Woche kopieren ---------- */
/* Alle Einträge der Woche (tage = sieben Tagesschlüssel) auf die gleichen Wochentage der nächsten n Wochen. Was dort schon gleich eingetragen ist,
   wird nicht doppelt angelegt (so lässt sich das Kopieren gefahrlos wiederholen); Erledigt-Haken werden nicht mitgenommen. Gibt die Zahl neuer Einträge zurück. */
function kalWocheKopieren(tage, n){
  var liste = kalListe(), vorhanden = liste.slice(), neu = 0;
  for(var w = 1; w <= n; w++){
    tage.forEach(function(key){
      var ziel = kalTagKey(kalPlus(kalTagDatum(key), 7*w));
      kalAn(key).forEach(function(e){
        var gleich = vorhanden.some(function(x){ return x.tag === ziel && x.art === e.art && (x.ref || "") === (e.ref || "") && (x.name || "") === (e.name || "") && (+x.km || 0) === (+e.km || 0) && !!x.rad === !!e.rad && !!x.gehen === !!e.gehen; });
        if(gleich) return;
        var k = { id:uid(), tag:ziel, art:e.art, ref:e.ref || "", name:e.name || "", km:+e.km || 0, at:Date.now() + neu };
        if(e.rad) k.rad = true;
        if(e.gehen) k.gehen = true;
        if(e.min > 0) k.min = e.min;
        if(e.rad && radRiv(e.riv)) k.riv = radRiv(e.riv);
        if(e.prog) k.prog = { id:e.prog.id, i:e.prog.i };   // Termin eines TrainingsBLOCs: startet das Training, nicht die Bearbeiten-Ansicht (Test 3, P1)
        if(e.leicht) k.leicht = true;
        liste.push(k); neu++;
      });
    });
  }
  if(neu) save();
  return neu;
}
/* Einträge löschen: keys = Tagesschlüssel der gezeigten Woche, ohne keys (null) der ganze Kalender; liefert die Anzahl */
function kalAlleLoeschen(keys){
  var alt = kalListe().length;
  state.db.settings.kalender = { e:keys ? kalListe().filter(function(e){ return keys.indexOf(e.tag) < 0; }) : [] };
  save();
  return alt - kalListe().length;
}
/* „Alle Einträge löschen“: erst wählen (diese Woche oder der ganze Kalender), dann bestätigen – nichts wird ohne Rückfrage gelöscht */
function kalLoeschenMenue(keys, nWoche){
  var nAlle = kalListe().length;
  if(!nAlle){ showToast(t("kalNichtsZuLoeschen")); return; }
  function sicher(tageKeys, n){
    var vorher = JSON.stringify(state.db.settings.kalender || { e:[] });
    var gone = kalAlleLoeschen(tageKeys);
    kalNeu();
    loeschenRueckgaengig(t("kalGeloescht", { n:gone }), function(){ state.db.settings.kalender = JSON.parse(vorher); save(); kalNeu(); });
  }
  var acts = [];
  if(nWoche) acts.push({ ico:P_TRASH, label:t("kalLoeschenWoche", { n:nWoche }), danger:true, fn:function(){ sicher(keys, nWoche); } });
  if(nAlle > nWoche) acts.push({ ico:P_TRASH, label:t("kalLoeschenAlle", { n:nAlle }), danger:true, fn:function(){ sicher(null, nAlle); } });
  openActionSheet(t("kalMehr"), acts);
}
function kalKopierenSheet(tage, kopfText, anzahl){
  var root = document.getElementById("overlayRoot");
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet" role="dialog" aria-label="'+esc(t("kalKopierenTitel"))+'">'+
    '<h3>'+esc(t("kalKopierenTitel"))+'</h3>'+
    '<p>'+esc(t("kalKopierenText", { n:anzahl, w:kopfText }))+'</p>'+
    '<label for="kk-n">'+esc(t("kalKopierenWochen"))+'</label>'+stepperHTML("kk-n", 1, 1, 12, 1)+
    '<div class="tm-hint">'+esc(t("kalKopierenHint"))+'</div>'+
    '<div class="btn-row"><button class="btn btn-secondary" data-cancel>'+esc(t("cancel"))+'</button><button class="btn btn-primary" data-ok>'+esc(t("kalKopierenOk"))+'</button></div></div></div>';
  function zu(){ root.innerHTML = ""; }
  bindSteppers(root, function(){});
  root.querySelector("[data-cancel]").addEventListener("click", zu);
  root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) zu(); });
  root.querySelector("[data-ok]").addEventListener("click", function(){
    var n = clamp(parseInt(root.querySelector("#kk-n").value) || 1, 1, 12);
    zu();
    var neu = kalWocheKopieren(tage, n);
    showToast(neu ? t(neu === 1 ? "kalKopiert1" : "kalKopiert", { n:neu }) : t("kalKopiertNichts"));   // Test 9 U2: Einzahl
    if(neu) kalNeu();
  });
}

/* ---------- Startseite: Kopfblock mit dem heutigen Training ---------- */
/* Dauer und Ort eines Eintrags für den Kopfblock: { sek, ort, sub } – sek 0, wenn es keine feste Dauer gibt */
function kalDauerOrt(e){
  function ortName(exs){ return planOrtExs(exs); }
  var o = kalAufloesen(e), r = { sek:0, ort:"", sub:o.sub };
  if(e.art === "workout"){
    var mw = findMy(e.ref);
    if(mw){ r.sek = workoutDuration(myRun(mw)); r.ort = mw.ws ? t("warmTitle") : ortName(mw.items.map(function(it){ return findExercise(it.ex); }).filter(Boolean)); }
  } else if(e.art === "lib"){
    var lw = findLibWorkout(e.ref);
    if(lw){ r.sek = workoutDuration(libWorkoutRun(lw)); r.ort = libIstWarmDehn(lw) ? t("warmTitle") : ortName(lw.exercises.map(findExercise).filter(Boolean)); }
  } else if(e.art === "timer"){
    var tw2 = findWorkout(e.ref);
    if(tw2) r.sek = workoutDuration(tw2);
  } else if(e.art === "plan"){
    var p = stPlanFind(e.ref);
    if(p){ var ids = stPlanIds(p); r.ort = ortName(ids.map(findExercise).filter(Boolean)); r.sub = planAnzahl(ids.length)+" · "+r.ort; }
  } else if(e.art === "programm"){   // schon ein Teil gemacht: „Teil 2 von 2 · Ganzkörper A“
    var te = e.tag === kalTagKey(Date.now()) ? kalTeil(e) : null;
    if(te && te.i > e.prog.i) r.sub = t("kalTeil", { i:te.i + 1, n:te.n, b:kalAufloesen(progEintrag(te.pg.items[te.i])).name });
  }
  return r;
}
/* Titel (Namen mit „&“) und Zeile darunter („29 Min · Fitnessstudio“) für die heutigen Einträge */
function kalHeroInfo(liste){
  var namen = [], teile = liste.map(function(e){ namen.push(kalAufloesen(e).name); return kalDauerOrt(e); });
  var sek = teile.reduce(function(a, x){ return a + x.sek; }, 0), orte = [], sub;
  teile.forEach(function(x){ if(x.ort && orte.indexOf(x.ort) < 0) orte.push(x.ort); });
  if(sek > 0 && teile.every(function(x){ return x.sek > 0; })) sub = fmtDuration(Math.max(60, Math.round(sek/60)*60))+(orte.length ? " · "+orte.join(" + ") : "");
  else if(teile.length === 1) sub = teile[0].sub;
  else sub = t(teile.length === 1 ? "heroAnzahl1" : "heroAnzahl", { n:teile.length });
  return { titel:namen.join(" & "), sub:sub };
}
