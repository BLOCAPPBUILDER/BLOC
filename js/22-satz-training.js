"use strict";
/* ============ Training nach Sätzen: Glas-Bereich zum Wischen ============
   Ein BLOC (mit seinen weiteren BLOCs) als Reihe von Karten: nach links oder rechts wischen wechselt die Übung, oben zeigen Punkte, bei welcher man ist.
   Je Karte: Gewicht und Wiederholungen per Zähler, „Satz eintragen“ speichert wie die Übungskarte (studioSatzLog), danach läuft die Pause.
   Erklärungen stehen eingeklappt darunter. Route: #satz/<BLOC-ID>/<Nummer>.
   Freies Training (Kevin 02.01.2027: „genau so wie bei BLOCs“): dieselbe Seite mit genau einer Übung und ohne BLOC (renderFreiSatz), Route bleibt #studio/<id>. */
var satzLetzterTick = 0;   // letzte Sekunde, zu der der Pause-Tick vibriert hat
var satzUhr = 0;   // Zähler der Satzpause (nur eine zugleich)
/* Nach dem Speichern eines Trainings beginnt das Satz-Training von vorn: heute zählen nur die Sätze seit dem letzten Speichern (settings.satzBasis = Anzahl bei Beginn).
   Die Einträge selbst bleiben im Protokoll; Statistik und Tageswerte sehen weiterhin alle Sätze des Tages. */
function satzBasisN(id){ var b = (state.db.settings.satzBasis || {})[id]; return b && b.tag === studioTag(Date.now()) ? b.n : 0; }
/* Seit 2026-11-12 schließt das Speichern die Runde (l.zu, siehe studioOffen): weitere Sätze landen in einer neuen Runde. satzBasis bleibt für ältere Daten von heute. */
function satzBasisSetzen(ids, plan){   // plan: das gespeicherte Training (null = freies); ohne Angabe die zuletzt offene Runde der Übung
  var s = state.db.settings, o = s.satzBasis || (s.satzBasis = {}), tag = studioTag(Date.now()), jetzt = Date.now();
  function runde(id){ return plan !== undefined ? uhrMitBloc(plan, function(){ return studioOffen(studioEintrag(id)); }) : studioOffen(studioEintrag(id)) || studioOffen(studioEintragAlle(id)); }
  ids.forEach(function(id){ var l = runde(id); if(l){ l.zu = true; l.zuAt = jetzt; delete l.gVor; studioLogKuerzen(studioEintragAlle(id)); } o[id] = { tag:tag, n:0 }; });
  s.rundeZu = jetzt + 1;   // was in derselben Millisekunde eingetragen wurde, gehört noch zur gespeicherten Runde (sonst zählte es doppelt)
  save();
}
/* Offene Runden der Übungen entfernen und das vorherige Arbeitsgewicht wiederherstellen; der Eintrag im Kurz-Verlauf fällt mit weg (Test 11, D) */
/* B-05: Der Trainingsplan-Bezug (progKontext) wird mit dem laufenden Satz-Training gesichert. Kommt man nach einem Neustart
   über „Training fortsetzen“ zurück, ist er wieder da (Chip, „Weiter mit …“, Rückweg zum Plan). Gilt nur am selben Tag. */
function satzProgSichern(planId){
  var sz = state.db.settings, heute = studioTag(Date.now());
  if(progKontext && typeof programmKontextFuer === "function" && programmKontextFuer("plan:"+planId)){
    sz.satzProg = { plan:planId, pid:progKontext.pid, i:progKontext.i, tag:heute }; save(); return;
  }
  var g = sz.satzProg;
  if(g && g.plan === planId && g.tag === heute && !progKontext){
    progKontext = { pid:g.pid, i:g.i };
    if(!programmKontextFuer("plan:"+planId)){ progKontext = null; delete sz.satzProg; save(); }
  }
}
function satzProgVergessen(){ if(state.db.settings.satzProg){ delete state.db.settings.satzProg; save(); } }
function satzVerwerfen(ids){
  satzProgVergessen();
  var start = Infinity, weg = [];
  ids.forEach(function(id){
    var l = studioOffen(studioEintrag(id)), g = studioEintragAlle(id), i = l && g ? g.log.indexOf(l) : -1;
    if(i < 0) return;
    start = Math.min(start, l.at); weg.push(id);
    g.log.splice(i, 1);
    studioRundeZurueck(id, l);
  });
  if(weg.length) state.db.history = (state.db.history || []).filter(function(h){
    if(!h || !h.studio || h.studio < start) return true;
    h.ex = (h.ex || []).filter(function(x){ return weg.indexOf(x) < 0; });
    return h.ex.length > 0;
  });
  save();
  return weg.length;
}
function satzHeute(id){
  var l = studioOffen(studioEintrag(id));
  if(!l) return null;
  var s = l.s.slice(satzBasisN(id));
  return s.length ? { at:l.at, s:s } : null;
}
/* Verlauf auf der Abschlusskarte: Volumen (ohne Gewicht: Wiederholungen) der letzten gespeicherten Trainings dieses Plans und das von heute; schon ein Eintrag ergibt einen Balken */
function satzStatHTML(p, ids, d){
  // Zahlen: nur diese Runde (seit dem letzten Speichern); Balken: Tageswerte wie in den gespeicherten Trainings
  var runde = { ex:0, saetze:0, vol:0, wdh:0 }, neuStart = false;
  ids.forEach(function(id){
    var h = satzHeute(id); if(satzBasisN(id) > 0) neuStart = true;
    if(!h) return; runde.ex++; runde.saetze += arbeitsSaetze(h).length; runde.vol += studioVolumen(h, id); runde.wdh += studioWdhSumme(h);
  });
  runde.vol = Math.round(runde.vol); runde.zeit = ids.reduce(function(a, id){ var h = satzHeute(id); return a + (h ? studioZeitSumme(h) : 0); }, 0);
  var key = einheitTagKey(), mitKg = d.vol > 0, nurZeit = !mitKg && !d.wdh && einheitZeit(d.ex) > 0, wert = function(x){ return mitKg ? (x.vol || 0) : nurZeit ? einheitZeit(x.ex) : (x.wdh || 0); };   // nur Zeit-Übungen: Zeit unter Spannung
  var frueher = einheitenListe().filter(function(x){ return (x.plan || "") === p.id && (x.tag !== key || x.zu); }).sort(function(a, b){ return a.at - b.at; }).slice(-5).map(wert);
  var reihe = frueher.concat([wert(d)]), mx = Math.max.apply(null, reihe) || 1;
  var zahlen = [[String(runde.ex), t("trUebungen")], [String(runde.saetze), t("stSetsAll")], [mitKg ? studioKg(runde.vol)+" kg" : nurZeit ? zeitSummeKurz(runde.zeit) : String(runde.wdh), t(mitKg ? "stVolGesamt" : nurZeit ? "stZeitGesamt" : "stWdhGesamt")],
    [d.dauer && !neuStart ? fmtDuration(d.dauer >= 60 ? Math.round(d.dauer/60)*60 : d.dauer) : "–", t("trDauer")]];
  return '<div class="satz-stat"><div class="satz-stat-zahlen">'+zahlen.map(function(z){ return '<div><b>'+esc(z[0])+'</b><span>'+esc(z[1])+'</span></div>'; }).join("")+'</div>'+
    '<div class="satz-stat-balken" role="img" aria-label="'+esc(t(mitKg ? "satzStatVol" : nurZeit ? "satzStatZeit" : "satzStatWdh"))+'">'+reihe.map(function(v, i){
      return '<i'+(i === reihe.length-1 ? ' class="jetzt"' : '')+' style="height:'+Math.max(8, Math.round(v/mx*100))+'%"></i>'; }).join("")+'</div>'+
    '<small class="satz-stat-text'+(saveOk ? '' : ' satz-stat-fehler')+'">'+esc(!saveOk ? t("speicherVoll") : frueher.length ? t(mitKg ? "satzStatVol" : nurZeit ? "satzStatZeit" : "satzStatWdh") : t("satzStatErster"))+'</small></div>';   // Test 28, M2: keine Erfolgsformulierung, wenn nicht gespeichert
}
/* Zusammenfassung: je Übung der beste Satz heute und der Vergleich mit der Einheit davor (Gewicht, sonst Wiederholungen) */
function satzVergleichHTML(ids){
  if(satzKontext.leicht) return '<div class="satz-vgls"><div class="satz-vgl"><span class="satz-vgl-n">'+esc(t("leichtAuswertung"))+'</span><span class="satz-vgl-b gleich">✓</span></div></div>';   // Leichtwoche: kein Vergleich, das ist geplante Erholung (Test 2, N4)
  var zeilen = [];
  function sek1(s){ return s[4] === 1 ? satzJeWdh(s) : s[1]; }   // Zeit-Übung: gehalten wird je Wiederholung
  function top(l){ var b = null; arbeitsSaetze(l).forEach(function(s){ if(!b || s[0] > b[0] || (s[0] === b[0] && (sek1(s) > sek1(b) || (sek1(s) === sek1(b) && s[1] > b[1])))) b = s; }); return b; }
  function wdhSumme(l){ return arbeitsSaetze(l).reduce(function(a, s){ return a + s[1]; }, 0); }
  ids.forEach(function(id){
    var ex = findExercise(id), e = studioEintrag(id), log = (e && e.log) || [];
    var h = studioOffen(e);   // nur diese Runde, nicht die Summe des Tages
    var gem = h ? gemachteSaetze(h) : [], gut = h ? arbeitsSaetze(h).length : 0;
    if(!ex || !gem.length) return;
    var quote = gut < gem.length ? '<small class="satz-vgl-q">'+esc(t("satzBestanden", { x:gut, n:gem.length }))+'</small>' : "";   // nicht bestandene Zeit-Sätze
    if(!gut){ zeilen.push('<div class="satz-vgl"><span class="satz-vgl-n">'+esc(tplText(ex.name))+'</span><span class="satz-vgl-w">'+esc(gem.map(satzText).join(" · "))+quote+'</span></div>'); return; }
    var vor = null; for(var i = log.indexOf(h) - 1; i >= 0; i--){ if(arbeitsSaetze(log[i]).length && rundeNachZeit(log[i]) === rundeNachZeit(h)){ vor = log[i]; break; } }   // Zeit gegen Zeit, Wiederholungen gegen Wiederholungen
    var b = top(h), sek = b[4] === 1, w = sek ? satzZeitZahl(b).replace("×", " × ")+" s" : b[1], text = b[0] > 0 ? studioKg(b[0])+" kg × "+w : sek ? w : w+" "+t("stReps"), badge = t("satzErstes"), kl = "neu";
    if(vor){
      var bv = top(vor), dKg = Math.round((b[0] - bv[0])*100)/100, dW = wdhSumme(h) - wdhSumme(vor);
      if(studioAssistiert(id)) dKg = -dKg;   // assistiert: weniger Unterstützung ist der Fortschritt
      if(b[0] > 0 && dKg !== 0){ badge = (dKg > 0 ? "▲ +" : "▼ −")+studioKg(Math.abs(dKg))+" kg"; kl = dKg > 0 ? "hoch" : "runter"; }
      else if(sek){   // Test 30, 4: nach Zeit zählt der beste Satz, nicht die Summe aller Sätze
        var dS = Math.round((sek1(b) - sek1(bv))*10)/10 || b[1] - bv[1];
        badge = dS ? (dS > 0 ? "▲ " : "▼ ")+t(dS > 0 ? "satzMehrS" : "satzWenigerS", { n:studioKg(Math.abs(dS)) }) : "= "+t("satzGleich"); kl = dS > 0 ? "hoch" : dS < 0 ? "runter" : "gleich";
      }
      else if(arbeitsSaetze(h).length !== arbeitsSaetze(vor).length){   // Test 6 P8: andere Satzzahl → je Satz vergleichen, weniger Sätze ist kein Rückschritt
        var nH = arbeitsSaetze(h).length, nV = arbeitsSaetze(vor).length, dA = Math.round(wdhSumme(h)/nH - wdhSumme(vor)/nV);
        if(dA > 0){ badge = "▲ "+t("satzMehrW", { n:dA })+" / "+t("satzProSatz"); kl = "hoch"; }
        else { badge = nH < nV ? t("satzWenigerSaetze") : "= "+t("satzGleich"); kl = "gleich"; }
      }
      else if(dW !== 0){ badge = (dW > 0 ? "▲ " : "▼ ")+t(dW > 0 ? "satzMehrW" : "satzWenigerW", { n:Math.abs(dW) }); kl = dW > 0 ? "hoch" : "runter"; }
      else { badge = "= "+t("satzGleich"); kl = "gleich"; }
    }
    zeilen.push('<div class="satz-vgl"><span class="satz-vgl-n">'+esc(tplText(ex.name))+'</span><span class="satz-vgl-w">'+esc(text)+quote+'</span><span class="satz-vgl-b '+kl+'">'+esc(badge)+'</span></div>');
  });
  return zeilen.length ? '<div class="satz-vgls" aria-label="'+esc(t("satzZusammenfassung"))+'">'+zeilen.join("")+'</div>' : '';
}
function satzListe(p){
  var l = stPlanIds(p).slice();
  planFolge(p).forEach(function(q){ stPlanIds(q).forEach(function(id){ if(l.indexOf(id) < 0) l.push(id); }); });
  return l;
}
/* Zustand des geöffneten Satz-Trainings: Leichtwoche (weniger Sätze, keine Tipps) und die Tipps dieses Trainings (höchstens zwei, beim Öffnen festgelegt) */
var satzKontext = { leicht:false, tipps:{}, wartend:[], plan:null, rpe:{} };
/* Supersatz/Zirkel im Satz-Training (Test 4, Q2, Entscheidung Kevin): der Block der Übung in ihrem BLOC (auch in folgenden BLOCs) */
function satzBlockVon(id){
  var p = satzKontext.plan; if(!p) return null;
  var q = stPlanIds(p).indexOf(id) > -1 ? p : planFolge(p).filter(function(x){ return stPlanIds(x).indexOf(id) > -1; })[0];
  return q ? planBlockVon(q, id) : null;
}
function satzZielSaetze(id){ var n = studioZiel(id).saetze; return satzKontext.leicht ? leichtSaetze(n) : n; }
/* Eingetragenen Satz nachträglich ändern (2026-11-21, Kevin): Art, Anstrengung und Zeit-Marke bleiben, das Arbeitsgewicht der Runde folgt */
function satzAendern(id, q, kg, w){
  var l = studioOffen(studioEintrag(id)), x = l && l.s[satzBasisN(id) + q];
  if(!x) return false;
  satzSetzen(x, kg, w, id);   // ein nicht bestandener Satz ist mit der vollen Zeit bestanden
  var en = studioSchreib(id), ak = rundeArbeitsKg(l);
  if(ak != null) en.kg = ak;
  studioSpiegeln(id);
  trainingNachSatz(id);   // ein heute schon offener Trainingseintrag rechnet mit dem neuen Wert
  save();
  return true;
}
/* Eingetragenen Satz ganz löschen (Kevin 28.12., Wunsch eines Nutzers): das Arbeitsgewicht folgt der Runde; mit dem letzten Satz verschwindet die Runde */
function satzLoeschen(id, q){
  var l = studioOffen(studioEintrag(id)), i = satzBasisN(id) + q;
  if(!l || !l.s[i]) return false;
  var en = studioSchreib(id), g = studioEintragAlle(id);
  l.s.splice(i, 1);
  if(l.s.length){ var ak = rundeArbeitsKg(l); if(ak != null) en.kg = ak; if(en.kg !== undefined) studioSpiegeln(id); }
  else {
    var o = {}; o[id] = [l]; g.log.splice(g.log.indexOf(l), 1); ntVerlaufWeg(o);
    studioRundeZurueck(id, l);
  }
  studioPR = null; trainingNachSatz(id); save();
  return true;
}
/* Gewichtsvorschlag, Variante A „Minimal“ (2026-11-22, Kevin): Etikett mit X über dem passenden Feld, rotes i rechts unter der Figur öffnet die Erklärung.
   Gewicht und Wiederholungen übernimmt das Etikett direkt; Plateau, Satz mehr und Übungswechsel erst nach der Erklärung. */
function satzTippAmKg(tp){ return ["kg", "runter", "pause", "assist", "assistRunter"].indexOf(tp.art) > -1 && tp.kg != null; }
function satzTippDirekt(tp){ return !tp.naechste && ["plateau", "satz", "variante", "varianteWdh", "stufeZurueck", "stufeHinweis"].indexOf(tp.art) < 0; }
function satzTippLabel(tp){ return satzTippAmKg(tp) ? (tp.art === "kg" || tp.art === "assist" ? "↑ " : "↓ ")+studioKg(tp.kg)+" kg" : studioTippKurz(tp).replace(/^([↑↓≈] )(Vorschlag|Suggestion): /, "$1"); }
function satzTippIHTML(){ return '<button type="button" class="satz-tipp-i" data-satztippinfo aria-label="'+esc(t("tippWarum"))+'"><span>i</span></button>'; }
function satzFeldKopf(label, tp, hier, hatFigur){
  if(!tp) return '<label>'+esc(label)+'</label>';
  if(!hier) return '<div class="satz-feldkopf"><label>'+esc(label)+'</label></div>';
  var nein = studioTippNein(tp), ab = studioTippSicher(tp);
  return '<div class="satz-feldkopf hat-tipp"><label class="satz-fk-label">'+esc(label)+'</label><span class="satz-fk-tipp">'+
    '<button type="button" class="satz-pille'+(ab ? ' runter' : '')+'" '+(satzTippDirekt(tp) ? 'data-satztipp' : 'data-satztippinfo')+' aria-label="'+esc(satzTippLabel(tp))+'"><span>'+esc(satzTippLabel(tp))+'</span></button>'+
    (hatFigur ? '' : satzTippIHTML())+
    (nein ? '<button type="button" class="satz-tipp-x" data-satznein aria-label="'+esc(t(nein))+'">&times;</button>' : '')+'</span></div>';
}
/* Derselbe Vorschlag auf Übungskarte und in der BLOC-Ansicht: Etikett, rotes i, X in einer Zeile. a: Attribute für ja, nein, info */
function vorschlagZeileHTML(tp, a){
  var nein = studioTippNein(tp), ab = studioTippSicher(tp);
  return '<span class="vorschlag-zeile"><button type="button" class="satz-pille'+(ab ? ' runter' : '')+'" '+(satzTippDirekt(tp) ? a.ja : a.info)+' aria-label="'+esc(satzTippLabel(tp))+'"><span>'+esc(satzTippLabel(tp))+'</span></button>'+
    '<button type="button" class="satz-tipp-i" '+a.info+' aria-label="'+esc(t("tippWarum"))+'"><span>i</span></button>'+
    (nein ? '<button type="button" class="satz-tipp-x" '+a.nein+' aria-label="'+esc(t(nein))+'">&times;</button>' : '')+'</span>';
}
/* Gleiche Sätze zusammengefasst: „3 × 10 · 40 kg“; sonst leer */
function satzGleichText(l){
  var s = (l && l.s) || [], x = s[0];
  if(s.length < 2 || !(x[0] > 0) || x[4] === 1) return "";
  var gleich = s.every(function(q){ var ty = satzTyp(q); return q[0] === x[0] && q[1] === x[1] && q[4] !== 1 && ty !== "w" && ty !== "d" && ty !== "x"; });
  return gleich ? s.length+" × "+x[1]+" · "+studioKg(x[0])+" kg" : "";
}
function satzTippSheet(id, tp, ja, nein){
  var b = studioBereich(id), letzte = studioLetzte(id, false), inhalt, titel = satzTippAmKg(tp) ? t("tippWarumKg", { kg:studioKg(tp.kg) }) : t("tippWarum");
  function schritt(nr, kopf, text){ return '<li><i>'+nr+'</i><div><b>'+esc(kopf)+'</b><span>'+esc(text)+'</span></div></li>'; }
  if(tp.art === "kg" && !tp.zeitNeu){
    var sText = letzte ? (satzGleichText(letzte) || letzte.s.map(function(x){ return satzText(x).replace("×", " × "); }).join(" · ")) : "";
    inhalt = '<ol>'+schritt(1, t("tippErkl1T"), t("tippErkl1", { min:b.min, max:b.max }))+schritt(2, t("tippErkl2T"), t("tippErkl2", { s:sText }))+
      schritt(3, t("tippErkl3T"), t("tippErkl3", { d:studioKg(Math.round((tp.kg - tp.alt)*100)/100), p:tp.prozent, kg:studioKg(tp.kg) }))+
      schritt(4, t("tippErkl4T"), t("tippErkl4", { min:tp.min, max:tp.max0 }))+'</ol>'+
      (tp.rpeLeicht || tp.gross ? '<p class="stt-text">'+esc((tp.rpeLeicht ? t("tippRpeLeicht") : "")+(tp.rpeLeicht && tp.gross ? " " : "")+(tp.gross ? t("tippGross") : ""))+'</p>' : '');
  } else inhalt = '<p class="stt-text">'+esc(studioSteigerTippText(tp))+'</p>';
  var ov = document.createElement("div"); ov.className = "confirm-overlay satz-tipp-sheet"; ov.style.zIndex = 99999;
  ov.innerHTML = '<div class="confirm-sheet" role="dialog" aria-label="'+esc(titel)+'"><div class="stt-kopf"><h3>'+esc(titel)+'</h3><button type="button" class="stt-zu" data-zu aria-label="'+esc(t("close"))+'">&times;</button></div>'+inhalt+
    (satzTippAmKg(tp) ? '<div class="stt-notiz"><b>'+esc(t("tippGewichtFehlt"))+'</b> '+esc(t("tippGewichtFehltText"))+'</div>' : '')+
    '<div class="stt-kn"><button type="button" class="stt-ja" data-ja>'+esc(satzTippAmKg(tp) ? t("tippKgUebernehmen", { kg:studioKg(tp.kg) }) : t("tippUebernehmen"))+'</button>'+
    (nein && studioTippNein(tp) ? '<button type="button" class="stt-nein" data-nein>'+esc(t(studioTippNein(tp)))+'</button>' : '')+'</div></div>';
  document.body.appendChild(ov);
  function zu(){ ov.remove(); }
  ov.addEventListener("click", function(e){ if(e.target === ov) zu(); });
  ov.querySelector("[data-zu]").addEventListener("click", zu);
  ov.querySelector("[data-ja]").addEventListener("click", function(){ zu(); ja(); });
  var n = ov.querySelector("[data-nein]"); if(n) n.addEventListener("click", function(){ zu(); nein(); });
}
/* Design Neu (2026-12-07, Kevin: „Satz für Satz“ wie im Entwurf): die Sätze als Glas-Tabelle Satz · Wdh. · Gewicht mit Haken. Erledigte Zeilen antippen
   öffnet sie zum Ändern (data-satzedit wie bisher); die offene Zeile (nächster Satz bzw. der geänderte) enthält die bekannte Eingabe mit − / +.
   Geplante Sätze stehen blass mit dem Vorschlag. Nur mit data-stil="ivory", sonst bleibt die Satzleiste. */
function satzTabelleAn(){ return document.documentElement.getAttribute("data-stil") === "ivory"; }
function satzTabelleHTML(id, h, z, v, bearb, koerper, zeitE, eingabe){
  var fertigeAnzahl = h ? h.s.length : 0, n = Math.min(Math.max(z.saetze, fertigeAnzahl + (bearb < 0 ? 1 : 0)), 12), offen = bearb > -1 ? bearb : fertigeAnzahl;
  function wTxt(w, s){ return '<b>'+esc(w)+(s ? '<small>s</small>' : '')+'</b>'; }
  function kgTxt(kg){ return koerper ? '<b class="leer">–</b>' : '<b>'+esc(studioKg(kg))+'<small>kg</small></b>'; }
  var o = '<div class="satz-tab satz-saetze" role="group" aria-label="'+esc(fertigeAnzahl+" / "+z.saetze)+'">'+
    '<div class="st-zeile st-kopf" aria-hidden="true"><span>'+esc(t("satzTabSatz"))+'</span><span>'+esc(t(zeitE ? "planArbeit" : "stReps"))+'</span><span>'+esc(koerper ? "" : t("satzTabGewicht"))+'</span><span></span></div>';
  for(var q = 0; q < n; q++){
    var s = h && h.s[q];
    if(q === offen){
      o += '<div class="st-zeile st-offen'+(s ? ' bearb' : '')+'"><span class="st-nr">'+esc(t("satzNr", { n:q + 1 }))+(q >= z.saetze ? ' · '+esc(t("satzOptional")) : '')+'</span>'+eingabe+'</div>';
    } else if(s){
      o += '<button type="button" class="st-zeile an" data-satzedit="'+q+'" aria-pressed="false" aria-label="'+esc(t("satzAendern", { n:q + 1, w:satzText(s).replace("×", " × ") }))+'">'+
        '<span class="st-nr">'+(q + 1)+'</span>'+wTxt(s[4] === 1 ? satzZeitZahl(s) : s[1], s[4] === 1)+kgTxt(s[0])+(satzVerfehlt(s) ? '<span class="st-ok x" aria-hidden="true">✕</span>' : '<span class="st-ok an" aria-hidden="true">✓</span>')+'</button>';
    } else {
      o += '<div class="st-zeile plan"><span class="st-nr">'+(q + 1)+'</span>'+wTxt(zeitE ? (studioTimer(id).n > 1 ? studioTimer(id).n+"×" : "")+studioTimer(id).work : v.wdh, zeitE)+kgTxt(v.kg)+'<span class="st-ok" aria-hidden="true"></span></div>';
    }
  }
  return o+'</div>';
}
/* Pausen-Ring (Kevin 2026-12-07, Entwurf „Läuft.“): während der Pause steht statt der Figur ein runder Countdown mit Höhenlinien,
   „Pause“, die Restzeit fein und groß, „Dann Satz n“. Antippen von „Überspringen“ beendet die Pause. Nur im Design Neu. */
function satzRingHTML(){
  return '<div class="satz-ring" hidden><div class="sr-lu"><svg class="sr-svg" viewBox="0 0 120 120" aria-hidden="true"><circle class="sr-spur" cx="60" cy="60" r="54"/>'+
    '</svg><div class="sr-fort">'+ringBogen()+'</div><div class="sr-in"><span class="sr-k">'+esc(t("stPause"))+'</span><b class="sr-zahl" aria-live="off"></b>'+
    '<span class="sr-k sr-dann"></span></div></div><button type="button" class="sr-skip" data-ringskip>'+esc(t("stSkip"))+'</button></div>';
}
var SATZ_RING_NACH = 3000;
function satzRingSetzen(karte, rest, vorbei){
  var r = karte && karte.querySelector(".satz-ring"); if(!r) return;
  var h = satzHeute(karte.getAttribute("data-id")), n = (h ? h.s.length : 0) + 1, d = studioPause && studioPause.dauer ? studioPause.dauer : 90000;
  r.hidden = false; r.classList.toggle("vorbei", !!vorbei);
  r.querySelector(".sr-zahl").textContent = vorbei ? "0:00" : fmtTime(Math.max(0, Math.ceil(rest/1000)));
  /* S4: Pausenuhr und Hauptknopf sagen dasselbe - sind die Ziel-Sätze drin, steht „Dann nächste Übung“ (bzw. „Dann fertig“ bei der letzten) statt „Dann Satz 4“ */
  var id = karte.getAttribute("data-id"), alle = karte.parentNode ? karte.parentNode.children.length : 1, letzte = +karte.getAttribute("data-satzk") >= alle - 1;
  var dann = n > satzZielSaetze(id) ? t(letzte ? "satzRingDannFertig" : "satzRingDannUebung") : t("satzRingDann", { n:n });
  r.querySelector(".sr-dann").textContent = vorbei ? t("stPauseEnd") : dann;
  ringLauf(r.querySelector(".sr-fort"), d, vorbei ? 0 : rest, !vorbei);
  /* Kevin 18.12.: nach dem Ende kurz „0:00“, dann macht der Kreis der bewegten Übung wieder Platz (vorher blieb er bis zum nächsten Satz stehen) */
  if(vorbei) setTimeout(function(){
    if(!r.classList.contains("vorbei")) return;
    r.hidden = true; var p = karte.querySelector(".satz-pause"); if(p) p.hidden = true;
  }, SATZ_RING_NACH);
}
/* Test 25b, N1/N3: im Satz-Training sichtbar, dass „Rücksicht auf“ getauscht hat (statt ~~Original~~ mit i) oder dass eine gesperrte Übung schon begonnen ist */
function satzSchonHTML(id, i){
  var p = satzKontext.plan || (stPlanAktiv ? stPlanFind(stPlanAktiv) : null), it = p && typeof stPlanSchonItem === "function" ? stPlanSchonItem(p, id) : null;
  if(!it) return "";
  return '<div>'+schonZeileHTML(it, "s"+i, "satz-rs")+'</div>';
}
/* Display bleibt an, solange das Satz-Training offen ist (Kevin 19.12.) */
var satzWachSperre = null, satzWachUhr = 0;
function satzWachHolen(){
  if(nativWach("satz", true) || !("wakeLock" in navigator)) return;
  navigator.wakeLock.request("screen").then(function(wl){
    if(document.getElementById("satzRoot")) satzWachSperre = wl; else wl.release().catch(function(){});
  }).catch(function(){});
}
function satzWach(){
  satzWachHolen();
  if(satzWachUhr) return;
  satzWachUhr = setInterval(function(){
    if(document.getElementById("satzRoot")) return;
    clearInterval(satzWachUhr); satzWachUhr = 0;
    if(!nativWach("satz", false) && satzWachSperre){ satzWachSperre.release().catch(function(){}); satzWachSperre = null; }
  }, 1000);
}
document.addEventListener("visibilitychange", function(){ if(document.visibilityState === "visible" && document.getElementById("satzRoot")) satzWachHolen(); });

/* Die Wahl „Zeit / Wiederholungen“ im BLOC gilt; ohne Wahl entscheidet wie bei der Steigerung der letzte Eintrag */
function satzZeitArt(id){ return studioNachZeit(id); }
/* Zeile unter dem Kreis: „2 Sätze × 5 × 10 s · Pause 5 s · Satzpause 30 s“ */
function satzIvZeileText(id, saetze, w, seite){
  var tm = studioTimer(id), x = { n:tm.n, work:w, np:tm.np, rest:tm.rest };
  return zeitFormel(satzName(saetze), x, seite)+" · "+zeitPausen(x);
}
/* Zeit-Übung: derselbe Kreis mit bewegter Figur wie im Timer, darunter die Durchgänge (erledigte antippen = ändern) */
function satzIvHTML(id, h, z, koerper, hatFigur, ex, w){
  var da = h ? h.s.length : 0, n = Math.min(Math.max(z.saetze, da), 12), punkte = "";
  for(var q = 0; q < n; q++) punkte += q < da ? '<button type="button" class="'+(satzVerfehlt(h.s[q]) ? 'x' : 'an')+'" data-satzedit="'+q+'" aria-label="'+esc(t("satzAendern", { n:q + 1, w:satzText(h.s[q]).replace("×", " × ") }))+'">'+(satzVerfehlt(h.s[q]) ? '✕' : '✓')+'</button>' : '<i>'+(q + 1)+'</i>';
  return '<div class="satz-iv"><div class="ring-wrap mit-figur satz-iv-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="ring-bg" cx="60" cy="60" r="54"/></svg>'+
    (hatFigur ? (ILLU[id] ? illuHTML(id, "pl-vorschau", false, "wechsel") : '<span class="ex-symbol big satz-iv-sym">'+exSymbol(ex)+'</span>') : '')+
    '<div class="time">'+esc(fmtTime(w))+'</div></div>'+
    '<div class="satz-iv-zeile">'+esc(satzIvZeileText(id, z.saetze, w, ex.perSide))+'</div>'+
    '<div class="satz-iv-punkte">'+punkte+'</div></div>';
}
/* „Los“: der normale Timer läuft, jeder Satz wird eingetragen (zeitSatzSchritt), danach geht es zurück ins Training. s.n: Sätze, s.w: Sekunden je Wiederholung */
function satzIntervallStart(s){
  var ex = findExercise(s.id), tm = studioTimer(s.id), b = zeitBlock(ex, s.n, { n:tm.n, work:s.w, np:tm.np, rest:tm.rest });
  studioPauseStop();
  launchPlayer(libQuickWorkout([b], 0, tplText(ex.name), "studio-"+s.id), null);
  playerState.satz = s;
  playerState.logged = true;   // kein eigener Timer-Eintrag im Verlauf: es zählen die Sätze
}
/* Aus dem Timer: Arbeits-Schritt i ist vorbei, restMs hätten noch gefehlt. Am Ende des Satzes entscheidet die gehaltene Zeit aller Wiederholungen und
   Seiten zusammen (zeitSatzWert): bestanden, nicht bestanden mit der echten Zeit oder kein Satz. Jeder Satz wird höchstens einmal eingetragen,
   auch wenn man über die Übungsleiste zurückspringt. */
function zeitSatzSchritt(i, restMs){
  var ps = playerState, st = ps.steps[i], z = ps.satz || ps.bloc || ps.frei, id = ps.satz ? ps.satz.id : st && st.ex;
  if(!st || !st.je || !z || (!ps.satz && exIsStretch(id))) return;   // Dehnen im BLOC bleibt ohne Sätze
  var g = ps.gehalten || (ps.gehalten = {}), drin = ps.satzDrin || (ps.satzDrin = {}), ist = 0, soll = 0;
  g[i] = Math.round(Math.max(0, st.duration*1000 - Math.max(0, restMs)));
  if(!st.satzEnde || drin[i]) return;
  for(var q = st.satzAb; q <= i; q++) if(ps.steps[q].phase === "work"){ soll += ps.steps[q].duration*1000; ist += g[q] || 0; }
  var wert = zeitSatzWert(ist, soll, st.seiten, st.je);
  if(!wert) return;
  drin[i] = 1;
  studioSatzLog(id, ps.satz ? ps.satz.kg : studioNurBlock(findExercise(id)) ? 0 : studioArbeitsKg(id), wert.sek, true, 0, wert);
  if(z.leicht){ var l = studioOffen(studioEintrag(id)); if(l) l.leicht = true; save(); }
  z.fertig++;
  if(!saveOk && !document.querySelector(".toast-knopf")) speicherVollMelden();
}
/* Test 30, 1: ein BLOC „Mit Timer“ trägt seine Sätze genauso ein (zeitSatzSchritt über playerState.bloc) und speichert am Ende ein Training.
   Aufwärm- und Dehn-BLOCs bleiben reine Timer. */
function blocTimerVon(source){
  var mw = source && source.type === "mine" ? findMy(source.id) : null, p = mw && mw.fromPlan ? stPlanFind(mw.fromPlan) : null;
  return p && !progTeilNeben("plan:"+p.id) ? { plan:p.id, leicht:planLeichtHeute(p.id), fertig:0 } : null;
}
/* Ende oder Abbruch: das Training genau einmal speichern. true = erledigt, der Timer schreibt keinen eigenen Eintrag in den Verlauf.
   Abgebrochen unter der Hälfte bleibt der Termin im Kalender offen, und BLOC fragt nach (uhrTerminFragen) */
function blocTimerSpeichern(partial){
  var ps = playerState, b = ps && ps.bloc, p = b && b.fertig ? stPlanFind(b.plan) : null;
  if(!p) return false;
  var alt = stPlanAktiv, jetzt = Date.now(), dur = 0, soll = 0, dehn = [];
  ps.logged = true; stPlanAktiv = p.id;
  try{
    var ids = planKetteIds(p), von = trainingStart(ids);
    if(!von) return true;   // schon gespeichert (Training fortgesetzt oder nachgetragen)
    ps.steps.forEach(function(st, i){
      soll += st.duration || 0; if(i < ps.idx || st.phase === "done") dur += st.duration || 0;
      if(i < ps.idx && st.phase === "work" && st.ex && exIsStretch(st.ex) && dehn.indexOf(st.ex) < 0) dehn.push(st.ex);
    });
    var h = (state.db.history || []).filter(function(x){ return x && x.studio; }).pop();
    if(h && jetzt - (h.studio + (h.dur || 0)*1000) < 600000){   // die Zeit des Timers statt „erster bis letzter Satz“
      h.studio = h.at = Math.min(h.studio, Math.max((+state.db.settings.rundeZu || 0) + 1, jetzt - dur*1000)); h.dur = Math.max(1, Math.round((jetzt - h.studio)/1000));
      dehn.forEach(function(id){ if(h.ex.indexOf(id) < 0) h.ex.push(id); });
    }
    var ab = partial && soll ? Math.min(99, Math.round(100*dur/soll)) : 100, te = ab < TIMER_AB ? uhrTermin({ tag:einheitTagKey(von), plan:p.id }) : null, n = einheitenListe().length;
    var e = trainingSpeichern({ plan:p, ids:ids }, null);
    if(e && ab < TIMER_AB && einheitenListe().length > n){
      if(e.termin) te = kalFinde(e.termin);
      if(te){ delete e.termin; e.terminOffen = te.id; e.terminFrage = 1; e.anteil = ab; }
    }
    satzBasisSetzen(ids, p);
    if(!saveOk) speicherVollMelden();
  } finally { stPlanAktiv = alt; }
  return true;
}
/* Wohin nach einem Satz: im Supersatz oder Zirkel ohne Pause zur nächsten Übung, nach der letzten die Pause und zurück an den Anfang. pause = Übung, bei der die Pause steht (null = keine) */
function satzNach(id, ids){
  var bl = satzBlockVon(id), hier = ids.indexOf(id); if(!bl) return { i:hier, pause:id };
  var kb = bl.ids.indexOf(id), erste = bl.ids[0]; if(kb < bl.ids.length - 1) return { i:ids.indexOf(bl.ids[kb + 1]), pause:null };
  var h = satzHeute(erste), offen = !h || h.s.length < satzZielSaetze(erste);
  return offen ? { i:ids.indexOf(erste), pause:erste } : { i:hier, pause:id };
}
/* Ende des Intervalls: „Übung geschafft!“ nur, wenn wirklich alle Sätze drin sind (Test 30, 27) */
function satzIvEndeText(s){
  var h = satzHeute(s.id);
  return !s.fertig ? t("satzNochNichts") : h && h.s.length >= satzZielSaetze(s.id) ? t("satzIvGeschafft") : t("satzIvEingetragen", { n:satzName(s.fertig) });
}
/* Zurück aus dem Timer: Pause und Wechsel wie beim Eintragen von Hand */
function satzIvZurueck(s){
  if(s.frei){ renderFreiSatz(s.id); if(s.fertig) showToast(t("satzIvEingetragen", { n:satzName(s.fertig) })); return; }
  var p = stPlanFind(s.plan); if(!p){ go("#katalog"); return; }
  satzKontext.plan = p;
  var ids = satzListe(p), ziel = s.i, pauseId = null;
  if(satzBlockVon(s.id) && s.fertig){ var nach = satzNach(s.id, ids); ziel = nach.i; pauseId = nach.pause; }
  if(pauseId) studioPauseStart(pauseId, satzPauseSek(s.id));
  renderSatzTraining(p.id, ziel);
  if(s.fertig) showToast(t("satzIvEingetragen", { n:satzName(s.fertig) }));
}
/* Erstes Mal (Kevin 29.12.): auf der Karte selbst wählen, ob die Übung in Wiederholungen oder nach Zeit läuft, und die eigenen Zielwerte eintragen.
   Es sind dieselben Werte wie in der BLOC-Karte; sobald ein Satz drin ist, verschwindet das Kästchen. */
function satzErstesMal(id){ return !satzHeute(id) && !studioLetzte(id, false) && !(studioEintrag(id) || {}).probe; }
function satzZielHTML(id){
  var mehr = !!satzKontext.zielAuf;   // Freies Training: über den Stift jederzeit, dazu Pause und Notiz (im BLOC stehen sie auf der BLOC-Seite)
  if(!satzErstesMal(id) && !mehr) return "";
  var zeit = satzZeitArt(id), z = studioZiel(id), tm = studioTimer(id);
  function feld(art, wert, max, schritt, label){
    return '<div class="sg-f"><span>'+esc(label)+'</span><div class="sg-zaehler" data-zielfeld="'+art+'" data-max="'+max+'" data-schritt="'+schritt+'"><button type="button" data-zielm aria-label="&minus;">&minus;</button>'+
      '<input type="text" inputmode="numeric" value="'+wert+'" aria-label="'+esc(t("stGoal")+" "+label)+'"><button type="button" data-zielp aria-label="&plus;">&plus;</button></div></div>';
  }
  return '<div class="sg-zeile sz-ziel" role="group" aria-label="'+esc(t("szZielTitel"))+'"><div class="sz-kopf"><b>'+esc(t("szZielTitel"))+'</b>'+
      (satzHeute(id) ? '' : '<div class="seg-row pz-einheit" role="group">'+["wdh", "zeit"].map(function(u){ var an = (u === "zeit") === zeit;
        return '<button type="button" data-zieleinheit="'+u+'" class="'+(an ? 'active' : '')+'" aria-pressed="'+an+'">'+esc(t(u === "zeit" ? "planEinheitZeit" : "planEinheitWdh"))+'</button>'; }).join("")+'</div>')+'</div>'+
    '<div class="sg-felder">'+feld("saetze", z.saetze, 20, 1, t("planSaetze"))+(zeit ? feld("work", tm.work, 600, 5, t("planArbeit")) : feld("wdh", z.wdh, 100, 1, t("stReps")))+(mehr ? feld("pause", satzPauseSek(id), 600, 15, t("stPause")+" (s)") : '')+'</div>'+
    (mehr ? '<textarea class="sz-notiz" rows="2" aria-label="'+esc(t("stNote"))+'" placeholder="'+esc(t(exIstStudio(findExercise(id)) ? "stNotePh" : "stNotePhFrei"))+'">'+esc((studioEintrag(id) || {}).notiz || "")+'</textarea>' : '')+'</div>';
}
/* neu(art): nach einer Änderung ("einheit" oder "wert") die Karte neu aufbauen */
function satzZielBinden(k, id, neu){
  var box = k.querySelector(".sz-ziel"); if(!box) return;
  var notiz = box.querySelector(".sz-notiz"); if(notiz) notiz.addEventListener("input", function(){ studioSchreib(id).notiz = notiz.value; save(); });
  box.querySelectorAll("[data-zieleinheit]").forEach(function(b){ b.addEventListener("click", function(){
    var u = b.getAttribute("data-zieleinheit"); if((u === "zeit") === satzZeitArt(id)) return;
    vibrate(12); einheitSetzen(id, u); neu("einheit");
  }); });
  box.querySelectorAll("[data-zielfeld]").forEach(function(f){
    var art = f.getAttribute("data-zielfeld"), max = +f.getAttribute("data-max"), schritt = +f.getAttribute("data-schritt"), inp = f.querySelector("input"), vor = parseInt(inp.value), min = art === "work" ? 5 : art === "pause" ? 0 : 1;
    function los(v){
      v = Math.max(min, Math.min(max, isFinite(v) && (v || art === "pause") ? Math.round(v) : vor)); inp.value = v; if(v === vor) return; vor = v;
      (art === "saetze" && satzBlockVon(id) ? satzBlockVon(id).ids : [id]).forEach(function(x){   // im Supersatz haben alle Übungen gleich viele Runden
        var e = studioSchreib(x); e.manuell = Date.now();
        if(art === "pause"){ if(satzZeitArt(x)) e.timer = Object.assign({}, e.timer, { rest:v }); else { e.pause = v; if(e.timer) delete e.timer.rest; } }
        else if(art === "work"){ var alt = e.timer || {}; e.timer = {}; ["reps", "work", "rest", "n", "np"].forEach(function(q){ if(alt[q] != null) e.timer[q] = alt[q]; }); e.timer.work = v; }
        else { e.ziel = e.ziel || {}; e.ziel[art] = v; }
        studioSpiegeln(x);
      });
      save(); neu("wert", art);
    }
    f.querySelector("[data-zielm]").addEventListener("click", function(){ vibrate(12); los((parseInt(inp.value) || (art === "pause" ? 0 : vor)) - schritt); });
    f.querySelector("[data-zielp]").addEventListener("click", function(){ vibrate(12); los((parseInt(inp.value) || (art === "pause" ? 0 : vor)) + schritt); });
    inp.addEventListener("focus", function(){ inp.select(); });
    inp.addEventListener("change", function(){ los(parseInt(inp.value)); });
  });
}
function satzKarteHTML(id, i, n){
  var ex = findExercise(id);
  if(!ex) return "";
  var koerper = studioNurBlock(ex), z0 = studioZiel(id), z = { saetze:satzZielSaetze(id), wdh:z0.wdh, schritt:z0.schritt }, e = studioEintrag(id) || {}, b = studioBereich(id);
  var h = satzHeute(id), zeitE = satzZeitArt(id), tmZ = studioTimer(id);
  var v = studioVorschlag(id), letzte = studioLetzte(id, false), fertig = h && h.s.length >= z.saetze, lang = currentLang() === "en" ? 1 : 0;
  if(e.kg != null && !h) v.kg = e.kg;
  var zeitStart = h && h.s.length && h.s[h.s.length-1][4] === 1 ? v.wdh : tmZ.work;   // Zeit: Sekunden je Wiederholung wie im letzten Satz heute, sonst die Arbeitszeit der Übung
  var info = EX_INFO[id], frei = !!satzKontext.frei;
  var bearb = satzKontext.bearbeiten && satzKontext.bearbeiten.id === id ? satzKontext.bearbeiten.q : -1, bs = bearb > -1 && h ? h.s[bearb] : null;   // gerade geänderter Satz
  if(!bs) bearb = -1;
  var iv = zeitE && !bs;   // Zeit-Übung: Intervall mit „Los“ statt Satz für Satz eintragen (Kevin 19.12.)
  var tp = h ? null : satzKontext.tipps[id], hatFigur = !!ILLU[id] || !!ex.custom, tippKg = !!tp && !koerper && satzTippAmKg(tp);
  return '<section class="satz-karte" data-satzk="'+i+'" data-id="'+esc(id)+'" aria-label="'+esc((i+1)+"/"+n+" "+tplText(ex.name))+'">'+
    '<div class="satz-glas">'+
      '<div class="satz-kopf"><div class="satz-kopf-t"><h2 class="satz-name">'+esc(tplText(ex.name))+'</h2>'+satzSchonHTML(id, i)+
        '<div class="satz-unter">'+(kachelMuskel(ex) ? '<div class="satz-mus">'+kachelMuskel(ex)+'</div>' : '')+'<div class="satz-ziel">'+esc(t("stGoal"))+' <b>'+satzName(z.saetze)+' × '+(zeitE ? (tmZ.n > 1 ? tmZ.n+' × ' : '')+tmZ.work+' s'+(ex.perSide ? ' '+t("perSide") : '') : b.min+'–'+b.max)+'</b>'+(e.kg != null && !koerper ? ' · <b>'+studioKg(e.kg)+' kg</b>' : '')+'</div>'+
          (frei ? '<button type="button" class="satz-stift" data-zielauf aria-expanded="'+!!satzKontext.zielAuf+'" aria-label="'+esc(t("szZielTitel"))+'">'+svgIcon(ICON_EDIT)+'</button>' : '')+'</div>'+
        (fertig ? '<div class="satz-done">✓ '+esc(t("satzAbgeschlossen"))+'</div>' : '')+'</div>'+
        (info ? '<button type="button" class="info-btn" data-satzinfo="'+esc(id)+'" aria-label="'+esc(t("info"))+'">i</button>' : '')+'</div>'+
      (info ? '' : griffHTML(id))+
      (satzTabelleAn() ? satzRingHTML() : '')+   // mit Info-Fenster stehen Griff, Ausführung und Haltung dort
      (iv ? satzIvHTML(id, h, z, koerper, hatFigur, ex, zeitStart) : '')+
      (!iv && hatFigur ? '<div class="satz-figur'+(tp ? ' mit-i' : '')+'"><div class="satz-figbox">'+(ILLU[id] ? illuHTML(id, "satz-illu", false, "wechsel") : '<span class="ex-symbol big">'+exSymbol(ex)+'</span>')+(tp ? satzTippIHTML() : '')+'</div></div>' : '')+
      (!h && satzKontext.wartend.indexOf(id) > -1 ? '<div class="satz-hinweis">'+esc(t("tippWartet"))+'</div>' : '')+
      (satzKontext.leicht ? '<div class="satz-hinweis">'+esc(t("leichtHinweis", { n:z.saetze }))+' <button type="button" class="satz-leicht-aus" data-leichtaus>'+esc(t("leichtAus"))+'</button></div>' : '')+
      (satzKontext.danach && satzKontext.danach[id] ? '<div class="satz-hinweis satz-danach">'+esc(t("leichtDanach", { n:tplText(findExercise(satzKontext.danach[id]).name) }))+'</div>' : '')+
      satzZielHTML(id)+
      /* Startgewicht beim ersten Mal (Kevin 17.12.): Kästchen statt Textstreifen; Einsteiger sehen den Hinweis und die Zeile eingeklappt */
      (v.erstes && !h && sgMoeglich(id) ? (e.probe ? '<div class="satz-hinweis">'+esc(t("sgProbe"))+'</div>' :
        (trainerNiveau() === "einsteiger" ? '<div class="satz-hinweis">'+esc(t("erstesMalHinweis", { n:b.max }))+'</div>' : '')+sgZeileHTML(id, "karte", trainerNiveau() !== "einsteiger")) :
        (v.erstes && !koerper && !zeitE && !h && !info ? '<div class="satz-hinweis">'+esc(t("erstesMalHinweis", { n:b.max }))+'</div>' : ''))+
      (v.probe && !bs ? '<div class="satz-hinweis">'+esc(t("sgAusProbe", { kg:studioKg(v.kg) }))+'</div>' : '')+
      (letzte ? '<div class="satz-zeile"><span>'+esc(t("stLetztes"))+'</span>'+(satzGleichText(letzte) ? [letzte.s[0]] : letzte.s).map(function(x){
        var txt = esc(satzGleichText(letzte) || satzText(x).replace("×", " × "));
        if((x[4] === 1) !== zeitE) return '<span class="satz-chip">'+txt+'</span>';
        return '<button type="button" class="satz-chip'+(satzVerfehlt(x) ? ' x' : '')+'" data-ukg="'+x[0]+'" data-uw="'+(zeitE ? satzArbeitS(x) : x[1])+'" aria-label="'+esc(t("stUebernehmen"))+' '+txt+'">'+txt+'</button>'; }).join("")+'</div>' : '')+

      (function(){ var bl = satzBlockVon(id); if(!bl) return ''; var k2 = bl.ids.indexOf(id), letzte = k2 === bl.ids.length - 1, nx = findExercise(bl.ids[(k2 + 1) % bl.ids.length]);
        return '<div class="satz-hinweis satz-block"><b>'+esc(t(blockArt(bl.ids.length) === "zirkel" ? "blkZirkel" : "blkSuper"))+'</b> · '+(k2 + 1)+'/'+bl.ids.length+' · '+esc(t(letzte ? "blkDannPause" : "blkDanach", { n:nx ? tplText(nx.name) : "" }))+'</div>'; })()+
      (iv ? '<div class="satz-eingabe'+(koerper || satzErstesMal(id) ? ' eins' : '')+(satzErstesMal(id) ? ' sz-doppelt' : '')+(tp ? ' mit-tipp' : '')+'">'+
        (koerper ? '' : '<div class="satz-feld">'+satzFeldKopf(t("stKg"), tp, tippKg, hatFigur)+'<div class="satz-zaehler"><button type="button" data-kgminus aria-label="&minus;">&minus;</button>'+
          '<input type="text" inputmode="decimal" class="satz-kg" value="'+studioKg(v.kg)+'" aria-label="'+esc(t("stKg"))+'"><button type="button" data-kgplus aria-label="&plus;">&plus;</button></div></div>')+
        '<div class="satz-feld">'+satzFeldKopf(t("planArbeit"), tp, !tippKg, hatFigur)+'<div class="satz-zaehler"><button type="button" data-wminus aria-label="&minus;">&minus;</button>'+
          '<input type="number" inputmode="numeric" class="satz-w" value="'+zeitStart+'" aria-label="'+esc(t("planArbeit"))+'"><button type="button" data-wplus aria-label="&plus;">&plus;</button></div></div></div>' :
      satzTabelleAn() ? satzTabelleHTML(id, h, z, v, bearb, koerper, zeitE, '<div class="satz-eingabe'+(koerper ? ' eins' : '')+(tp ? ' mit-tipp' : '')+'">'+
        (koerper ? '' : '<div class="satz-feld">'+satzFeldKopf(t("stKg"), tp, tippKg, hatFigur)+'<div class="satz-zaehler"><button type="button" data-kgminus aria-label="&minus;">&minus;</button>'+
          '<input type="text" inputmode="decimal" class="satz-kg" value="'+studioKg(bs ? bs[0] : v.kg)+'" aria-label="'+esc(t("stKg"))+'"><button type="button" data-kgplus aria-label="&plus;">&plus;</button></div></div>')+
        '<div class="satz-feld">'+satzFeldKopf(t(zeitE ? (bs && satzReps(bs) > 1 ? "zkGesamtS" : "planArbeit") : "stReps"), tp, !tippKg, hatFigur)+'<div class="satz-zaehler"><button type="button" data-wminus aria-label="&minus;">&minus;</button>'+
          '<input type="number" inputmode="numeric" class="satz-w" value="'+(bs ? bs[1] : zeitE ? zeitStart : v.wdh)+'" aria-label="'+esc(t(zeitE ? "planArbeit" : "stReps"))+'"><button type="button" data-wplus aria-label="&plus;">&plus;</button></div></div>'+
      '</div>') : /* Aufgeräumt (2026-11-21, Kevin, Version 1): erledigt steht der Wert, sonst nur die Satznummer; der aktuelle Satz ist markiert */
      '<div class="satz-saetze satz-satzleiste" role="group" aria-label="'+esc((h ? h.s.length : 0)+" / "+z.saetze)+'">'+(function(){ var o = "", fertigeAnzahl = h ? h.s.length : 0, n = Math.min(Math.max(z.saetze, fertigeAnzahl), 12);
        for(var q = 0; q < n; q++){ var s = h && h.s[q], st = s ? satzText(s).replace("×", " × ") : "";
          o += s ? '<button type="button" class="an'+(q === bearb ? ' bearb' : '')+'" data-satzedit="'+q+'" aria-pressed="'+(q === bearb)+'" aria-label="'+esc(t("satzAendern", { n:q + 1, w:st }))+'">'+esc(st)+'</button>'
                 : '<i class="'+(q === fertigeAnzahl && bearb < 0 ? 'jetzt' : '')+'">'+esc(t("satzNr", { n:q + 1 }))+'</i>'; }
        if(fertigeAnzahl >= z.saetze && fertigeAnzahl < 12) o += '<i class="extra" title="'+esc(t("satzOptional"))+'"><b>+</b>'+esc(t("satzNr", { n:fertigeAnzahl + 1 }))+'</i>';   // Zusatzsatz möglich (Kevin: „4 / 3 Sätze soll möglich sein“)
        return o; })()+'</div>'+
      '<div class="satz-eingabe'+(koerper ? ' eins' : '')+(tp ? ' mit-tipp' : '')+'">'+
        (koerper ? '' : '<div class="satz-feld">'+satzFeldKopf(t("stKg"), tp, tippKg, hatFigur)+'<div class="satz-zaehler"><button type="button" data-kgminus aria-label="&minus;">&minus;</button>'+
          '<input type="text" inputmode="decimal" class="satz-kg" value="'+studioKg(bs ? bs[0] : v.kg)+'" aria-label="'+esc(t("stKg"))+'"><button type="button" data-kgplus aria-label="&plus;">&plus;</button></div></div>')+
        '<div class="satz-feld">'+satzFeldKopf(t(zeitE ? (bs && satzReps(bs) > 1 ? "zkGesamtS" : "planArbeit") : "stReps"), tp, !tippKg, hatFigur)+'<div class="satz-zaehler"><button type="button" data-wminus aria-label="&minus;">&minus;</button>'+
          '<input type="number" inputmode="numeric" class="satz-w" value="'+(bs ? bs[1] : zeitE ? zeitStart : v.wdh)+'" aria-label="'+esc(t(zeitE ? "planArbeit" : "stReps"))+'"><button type="button" data-wplus aria-label="&plus;">&plus;</button></div></div>'+
      '</div>')+
      (anstrengungModus() && !bs && !iv ? '<div class="satz-rpe" role="group" aria-label="'+esc(t("rpeTitel"))+'"><span>'+(anstrengungModus() === "rir" ? "RIR" : "RPE")+rpeInfoHTML("rpe-satz")+'</span>'+[6, 7, 8, 9, 10].map(function(r){
        var an = satzKontext.rpe[id] === r; return '<button type="button" class="'+(an ? 'an' : '')+'" data-satzrpe="'+r+'" aria-pressed="'+an+'">'+(anstrengungModus() === "rir" ? 10 - r : r)+'</button>'; }).join("")+'</div>' : '')+
      (!koerper && !zeitE && !bs ? '<div class="sg-pct" data-sgpct="'+esc(id)+'"></div>' : '')+   // „≈ x % deines Maximums“
    '</div><div class="satz-aktion">'+
      '<div class="satz-pause" hidden><span>'+esc(t("stPause"))+'</span><b></b><button type="button" data-satzskip>'+esc(t("stSkip"))+'</button></div>'+
      (fertig && (frei || i < n-1) && !bs ? '<button type="button" class="satz-weiter" data-satzweiter>'+esc(t("satzNaechste"))+' ›</button>' : '')+   // bei der letzten Übung übernimmt der Fertig-Knopf unten
      (bs ? '<button type="button" class="satz-los" data-satzset>'+esc(t("satzSpeichernN", { n:bearb + 1 }))+'</button><div class="satz-zwei"><button type="button" class="satz-los zusatz" data-satzweg>'+ICON_TRASH+' '+esc(t("satzLoeschenN", { n:bearb + 1 }))+'</button><button type="button" class="satz-los zusatz" data-satzabbruch>'+esc(t("cancel"))+'</button></div>'
          : iv ? '<button type="button" class="satz-los'+(fertig ? ' zusatz' : '')+'" data-satziv>'+(fertig ? '+ '+esc(t("satzNr", { n:h.s.length+1 })) : '▶ '+esc(t("satzIvLos")))+'</button>'
          : '<button type="button" class="satz-los'+(fertig ? ' zusatz' : '')+'" data-satzset>'+(fertig ? '+ ' : '')+esc(frei && !fertig ? t("save") : t("satzEintragenN", { n:(h ? h.s.length : 0)+1 }))+'</button>')+
    '</div></section>';
}
/* Kalibrieren am Ende (Test 8, Fachregel): Lagen alle Übungen mit Gewicht heute am oberen Rand (mindestens zwei), gibt es eine gemeinsame Frage
   „Wie schwer war das insgesamt?“; sonst je Übung eine kurze Zeile. ids: die Übungen des Trainings. */
function satzKalibrierIds(ids){
  var kal = [], gew = [];
  ids.forEach(function(id){
    var ex = findExercise(id), h = satzHeute(id);
    if(!ex || !h || studioNurBlock(ex) || studioNachZeit(id) || studioAssistiert(id)) return;
    if(!h.s.some(function(x){ return x[0] > 0; })) return;
    gew.push(id);
    if(h.s.length >= satzZielSaetze(id) && studioKalibrierFrage(id, h)) kal.push(id);
  });
  return { ids:kal, alle:kal.length >= 2 && kal.length === gew.length };
}
function satzKalibrierHTML(k){
  if(!k.ids.length) return "";
  function knoepfe(wert){ return '<button type="button" data-kalib="'+esc(wert)+':leicht">'+esc(t("kalLeicht"))+'</button><button type="button" data-kalib="'+esc(wert)+':passt">'+esc(t("kalPasst"))+'</button>'; }
  if(k.alle) return '<div class="satz-kal-ende"><div class="satz-kal"><span>'+esc(t("kalFrageAlle"))+'</span>'+knoepfe("*")+'</div></div>';
  return '<div class="satz-kal-ende"><p class="satz-kal-hinweis">'+esc(t("kalFrage"))+'</p>'+k.ids.map(function(id){ var ex = findExercise(id);
    return '<div class="satz-kal" data-kalzeile="'+esc(id)+'"><span>'+esc(tplText(ex.name))+'</span>'+knoepfe(id)+'</div>'; }).join("")+'</div>';
}
function satzKalibrierText(id, r){
  var n = tplText(findExercise(id).name);
  return n+": "+(r && r.wdh ? t("kalWdh", { w:r.wdh }) : r != null ? t("kalNeu", { kg:studioKg(r) }) : t("kalGemerkt"));
}
/* Test 17, F: in der Leichtwoche gibt es keine Vorschläge - eine anstehende schwerere Variante wird aber für das nächste normale Training angekündigt. { Übung: Variante } */
function leichtVarianten(ids){
  var o = {};
  if(!tippsAn()) return o;
  var alt = studioTippsWartend, tipps = studioTipps(ids, false, false);
  studioTippsWartend = alt;
  Object.keys(tipps).forEach(function(id){ var tp = tipps[id]; if((tp.art === "variante" || tp.art === "varianteWdh") && tp.naechste && findExercise(tp.naechste)) o[id] = tp.naechste; });
  return o;
}
/* Test 26, F2: Sperre gegen Doppeltipps - ein zweiter Tipp innerhalb von ms (Voreinstellung 500) auf denselben Knopf wird verworfen */
var satzSperren = {};
function satzDoppelt(key, ms){ var j = Date.now(), m = ms || 500, bis = satzSperren[key] || 0; if(j < bis && bis - j <= m) return true; satzSperren[key] = j + m; return false; }   // bis - j <= m: eine verstellte Uhr sperrt nicht dauerhaft
/* Freies Training: eine Übung auf derselben Seite. Unten steht „Speichern“, ✓ oben speichert das ganze freie Training, × geht zurück zur Übersicht (die Sätze bleiben offen) */
function freiSatzAn(id){ var ex = findExercise(id); return !!ex && freiAktiv() && !studioModusPlan(id) && !exIsStretch(id); }
function renderFreiSatz(id){ renderSatzTraining(null, 0, false, id); }
function renderSatzTraining(planId, start, offene, freiId){   // offene: ist die Übung schon fertig, geht es bei der ersten offenen weiter (Test 30, 21)
  var frei = !!freiId, p = frei ? { id:"", name:t("trFrei") } : stPlanFind(planId), ids = frei ? [freiId] : p ? satzListe(p) : [];
  if(!p || !ids.length){ go("#katalog"); return; }
  start = clamp(parseInt(start) || 0, 0, ids.length - 1);
  if(!frei) satzProgSichern(p.id);   // B-05: Plan-Bezug übersteht einen Neustart mitten im Training
  stPlanAktiv = frei ? null : p.id;   // Test 10, V1: es gelten die Werte des BLOCs, der gerade trainiert wird (nicht des zuletzt geöffneten)
  satzKontext = { leicht:!frei && planLeichtHeute(p.id), tipps:{}, plan:frei ? null : p, frei:frei, rpe:{} };
  satzKontext.danach = satzKontext.leicht ? leichtVarianten(ids) : {};
  satzKontext.tipps = studioTipps(ids, satzKontext.leicht, false); satzKontext.wartend = studioTippsWartend.slice();   // eine Regel für alle Ansichten; höchstens zwei Tipps, in der Leichtwoche keine
  /* Ist heute schon ein Training dieses Plans gespeichert und hat eine Übung noch keinen Rundenstart (früher gespeichert, vor dem Neustart-Verhalten),
     beginnt das Satz-Training für sie von vorn - sonst stünde man wieder vor dem fertigen Stand. */
  var ohneBasis = ids.filter(function(id){ var b = (state.db.settings.satzBasis || {})[id]; return !(b && b.tag === studioTag(Date.now())); });
  if(!frei && ohneBasis.length && einheitHeute(p)) satzBasisSetzen(ohneBasis, p);
  if(offene){
    var nochOffen = ids.map(function(id){ var h = satzHeute(id); return !h || h.s.length < satzZielSaetze(id); });
    if(!nochOffen[start] && nochOffen.indexOf(true) > -1) start = nochOffen.indexOf(true);
  }
  satzWach();
  app.innerHTML =
    '<div class="satz-root" id="satzRoot"><div class="satz-bg" aria-hidden="true"></div>'+
      '<div class="satz-top"><button type="button" class="exit" data-satzexit aria-label="'+esc(t("endBtn"))+'">&times;</button>'+
        '<div class="satz-logo" aria-hidden="true"><b>BLOC</b></div>'+
        '<button type="button" class="exit" data-satzsave aria-label="'+esc(t("trSpeichern"))+'">'+ICON_SAVE+'</button></div>'+
      /* Übungsleiste (2026-11-19, Kevin): statt Punkten alle Übungen mit Namen und Stand; ein Tipp springt hin, die Reihenfolge ist frei */
      (frei ? '' : '<div class="satz-punkte satz-leiste" role="tablist" aria-label="'+esc(p.name)+'">'+ids.map(function(id, i){
          var ex = findExercise(id); return '<button type="button" class="satz-punkt satz-tab" data-satzgo="'+i+'" role="tab" aria-label="'+esc((i+1)+". "+(ex ? tplText(ex.name) : ""))+'">'+(i+1)+'<i class="satz-pill-bar"><em></em></i></button>'; }).join("")+'</div>'+
      progChipHTML("plan:"+p.id))+
      '<div class="satz-wisch" id="satzWisch">'+ids.map(function(id, i){ return satzKarteHTML(id, i, ids.length); }).join("")+'</div>'+
      (frei ? '' : '<div class="satz-fuss"><button type="button" class="satz-fertig" data-satzfertig disabled>'+esc(t("satzFertig"))+'</button></div>')+   // frei: „Nächste Übung“ führt zur Übersicht, dort und über ✓ steht „Training speichern“
    '</div>';
  var root = document.getElementById("satzRoot"), wisch = document.getElementById("satzWisch"), aktuell = -1;
  function breite(){ return wisch.clientWidth || 1; }
  function nr(i){
    if(i === aktuell) return; if(aktuell >= 0) vibrate(10); aktuell = i;   // kleines Klicken beim Einrasten
    if(satzKontext.bearbeiten && ids[i] !== satzKontext.bearbeiten.id){ var altK = ids.indexOf(satzKontext.bearbeiten.id); satzKontext.bearbeiten = null; if(altK > -1){ karteNeu(altK); pauseZeigen(); } }   // Übung gewechselt: Ändern abbrechen
    /* Kevin 2026-12-22: Wer zur nächsten Übung wechselt, hat die Pause der vorigen hinter sich - sie läuft nicht weiter (kein Timer „zwischen Satz 3 und 4“ in der neuen Übung) */
    if(studioPause && studioPause.id !== ids[i]){
      var pk = root.querySelector('.satz-karte[data-id="'+studioPause.id+'"]');
      studioPauseStop();
      if(pk){ var pe = pk.querySelector(".satz-pause"), pr = pk.querySelector(".satz-ring"); if(pe) pe.hidden = true; if(pr) pr.hidden = true; }
    }
    root.querySelectorAll(".satz-punkt").forEach(function(d, k){ d.classList.toggle("an", k === i); d.setAttribute("aria-selected", k === i); });
    var pill = root.querySelectorAll(".satz-punkt")[i], leiste = root.querySelector(".satz-leiste");
    if(pill && leiste) leiste.scrollTo({ left:Math.max(0, pill.offsetLeft - (leiste.clientWidth - pill.offsetWidth)/2), behavior:"smooth" });   // aktive Übung mittig in der Leiste
  }
  function fertigKnopf(neuBereit){
    var b = root.querySelector("[data-satzfertig]"); if(!b) return;
    var ok = alleFertig() || letzteFertig(); b.disabled = false; b.classList.toggle("bereit", ok);   // immer antippbar (Test 4, Q8); hell, sobald alles drin ist
    if(ok && neuBereit){ b.classList.add("leuchtet"); vibrate([50, 40, 50, 40, 120]); setTimeout(function(){ b.classList.remove("leuchtet"); }, 1400); }
  }
  function punkteFertig(){
    root.querySelectorAll(".satz-punkt").forEach(function(d, k){
      var h = satzHeute(ids[k]), n = h ? h.s.length : 0, soll = satzZielSaetze(ids[k]), f = fertig1(ids[k]);
      d.classList.toggle("fertig", f);
      var bar = d.querySelector("em"), ex = findExercise(ids[k]);
      d.setAttribute("aria-label", (k+1)+". "+(ex ? tplText(ex.name) : "")+", "+t(f ? "satzPillSaetzeOk" : "satzPillSaetze", { n:n, m:soll }));   // die Leiste zeigt nur Nummer und Balken
      if(bar) bar.style.width = Math.min(100, Math.round(n/Math.max(1, soll)*100)) + "%";
    });
    fertigKnopf(false);
  }
  function fertig1(id){ var h = satzHeute(id); return !!h && h.s.length >= satzZielSaetze(id); }
  function letzteFertig(){ return fertig1(ids[ids.length-1]); }   // Fertig wird hell, sobald der letzte Satz der letzten Übung drin ist (oder alles geschafft)
  function alleFertig(){
    return ids.every(fertig1);
  }
  var abschlussGezeigt = false;
  /* Ende eines BLOCs, ruhig und mit einer klaren Hauptaktion:
     - im Trainingsplan mit weiterem Eintrag: „Speichern & weiter mit …“ (ohne Auswertung; die Auswertungen kommen gesammelt ganz am Schluss)
     - im Trainingsplan beim letzten Eintrag: „Speichern & Auswertung“ (wischen zwischen den Workouts)
     - sonst (Workout): „Speichern & fertig“, danach die Auswertung */
  function berichtEintrag(){
    var d = trainingHeute(ids), tp = studioTipps(ids.filter(function(sid){ return !!satzHeute(sid); }), satzKontext.leicht, true);   // nur Übungen dieser Runde   // mit dieser Runde: was nächstes Mal ansteht (dieselbe Regel wie die Tipps)
    var ende = typeof paLetzterPlantag === "function" && paLetzterPlantag(p.id) ? '<div class="satz-std"><b>'+esc(t("planLetzterTag"))+'</b><small>'+esc(t("planLetzterTagHint"))+'</small></div>' : '';   // Test 2, N7
    return { name:p.name, html:satzStatHTML(p, ids, d)+satzVergleichHTML(ids)+satzStandardHTML(tp)+ende };
  }
  function stilleSpeicherung(){
    var e = berichtEintrag();
    trainingSpeichern({ plan:p, ids:ids }, null);
    if(!saveOk) e.html = e.html.replace(/<small class="satz-stat-text[^"]*">[^<]*<\/small>/, '<small class="satz-stat-text satz-stat-fehler">'+esc(t("speicherVoll"))+'</small>');   // Test 28, M2: das Speichern am Ende ist gescheitert
    satzBasisSetzen(ids, p);
    return e;
  }
  function auswertungZeigen(liste){
    var box = root.querySelector(".satz-ende") || document.createElement("div");
    box.className = "satz-ende";
    box.innerHTML = '<div class="satz-ende-glas satz-aw" role="dialog" aria-label="'+esc(t("satzAwTitel"))+'"><div class="satz-ende-logo" aria-hidden="true">BLOC</div><h2>'+esc(t("satzAwTitel"))+'</h2>'+
      '<div class="satz-aw-wisch">'+liste.map(function(x){ return '<section class="satz-aw-karte"><h3>'+esc(x.name)+'</h3>'+x.html+'</section>'; }).join("")+'</div>'+
      (liste.length > 1 ? '<div class="satz-aw-punkte" aria-hidden="true">'+liste.map(function(x, i){ return '<i'+(i === 0 ? ' class="an"' : '')+'></i>'; }).join("")+'</div>' : '')+
      '<button type="button" class="satz-los" data-awfertig>'+esc(t("satzFertig"))+'</button></div>';
    if(!box.parentNode) root.appendChild(box);
    var wi = box.querySelector(".satz-aw-wisch");
    wi.addEventListener("scroll", function(){
      var k = Math.round(wi.scrollLeft/(wi.clientWidth || 1));
      box.querySelectorAll(".satz-aw-punkte i").forEach(function(d, j){ d.classList.toggle("an", j === k); });
    });
    box.querySelector("[data-awfertig]").addEventListener("click", function(){ progBericht = []; raus(); });
    vibrate([60, 50, 60, 50, 140]); if(state.db.settings.sound) phaseBeep("done");
  }
  /* Speichern und zum nächsten Eintrag (pw) bzw. zur Auswertung */
  function sichern(pw, box){
    var imPlan = !!programmKontextFuer("plan:"+p.id), e = null;
    try{ e = stilleSpeicherung(); }catch(err){ e = null; }   // auch wenn das Speichern hakt: nicht auf der Karte hängen bleiben
    if(!saveOk) speicherVollMelden();   // Test 24, B: Speicher voll – ehrlich sagen, Sicherung anbieten
    if(e) progBericht.push(e);
    satzProgVergessen();   // gespeichert: der Bezug muss keinen Neustart mehr überstehen
    if(pw){
      studioPauseStop(); if(satzUhr){ clearInterval(satzUhr); satzUhr = 0; }
      box.remove();
      try{ pw.start(true); }catch(err){ showToast(t("progStartFehler")); }
      return;
    }
    auswertungZeigen(imPlan && progBericht.length ? progBericht.slice() : (e ? [e] : [berichtEintrag()]));
  }
  function abschluss(teil){   // teil { x, y }: Sätze fehlen noch
    abschlussGezeigt = true;
    var kal = satzKalibrierIds(ids);
    var imPlan = !!programmKontextFuer("plan:"+p.id), pw = imPlan ? programmWeiter("plan:"+p.id) : null, d = trainingHeute(ids), box = document.createElement("div");
    var haupt = pw ? t("satzSpeichernWeiter", { n:pw.name }) : imPlan ? t("satzSpeichernAuswertung") : t("satzSpeichernFertig");
    box.className = "satz-ende";
    box.innerHTML = '<div class="satz-ende-glas satz-fertigkarte" role="dialog" aria-label="'+esc(t("satzGeschafft"))+'"><button type="button" class="satz-ende-x" data-endzurueck aria-label="'+esc(t("satzZurueckTraining"))+'">&times;</button><div class="satz-ende-logo" aria-hidden="true">BLOC</div><div class="satz-haken" aria-hidden="true">✓</div>'+
      '<h2>'+esc(p.name)+'</h2><p class="satz-kurz">'+esc(planAnzahl(d.ex.length)+" · "+(teil ? t("satzVonN", teil) : satzName(d.saetze)))+'</p>'+
      satzKalibrierHTML(kal)+
      '<button type="button" class="satz-los" data-endhaupt>'+esc(haupt)+(pw ? ' ›' : '')+'</button>'+
      '<button type="button" class="satz-ende-zurueck" data-endzurueck>'+esc(t("satzZurueckTraining"))+'</button>'+
      '</div>';
    root.appendChild(box);
    vibrate([60, 50, 60, 50, 140]); if(state.db.settings.sound) phaseBeep("done");
    /* B-01: aus dem Abschluss zurück ins Training (X, Knopf, Android-Zurück) - nichts ist gespeichert, solange der Hauptknopf nicht getippt wurde */
    box.querySelectorAll("[data-endzurueck]").forEach(function(b){ b.addEventListener("click", function(){ box.remove(); abschlussGezeigt = false; }); });
    box.querySelectorAll("[data-kalib]").forEach(function(b){ b.addEventListener("click", function(){
      var v = b.getAttribute("data-kalib").split(":"), leicht = v[1] === "leicht", ziel = v[0] === "*" ? kal.ids : [v[0]], texte = [];
      ziel.forEach(function(id){ texte.push(satzKalibrierText(id, studioKalibrieren(id, leicht))); });
      var zeile = v[0] === "*" ? b.closest(".satz-kal-ende") : b.closest(".satz-kal");
      zeile.innerHTML = '<p class="satz-kal-ok">'+texte.map(esc).join("<br>")+'</p>';
    }); });
    box.querySelector("[data-endhaupt]").addEventListener("click", function(){
      if(box.getAttribute("data-gespeichert")) return; box.setAttribute("data-gespeichert", "1");   // Test 26, F2: „Training speichern“ nur einmal je Ende-Karte
      sichern(pw, box);
    });
  }
  function geheZu(i, weich){ i = clamp(i, 0, ids.length - 1); wisch.scrollTo({ left:i*breite(), behavior:weich ? "smooth" : "auto" }); nr(i); }
  wisch.addEventListener("scroll", function(){ nr(clamp(Math.round(wisch.scrollLeft/breite()), 0, ids.length - 1)); });
  /* Wischen (2026-10-24 wieder sicher): ein waagerechter Wisch wechselt genau eine Übung. Der Browser scrollt die Karten ohnehin; hier wird nur
     auf die Übung gesprungen, die beim Loslassen dran ist - auch wenn das Scrollen nicht greift. Starts auf Knöpfen und Eingaben zählen nicht. */
  var wx0 = 0, wy0 = 0, wVon = -1;
  wisch.addEventListener("touchstart", function(e){
    wVon = e.touches.length === 1 && !e.target.closest("input, select, textarea, button") ? (aktuell < 0 ? 0 : aktuell) : -1;
    wx0 = e.touches[0].clientX; wy0 = e.touches[0].clientY;
  }, { passive:true });
  wisch.addEventListener("touchend", function(e){
    if(wVon < 0) return;
    var t1 = e.changedTouches[0], dx = t1.clientX - wx0, dy = t1.clientY - wy0;
    if(Math.abs(dx) < 50 || Math.abs(dy) > Math.abs(dx)*0.8) return;
    geheZu(wVon + (dx < 0 ? 1 : -1), true); wVon = -1;
  }, { passive:true });
  root.querySelectorAll("[data-satzgo]").forEach(function(b){ b.addEventListener("click", function(){ geheZu(+b.getAttribute("data-satzgo"), true); }); });
  function raus(){ studioPauseStop(); if(satzUhr){ clearInterval(satzUhr); satzUhr = 0; } if(frei) goBack("#frei"); else if(programmKontextFuer("plan:"+p.id)) go("#koerper"); else goBack("#katalog"); }
  /* Test 11, D: mit eingetragenen Sätzen fragen: speichern, später weiter (bleibt offen, Startseite zeigt „Training fortsetzen“) oder verwerfen */
  function verlassen(){
    if(frei || root.querySelector(".satz-ende") || !ids.some(satzHeute)){ raus(); return; }   // frei: nichts zu fragen, die Übersicht zeigt das offene Training
    var or = document.getElementById("overlayRoot"), n = ids.reduce(function(a, id){ var h = satzHeute(id); return a + (h ? h.s.length : 0); }, 0);
    or.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet" role="dialog" aria-label="'+esc(t("satzRausTitel"))+'"><h3>'+esc(t("satzRausTitel"))+'</h3>'+
      '<p>'+esc(t("satzRausText", { s:satzName(n) }))+'</p>'+
      '<button type="button" class="btn btn-primary" data-rausok>'+esc(t("trSpeichern"))+'</button>'+
      '<button type="button" class="btn btn-secondary" data-rausspaeter>'+esc(t("satzRausSpaeter"))+'</button>'+
      '<button type="button" class="btn btn-danger" data-rausweg>'+esc(t("satzRausWeg"))+'</button></div></div>';
    function zu(){ or.innerHTML = ""; }
    or.querySelector(".confirm-overlay").addEventListener("click", function(ev){ if(ev.target === this) zu(); });
    or.querySelector("[data-rausok]").addEventListener("click", function(){
      zu();
      if(satzKalibrierIds(ids).ids.length){ abschluss(); return; }   // „Zu leicht?“ ist noch offen: das fragt nur die Ende-Karte
      if(programmKontextFuer("plan:"+p.id)) programmWeiter("plan:"+p.id);   // Trainingsplan: der nächste Eintrag ist dran
      sichern(null);   // Test 30, 24: „Training speichern“ ist beantwortet, nicht noch einmal fragen
    });
    or.querySelector("[data-rausspaeter]").addEventListener("click", function(){ zu(); raus(); });
    or.querySelector("[data-rausweg]").addEventListener("click", function(){
      zu();
      confirmSheet(t("satzRausWegQ"), t("cantUndo"), t("satzRausWeg"), function(){ satzVerwerfen(ids); raus(); });
    });
  }
  root.querySelector("[data-satzexit]").addEventListener("click", verlassen);
  satzVerlassenFrage = function(){   // Test 26, V1: Zurück-Taste fragt wie × (Speichern · Später weiter · Verwerfen), sobald Sätze eingetragen sind
    if(!root.isConnected || root.querySelector(".satz-ende") || !ids.some(satzHeute)) return false;
    verlassen(); return true;
  };
  if(!frei) progChipBinden(root, "plan:"+p.id, function(){ studioPauseStop(); if(satzUhr){ clearInterval(satzUhr); satzUhr = 0; } });
  root.querySelector("[data-satzsave]").addEventListener("click", fertigTippen);   // B-01: ✓ oben wie „Fertig“ unten (mit Rückfrage, wenn Sätze fehlen)
  function pauseZeigen(){
    var el = root.querySelector(".satz-pause:not([hidden])");
    if(!studioPause){ if(el && !el.classList.contains("vorbei")){ el.classList.add("vorbei"); el.querySelector("b").textContent = t("stPauseEnd"); satzRingSetzen(el.closest(".satz-karte"), 0, true); } return; }
    if(studioPause.ende - Date.now() <= 0){ studioPauseZeigen(); if(el){ el.classList.add("vorbei"); el.querySelector("b").textContent = t("stPauseEnd"); satzRingSetzen(el.closest(".satz-karte"), 0, true); } return; }   // Ende: Vibration und Anzeige übernimmt studioPauseZeigen
    var rest3 = Math.ceil((studioPause.ende - Date.now())/1000); if(rest3 <= 3 && rest3 !== satzLetzterTick){ satzLetzterTick = rest3; vibrate(18); }
    var k = root.querySelector('.satz-karte[data-id="'+studioPause.id+'"] .satz-pause');
    if(!k) return;
    k.hidden = false; k.classList.remove("vorbei"); k.querySelector("b").textContent = fmtTime(Math.max(0, Math.ceil((studioPause.ende - Date.now())/1000)));
    satzRingSetzen(k.closest(".satz-karte"), studioPause.ende - Date.now(), false);
  }
  function karteNeu(i){
    var alt = wisch.children[i], neu = document.createElement("div"), id = ids[i];
    neu.innerHTML = satzKarteHTML(id, i, ids.length);
    wisch.replaceChild(neu.firstChild, alt); bindKarte(wisch.children[i]);
    var gl = wisch.children[i].querySelector(".satz-glas"); if(gl) gl.scrollTop = gl.scrollHeight;   // kleine Handys: die Eingabe bleibt nach dem Neuaufbau im Blick
  }
  function bindKarte(k){
    var id = k.getAttribute("data-id"), i = +k.getAttribute("data-satzk"), ex = findExercise(id), z = studioZiel(id), koerper = studioNurBlock(ex);
    var kgIn = k.querySelector(".satz-kg"), wIn = k.querySelector(".satz-w");
    function kgWert(){ if(!kgIn) return 0; var x = parseFloat(String(kgIn.value).replace(",", ".")); return isFinite(x) && x >= 0 ? Math.min(500, x) : 0; }
    ganzZahlFeld(wIn);
    function tipp(){ vibrate(12); }
    var a;
    if((a = k.querySelector("[data-kgminus]"))) a.addEventListener("click", function(){ tipp(); kgIn.value = studioKg(Math.max(0, kgWert() - z.schritt)); });
    if((a = k.querySelector("[data-kgplus]"))) a.addEventListener("click", function(){ tipp(); kgIn.value = studioKg(kgWert() + z.schritt); });
    var zeitE = satzZeitArt(id), be0 = satzKontext.bearbeiten, wSchritt = zeitE ? 5 : 1, wMax = zeitE ? (be0 && be0.id === id ? 3600 : 600) : 100;   // Zeit: Sekunden in Fünferschritten
    k.querySelector("[data-wminus]").addEventListener("click", function(){ tipp(); wIn.value = Math.max(1, (parseInt(wIn.value) || 0) - wSchritt); });
    k.querySelector("[data-wplus]").addEventListener("click", function(){ tipp(); wIn.value = Math.min(wMax, (parseInt(wIn.value) || 0) + wSchritt); });
    var ivK = k.querySelector(".satz-iv");
    if(ivK){   // Test 30, 8: Kreis und Zeile zeigen sofort die Sekunden aus dem Feld
      var ivFolgen = function(){ var w = Math.max(5, Math.min(wMax, parseInt(wIn.value) || 0)); if(!parseInt(wIn.value)) return; ivK.querySelector(".time").textContent = fmtTime(w); ivK.querySelector(".satz-iv-zeile").textContent = satzIvZeileText(id, satzZielSaetze(id), w, ex.perSide); };
      wIn.addEventListener("input", ivFolgen); wIn.addEventListener("change", ivFolgen);
      k.addEventListener("click", function(ev){ if(ev.target.closest("[data-wminus], [data-wplus], [data-ukg]")) ivFolgen(); });
    }
    [kgIn, wIn].forEach(function(f){ if(f) f.addEventListener("focus", function(){ f.select(); }); });
    k.querySelectorAll("[data-ukg]").forEach(function(b){ b.addEventListener("click", function(){ tipp(); if(kgIn) kgIn.value = studioKg(+b.getAttribute("data-ukg")); wIn.value = b.getAttribute("data-uw"); }); });
    k.querySelectorAll("[data-satzedit]").forEach(function(b){ b.addEventListener("click", function(){
      var q = +b.getAttribute("data-satzedit"), be = satzKontext.bearbeiten; tipp();
      satzKontext.bearbeiten = be && be.id === id && be.q === q ? null : { id:id, q:q };   // nochmal tippen beendet das Ändern
      karteNeu(i); pauseZeigen();
    }); });
    if((a = k.querySelector("[data-satzabbruch]"))) a.addEventListener("click", function(){ tipp(); satzKontext.bearbeiten = null; karteNeu(i); pauseZeigen(); });
    if((a = k.querySelector("[data-satzweg]"))) a.addEventListener("click", function(){
      var be = satzKontext.bearbeiten, h = satzHeute(id); if(!be) return;
      satzKontext.bearbeiten = null; tipp();
      if(satzLoeschen(id, be.q)) showToast(t("satzGeloescht"));
      if(h && be.q === h.s.length - 1) studioPauseStop();   // der gerade eingetragene war ein Versehen: seine Pause auch
      karteNeu(i); pauseZeigen(); punkteFertig(); fertigKnopf(true);
    });
    if((a = k.querySelector("[data-satziv]"))) a.addEventListener("click", function iv(ok){
      if(satzFelderLeer(koerper ? null : kgIn, wIn, satzZeitArt(id))) return;
      if(ok !== true && !koerper && satzKgStopp(id, kgIn, function(){ iv(true); })) return;
      tipp();
      var h = satzHeute(id), da = h ? h.s.length : 0;
      var n = satzBlockVon(id) ? 1 : Math.max(1, satzZielSaetze(id) - da);   // Supersatz/Zirkel: je „Los“ eine Runde, dann die nächste Übung
      satzIntervallStart({ plan:p.id, frei:frei, i:i, id:id, kg:koerper ? 0 : kgWert(), w:Math.max(5, Math.min(wMax, parseInt(wIn.value) || 30)), n:n, leicht:satzKontext.leicht, fertig:0 });
    });
    if((a = k.querySelector("[data-satzset]"))) a.addEventListener("click", function satzLos(ok){
      var sk = "satz:"+id;   // Test 27, G15: Sperre je Karte – ein Tipp auf der nächsten Karte zählt
      if(ok !== true && satzDoppelt(sk)) return;   // Test 26, F2: ein Doppeltipp trägt nur einen Satz ein (die Karte wird sofort neu gebaut, der neue Knopf nähme sonst den zweiten Tipp an)
      if(satzFelderLeer(koerper ? null : kgIn, wIn, satzZeitArt(id))){ delete satzSperren[sk]; return; }   // Test 27, G15: abgelehnt – die Korrektur gleich danach zählt wieder
      if(ok !== true && !koerper && satzKgStopp(id, kgIn, function(){ satzLos(true); })){ delete satzSperren[sk]; return; }
      var bq = satzKontext.bearbeiten;
      if(bq && bq.id === id){   // gespeicherten Satz überschreiben: keine neue Pause, kein weiterer Satz
        var okA = satzAendern(id, bq.q, koerper ? 0 : kgWert(), Math.max(1, Math.min(wMax, parseInt(wIn.value) || 1)));
        satzKontext.bearbeiten = null; vibrate([20, 30, 40]);
        if(okA) showToast(t("satzGeaendert", { n:bq.q + 1 }));
        karteNeu(i); pauseZeigen(); punkteFertig();
        satzSperren[sk] = Date.now() + 500;
        return;
      }
      var kg = koerper ? 0 : kgWert(), w = Math.max(1, Math.min(wMax, parseInt(wIn.value) || 1)), e = studioEintrag(id) || {};
      var rpe = anstrengungModus() ? (satzKontext.rpe[id] || 0) : 0; delete satzKontext.rpe[id];
      studioSatzLog(id, kg, w, zeitE, rpe);
      if(satzKontext.leicht){ var lr = studioOffen(studioEintrag(id)); if(lr) lr.leicht = true; }   // Runde der Leichtwoche: zählt nicht für die Steigerung
      vibrate([40, 30, 70]);
      var h = (studioEintrag(id).log || []).slice(-1)[0], nSatz = h ? h.s.length : 1;
      satzFeedback(nSatz, satzText(zeitE ? [kg, w, "n", 0, 1] : [kg, w]), false);
      if(!saveOk && !document.querySelector(".toast-knopf")) speicherVollMelden();   // Test 28, M2: Speicher voll – schon beim ersten Satz sagen, nicht erst am Ende
      var pause = satzPauseSek(id), bl = satzBlockVon(id), naechsteI = -1;
      if(bl){   // Supersatz/Zirkel: weiter zur nächsten Übung des Blocks ohne Pause; nach der letzten die Pause, dann zurück an den Anfang
        var kb = bl.ids.indexOf(id), letzteB = kb === bl.ids.length - 1;
        if(!letzteB){ studioPauseStop(); naechsteI = ids.indexOf(bl.ids[kb + 1]); }
        else { var erste = bl.ids[0]; naechsteI = !fertig1(erste) ? ids.indexOf(erste) : -1; studioPauseStart(naechsteI > -1 ? erste : id, pause); }
      } else studioPauseStart(id, pause);
      karteNeu(i); pauseZeigen(); punkteFertig();
      if(naechsteI > -1 && naechsteI !== i) setTimeout(function(){ geheZu(naechsteI, true); pauseZeigen(); }, 650);
      var neuBtn = wisch.children[i].querySelector("[data-satzset]");
      if(neuBtn){ var alt = neuBtn.textContent; neuBtn.classList.add("ok"); neuBtn.textContent = "✓ "+t("satzGespeichert", { n:nSatz }); setTimeout(function(){ neuBtn.classList.remove("ok"); neuBtn.textContent = alt; }, 900); }
      var punkte = wisch.children[i].querySelectorAll(".satz-saetze .an"); if(punkte.length) punkte[punkte.length - 1].classList.add("pop");
      if(state.db.settings.sound) phaseBeep("tick");
      fertigKnopf(true);   // nach dem letzten Satz wird „Fertig“ hell (vorher ausgegraut); das Antippen zeigt die Zusammenfassung
      satzSperren[sk] = Date.now() + 500;   // Test 26, F2: die Sperre zählt ab dem fertig gebauten neuen Knopf (auf langsamen Geräten dauert das Eintragen selbst über 500 ms)
    });
    if((a = k.querySelector("[data-satzskip]"))) a.addEventListener("click", function(){ studioPauseStop(); k.querySelector(".satz-pause").hidden = true; });
    if((a = k.querySelector("[data-ringskip]"))) a.addEventListener("click", function(){ tipp(); studioPauseStop(); k.querySelector(".satz-pause").hidden = true; k.querySelector(".satz-ring").hidden = true; });
    if((a = k.querySelector("[data-satzweiter]"))) a.addEventListener("click", function(){
      if(frei) raus(); else if(i < ids.length - 1) geheZu(i + 1, true); else if(!root.querySelector(".satz-ende")) abschluss();
    });
    k.querySelectorAll("[data-satzrpe]").forEach(function(b){ b.addEventListener("click", function(){
      var r = +b.getAttribute("data-satzrpe"); satzKontext.rpe[id] = satzKontext.rpe[id] === r ? 0 : r; tipp();
      k.querySelectorAll("[data-satzrpe]").forEach(function(c){ var an = +c.getAttribute("data-satzrpe") === satzKontext.rpe[id]; c.classList.toggle("an", an); c.setAttribute("aria-pressed", an); });
    }); });
    function tippNein(){ var m = studioTippAblehnen(id); delete satzKontext.tipps[id]; showToast(t(m)); karteNeu(i); }
    function tippJa(){
      var tp = satzKontext.tipps[id]; if(!tp) return;
      if(!frei && tp.naechste && planVarianteTauschen(p, id, tp.naechste, tp.art === "variante", tp.art === "stufeZurueck")){   // nächste Stufe der Kette: Übung im BLOC tauschen und neu aufbauen
        studioTippUebernehmen(id, tp); showToast(studioTippKurz(tp)); studioPauseStop(); renderSatzTraining(p.id, i); return;
      }
      var neuKg = studioTippUebernehmen(id, tp); delete satzKontext.tipps[id];
      vibrate([20, 30, 40]); karteNeu(i);   // Feld neu vorbelegt: neues Gewicht, Wiederholungen unten im Bereich
      if(neuKg == null) showToast(studioTippKurz(tp));
    }
    if((a = k.querySelector("[data-satznein]"))) a.addEventListener("click", tippNein);
    if((a = k.querySelector("[data-satztipp]"))) a.addEventListener("click", tippJa);
    k.querySelectorAll("[data-satztippinfo]").forEach(function(b){ b.addEventListener("click", function(){ var tp = satzKontext.tipps[id]; if(tp) satzTippSheet(id, tp, tippJa, tippNein); }); });
    /* Eigenes Gewicht eingetragen: der Vorschlag tritt zurück; kommt der Ausgangswert wieder, ist er wieder da */
    var tippKgStart = kgIn ? kgWert() : 0;
    function tippSicht(){ var tp = satzKontext.tipps[id]; if(kgIn && tp && satzTippAmKg(tp) && k.querySelector(".satz-pille")) k.classList.toggle("tipp-aus", kgWert() !== tippKgStart); }
    if(kgIn) kgIn.addEventListener("input", tippSicht);
    k.addEventListener("click", tippSicht);
    if((a = k.querySelector("[data-leichtaus]"))) a.addEventListener("click", function(){   // Leichtwoche ist ein Angebot: heute normal trainieren
      var s0 = state.db.settings; s0.leichtAus = s0.leichtAus || {}; s0.leichtAus[kalTagKey(Date.now())+"|"+p.id] = true; save();
      studioPauseStop(); renderSatzTraining(p.id, i);
    });
    sgBinden(k, id, function(){ studioPauseStop(); karteNeu(i); });
    if((a = k.querySelector("[data-zielauf]"))) a.addEventListener("click", function(){ tipp(); satzKontext.zielAuf = !satzKontext.zielAuf; karteNeu(i); pauseZeigen(); var zb = wisch.children[i].querySelector(".sz-ziel"); if(zb) zb.scrollIntoView({ block:"center" }); });
    satzZielBinden(k, id, function(art, feld){
      var gl = k.querySelector(".satz-glas"), y = gl ? gl.scrollTop : 0, bl = satzBlockVon(id);
      if(art === "einheit") studioPauseStop();
      (bl && feld === "saetze" ? bl.ids : [id]).forEach(function(x){ var q = ids.indexOf(x); if(q > -1) karteNeu(q); });
      var neuGl = wisch.children[i].querySelector(".satz-glas"); if(neuGl) neuGl.scrollTop = y;
      pauseZeigen(); punkteFertig(); fertigKnopf(true);
    });
    sgProzentBinden(k, id, kgIn, wIn);
    if((a = k.querySelector("[data-satzinfo]"))) a.addEventListener("click", function(){
      openExInfo(id, false, null, { gew:studioVorschlag(id).erstes && !satzHeute(id), nachher:function(){ karteNeu(i); } });
      if(studioVorschlag(id).erstes && !koerper && !zeitE && !satzHeute(id) && !sgMoeglich(id)){ var kopf = document.querySelector("#overlayRoot .info-head"); if(kopf) kopf.insertAdjacentHTML("afterend", '<div class="info-tip">'+esc(t("erstesMalHinweis", { n:studioBereich(id).max }))+'</div>'); }   // Startgewicht-Hinweis steht jetzt hier statt auf der Karte
    });
  }
  Array.prototype.forEach.call(wisch.children, bindKarte);
  if(satzUhr) clearInterval(satzUhr);
  satzUhr = setTimeout(function takt(){   // genau im Moment des Sekundenwechsels statt alle 300 ms, sonst dauern die Sekunden mal 0,9 und mal 1,2 s
    satzUhr = 0; if(!document.getElementById("satzRoot")) return;
    var rest = studioPause ? studioPause.ende - Date.now() : 0;
    satzUhr = setTimeout(takt, rest > 0 ? Math.min(bisSekunde(rest), 1000) : 300); pauseZeigen();
  }, 0);
  if(!frei) root.querySelector("[data-satzfertig]").addEventListener("click", fertigTippen);
  function fertigTippen(){
    if(root.querySelector(".satz-ende") || document.querySelector("#overlayRoot .confirm-overlay")) return;   // Test 26, F2: Doppeltipp öffnet die Rückfrage nur einmal
    if(frei){   // das ganze freie Training, auch die Sätze der anderen Übungen
      var fk = trainingFrei(); if(!fk.ids.length){ showToast(t("satzNochNichts")); return; }
      return openTrainingSpeichern(fk, raus);
    }
    if(alleFertig() || letzteFertig()) return abschluss();
    var soll = 0, ist = 0; ids.forEach(function(sid){ soll += satzZielSaetze(sid); var h = satzHeute(sid); ist += h ? Math.min(h.s.length, satzZielSaetze(sid)) : 0; });
    if(!ist){ showToast(t("satzNochNichts")); return; }
    abschluss({ x:ist, y:soll });   // Test 30, 24: früher aufhören – die Ende-Karte ist die eine Frage („3 von 6 Sätzen“, „Zurück zum Training“)
  }
  punkteFertig();
  geheZu(start, false);
  requestAnimationFrame(function(){ geheZu(start, false); });   // nach dem ersten Layout nochmals, falls die Breite erst jetzt feststeht
}
/* Zusammenfassung „Nächstes Mal“: was nach dieser Runde ansteht (studioProg, höchstens zwei). Nur ein Hinweis - übernommen wird beim nächsten Training per Tipp. */
function satzStandardHTML(tipps){
  var ids = Object.keys(tipps || {});
  if(!ids.length) return "";
  return '<div class="satz-std"><b>'+esc(t("satzNaechstesMal"))+'</b><small>'+esc(t("satzNaechstesHint"))+'</small>'+
    ids.map(function(id){ var ex = findExercise(id), tp = tipps[id], ab = tp.art === "runter" || tp.art === "wdhRunter" || tp.art === "pause" || tp.art === "zeitRunter" || tp.art === "stufeZurueck";
      return '<div class="satz-vgl"><span class="satz-vgl-n">'+esc(ex ? tplText(ex.name) : id)+'</span><span class="satz-vgl-b '+(ab ? 'runter' : 'hoch')+'">'+esc(studioTippKurz(tp))+'</span></div>'; }).join("")+'</div>';
}

/* B-01: Android-Zurück auf der Abschlusskarte führt zurück ins Training (statt nach Heute) */
var satzVerlassenFrage = null;
function satzZurueckFrage(){ return /^#satz\//.test(navTop()) && typeof satzVerlassenFrage === "function" && satzVerlassenFrage(); }
function satzEndeZurueck(){
  var b = document.querySelector("#satzRoot > .satz-ende [data-endzurueck]");
  if(!b) return false;
  b.click(); return true;
}
