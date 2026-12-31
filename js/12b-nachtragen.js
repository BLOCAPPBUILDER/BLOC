/* ============ Training nachtragen und bearbeiten ============
   Kevin 28.12. (Wunsch eines Nutzers): ein vergessenes Training mit der echten Zeit eintragen und gespeicherte Trainings im Nachhinein ganz ändern
   (Tag, Beginn, Dauer, Übungen, Sätze). Nachgetragen steht das Training im Kalender an seinem Tag und hakt dort den Termin ab, statt „Nachgeholt am …“.
   Satz-Training = settings.einheiten + eine geschlossene Runde je Übung im Logbuch; Workout aus dem Katalog = Kurzverlauf; Lauf = settings.runs. */
function ntUhr(ts){ var d = new Date(ts); return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2); }
function ntMs(tag, uhr){ var a = String(tag).split("-"), b = String(uhr || "12:00").split(":"); return new Date(+a[0], +a[1] - 1, +a[2], +b[0] || 0, +b[1] || 0, 0, 0).getTime(); }
function ntStart(x){ return x.von || (x.zuAt || x.at) - Math.max(0, x.dauer || 0)*1000; }
/* Vorgabe für eine Übung: Ziel-Sätze mit dem Arbeitsgewicht, wie sie der BLOC (plan) bzw. die Übungskarte heute vorgeben */
function ntSaetze(id, plan){
  var alt = stPlanAktiv, s = [];
  stPlanAktiv = plan || null;
  try{
    var ex = findExercise(id), z = studioZiel(id), zeit = studioEinheit(id) === "zeit", tm = studioTimer(id), kg = studioNurBlock(ex) ? 0 : studioArbeitsKg(id) || 0;
    for(var i = 0; i < z.saetze; i++) s.push(zeit ? zeitSatzListe(kg, tm.work*tm.n, 0, { n:tm.n }) : [kg, z.wdh]);
  } finally { stPlanAktiv = alt; }
  return s;
}
/* Ein Satz mehr: wie der letzte, aber als normaler, bestandener Satz ohne Anstrengung */
function ntSatzWie(s){ return s[4] === 1 ? zeitSatzListe(s[0], s[1], 0, { n:satzReps(s) }) : [s[0], s[1]]; }
function ntLogSortieren(id){ var g = studioEintragAlle(id); if(g && g.log) g.log.sort(function(a, b){ return a.at - b.at; }); }
/* Kurzverlauf: der Eintrag des alten Trainings verliert dessen Übungen (wie beim Löschen); leere Einträge fallen weg */
function ntVerlaufWeg(runden){
  function trifft(l, h){ var von = h.studio, bis = von + (+h.dur || 0)*1000; return l.at <= bis && (l.letzte || l.zuAt || l.at) >= von; }
  state.db.history = (state.db.history || []).filter(function(h){
    if(!h || !h.studio) return true;
    var vorher = (h.ex || []).length;
    h.ex = (h.ex || []).filter(function(id){
      if(!runden[id] || !runden[id].some(function(l){ return trifft(l, h); })) return true;
      return ((studioEintragAlle(id) || {}).log || []).some(function(l){ return runden[id].indexOf(l) < 0 && trifft(l, h); });
    });
    return !vorher || h.ex.length > 0;
  });
}
/* Fällt das alte Training schon in die Wochensummen (älter als histKeepDays), wird es dort abgezogen, bevor die neue Zeit dazukommt */
function ntWocheWeg(ts, dauer){
  var w = (state.db.settings.statW || {})[wocheKey(ts)];
  if(!w || ts >= Date.now() - histKeepDays()*86400000) return;
  w.bn = Math.max(0, (w.bn || 0) - 1); w.bs = Math.max(0, (w.bs || 0) - (dauer || 0));
  var a = w.a && w.a.timer; if(a){ a.n = Math.max(0, a.n - 1); a.s = Math.max(0, a.s - (dauer || 0)); }
}
function ntVerlaufDazu(start, dauer, ids){
  state.db.history = state.db.history || [];
  state.db.history.push({ at:start, ex:ids.slice(), dur:dauer, studio:start, b:"timer" });
  state.db.history.sort(function(a, b){ return (a.at || 0) - (b.at || 0); });
  pruneHistory(state.db);
}
/* Speichern. d = { start (ms), dauer (Sekunden), plan, name, ex:[{ id, s }], notiz, termin }; x = das bearbeitete Training (sonst ein neues) */
function trainingEintragen(d, x){
  var neu = !x, jetzt = Date.now(), dauer = Math.max(60, Math.round(d.dauer)), start = Math.min(d.start, jetzt - 1000), ende = Math.min(jetzt, start + dauer*1000);
  var altStart = neu ? 0 : ntStart(x), altDauer = neu ? 0 : x.dauer || 0, zeitNeu = neu || Math.abs(start - altStart) >= 60000 || Math.abs(dauer - altDauer) >= 60;
  if(!neu && !zeitNeu){ start = altStart; dauer = altDauer; ende = x.at; }
  var alt = {}, runden = {}, kg = {}, ids = d.ex.map(function(e){ return e.id; });
  if(!neu) (x.ex || []).forEach(function(a){ alt[a.id] = { s:JSON.stringify(a.s || []), tr:einheitRunden(x, a).map(function(r){ return r.l; }) }; if(alt[a.id].tr.length) runden[a.id] = alt[a.id].tr; });
  var anders = neu || zeitNeu || ids.slice().sort().join() !== Object.keys(alt).sort().join();   // Tag, Zeit oder Übungen: dann zieht auch der Kurzverlauf um
  if(!neu && anders){ ntVerlaufWeg(runden); if(zeitNeu) ntWocheWeg(altStart, altDauer); }
  function weg(id, l){ var g = studioEintragAlle(id); if(g && g.log) g.log = g.log.filter(function(q){ return l.indexOf(q) < 0; }); }
  Object.keys(alt).forEach(function(id){ if(ids.indexOf(id) < 0 && alt[id].tr.length){ weg(id, alt[id].tr); kg[id] = alt[id].tr; } });
  d.ex.forEach(function(e, i){
    var s = JSON.parse(JSON.stringify(e.s)), a = alt[e.id], l;
    if(a && a.tr.length){
      l = a.tr[0];
      if(zeitNeu) a.tr.forEach(function(q){ q.at = start + Math.max(0, Math.min(q.at - altStart, Math.max(0, ende - start))); q.letzte = q.zuAt = ende; });
      if(a.s !== JSON.stringify(s)){
        weg(e.id, a.tr.slice(s.length ? 1 : 0)); l.s = s; kg[e.id] = a.tr;
      }
    } else if(!a && s.length){
      var g = studioAlle()[e.id] || (studioAlle()[e.id] = {});
      l = { at:start + i*1000, s:s, letzte:ende, zu:true, zuAt:ende }; if(d.plan) l.b = d.plan; if(g.kg !== undefined) l.kgVor = g.kg;
      (g.log || (g.log = [])).push(l); kg[e.id] = [l];
    }
    ntLogSortieren(e.id); studioLogKuerzen(studioEintragAlle(e.id));
  });
  var t0 = neu ? { id:uid(), plan:d.plan || "", hand:1 } : x;
  t0.tag = einheitTagKey(start); t0.von = start; t0.at = ende; t0.zuAt = ende; t0.zu = true; t0.dauer = dauer; t0.name = d.name || "";
  t0.ex = d.ex.map(function(e){ var a = neu ? null : (x.ex || []).filter(function(q){ return q.id === e.id; })[0]; return { id:e.id, s:JSON.parse(JSON.stringify(e.s)), rekord:!!(a && a.rekord) }; });
  t0.saetze = t0.ex.reduce(function(n, e){ return n + arbeitsSaetze(e).length; }, 0);
  t0.vol = Math.round(t0.ex.reduce(function(v, e){ return v + studioVolumen(e, e.id); }, 0));
  t0.wdh = t0.ex.reduce(function(v, e){ return v + studioWdhSumme(e); }, 0);
  if(d.notiz) t0.notiz = d.notiz; else delete t0.notiz;
  if(neu) t0.rek = 0;
  if(d.termin){ t0.termin = d.termin; }
  else if(zeitNeu && t0.termin){ var te = kalFinde(t0.termin); if(!te || te.tag !== t0.tag){ delete t0.termin; delete t0.terminArt; delete t0.ptg; } }   // anderer Tag: der Kalender ordnet neu zu
  if(neu){ var pr = einheitProg(t0); if(pr) t0.prog = pr; einheitenListe().push(t0); }
  einheitenListe().sort(function(a, b){ return (a.at || 0) - (b.at || 0); });
  if(einheitenListe().length > 1000) einheitenListe().splice(0, einheitenListe().length - 1000);
  if(anders) ntVerlaufDazu(start, dauer, ids);
  Object.keys(kg).forEach(function(id){ einheitKgNeu(id, kg[id]); });
  if(neu) Object.keys(kg).forEach(function(id){   // nachgetragen und das neueste Training der Übung: sein Gewicht ist der neue Standard
    var g = studioEintragAlle(id), l = g.log[g.log.length-1], pl = d.plan ? stPlanFind(d.plan) : null;
    if(l === kg[id][0] && (pl || !d.plan)) uhrMitBloc(pl, function(){ if(studioArbeitsKg(id) === rundeArbeitsKg(l)) studioStandard(id, l); });
  });
  einheitRekordeNeu(Object.keys(alt).concat(ids).filter(function(id, i, l){ return l.indexOf(id) === i; }));
  save();
  return t0;
}
/* Workout aus dem Katalog, eigenes Workout oder Timer: ein Eintrag im Kurzverlauf mit seiner Quelle, der Termin merkt sich ihn */
function workoutEintragen(d){   // d = { start, dauer, quelle:{ type, id }, ex:[ids], termin }
  var b = bereichVonQuelle(d.quelle), e = { at:b === "timer" ? d.start : Math.min(Date.now(), d.start + d.dauer*1000), ex:d.ex || [], dur:d.dauer, b:b, q:timerQuelle(d.quelle) };
  if(d.termin) e.tm = d.termin;
  state.db.history = state.db.history || [];
  state.db.history.push(e); state.db.history.sort(function(x, y){ return (x.at || 0) - (y.at || 0); });
  pruneHistory(state.db); save();
  return e;
}
function laufEintragen(d){   // d = { start, dauer, km, rad, gehen, name, termin }
  var s = state.db.settings, x = { id:uid(), at:d.start, dur:d.dauer*1000, dist:Math.round(d.km*1000), pts:[], splits:[], hand:1 };
  if(d.rad) x.art = "rad"; else if(d.gehen) x.art = "gehen";
  if(d.termin) x.termin = d.termin;
  (s.runs || (s.runs = [])).push(x); s.runs.sort(function(a, b){ return (a.at || 0) - (b.at || 0); });
  state.db.history = state.db.history || [];
  state.db.history.push({ at:d.start, dur:d.dauer, ex:[], b:"run" }); state.db.history.sort(function(a, b){ return (a.at || 0) - (b.at || 0); });
  pruneHistory(state.db); save();
  return x;
}

/* ---------- Fenster ---------- */
function ntZahl(v){ var x = parseFloat(String(v).replace(",", ".")); return isFinite(x) ? x : 0; }
function ntExHTML(e, i, offen){
  var ex = findExercise(e.id), kg = !ex || !studioNurBlock(ex) || e.s.some(function(s){ return s[0] > 0; });
  return '<details class="nt-ex" data-ntex="'+i+'"'+(offen ? ' open' : '')+'><summary><span><b>'+esc(exNameVerlauf(e.id))+'</b><small>'+esc(e.s.length ? e.s.map(satzText).join(" · ") : "✓")+'</small></span><span class="sk-chev">'+ICON_CHEV+'</span></summary>'+
    e.s.map(function(s, j){
      var ty = satzTyp(s);
      return '<div class="nt-satz"><span class="nt-nr">'+(j + 1)+(ty === "n" ? '' : '<small>'+esc(t("satzTyp_"+ty))+'</small>')+'</span>'+
        (kg ? '<label><input type="text" inputmode="decimal" data-ntkg="'+i+':'+j+'" value="'+esc(studioKg(s[0]))+'" aria-label="'+esc(t("stKg")+" "+(j + 1))+'"><i>kg</i></label>' : '')+
        '<label><input type="number" inputmode="numeric" min="1" data-ntw="'+i+':'+j+'" value="'+s[1]+'" aria-label="'+esc(t(s[4] === 1 ? "planArbeit" : "stReps")+" "+(j + 1))+'"><i>'+(s[4] === 1 ? "s" : esc(t("wdhKurz")))+'</i></label>'+
        '<button type="button" class="nt-x" data-ntsatzweg="'+i+':'+j+'" aria-label="'+esc(t("satzLoeschenN", { n:j + 1 }))+'">'+ICON_TRASH+'</button></div>';
    }).join("")+
    '<div class="nt-fuss"><button type="button" data-ntsatz="'+i+'">+ '+esc(t("satzEins").replace(/^\d+ /, ""))+'</button><button type="button" class="nt-weg" data-ntexweg="'+i+'">'+esc(t("ntUebungWeg"))+'</button></div></details>';
}
/* o: { x:Training } zum Bearbeiten · { art:"saetze", plan } · { art:"workout", quelle, name, ex, dauer } · { art:"run", rad, gehen, name, km }; dazu tag, termin, nachher() */
function openNachtragen(o){
  var root = document.getElementById("overlayRoot"), x = o.x || null, art = x ? "saetze" : o.art || "saetze", p = !x && o.plan ? stPlanFind(o.plan) : null, heute = kalTagKey(Date.now());
  var d = o.entwurf || {
    tag:x ? x.tag : o.tag || heute, uhr:x ? ntUhr(ntStart(x)) : ntUhr(Date.now() - 3600000), min:Math.max(1, Math.round((x ? x.dauer || 0 : o.dauer || (art === "run" ? 1800 : 2700))/60)), km:o.km || 5, notiz:x && x.notiz || "",
    ex:x ? JSON.parse(JSON.stringify((x.ex || []).map(function(e){ return { id:e.id, s:e.s || [] }; }))) : p ? stPlanIds(p).map(function(id){ return { id:id, s:ntSaetze(id, p.id) }; }) : []
  };
  if(!x && !o.entwurf && d.tag !== heute) d.uhr = "18:00";
  var name = x ? x.name || t("trFrei") : o.name || (p ? p.name : t("trFrei")), offen = -1;
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet tr-sheet nt-sheet" role="dialog" aria-label="'+esc(t(x ? "ntBearbeiten" : "ntTitel"))+'">'+
    '<h3>'+esc(t(x ? "ntBearbeiten" : "ntTitel"))+'</h3><p>'+esc(name)+'</p>'+
    '<div class="nt-zeit"><label>'+esc(t("ntTag"))+'<input type="date" id="nt-tag" max="'+heute+'" value="'+esc(d.tag)+'"></label>'+
      '<label>'+esc(t("ntBeginn"))+'<input type="time" id="nt-uhr" value="'+esc(d.uhr)+'"></label>'+
      '<label>'+esc(t("ntMin"))+'<input type="number" inputmode="numeric" id="nt-min" min="1" max="600" value="'+d.min+'"></label>'+
      (art === "run" ? '<label>km<input type="text" inputmode="decimal" id="nt-km" value="'+esc(studioKg(d.km))+'"></label>' : '')+'</div>'+
    (art === "saetze" ? '<div class="nt-liste"></div><button type="button" class="nt-plus" data-ntplus>+ '+esc(t("ntUebung"))+'</button>'+
      '<textarea id="nt-notiz" rows="2" aria-label="'+esc(t("stNote"))+'" placeholder="'+esc(t("trNotizPh"))+'">'+esc(d.notiz)+'</textarea>' : '')+
    '<div class="btn-row"><button type="button" class="btn btn-secondary" data-cancel>'+esc(t("cancel"))+'</button><button type="button" class="btn btn-primary" data-ntok>✓ '+esc(t("save"))+'</button></div></div></div>';
  var vorher = JSON.stringify(d), liste = root.querySelector(".nt-liste");
  function felder(){ d.tag = root.querySelector("#nt-tag").value || d.tag; d.uhr = root.querySelector("#nt-uhr").value || d.uhr; d.min = clamp(Math.round(ntZahl(root.querySelector("#nt-min").value)) || d.min, 1, 600);
    var k = root.querySelector("#nt-km"), n = root.querySelector("#nt-notiz"); if(k) d.km = clamp(ntZahl(k.value), 0, 1000); if(n) d.notiz = n.value.trim(); }
  function zu(){ root.innerHTML = ""; }
  function abbrechen(){ felder(); if(JSON.stringify(d) === vorher){ zu(); return; } confirmSheet(t("ntVerwerfenQ"), "", t("satzRausWeg"), zu, function(){ nochmal(); }); }   // Eingaben gehen nicht mit einem Tipp daneben verloren
  function nochmal(){ var q = Object.assign({}, o); q.entwurf = d; openNachtragen(q); }
  function malen(){
    if(!liste) return;
    liste.innerHTML = d.ex.map(function(e, i){ return ntExHTML(e, i, i === offen); }).join("");
    function stelle(b, a){ return b.getAttribute(a).split(":").map(Number); }
    function kurz(i){ var k = liste.querySelector('[data-ntex="'+i+'"] small'); if(k) k.textContent = d.ex[i].s.map(satzText).join(" · "); }
    liste.querySelectorAll(".nt-ex").forEach(function(el){ el.addEventListener("toggle", function(){ var i = +el.getAttribute("data-ntex"); if(el.open) offen = i; else if(offen === i) offen = -1; }); });
    liste.querySelectorAll("[data-ntkg]").forEach(function(b){ b.addEventListener("input", function(){ var q = stelle(b, "data-ntkg"); d.ex[q[0]].s[q[1]][0] = clamp(Math.round(ntZahl(b.value)*100)/100, 0, 500); kurz(q[0]); }); });
    liste.querySelectorAll("[data-ntw]").forEach(function(b){ b.addEventListener("input", function(){ var q = stelle(b, "data-ntw"), s = d.ex[q[0]].s[q[1]]; satzSetzen(s, s[0], clamp(Math.round(ntZahl(b.value)) || 1, 1, s[4] === 1 ? 3600 : 100), d.ex[q[0]].id); kurz(q[0]); }); });
    liste.querySelectorAll("[data-ntsatzweg]").forEach(function(b){ b.addEventListener("click", function(){ var q = stelle(b, "data-ntsatzweg"); d.ex[q[0]].s.splice(q[1], 1); if(!d.ex[q[0]].s.length){ d.ex.splice(q[0], 1); offen = -1; } malen(); }); });
    liste.querySelectorAll("[data-ntsatz]").forEach(function(b){ b.addEventListener("click", function(){ var e = d.ex[+b.getAttribute("data-ntsatz")], l = e.s[e.s.length - 1]; if(e.s.length < 20) e.s.push(l ? ntSatzWie(l) : ntSaetze(e.id, x ? x.plan : o.plan)[0]); malen(); }); });
    liste.querySelectorAll("[data-ntexweg]").forEach(function(b){ b.addEventListener("click", function(){ d.ex.splice(+b.getAttribute("data-ntexweg"), 1); offen = -1; malen(); }); });
  }
  malen();
  if(liste) root.querySelector("[data-ntplus]").addEventListener("click", function(){
    felder();
    var da = d.ex.map(function(e){ return e.id; });
    kalPicker(t("ntUebung"), EXERCISES.filter(function(ex){ return da.indexOf(ex.id) < 0; }).map(function(ex){ return { id:ex.id, name:tplText(ex.name), sub:exGeraete(ex).map(function(g){ return g.name; }).join(" · ") }; }),
      function(id){ d.ex.push({ id:id, s:ntSaetze(id, null) }); nochmal(); }, nochmal);
  });
  root.querySelector("[data-cancel]").addEventListener("click", abbrechen);
  root.querySelector(".confirm-overlay").addEventListener("click", function(ev){ if(ev.target.classList.contains("confirm-overlay")) abbrechen(); });
  root.querySelector("[data-ntok]").addEventListener("click", function(){
    felder();
    var start = ntMs(d.tag, d.uhr);
    if(!(start > 0) || start > Date.now()){ showToast(t("ntZukunft")); return; }
    if(art === "saetze" && !d.ex.length){ showToast(t("ntLeer")); return; }
    if(art === "run" && d.km < 0.05){ showToast(t("ntKm")); return; }
    if(art === "run") laufEintragen({ start:start, dauer:d.min*60, km:d.km, rad:o.rad, gehen:o.gehen, termin:o.termin });
    else if(art === "workout") workoutEintragen({ start:start, dauer:d.min*60, quelle:o.quelle, ex:o.ex, termin:o.termin });
    else trainingEintragen({ start:start, dauer:x && Math.round((x.dauer || 0)/60) === d.min ? x.dauer : d.min*60, plan:x ? x.plan : p ? p.id : "", name:x ? x.name : p ? p.name : "", ex:d.ex, notiz:d.notiz, termin:o.termin }, x);
    zu();
    if(saveOk) showToast(t(x ? "ntGeaendert" : "ntDrin")); else speicherVollMelden();
    if(o.nachher) o.nachher();
  });
}
/* Quelle eines Workouts: Angaben für das Nachtragen (Name, Übungen, übliche Dauer) */
function ntWorkout(ref){
  var id = String(ref).slice(ref.indexOf(":") + 1), k = String(ref).slice(0, ref.indexOf(":"));
  if(k === "lib"){ var lw = findLibWorkout(id); return lw ? { art:"workout", quelle:{ type:"libworkout", id:id }, name:tplText(lw.name), ex:lw.exercises.slice(), dauer:workoutDuration(libWorkoutRun(lw)) } : null; }
  if(k === "my"){ var mw = findMy(id); return mw ? { art:"workout", quelle:{ type:"mine", id:id }, name:mw.name, ex:mw.items.map(function(i){ return i.ex; }), dauer:workoutDuration(myRun(mw)) } : null; }
  if(k === "tw"){ var w = findWorkout(id); return w ? { art:"workout", quelle:{ type:"workout", id:id }, name:w.name, ex:[], dauer:workoutDuration(w) } : null; }
  if(k === "plan") return stPlanFind(id) ? { art:"saetze", plan:id } : null;
  return null;
}
/* Was zu einem Termin nachgetragen wird (null: nichts Festes, dann das Menü) */
function ntTermin(e){
  if(!e || e.art === "sport") return null;
  if(e.art === "run") return { art:"run", rad:!!e.rad, gehen:!!e.gehen, name:e.name || "", km:+e.km || 5 };
  if(e.art === "plan") return ntWorkout("plan:"+e.ref);
  if(e.art === "lib" || e.art === "workout" || e.art === "timer") return ntWorkout((e.art === "lib" ? "lib:" : e.art === "workout" ? "my:" : "tw:")+e.ref);
  if(e.art === "programm"){
    var r = kalHaupt(e)[0]; if(!r) return null;
    var la = progLaufArt(r); return la ? { art:"run", rad:la === "rad", name:e.name || "", km:+e.km || 5 } : ntWorkout(r);
  }
  return null;
}
function ntOeffnen(q, tag, termin, nachher){ if(!q) return; q.tag = tag; q.termin = termin; q.nachher = nachher; openNachtragen(q); }
function ntMenue(tag, nachher){
  var acts = [{ ico:HOME_ICON.timer, label:t("kalBloc"), fn:function(){
    kalPicker(t("kalBloc"), stPlaene().filter(function(p){ return !p.entwurf; }).map(function(p){ return { id:p.id, name:p.name, sub:planAnzahl(stPlanIds(p).length) }; }), function(id){ ntOeffnen({ art:"saetze", plan:id }, tag, null, nachher); });
  } }, { ico:P_PLUS, label:t("trFrei"), fn:function(){ ntOeffnen({ art:"saetze" }, tag, null, nachher); } },
  { ico:HOME_ICON.lib, label:t("ntWorkout"), fn:function(){
    var l = (state.db.myWorkouts || []).map(normMy).map(function(m){ return { id:"my:"+m.id, name:m.name, sub:t("ownTag") }; }).concat(LIB_WORKOUTS.filter(function(w){ return !libHidden("wo:"+w.id); }).map(function(w){ return { id:"lib:"+w.id, name:tplText(w.name), sub:t("exCount", { n:w.exercises.length }) }; }));
    kalPicker(t("ntWorkout"), l, function(ref){ ntOeffnen(ntWorkout(ref), tag, null, nachher); });
  } },
  { ico:HOME_ICON.run, label:t("kalRun"), fn:function(){ ntOeffnen({ art:"run", name:t("kalRunName") }, tag, null, nachher); } },
  { ico:HOME_ICON.bike, label:t("bikeTitle"), fn:function(){ ntOeffnen({ art:"run", rad:true, name:t("kalRadName"), km:20, dauer:3600 }, tag, null, nachher); } }];
  openActionSheet(t("ntTitel"), acts);
}
/* Das gespeicherte Training zu einem Termin (gemerkt oder am selben Tag mit demselben BLOC) */
function ntZumTermin(e){
  if(!e || e.art === "sport" || e.art === "run") return null;
  var l = einheitenListe().filter(function(x){ return x && (x.ex || []).length; });
  return l.filter(function(x){ return x.termin === e.id; })[0] || l.filter(function(x){ return !x.termin && x.plan && x.tag === e.tag && (e.art === "plan" || e.art === "programm") && kalTerminPasst(e, x.plan); })[0] || null;
}
