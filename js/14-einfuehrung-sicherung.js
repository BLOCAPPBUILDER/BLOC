"use strict";
/* ============ Einführung ============
   Fünf Seiten: Willkommen und je Bereich eine Seite in dessen Farbe mit dessen Symbol. Die Zahlen zählt die App
   selbst, damit sie mit neuen Übungen und Programmen stimmen. Beim ersten Start von selbst, sonst über die Einstellungen. */
var ICON_BAUSTEINE = '<rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><rect x="8" y="3" width="8" height="8" rx="1.5"/>';
var ICON_PERSON = '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>';
/* Seite 1: Sprache wählen (wirkt sofort, die Einführung zeichnet sich in der neuen Sprache neu) */
function introSpracheHTML(){
  return '<div class="theme-pick lang-pick intro-sprache" role="group" aria-label="'+esc(t("language"))+'">'+
    [["de", "Deutsch"], ["en", "English"]].map(function(x){
      return '<button type="button" data-introlang="'+x[0]+'" aria-pressed="'+(currentLang() === x[0])+'" class="'+(currentLang() === x[0] ? "active" : "")+'">'+x[1]+'</button>';
    }).join("")+'</div>';
}
/* Seite 1, gleich nach dem Willkommen (Kevin 29.12.): der Haftungshinweis, freundlich und kurz. Bewusst ein Hinweis und keine Freizeichnung: Die gesetzliche Haftung
   (Körper, Gesundheit, grobe Fahrlässigkeit) lässt sich nicht ausschließen, das steht dabei. Der ausführliche Text ist privacy.html#haftung bzw. #disclaimer. */
function introHinweisHTML(){
  return '<section class="intro-hinweis"><h3>'+esc(t("inHaftT"))+'</h3><p>'+esc(t("inHaft"))+'</p><p class="klein">'+esc(t("inHaftRecht"))+
    ' <a href="privacy.html#'+(currentLang() === "en" ? "disclaimer" : "haftung")+'" target="_blank" rel="noopener">'+esc(t("inHaftMehr"))+'</a></p></section>';
}
/* Seite 2: Name, Gewicht, Größe - freiwillig, nur lokal; Gewicht und Größe nutzt die Kalorien-Schätzung (settings.koerper), der Name die Begrüßung (settings.name) */
function introProfilHTML(){
  var s = state.db.settings, k = s.koerper || {};
  function feld(id, label, wert, min, max){
    return '<label class="koerper-feld"><span>'+esc(label)+'</span><input '+(id === "i-kg" ? 'type="text" inputmode="decimal"' : 'type="number" inputmode="numeric" min="'+min+'" max="'+max+'"')+' id="'+id+'" value="'+(wert ? esc(id === "i-kg" ? studioKg(wert) : String(wert)) : "")+'"></label><div class="koerper-fehler" id="'+id+'-f" role="alert" hidden></div>';
  }
  return '<div class="koerper-form intro-profil"><label class="koerper-feld"><span>'+esc(t("koerperName"))+'</span>'+
    '<input type="text" id="i-name" maxlength="30" autocomplete="given-name" value="'+esc(s.name || "")+'"></label>'+
    feld("i-kg", t("koerperKg"), k.kg, 30, 250)+feld("i-cm", t("koerperCm"), k.cm, 120, 230)+
    '<div class="label" style="margin:12px 0 6px">'+esc(t("niveauTitel"))+'</div>'+niveauWahlHTML()+
    '<div class="label" style="margin:12px 0 6px">'+esc(t("zielTitel"))+'</div>'+zielWahlHTML()+koerperInfoKnopfHTML()+'</div>';
}
function introProfilSpeichern(wurzel){
  var n = wurzel.querySelector("#i-name");
  if(!n) return true;   // diese Seite war nicht zu sehen
  var s = state.db.settings, kk = s.koerper = s.koerper || {};
  var name = String(n.value).replace(/\s+/g, " ").trim().slice(0, 30);
  if(name || n.value === "") s.name = name;
  koerperZahl(wurzel, "i-kg", 30, 250, "koerperEinhKg", kk, "kg");   // wie im Fenster „Körperdaten“: leer löscht, ungültig zeigt eine Fehlerzeile
  koerperZahl(wurzel, "i-cm", 120, 230, "koerperEinhCm", kk, "cm", true);
  save();
  return !wurzel.querySelector(".koerper-feld input.ungueltig");   // false: ein Wert liegt außerhalb des Bereichs, die Fehlerzeile steht unter dem Feld
}
/* Seite 3: Aufbau als kleines Schaubild in HTML/CSS (Stil nach der Vorlage von Kevin), waagerecht: oben der Trainingsplan, darunter drei TrainingsBLOCs (Tage) nebeneinander.
   TrainingsBLOC 1 ist aufgeklappt und zeigt, was in einem Tag steckt (BLOC 1, BLOC 2 und ein Run, jeweils mit ihren Übungen); Tag 2 und 3 zeigen blass die gleiche Gliederung.
   Die Beschriftungen kommen aus texte.js; die Verbindungslinien sind reines CSS. */
function introSchaubildHTML(){
  function bloc(titel, zeilen, cls){ return '<div class="sb-bloc'+(cls ? ' '+cls : '')+'"><b>'+esc(titel)+'</b>'+zeilen.map(function(n){ return '<span>'+esc(n)+'</span>'; }).join("")+'</div>'; }
  var a = [t("inExKniebeuge"), t("inExBankdruecken"), t("inExKreuzheben")], b = [t("inExKlimmzug"), t("inExRudern"), t("inExSchulterdruecken")], run = [t("inRunKm"), t("inRunLocker")];
  function tag(nr, inhalt, cls){ return '<div class="sb-tag'+(cls ? ' '+cls : '')+'"><i class="sb-tb">'+esc(t("progName", { n:nr }))+'</i>'+inhalt+'</div>'; }
  var leer = bloc("BLOC 1", ["…"], "sb-leer")+bloc("BLOC 2", ["…"], "sb-leer")+'<div class="sb-bloc sb-rest"><b>…</b></div>';
  return '<div class="intro-schaubild" role="img" aria-label="'+esc(t("inSchaubildAlt"))+'">'+
    '<div class="sb-plan">'+esc(t("inDPlan"))+'</div>'+
    '<div class="sb-tage" aria-hidden="true">'+
      tag(1, bloc("BLOC 1", a)+bloc("BLOC 2", b)+bloc("RUN", run))+
      tag(2, leer, "sb-zu")+tag(3, leer, "sb-zu")+
    '</div></div>'+
    '<ul class="intro-legende">'+["inLegBloc", "inLegTag", "inLegPlan"].map(function(k){ var q = t(k).split(":"); return '<li><b>'+esc(q[0])+'</b>'+esc(q.slice(1).join(":").trim())+'</li>'; }).join("")+'</ul>';
}
function introSeiten(){
  var mitgeliefert = EXERCISES.filter(function(ex){ return !ex.custom; });
  var wsEx = {};
  AUFWAERM_UEBUNGEN.forEach(function(id){ if(findExercise(id)) wsEx[id] = true; });
  mitgeliefert.forEach(function(ex){ if(ex.main === "stretch") wsEx[ex.id] = true; });
  return [
    { ico:ICON_BAUSTEINE, farbe:"var(--accent)", titel:t("in1T"), text:t("in1"), notiz:t("in1N"), extra:introSpracheHTML()+introHinweisHTML(), art:"sprache" },
    { ico:ICON_PERSON, farbe:"var(--accent)", titel:t("inProfilT"), text:t("inProfil"), notiz:t("inProfilN"), extra:introProfilHTML(), art:"profil" },
    { ico:ICON_BAUSTEINE, farbe:"var(--accent)", titel:t("inAufbauT"), text:t("inAufbau"), extra:introSchaubildHTML(), art:"aufbau" },
    { ico:HOME_ICON.katalog, farbe:"var(--accent)", titel:t("katalog"),
      text:t("inKat", { w:LIB_WORKOUTS.filter(function(lw){ return !libIstWarmDehn(lw); }).length, e:mitgeliefert.filter(function(ex){ return ex.main !== "stretch"; }).length }) },
    { ico:HOME_ICON.warm, farbe:"var(--ws-color)", titel:t("warmTitle"),
      text:t("in5", { p:LIB_WORKOUTS.filter(libIstWarmDehn).length, d:Object.keys(wsEx).length }) }
  ];
}
/* B-09: Die Einführung kommt von selbst, bis sie mit Fertig oder Überspringen beendet wurde - aber nur, solange es noch kein Training gibt */
function introNochZeigen(){
  var s = state.db.settings;
  if(s.introGesehen) return false;
  var hatTraining = (state.db.history || []).length || (Array.isArray(s.einheiten) && s.einheiten.length) || (s.runs || []).length || (Array.isArray(s.histAlt) && s.histAlt.length);
  return ERSTER_START || !hatTraining;
}
function openIntro(){
  var seiten = introSeiten(), nr = 0, root = document.getElementById("overlayRoot"), sprache0 = currentLang(), name0 = state.db.settings.name || "";
  function schliessen(gesehen){
    introProfilSpeichern(root);   // was auf der Seite „Über dich“ schon eingetippt ist, geht nicht verloren
    root.innerHTML = "";
    if(currentLang() !== sprache0 || (state.db.settings.name || "") !== name0) render();   // Sprache oder Name geändert: die Seite dahinter neu zeichnen
    if(gesehen !== false) state.db.settings.introGesehen = true;   // B-09: nur Fertig und Überspringen merken „gesehen“
    save();
  }
  function blaettern(d){ var n = nr + d; if(n < 0 || n >= seiten.length) return; if(!introProfilSpeichern(root)) return; nr = n; draw(); }   // bei ungültigem Wert bleibt man auf der Seite „Über dich“ (mit Fehlerzeile)
  function draw(){
    var s = seiten[nr], letzte = nr === seiten.length - 1;
    if(s.art === "profil") s.extra = introProfilHTML();   // jedes Mal frisch aus den gespeicherten Werten (sonst wäre das Formular nach Zurück leer und „leer löscht“ griffe)
    root.innerHTML = '<div class="confirm-overlay intro-overlay"><div class="confirm-sheet intro-sheet'+(s.art === "profil" || s.art === "aufbau" ? ' kompakt' : s.art === "sprache" ? ' kompakt erste' : '')+'" role="dialog" aria-label="'+esc(t("introTitle"))+'" style="--intro-farbe:'+s.farbe+'">'+
      '<div class="intro-kopf"><div class="intro-punkte" aria-hidden="true">'+seiten.map(function(x, i){ return '<i class="'+(i === nr ? 'an' : '')+'"></i>'; }).join("")+'</div>'+
        (letzte ? '' : '<button type="button" class="intro-weg" data-introweg>'+esc(t("introSkip"))+'</button>')+'</div>'+
      '<div class="intro-seite"><span class="intro-ico">'+svgIcon(s.ico)+'</span>'+
        '<h2>'+esc(s.titel)+'</h2><p>'+esc(s.text)+'</p>'+(s.extra || "")+(s.notiz ? '<p class="intro-notiz">'+esc(s.notiz)+'</p>' : '')+'</div>'+
      '<div class="intro-knoepfe">'+(nr ? '<button type="button" class="btn btn-secondary" data-introzurueck>'+esc(t("back"))+'</button>' : '')+
        '<button type="button" class="btn btn-primary" data-introweiter>'+esc(t(letzte ? "letsGo" : nr ? "introNext" : "inHaftOk"))+'</button></div>'+
    '</div></div>';
    var sheet = root.querySelector(".intro-sheet");
    root.querySelector("[data-introweiter]").addEventListener("click", function(){ if(letzte) schliessen(true); else blaettern(1); });
    var z = root.querySelector("[data-introzurueck]"); if(z) z.addEventListener("click", function(){ blaettern(-1); });
    var w = root.querySelector("[data-introweg]"); if(w) w.addEventListener("click", function(){ schliessen(true); });
    niveauBinden(root); zielBinden(root); koerperInfoBinden(root);   // Trainer-Niveau und Ziel (Seite „Über dich“), Fragezeichen
    root.querySelectorAll("[data-introlang]").forEach(function(b){   // Sprache wählen: gilt sofort für die ganze App, die Einführung zeichnet sich neu
      b.addEventListener("click", function(){
        state.db.settings.lang = b.getAttribute("data-introlang"); save(); applyLang();
        seiten = introSeiten(); draw();
      });
    });
    /* B-09: Tippen daneben schließt nicht mehr. Android-Zurück blättert zurück, auf der ersten Seite schließt es (ohne „gesehen“: sie kommt beim nächsten Start wieder) */
    root.querySelector(".intro-overlay").introZurueck = function(){ if(nr) blaettern(-1); else schliessen(false); };
    // wischen: nach links weiter, nach rechts zurück
    var x0 = null;
    sheet.addEventListener("touchstart", function(e){ x0 = e.touches[0].clientX; }, { passive:true });
    sheet.addEventListener("touchend", function(e){
      if(x0 == null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if(Math.abs(dx) > 50) blaettern(dx < 0 ? 1 : -1);
    });
    try{ root.querySelector("[data-introweiter]").focus({ preventScroll:true }); }catch(e){}   // B-09: Fokus ohne Springen - Überschrift und „Überspringen“ bleiben sichtbar
    sheet.scrollTop = 0;
  }
  draw();
}

/* ---------- Sprachansagen in Vorbereitung und Pausen, in der Sprache der App (Kevin 15.12., vorher immer Englisch) ----------
   Gesprochen wird wie beim Lauf über runSag: in der Android-App die Sprachausgabe von Android (BlocSprache), sonst die des Browsers,
   immer mit der englischen Stimme (Kevin 15.12.). Fehlt sie, kommt einmal je Sitzung ein Hinweis statt stiller Ansagen. */
function voiceOn(){
  return !!(window.speechSynthesis && playerState && playerState.source && playerState.source.type==="draft" && state.db.settings.voice === true);
}
function sayEN(text){   // Name bleibt für die Aufrufer; spricht in der App-Sprache
  try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){}
  setTimeout(function(){ if(playerState){ tonStandard(); runSag(text, currentLang()); } }, 650);   // nach dem Signalton
}
function announceStep(idx){
  if(!voiceOn()) return;
  var steps = playerState.steps, cur = steps[idx], nx = steps[idx+1];
  if(cur.phase==="done"){ sayEN(t("ttsFertig")); return; }
  if(!nx || nx.phase!=="work") return;
  var ex = findExercise(nx.ex), name = ex ? (ex.name[currentLang()] || ex.name.en) : nx.label;
  var side = nx.side ? " "+t(nx.side==="left" ? "ttsLinks" : "ttsRechts") : "";
  var text = "";
  if(cur.phase==="prep") text = t("ttsErste", { n:name })+side;
  else if(cur.phase==="blockrest") text = t("ttsNaechste", { n:name })+side;
  else if(cur.phase==="rest"){
    if(nx.side && cur.side !== nx.side) text = t("ttsWechsel");
    if(nx.rep === nx.totalReps && nx.totalReps > 1) text += (text ? " " : "")+t("ttsLetzte");
  }
  if(text) sayEN(text);
}

/* ============ Datensicherung: Export, Schnappschuss, Erinnerung ============ */
/* Export als Datei; der Zeitpunkt wird für die Erinnerung auf der Startseite gemerkt */
/* Teilen: die Sicherungsdatei direkt an Drive, Mail, Messenger … übergeben (Android/iOS-Teilen-Menü).
   Chrome teilt nicht jede Dateiart - geht JSON nicht, dieselbe Datei als .txt (Import liest beides). */
function backupTeilDatei(){
  var name = "bloc-sicherung-"+kalTagKey(Date.now()), inhalt = JSON.stringify(state.db,null,2);
  try{
    var f = new File([inhalt], name+".json", { type:"application/json" });
    if(navigator.canShare && navigator.canShare({ files:[f] })) return f;
    f = new File([inhalt], name+".txt", { type:"text/plain" });
    if(navigator.canShare && navigator.canShare({ files:[f] })) return f;
  }catch(e){}
  return null;
}
/* App (Android): Sicherungsdatei über das Teilen-Menü ausgeben (Drive, Dateien, Mail …); ein Abbruch dort ist kein Fehler */
function backupNativ(danach){
  dateiAusgeben("bloc-sicherung-"+kalTagKey(Date.now())+".json", JSON.stringify(state.db,null,2), "application/json").then(function(){
    state.db.settings.lastExport = Date.now();
    save();
    showToast(t("backupShared"));
    if(danach) danach();
  }).catch(function(e){ if(!nativAbbruch(e)) showToast(t("dateiFehler")); });
}
function kannBackupTeilen(){ return IST_NATIV || !!(navigator.share && backupTeilDatei()); }
function shareBackup(danach){
  if(IST_NATIV){ backupNativ(danach); return; }
  var f = backupTeilDatei();
  if(!f || !navigator.share){ exportBackup(); if(danach) danach(); return; }
  navigator.share({ files:[f], title:"BLOC" }).then(function(){
    state.db.settings.lastExport = Date.now();
    save();
    showToast(t("backupShared"));
    if(danach) danach();
  }).catch(function(e){
    if(e && e.name === "AbortError") return;   // im Teilen-Menü abgebrochen
    exportBackup(); if(danach) danach();
  });
}
function exportBackup(){
  if(IST_NATIV){ backupNativ(); return; }
  var blob = new Blob([JSON.stringify(state.db,null,2)], {type:"application/json"});
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url; a.download = "bloc-sicherung-"+kalTagKey(Date.now())+".json";   // Test 26: derselbe Name wie beim Teilen und in der App
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
  state.db.settings.lastExport = Date.now();
  save();
}
/* Test 11, C/F: Inhalt eines Stands zählen und dabei die Feldtypen prüfen; null = beschädigt (falscher Typ in einem wichtigen Feld) */
function importInhalt(d){
  if(!d || typeof d !== "object" || Array.isArray(d)) return null;
  function feld(x){ return x === undefined || x === null || Array.isArray(x); }
  function obj(x){ return x === undefined || x === null || (typeof x === "object" && !Array.isArray(x)); }
  if(!["blocks", "workouts", "myWorkouts", "customEx", "history"].every(function(k){ return feld(d[k]); }) || !obj(d.settings)) return null;
  var st = d.settings || {};
  if(!obj(st.studio) || !feld(st.stPlaene) || !feld(st.einheiten) || !feld(st.programme) || !obj(st.kalender)) return null;
  if(st.kalender && !feld(st.kalender.e)) return null;
  function n(x){ return Array.isArray(x) ? x.filter(function(e){ return !!e && typeof e === "object" && !Array.isArray(e); }).length : 0; }   // Test 26, B1: nur gültige Einträge zählen
  var o = { blocs:n(st.stPlaene), trainings:n(st.einheiten), termine:n(st.kalender && st.kalender.e), uebungen:Object.keys(st.studio || {}).length };
  o.summe = o.blocs + o.trainings + o.termine + o.uebungen + n(st.programme) + n(d.blocks) + n(d.workouts) + n(d.myWorkouts) + n(d.customEx);
  /* Test 28, M1: im Dialog zählen auch eigene Workouts als BLOCs und Timer-Trainings (Verlauf, auch der kompakte ältere) und Läufe als Trainings.
     Satz-Trainings und Läufe stehen zusätzlich im Verlauf – dort nur die übrigen zählen, damit nichts doppelt kommt. Die Summe bleibt wie bisher. */
  var hist = Array.isArray(d.history) ? d.history.filter(function(e){ return !!e && typeof e === "object" && !Array.isArray(e) && !e.studio && bereichVonEintrag(e) !== "run"; }).length : 0;
  /* Test 31, 2: die Kopie, die „Mit Timer“ von einem BLOC anlegt (fromPlan), ist kein eigener BLOC, solange der BLOC in der Datei steht */
  var plaene = {};
  (st.stPlaene || []).forEach(function(p){ if(p && p.id != null) plaene["_"+p.id] = true; });
  o.blocs += n((d.myWorkouts || []).filter(function(w){ return !(w && w.fromPlan && plaene["_"+w.fromPlan]); }));
  o.trainings += hist + (Array.isArray(st.histAlt) ? st.histAlt.length : 0) + n(st.runs);
  return o;
}
function hatEigenes(db){ var x = importInhalt(db); return !!(x && x.summe); }   // beschädigte Stände zählen nicht als eigene Inhalte
/* Erinnerung an die Sicherungsdatei - bewusst selten: BLOC kopiert den Stand ohnehin alle 7 Tage auf dem Gerät (Schnappschuss, siehe unten),
   die Datei schützt zusätzlich bei neuem Handy oder gelöschten Website-Daten. Sie erscheint nur, wenn es eigene Inhalte gibt, seit 60 Tagen (oder nie)
   keine Datei gesichert wurde und es schon einen Schnappschuss gibt; × blendet sie für 30 Tage aus. Der Installations-Hinweis hat Vorrang. */
var BACKUP_TAGE = 60, BACKUP_RUHE_TAGE = 30;
/* Kevin 28.12.: der Hinweis kommt erst nach 30 Tagen Nutzung. settings.seit = erster Tag mit BLOC; wer schon länger dabei ist, wird am ältesten Eintrag erkannt */
var BACKUP_AB_TAGE = 30;
function nutzungSeit(){
  var s = state.db.settings;
  if(!(+s.seit > 0)){
    var a = [Date.now()];
    [s.einheiten, s.runs, state.db.history].forEach(function(l){ (Array.isArray(l) ? l : []).forEach(function(x){ if(x && +x.at > 1.6e12 && !x.hand) a.push(+x.at); }); });
    s.seit = a.reduce(function(m, x){ return Math.min(m, x); }); save();
  }
  return s.seit;
}
/* Test 23, E: Füllstand des Speichers schätzen (alle Schlüssel gegen 5 MB). Ab 80 % einmal pro Woche ein Hinweis auf Heute (settings.speicherWarnAm);
   geschätzt wird beim Start und nach jedem Training (speicherGeprueft = 0), sonst höchstens einmal pro Minute. */
var SPEICHER_MAX = 5*1024*1024, speicherGeprueft = 0, speicherWert = 0, speicherHinweisJetzt = false;
function speicherFuellstand(){
  var n = 0;
  try{ for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || "").length; } }catch(e){}
  return n / SPEICHER_MAX;
}
function speicherFastHTML(){
  var s = state.db.settings;
  if(!speicherHinweisJetzt){
    if(Date.now() - speicherGeprueft > 60000){ speicherGeprueft = Date.now(); speicherWert = speicherFuellstand(); }
    if(speicherWert < 0.8 || Date.now() - (s.speicherWarnAm || 0) < 7*86400000) return "";
    s.speicherWarnAm = Date.now(); speicherHinweisJetzt = true; save();   // einmal pro Woche; bleibt stehen, bis die App neu startet oder er weggetippt wird
  }
  return '<div class="installtip speicher-fast"><div><b>'+esc(t("speicherFastTitel", { p:Math.min(100, Math.round(speicherWert*100)) }))+'</b><br>'+esc(t("speicherFastText"))+
    '<div style="margin-top:10px;"><button type="button" class="btn btn-primary" style="margin:0;width:auto;padding:11px 18px;font-size:14px;" data-speicher-sichern>'+ICON_DOWNLOAD+' '+esc(t("speicherSichern"))+'</button></div></div>'+
    '<button data-speicher-weg aria-label="'+esc(t("close"))+'">&times;</button></div>';
}
function bindSpeicherFast(){
  var b = app.querySelector("[data-speicher-sichern]");
  if(b) b.addEventListener("click", function(){ if(kannBackupTeilen()) shareBackup(render); else { exportBackup(); render(); } });
  var w = app.querySelector("[data-speicher-weg]");
  if(w) w.addEventListener("click", function(){ speicherHinweisJetzt = false; render(); });
}
function backupTipHTML(){
  if(installTipHTML()) return "";
  if(Date.now() < (state.db.settings.backupTipBis || 0)) return "";
  if(!snapZeit) return "";   // noch kein automatischer Schnappschuss (null = noch nicht nachgesehen, 0 = keiner)
  if(Date.now() - nutzungSeit() < BACKUP_AB_TAGE*86400000) return "";
  if(!hatEigenes(state.db)) return "";
  var zuletzt = state.db.settings.lastExport || 0;
  if(Date.now() - zuletzt < BACKUP_TAGE*86400000) return "";
  return '<div class="installtip"><div><b>'+t("backupTipTitle")+'</b><br>'+t("backupTipText")+
    '<div style="margin-top:10px;"><button type="button" class="btn btn-primary" style="margin:0;width:auto;padding:11px 18px;font-size:14px;" data-backup-now>'+ICON_DOWNLOAD+' '+t("backupNow")+'</button></div></div>'+
    '<button data-hidebackup aria-label="'+t("close")+'">&times;</button></div>';
}
function bindBackupTip(){
  var jetzt = app.querySelector("[data-backup-now]");
  if(jetzt) jetzt.addEventListener("click", function(){ if(kannBackupTeilen()) shareBackup(render); else { exportBackup(); render(); } });
  var weg = app.querySelector("[data-hidebackup]");
  if(weg) weg.addEventListener("click", function(){
    state.db.settings.backupTipBis = Date.now() + BACKUP_RUHE_TAGE*86400000; save();
    render();
  });
}

/* Schnappschuss: alle 7 Tage eine vollständige Kopie von state.db in IndexedDB (nicht in localStorage -
   der Platz dort gehört den eigentlichen Daten). Es gibt immer nur einen, der alte wird überschrieben.
   Klappt das Speichern nicht (voll, gesperrt), wird still beim nächsten Start neu versucht. */
var SNAP_TAGE = 7, SNAP_DB = "bloc-sicherung", SNAP_STORE = "stand", SNAP_KEY = "schnappschuss";
var snapZeit = null;   // null = noch nicht nachgesehen, 0 = keiner vorhanden, sonst Zeitpunkt (ms)
var snapSperre = false;   // true, solange „Alle Daten löschen“ läuft: ein gerade offener Schreibvorgang darf den Schnappschuss nicht neu anlegen
function snapOeffnen(){
  return new Promise(function(ok, fehler){
    if(!window.indexedDB){ fehler(); return; }
    var req;
    try{ req = indexedDB.open(SNAP_DB, 1); }catch(e){ fehler(e); return; }
    req.onupgradeneeded = function(){ req.result.createObjectStore(SNAP_STORE); };
    req.onsuccess = function(){ ok(req.result); };
    req.onerror = function(){ fehler(req.error); };
    req.onblocked = function(){ fehler(); };
  });
}
function snapLesen(){
  return snapOeffnen().then(function(db){
    return new Promise(function(ok, fehler){
      try{
        var q = db.transaction(SNAP_STORE, "readonly").objectStore(SNAP_STORE).get(SNAP_KEY);
        q.onsuccess = function(){ ok(q.result || null); };
        q.onerror = function(){ fehler(q.error); };
      }catch(e){ fehler(e); }
    });
  });
}
function snapSchreiben(wert){
  return snapOeffnen().then(function(db){
    return new Promise(function(ok, fehler){
      if(snapSperre){ ok(false); return; }
      try{
        var tx = db.transaction(SNAP_STORE, "readwrite");
        tx.objectStore(SNAP_STORE).put(wert, SNAP_KEY);
        tx.oncomplete = function(){ ok(); };
        tx.onerror = tx.onabort = function(){ fehler(tx.error); };
      }catch(e){ fehler(e); }
    });
  });
}
/* Nur für das bestätigte „Alle Daten löschen“: entfernt den Eintrag (kein deleteDatabase, das würde an den offenen Verbindungen von snapOeffnen hängen) */
function snapLoeschen(){
  if(!window.indexedDB) return Promise.resolve();
  return snapOeffnen().then(function(db){
    return new Promise(function(ok, fehler){
      function zu(){ try{ db.close(); }catch(e){} }
      try{
        var tx = db.transaction(SNAP_STORE, "readwrite");
        tx.objectStore(SNAP_STORE).delete(SNAP_KEY);
        tx.oncomplete = function(){ zu(); ok(); };
        tx.onerror = tx.onabort = function(){ zu(); fehler(tx.error); };
      }catch(e){ zu(); fehler(e); }
    });
  });
}
/* Löscht alle App-Daten auf dem Gerät: Schnappschuss, ausgegebene Dateien im App-Cache und alle localStorage-Schlüssel der App (Hauptdaten, „-defekt“-Kopie, Hinweise).
   Liefert die Liste dessen, was nicht gelöscht werden konnte („snap“, „cache“, „speicher“); leer = alles weg. */
function alleDatenLoeschen(){
  var fehlt = [];
  snapSperre = true;
  return snapLoeschen().catch(function(){ fehlt.push("snap"); }).then(nativCacheLeeren).then(function(ok){
    if(!ok) fehlt.push("cache");
    try{
      var namen = [];
      for(var i = 0; i < localStorage.length; i++){ var k = localStorage.key(i); if(k && k.indexOf("sporttimer-") === 0) namen.push(k); }
      namen.forEach(function(k){ localStorage.removeItem(k); });
      if(namen.some(function(k){ return localStorage.getItem(k) !== null; })) fehlt.push("speicher");
    }catch(e){ fehlt.push("speicher"); }
    bauEntwurf = null; stPlanAktiv = null; stPlanBauen = false; stPlanNeuId = null; pgNachBau = null; progKontext = null; coverDraft = null;
    try{   // Garmin: Zustimmung verfällt, vorher bekommt die Uhr noch den leeren Stand („leer“, js/26-uhr.js)
      if(localStorage.getItem("bloc-garmin-ok") === "1") localStorage.setItem("bloc-garmin-ok", "leer"); else localStorage.removeItem("bloc-garmin-ok");
      localStorage.removeItem("bloc-garmin-w");
    }catch(e){}
    state.db = frischDB(); save();
    DB_GERETTET = false;
    snapZeit = fehlt.indexOf("snap") > -1 ? null : 0;
    snapSperre = false;
    return fehlt;
  });
}
/* Beim Start: älter als 7 Tage (oder keiner) -> neuen ablegen. Nur wenn die gespeicherten Daten
   lesbar sind - und ein leerer Stand überschreibt nie einen Schnappschuss mit eigenen Inhalten
   (sonst wäre nach versehentlichem Löschen eine Woche später auch die Kopie weg). */
/* Gibt es überhaupt etwas zu sichern? Auch Läufe, Körperdaten, Name, Protein und Verlauf zählen. Ein frischer Stand (z. B. nach „Alle Daten löschen“) legt keinen ersten Schnappschuss an. */
function snapLohnt(db){
  var s = db.settings || {};
  function n(x){ return x && typeof x === "object" ? Object.keys(x).length : 0; }
  return hatEigenes(db) || !!s.name || n(s.runs) > 0 || n(s.koerper) > 0 || n(s.protein && s.protein.tage) > 0 || n(s.statW) > 0 || n(db.history) > 0;
}
function snapPruefen(){
  var lesbar = false;
  try{ var roh = localStorage.getItem(DB_KEY); lesbar = !!roh && !!JSON.parse(roh); }catch(e){}
  return snapLesen().then(function(alt){
    snapZeit = alt ? alt.zeit : 0;
    if(!lesbar) return;
    if(!alt && !snapLohnt(state.db)) return;
    if(alt && Date.now() - alt.zeit < SNAP_TAGE*86400000) return;
    if(alt && hatEigenes(alt.daten) && !hatEigenes(state.db)) return;
    var neu = { zeit:Date.now(), daten:JSON.parse(JSON.stringify(state.db)) };
    return snapSchreiben(neu).then(function(w){ if(w !== false) snapZeit = neu.zeit; });
  }).catch(function(){}).then(snapZeileAktualisieren);
}
window.addEventListener("load", snapPruefen);
function snapDatum(zeit){
  return new Date(zeit).toLocaleDateString(currentLang()==="en" ? "en-GB" : "de-DE", { day:"2-digit", month:"2-digit", year:"numeric" });
}
function snapZeileHTML(){
  if(snapZeit === null) return '<small>'+t("snapInfo")+'</small>';
  if(!snapZeit) return t("snapNone")+'<small>'+t("snapInfo")+'</small>';
  var heute = new Date(); heute.setHours(0,0,0,0);
  var tag = new Date(snapZeit); tag.setHours(0,0,0,0);
  var n = Math.round((heute - tag) / 86400000);
  var wann = n <= 0 ? t("snapToday") : n === 1 ? t("snapYesterday") : t("snapDays", { n:n });
  return t("snapAgo", { x:wann })+'<small>'+t("snapInfo")+'</small>'+
    '<button type="button" class="btn btn-secondary" data-snaprestore>'+esc(t("snapRestore", { d:snapDatum(snapZeit) }))+'</button>';
}
function snapZeileAktualisieren(){
  var el = document.getElementById("snap-zeile");
  if(!el) return;
  el.innerHTML = snapZeileHTML();
}
function bindSnapZeile(){
  var el = document.getElementById("snap-zeile");
  if(!el) return;
  if(snapZeit === null) snapLesen().then(function(s){ snapZeit = s ? s.zeit : 0; }).catch(function(){ snapZeit = 0; }).then(snapZeileAktualisieren);
  el.addEventListener("click", function(ev){
    if(!ev.target.closest("[data-snaprestore]")) return;
    snapLesen().then(function(snap){
      if(!snap || !snap.daten) return;
      var d = snapDatum(snap.zeit);
      confirmSheet(t("snapQ"), t("snapText", { d:d }), t("snapBtn"), function(){
        var db = dbAusRoh(snap.daten);
        state.db = db; save(); syncCustomEx(); applyTheme(); applyLang(); applySpace();
        go("#home");
      });
    }).catch(function(){});
  });
}

