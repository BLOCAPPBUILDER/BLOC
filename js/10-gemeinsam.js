"use strict";
/* ============ Install tip (iOS / Android) ============ */
function isStandalone(){
  return IST_NATIV || window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;   // die App selbst braucht keinen Installationshinweis
}
function isIOS(){
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
}
function isAndroid(){
  return /android/i.test(navigator.userAgent);
}
function installTipHTML(){
  if(isStandalone()) return "";
  if(localStorage.getItem("sporttimer-tip-hidden")==="1") return "";
  if(deferredInstallPrompt){
    return '<div class="installtip"><div><b>'+t("installTitle")+'</b><br>'+t("installText")+
      '<div style="margin-top:10px;"><button type="button" class="btn btn-primary" style="margin:0;width:auto;padding:11px 18px;font-size:14px;" data-install-now>'+ICON_DOWNLOAD+' '+t("installNow")+'</button></div></div>'+
      '<button data-hidetip>&times;</button></div>';
  }
  if(!isIOS() && !isAndroid()) return "";
  var txt = isIOS() ? t("tipIOS") : t("tipAndroid");
  return '<div class="installtip"><div>'+txt+' <a href="#install">'+t("viewGuide")+'</a></div>'+
    '<button data-hidetip>&times;</button></div>';
}
function maybeShowInstallTip(){}

/* ============ Common bindings ============ */
/* Dauerhafte Einzeiler für Bedienung, die man nicht sieht (langes Drücken): mit Finger-Symbol, per × dauerhaft ausblendbar (settings.tippAus) */
var ICON_TIPP = '<path d="M9 11V5a2 2 0 0 1 4 0v5M13 10V8a2 2 0 0 1 4 0v4M17 12v-1a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-3-5a2 2 0 0 1 3-2l2 2"/>';
function tippZeileHTML(key, textKey){
  return "";   // Tipp-Zeilen entfallen: weniger Text auf den Seiten
  var aus = state.db.settings.tippAus || {};
  if(aus[key]) return "";
  return '<div class="tipp-zeile" data-tipp="'+esc(key)+'">'+svgIcon(ICON_TIPP, "ico tipp-ico")+'<span>'+esc(t(textKey))+'</span>'+
    '<button type="button" class="tipp-x" data-tippx aria-label="'+esc(t("tippAus"))+'" title="'+esc(t("tippAus"))+'">&times;</button></div>';
}
function bindCommon(){
if(typeof pgFigurenFuellen === "function") pgFigurenFuellen(app);   // kleine Übungsfiguren auf Karten (Katalog) füllen
app.querySelectorAll("[data-tippx]").forEach(function(b){    b.addEventListener("click", function(){      var z = b.closest("[data-tipp]"), s = state.db.settings;      (s.tippAus || (s.tippAus = {}))[z.getAttribute("data-tipp")] = 1; save(); z.remove();    });  });
  app.querySelectorAll("[data-hinweis]").forEach(function(b){ b.addEventListener("click", openHinweise); });
  app.querySelectorAll("[data-myedit]").forEach(function(b){   // Stift an einer Karte unter Meine: ins Bearbeiten (die Karte selbst führt zum Deckblatt mit „Los geht’s“)
    b.addEventListener("click", function(ev){ ev.stopPropagation(); go("#mybuild/"+b.getAttribute("data-myedit")); });
  });
  app.querySelectorAll("[data-lupe]").forEach(function(b){
    b.addEventListener("click", function(){
      var pre = b.getAttribute("data-lupe"), w = app.querySelector('.lib-suche[data-lsw="'+pre+'"]'), q = app.querySelector("#"+pre+"-q");
      if(!w) return;
      if(w.classList.toggle("offen") && q) q.focus();
    });
  });
  app.querySelectorAll("[data-nav]").forEach(function(el){
    el.addEventListener("click", function(ev){
      if(ev.target.closest("[data-play]") || ev.target.closest("[data-playblock]") || ev.target.closest("[data-del]") || ev.target.closest("[data-twedit]")) return;
      go(el.getAttribute("data-nav"));
    });
  });
  var backBtn = app.querySelector("[data-back]");
  if(backBtn) backBtn.addEventListener("click", function(){
    goBack(backBtn.getAttribute("data-back"));
  });
  var tip = app.querySelector("[data-hidetip]");
  if(tip) tip.addEventListener("click", function(e){
    e.stopPropagation();
    localStorage.setItem("sporttimer-tip-hidden","1");
    render();
  });
  app.querySelectorAll("[data-install-now]").forEach(function(btn){
    btn.addEventListener("click", function(e){
      e.stopPropagation();
      triggerInstall();
    });
  });
  app.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener("click", function(ev){
      ev.preventDefault();
      go(a.getAttribute("href"));
    });
  });
}

/* ============ Block list ============ */
function createBlock(){
  var b = { id:uid(), name:t("newBlock"), reps:6, workSec:30, restSec:10, updatedAt:Date.now() };
  neuEntwurf = { liste:"blocks", obj:b };
  return b;
}
/* ============ Block edit ============ */
function renderBlockEdit(id){
  var istNeu = !!entwurf("blocks", id);
  var b = findBlock(id) || entwurf("blocks", id);
  if(!b){ goBack("#intervall"); return; }
  app.innerHTML =
    topbar(t("editBlock"), { back:"#intervall" }) +
    '<div class="card">'+
      '<label for="f-name">'+t("name")+'</label>'+
      '<input type="text" id="f-name" value="'+esc(b.name)+'" maxlength="40">'+

      '<label>'+t("reps")+'</label>'+
      stepperHTML("f-reps", b.reps, 1, 99, 1) +

      '<label>'+t("workSec")+'</label>'+
      stepperHTML("f-work", b.workSec, 1, 3600, 5) +

      '<label>'+t("restSec")+'</label>'+
      stepperHTML("f-rest", b.restSec, 0, 3600, 5) +

      '<div class="section-title" style="margin:16px 4px 0;">'+t("total")+' <span id="f-total">'+fmtDuration(blockDuration(b))+'</span></div>'+
    '</div>'+
    '<button class="btn btn-primary" data-save>'+ICON_SAVE+' '+t("save")+'</button>'+
    '<button class="btn btn-danger" data-delete>'+ICON_TRASH+' '+t("deleteBlock")+'</button>';
  bindCommon();

  function refreshTotal(){
    var reps = parseInt(app.querySelector("#f-reps").value)||1;
    var work = parseInt(app.querySelector("#f-work").value)||0;
    var rest = parseInt(app.querySelector("#f-rest").value)||0;
    app.querySelector("#f-total").textContent = fmtDuration(reps*work + Math.max(0,reps-1)*rest);
  }
  function persist(){
    b.name = app.querySelector("#f-name").value.trim() || t("untitled");
    b.reps = clamp(parseInt(app.querySelector("#f-reps").value)||1, 1, 99);
    b.workSec = clamp(parseInt(app.querySelector("#f-work").value)||1, 1, 3600);
    b.restSec = clamp(parseInt(app.querySelector("#f-rest").value)||0, 0, 3600);
    b.updatedAt = Date.now();
    if(!istNeu) save();
    refreshTotal();
  }
  bindSteppers(app, persist);
  app.querySelector("#f-name").addEventListener("input", persist);
  app.querySelector("#f-name").addEventListener("blur", persist);

  /* Nach dem Speichern/Löschen zurück dorthin, woher man kam (Startseite, Blockliste oder Workout) */
  app.querySelector("[data-save]").addEventListener("click", function(){
    persist();
    entwurfSichern("blocks", b);
    goBack("#home");
  });

  app.querySelector("[data-delete]").addEventListener("click", function(){
    if(istNeu){ neuEntwurf = null; goBack("#home"); return; }   // noch nicht gespeichert: einfach verwerfen
    confirmSheet(t("deleteBlockQ"), t("deleteBlockText", { name:b.name }), t("del"), function(){
      deleteBlockNow(id);
      goBack("#home");
    });
  });
}

function clamp(v,min,max){ return Math.min(max, Math.max(min, v)); }

function stepperHTML(name, value, min, max, step){
  return '<div class="stepper" data-min="'+min+'" data-max="'+max+'" data-step="'+step+'">'+
    '<button type="button" data-dec>&minus;</button>'+
    '<input type="number" id="'+name+'" value="'+value+'" inputmode="numeric">'+
    '<button type="button" data-inc>&plus;</button>'+
    '</div>';
}
function bindSteppers(root, onChange){
  root.querySelectorAll(".stepper").forEach(function(st){
    var input = st.querySelector("input");
    var min = parseInt(st.getAttribute("data-min")), max = parseInt(st.getAttribute("data-max")), step = parseInt(st.getAttribute("data-step"));
    st.querySelector("[data-dec]").addEventListener("click", function(){
      input.value = clamp((parseInt(input.value)||0) - step, min, max);
      onChange();
    });
    st.querySelector("[data-inc]").addEventListener("click", function(){
      input.value = clamp((parseInt(input.value)||0) + step, min, max);
      onChange();
    });
    input.addEventListener("change", function(){
      input.value = clamp(parseInt(input.value)||min, min, max);
      onChange();
    });
    input.addEventListener("focus", function(){ input.select(); });
  });
}

/* ============ Workout edit ============ */
function renderWorkoutEdit(id){
  var istNeu = !!entwurf("workouts", id);
  var w = findWorkout(id) || entwurf("workouts", id);
  function save(){ if(!istNeu) speichereDB(); }   // Entwurf: erst „Speichern“ legt ihn an
  if(!w){ goBack("#intervall"); return; }

  var itemsHTML = w.items.map(function(it, idx){
    var b = findBlock(it.blockId);
    var name = b ? b.name : t("deletedBlock");
    var times = Math.max(1, Math.min(99, Math.round(+it.times) || 1));
    var sub = b ? (blockSpec(b)+' &middot; '+fmtDuration(blockDuration(b))) : "";
    /* Wie oft der Block hintereinander läuft („3 × Block A, 2 × Block B“); die Pause danach gilt auch zwischen den Wiederholungen */
    var wdh = '<div class="gap-row times-row"><label for="tm-'+idx+'">'+esc(t("blockTimes"))+'</label> <input type="number" id="tm-'+idx+'" inputmode="numeric" min="1" max="99" data-times="'+idx+'" value="'+times+'"> &times;</div>';
    var gap = "";
    if(idx < w.items.length-1 || times > 1){
      gap = '<div class="gap-row">'+t("restAfter")+' <input type="number" inputmode="numeric" data-gap="'+idx+'" value="'+(it.restAfterSec||0)+'"> '+t("sec")+'</div>';
    }
    return '<div class="wblock">'+
      '<div class="wblock-top">'+
        '<div class="meta"><div class="name">'+esc(name)+'</div><div class="sub">'+sub+'</div></div>'+
        '<div class="wblock-actions">'+
          '<button data-up="'+idx+'" '+(idx===0?'disabled':'')+'>&#8593;</button>'+
          '<button data-down="'+idx+'" '+(idx===w.items.length-1?'disabled':'')+'>&#8595;</button>'+
          '<button data-remove="'+idx+'">&times;</button>'+
        '</div>'+
      '</div>'+
      (b ? wdh : '')+gap+
    '</div>';
  }).join("");

  var pickerHTML = state.db.blocks.map(function(b){
    return '<div class="block-pick" data-addblock="'+b.id+'">'+
      '<div class="meta"><div class="name">'+esc(b.name)+'</div><div class="sub">'+blockSpec(b)+'</div></div>'+
      '<span class="chip">+</span></div>';
  }).join("") || '<div class="empty">'+t("noBlocksAvail")+' <br><a href="#blocks" style="color:var(--accent-ink, var(--accent))">'+t("createBlockFirst")+'</a></div>';

  var pickCat = state.db.settings.libPickCat || "all";
  if(pickCat === "stretch") pickCat = "all";
  var exPos = {};
  w.items.forEach(function(it, i){ var b = findBlock(it.blockId); if(b && b.ex) (exPos[b.ex] = exPos[b.ex] || []).push(i+1); });
  var libPickHTML = catChipsHTML(pickCat, "data-pickcat", ["stretch"]) +
    '<div class="fig-grid">'+EXERCISES.filter(function(ex){
      return fuerBau(ex) && !libHidden("ex:"+ex.id) && (pickCat==="all" || ex.cats.indexOf(pickCat) > -1);
    }).map(function(ex){
      return uebKachel({ bild:ex.id, name:tplText(ex.name), attr:'data-addex="'+ex.id+'"', cat:studioFarbe(ex), nr:exPos[ex.id] || [], innen:exFavBtn(ex.id),
        unter:'<span class="st-sub">'+blockSpec(exBlock(ex))+'</span>' });
    }).join("")+'</div>';

  app.innerHTML =
    topbar(t("workout"), { back:"#intervall", right:istNeu ? '' : '<button class="iconbtn" data-play title="'+t("start")+'">'+ICON_PLAY+'</button>' }) +
    '<div class="card">'+
      '<label for="w-name">'+t("name")+'</label>'+
      '<input type="text" id="w-name" value="'+esc(w.name)+'" maxlength="40">'+
    '</div>'+
    '<div class="section-title">'+t("workoutBlocks", { n:w.items.length, d:fmtDuration(workoutDuration(w)) })+'</div>'+
    (itemsHTML || '<div class="empty">'+t("noBlocksInWorkout")+'</div>') +
    '<div class="section-title">'+t("addBlock")+'</div>'+
    pickerHTML +
    '<div class="section-title">'+t("addFromLibrary")+'</div>'+
    libPickHTML +
    '<button class="btn btn-primary" data-save>'+ICON_SAVE+' '+t("save")+'</button>'+
    '<button class="btn btn-danger" data-delete>'+ICON_TRASH+' '+t("deleteWorkout")+'</button>';

  bindCommon();

  app.querySelector("#w-name").addEventListener("input", function(){
    w.name = app.querySelector("#w-name").value.trim() || t("untitled");
    w.updatedAt = Date.now();
    save();
  });

  app.querySelectorAll("[data-pickcat]").forEach(function(el){
    el.addEventListener("click", function(){
      state.db.settings.libPickCat = el.getAttribute("data-pickcat");
      save();
      var y = window.scrollY;
      renderWorkoutEdit(id);
      window.scrollTo(0, y);
    });
  });
  app.querySelectorAll("[data-exfav]").forEach(function(b){ b.addEventListener("click", function(e){
    e.stopPropagation(); exFavTipp(b.getAttribute("data-exfav"), function(){ var y = window.scrollY; renderWorkoutEdit(id); window.scrollTo(0, y); });
  }); });
  kachelKlick(app, "[data-addex]", function(el){
    var ex = findExercise(el.getAttribute("data-addex"));
    if(!ex) return;
    if(exPos[ex.id]) w.items = w.items.filter(function(it){ var b = findBlock(it.blockId); return !(b && b.ex === ex.id); });   // nochmal = raus
    else w.items.push({ blockId: adoptExercise(ex, istNeu ? neuEntwurf.bloecke : null).id, restAfterSec: 30 });
    w.updatedAt = Date.now();
    save();
    var y = window.scrollY; renderWorkoutEdit(id); window.scrollTo(0, y);
  });
  app.querySelectorAll("[data-addblock]").forEach(function(el){
    el.addEventListener("click", function(){
      w.items.push({ blockId: el.getAttribute("data-addblock"), restAfterSec: 30 });
      w.updatedAt = Date.now();
      save();
      renderWorkoutEdit(id);
    });
  });
  app.querySelectorAll("[data-up]").forEach(function(el){
    el.addEventListener("click", function(){
      var i = parseInt(el.getAttribute("data-up"));
      if(i>0){ var tmp=w.items[i-1]; w.items[i-1]=w.items[i]; w.items[i]=tmp; save(); renderWorkoutEdit(id); }
    });
  });
  app.querySelectorAll("[data-down]").forEach(function(el){
    el.addEventListener("click", function(){
      var i = parseInt(el.getAttribute("data-down"));
      if(i<w.items.length-1){ var tmp=w.items[i+1]; w.items[i+1]=w.items[i]; w.items[i]=tmp; save(); renderWorkoutEdit(id); }
    });
  });
  app.querySelectorAll("[data-remove]").forEach(function(el){
    el.addEventListener("click", function(){
      var i = parseInt(el.getAttribute("data-remove"));
      w.items.splice(i,1); save(); renderWorkoutEdit(id);
    });
  });
  app.querySelectorAll("[data-times]").forEach(function(el){
    el.addEventListener("change", function(){
      var i = parseInt(el.getAttribute("data-times"));
      w.items[i].times = clamp(parseInt(el.value)||1, 1, 99);
      w.updatedAt = Date.now();
      save();
      var y = window.scrollY; renderWorkoutEdit(id); window.scrollTo(0, y);
    });
  });
  app.querySelectorAll("[data-gap]").forEach(function(el){
    el.addEventListener("change", function(){
      var i = parseInt(el.getAttribute("data-gap"));
      w.items[i].restAfterSec = clamp(parseInt(el.value)||0, 0, 3600);
      save();
      renderWorkoutEdit(id);
    });
  });
  var playBtn = app.querySelector("[data-play]");
  if(playBtn) playBtn.addEventListener("click", function(){
    if(!w.items.length) return;
    go("#play/"+w.id);
  });

  app.querySelector("[data-save]").addEventListener("click", function(){
    w.name = app.querySelector("#w-name").value.trim() || t("untitled");
    w.updatedAt = Date.now();
    entwurfSichern("workouts", w);
    goBack("#intervall");
  });

  app.querySelector("[data-delete]").addEventListener("click", function(){
    if(istNeu){ neuEntwurf = null; goBack("#intervall"); return; }
    confirmSheet(t("deleteWorkoutQ"), t("cantUndo"), t("del"), function(){
      deleteTimerWorkoutNow(id);
      goBack("#intervall");
    });
  });
}

/* Fertige Programme gehören zu Aufwärmen & Dehnen (Aufwärm- und Dehnprogramme) oder zur Workouts-Bibliothek */
function libIstWarmDehn(lw){ return !!lw && (lw.focus === "stretch" || AUFWAERM_IDS.indexOf(lw.id) > -1); }

/* ============ Favoriten ============ */
/* Schlüssel "lib:<id>" (fertiges Workout oder Dehnprogramm) bzw. "my:<id>" (eigenes Workout) */
/* Katalog-BLOCs in der Liste „BLOCs“ (IDs). Der Stern nimmt sie auf, entfernt werden sie nur von Hand (2026-11-23, Kevin) */
function blocKatalogListe(){
  var s = state.db.settings, l = Array.isArray(s.blocKatalog) ? s.blocKatalog : (s.blocKatalog = []);
  (s.favs || []).forEach(function(k){ if(k.indexOf("lib:") === 0 && l.indexOf(k.slice(4)) < 0) l.push(k.slice(4)); });
  return l;
}
function isFav(k){ return (state.db.settings.favs || []).indexOf(k) > -1; }
function toggleFav(k){
  var f = (state.db.settings.favs || []).slice(), i = f.indexOf(k);
  if(i > -1) f.splice(i, 1); else f.push(k);
  state.db.settings.favs = f;
  if(k.indexOf("ls:") === 0) laufSetupAufraeumen();
  if(i < 0 && k.indexOf("lib:") === 0) blocKatalogListe();   // Katalog-Favorit: steht ab jetzt unter BLOCs, auch wenn der Stern später wieder weggeht
  save();
  showToast(t(i > -1 ? "favRemoved" : "favAdded"));
}
function favBtn(k){
  var on = isFav(k);
  return '<button type="button" class="fav-btn'+(on?' on':'')+'" data-fav="'+k+'" aria-pressed="'+on+'" title="'+t("favorite")+'" aria-label="'+t("favorite")+'">'+(on?'\u2605':'\u2606')+'</button>';
}
/* Favoriten auf der Startseite als kompakte Kacheln (zwei nebeneinander).
   Reihenfolge: zuletzt gestartete zuerst (settings.favUsed), nie gestartete in der Reihenfolge
   des Markierens. Sichtbar sind höchstens FAV_LIMIT, der Rest per „Alle anzeigen“. */
var FAV_LIMIT = 4;
var favShowAll = false;
function favEntries(){
  var used = state.db.settings.favUsed || {}, out = [];
  (state.db.settings.favs || []).forEach(function(k, order){
    var kind = k.split(":")[0], id = k.slice(kind.length+1), e = null;
    if(kind==="tw"){
      var tw = findWorkout(id);
      if(tw) e = { name:tw.name || t("untitled"), sub:fmtDuration(workoutDuration(tw)), cls:"ti", go:"#play/"+id, ok:tw.items.length > 0 };
    } else if(kind==="bl"){
      var bl = findBlock(id);
      if(bl && state.db.blocks.indexOf(bl) > -1) e = { name:bl.name, sub:blockSpec(bl), cls:"ti", go:"#playblock/"+id, ok:true };
    } else if(kind==="lib"){
      var lw = findLibWorkout(id);
      if(lw) e = { name:tplText(lw.name), sub:fmtDuration(workoutDuration(libWorkoutRun(lw))), cls:libIstWarmDehn(lw) ? "ws" : "tp", cover:"lib/"+id, ok:true,
        ort:katWoOrt(lw.exercises.map(findExercise).filter(Boolean)), thema:workoutThema(lw.exercises, tplText(lw.name)), exs:lw.exercises.map(findExercise).filter(Boolean) };   // „studio“, wenn eine Übung Geräte im Fitnessstudio braucht
    } else if(kind==="my"){
      var mw = findMy(id);
      if(mw) e = { name:mw.name, sub:fmtDuration(workoutDuration(myRun(mw))), cls:mw.ws ? "ws" : "tp", cover:"my/"+id, ok:mw.items.length > 0,
        ort:katWoOrt((mw.items || []).map(function(x){ return findExercise(typeof x === "string" ? x : x && x.ex); }).filter(Boolean)), thema:workoutThema(mw.items, mw.name),
        exs:(mw.items || []).map(function(x){ return findExercise(typeof x === "string" ? x : x && x.ex); }).filter(Boolean) };
    } else if(kind==="prog"){   // Trainingsplan aus der Arena
      var pg = typeof programmFinde === "function" ? programmFinde(id) : null;
      if(pg) e = { name:pg.name, sub:pg.items.length === 1 ? t("progMeta1") : t("progMeta", { n:pg.items.length }), cls:"st", go:"prog:"+id, ok:pg.items.length > 0 };
    } else if(kind==="ls"){   // Lauf- oder Fahrtart mit ihren Werten
      var lx = laufSetupFinde(k);
      if(lx) e = { name:laufSetupName(lx), sub:esc(laufSetupText(lx)), cls:lx.rad ? "bi" : "ru", go:"ls:"+id, ok:true };
    } else if(kind==="plan"){   // Studio › Mein Plan
      var pl = stPlanFind(id);
      if(pl) e = { name:pl.name, sub:planAnzahl(stPlanIds(pl).length), cls:"st", go:"#studioplan/"+id, ok:true, exs:stPlanIds(pl).map(findExercise).filter(Boolean) };
    }
    if(e){ e.key = k; e.used = used[k] || 0; e.order = order; out.push(e); }
  });
  out.sort(function(a, b){ return (b.used - a.used) || (a.order - b.order); });
  return out;
}
/* Symbol der Glas-Kachel (Favorit ohne Foto): nach Art bzw. Muskelthema des Workouts */
function favSymbol(e){
  if(e.cls === "ti") return HOME_ICON.intervall;
  if(e.cls === "ru" || e.cls === "bi") return HOME_ICON[e.cls === "bi" ? "bike" : "run"];
  if(e.cls === "ws") return HOME_ICON.warm;
  var th = { brust:"brust", ruecken:"ruecken", schulter:"schulter", arme:"arme", core:"bauch", beine:"beine" }[e.thema];
  return th ? katIcon(th) : (e.cls === "st" || e.ort === "studio" ? KAT_ICON_STUDIO : HOME_ICON.timer);
}
/* Foto eines Favoriten (2026-12-06): je Bereich ein Pool aus dem bisherigen Bild (wie auf Tools bzw. der Trainingsart-Karte) und neuen Pexels-Fotos (quellen.html).
   Jeder Favorit hat sein festes Bild aus dem Pool (aus dem Schlüssel); gleiche Nachbarn verhindert favItemsHTML.
   Rückgabe [Pfad, Bildausschnitt, Bereich auf Tools (gleiche Bildbearbeitung), Pool] */
function favFotoPool(e){
  if(e.cls === "ti") return [FAV_FOTOS.ti, "intervall"];
  if(e.cls === "ws") return [FAV_FOTOS.ws, "warm"];
  if(e.cls === "ru") return [FAV_FOTOS.ru, "run"];
  if(e.cls === "bi") return [FAV_FOTOS.bi, "bike"];
  if(e.cls === "st" && !e.exs) return [["img/neu-h-hanteln-orange.jpg"], "plan"];   // Trainingsplan aus der Arena
  return [FAV_FOTOS[favTrainArt(e)], "katalog"];   // Workout (BLOCs, eigene Workouts, Studio-Pläne): nach Trainingsart
}
function favFotoPos(pfad){ return pfad === "img/neu-h-hanteln-orange.jpg" ? "50% 74%" : (fotoFokus(pfad) || "50% 50%"); }
function favFoto(e){
  var pp = favFotoPool(e), pool = pp[0], pfad = pool[fotoHash(e.key) % pool.length];
  return [pfad, favFotoPos(pfad), pp[1], pool];
}
/* Trainingsart eines Workout-Favoriten aus seinen Übungen (Dehnübungen zählen nicht):
   nur Fitnessstudio = "studio", nur Calisthenic-Park = "cali", nur Körpergewicht = "body", Studio und Park zusammen = "misch".
   Körpergewicht neben Studio bzw. Park macht noch keine Mischung (Plank im Studio bleibt Studio). */
function favTrainArt(e){
  var studio = false, cali = false, body = false;
  (e.exs || []).forEach(function(ex){
    if(ex.main === "stretch") return;
    var a = exTrainArt(ex);
    if(a === "studio") studio = true; else if(a === "cali") cali = true; else body = true;
  });
  return studio && cali ? "misch" : studio ? "studio" : cali ? "cali" : body ? "body" : "misch";
}
/* Foto-Pools je Bereich bzw. Trainingsart (2026-12-06): bisherige Bilder bleiben, neue Pexels-Fotos (img/fav-*.jpg, Kevins Auswahl) kommen dazu */
var FAV_FOTOS = {
  ti:["img/neu-p-dehnung-silhouette.jpg", "img/fav-timer-1.jpg", "img/fav-timer-2.jpg", "img/fav-timer-3.jpg"],
  ws:["img/neu-p-mobility-sitz.jpg", "img/fav-mobility-1.jpg", "img/fav-mobility-2.jpg"],
  ru:["img/bereich-run.jpg", "img/fav-run-1.jpg"],
  bi:["img/bereich-bike.jpg", "img/fav-bike-1.jpg"],
  studio:["img/ort-fitnessstudio.jpg", "img/neu-p-frau-kniebeuge.jpg", "img/fav-studio-1.jpg", "img/fav-studio-2.jpg"],
  cali:["img/ort-freiluft.jpg", "img/neu-freiluft.jpg", "img/fav-cali-1.jpg"],
  body:["img/neu-h-brust-2.jpg", "img/fav-body-1.jpg", "img/fav-body-2.jpg"],
  misch:["img/neu-p-frau-kniebeuge.jpg", "img/ort-fitnessstudio.jpg", "img/fav-misch-1.jpg", "img/fav-misch-2.jpg"]
};
function favItemsHTML(){
  var list = favEntries();
  if(!list.length) return "";
  if(favRondellAn(list)) return favRondellHTML(list);
  var shown = favShowAll ? list : list.slice(0, FAV_LIMIT);
  // Fotokacheln wie auf Tools in einer Reihe zum Wischen (Entwurf A1): Stern oben links, weißes Symbolfeld oben rechts, Name und Glas-Pille unten
  var vorher = "";
  return '<div class="fav-reihe">'+shown.map(function(e){
    var fo = favFoto(e), pfad = fo[0];
    if(pfad === vorher && fo[3].length > 1){   // nie zweimal dasselbe Foto direkt nebeneinander (auch über Bereiche hinweg): nächstes Bild aus dem eigenen Pool
      pfad = fo[3][(fo[3].indexOf(pfad) + 1) % fo[3].length];
      fo = [pfad, favFotoPos(pfad), fo[2], fo[3]];
    }
    vorher = pfad;
    return '<div class="tk fav-tk" data-tool="'+fo[2]+'" data-favkey="'+esc(e.key)+'" data-favname="'+esc(e.name)+'" role="button" tabindex="0" '+(e.cover ? 'data-favgo="'+e.cover+'"' : 'data-favstart="'+e.go+'"')+
        (e.ok ? '' : ' aria-disabled="true"')+'>'+
      '<i class="tk-foto" aria-hidden="true" style="background-image:url('+pfad+');background-position:'+fo[1]+';--sat:'+(FOTO_SAT[pfad] !== undefined ? FOTO_SAT[pfad] : ".74")+'"></i>'+
      '<span class="fav-stern" aria-hidden="true">'+svgIcon(ICON_STAR)+'</span>'+
      '<span class="tk-glas"><span class="tk-ico">'+svgIcon(favSymbol(e))+'</span>'+
        '<span class="tk-text"><b>'+esc(e.name)+'</b><small>'+e.sub+'</small></span></span>'+
    '</div>';
  }).join("")+'</div>';
}
/* Favoriten-Rondell (Design-Stil „Neu“, 2026-12-06, Kevin): alle Favoriten als Glas-Kugeln mit Symbol auf einer Bahn. Wischen dreht,
   vorn steht der Favorit groß und scharf mit Name, nach hinten werden die Kugeln kleiner und unschärfer; so spielt die Anzahl keine Rolle.
   Antippen vorn startet (dieselben data-fav*-Attribute wie die Kacheln, also auch langes Drücken zum Entfernen), eine Kugel weiter hinten dreht nach vorn. */
var FAV_FARBE = { katalog:"var(--accent)", intervall:"var(--ti-color)", run:"var(--run-color, #e5573f)", bike:"var(--run-color, #e5573f)", warm:"var(--ws-color)", plan:"var(--accent)" };
var favRondellPos = 0;   // gemerkte Drehung (Index vorn), damit die Startseite nach dem Zurückkommen gleich steht
function favRondellAn(list){ return stilNeu() && list.length >= 1; }   // Kevin 14.12.: schon ab einem Favoriten, damit die Startseite immer gleich aussieht
function favRondellHTML(list){
  return '<div class="fav-rondell" data-favrondell role="group" aria-label="'+esc(t("favorites"))+'" tabindex="0">'+
    '<svg class="fr-bahn" aria-hidden="true"><ellipse/><ellipse class="fr-innen"/><path/></svg>'+
    '<button type="button" class="fr-kern" data-favliste aria-label="'+esc(t("favListe"))+'"><b>'+list.length+'</b><small>'+esc(t(list.length === 1 ? "favorit1" : "favorites"))+'</small></button>'+
    list.map(function(e, i){
      var fo = favFoto(e);
      return '<div class="fr-sat" data-i="'+i+'" data-favkey="'+esc(e.key)+'" data-favname="'+esc(e.name)+'" role="button" tabindex="-1" '+
          (e.cover ? 'data-favgo="'+e.cover+'"' : 'data-favstart="'+e.go+'"')+(e.ok ? '' : ' aria-disabled="true"')+' aria-label="'+esc(e.name)+'">'+
        '<span class="fr-kugel"><i class="fr-punkt" style="background:'+(FAV_FARBE[fo[2]] || "var(--accent)")+'"></i>'+svgIcon(favSymbol(e))+'</span>'+
        '<span class="fr-txt"><b>'+esc(e.name)+'</b><small>'+e.sub+'</small></span></div>';
    }).join("")+
    '<div class="fr-punkte" aria-hidden="true">'+list.map(function(){ return '<i></i>'; }).join("")+'</div>'+
  '</div>';
}
function favRondellStart(){
  var el = app.querySelector("[data-favrondell]");
  if(!el) return;
  var sats = [].slice.call(el.querySelectorAll(".fr-sat")), pkt = [].slice.call(el.querySelectorAll(".fr-punkte i")), N = sats.length, STEP = 2*Math.PI/N;
  var ruhig = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pos = ((favRondellPos % N) + N) % N, ziel = pos, lauf = 0, CY = 120, RY = 84, CX = 0, RX = 0, W = 360, KUGEL = 76;
  function vornIndex(){ return ((Math.round(pos) % N) + N) % N; }
  function mass(){
    W = el.clientWidth || 360; CX = W/2; RX = Math.min(150, W*.42);
    var sv = el.querySelector(".fr-bahn"), H = el.clientHeight || 320;
    sv.setAttribute("viewBox", "0 0 "+W+" "+H);
    var es = sv.querySelectorAll("ellipse");
    [[es[0], 1], [es[1], .62]].forEach(function(z){ z[0].setAttribute("cx", CX); z[0].setAttribute("cy", CY); z[0].setAttribute("rx", RX*z[1]); z[0].setAttribute("ry", RY*z[1]); });
    function P(a){ return (CX + Math.cos(a)*RX).toFixed(1)+" "+(CY + Math.sin(a)*RY).toFixed(1); }
    var g = Math.min(STEP*1.4, Math.PI*.42), k = Math.min(STEP*.55, Math.PI*.2);   // oranger Bogen links und rechts neben dem vorderen Platz
    sv.querySelector("path").setAttribute("d", "M"+P(Math.PI/2+g)+" A"+RX+" "+RY+" 0 0 0 "+P(Math.PI/2+k)+" M"+P(Math.PI/2-k)+" A"+RX+" "+RY+" 0 0 0 "+P(Math.PI/2-g));
  }
  function zeichne(){
    var v = vornIndex(), ruht = Math.abs(pos - Math.round(pos)) < .08;
    sats.forEach(function(s, i){
      var d = ((i - pos) % N + N) % N; if(d > N/2) d -= N;        // Abstand zum vorderen Platz
      var a = Math.PI/2 - d*STEP, x = CX + Math.cos(a)*RX, y = CY + Math.sin(a)*RY;
      var tiefe = (Math.sin(a) + 1)/2, sc = .6 + .4*tiefe, unscharf = Math.pow(1 - tiefe, 1.6)*3.6;   // Nachbarn größer und schärfer (Kevin 2026-12-06: „Nachbarn besser sehen“), ganz hinten bleibt es unscharf
      s.style.transform = "translate("+x.toFixed(1)+"px,"+(y - KUGEL/2).toFixed(1)+"px) scale("+sc.toFixed(3)+")";
      if(!GERAET_RUHIG) s.firstChild.style.filter = unscharf > .15 ? "blur("+unscharf.toFixed(2)+"px)" : "none";   // nur die Kugel wird unscharf, der Name bleibt lesbar
      /* Name auch bei den beiden Nachbarn (Kevin 2026-12-09: „Nachbarn links und rechts lesen“): sichtbar bis Abstand 1, danach aus; nur auf der vorderen Bahnhälfte, schmaler am Rand */
      var txt = s.lastChild, ad = Math.abs(d);
      txt.style.opacity = (Math.max(0, Math.min(1, 2 - ad)) * Math.max(0, Math.min(1, (tiefe - .15)/.2))).toFixed(2);
      var bw = ad < .5 ? 150 : 112, halb = bw*sc/2, schub = Math.max(0, 6 - (x - halb)) - Math.max(0, x + halb - (W - 6));   // am Rand zur Mitte hin schieben statt abschneiden
      txt.style.maxWidth = bw+"px"; txt.style.width = ad < .5 ? "" : bw+"px";
      txt.style.transform = schub ? "translateX("+(schub/sc).toFixed(1)+"px)" : "";
      txt.classList.toggle("fr-nb", ad >= .5);
      s.style.opacity = (Math.abs(d) > 3.2 ? 0 : Math.min(1, .5 + .5*tiefe)).toFixed(2);
      s.style.zIndex = Math.round(tiefe*100);
      s.style.visibility = Math.abs(d) > 3.4 ? "hidden" : "";
      var vorn = i === v && ruht;
      s.classList.toggle("vorn", vorn);
      s.setAttribute("tabindex", vorn ? "0" : "-1");
      s.setAttribute("aria-hidden", vorn ? "false" : "true");
    });
    pkt.forEach(function(p, i){ p.classList.toggle("an", i === v); });
    favRondellPos = v;
  }
  function naechster(f){ var ok = false, id = requestAnimationFrame(function(){ ok = true; f(); }); setTimeout(function(){ if(!ok){ cancelAnimationFrame(id); f(); } }, 34); }
  function gleite(){
    if(ruhig){ pos = ziel; zeichne(); return; }
    var mein = ++lauf;
    (function schritt(){ if(mein !== lauf || !el.isConnected) return; pos += (ziel - pos)*.18; if(Math.abs(ziel - pos) < .003) pos = ziel; zeichne(); if(pos !== ziel) naechster(schritt); })();
  }
  function drehe(um){ ziel = Math.round(pos) + um; gleite(); }
  /* Wischen: waagrecht dreht das Rondell, senkrecht scrollt die Seite (touch-action: pan-y) */
  /* Empfindlichkeit (Kevin 2026-12-06: „sehr sensitiv“): 150 px Wischweg je Kugel, Start erst ab 14 px klar waagrecht, Schwung höchstens eine Kugel */
  var PX_JE_KUGEL = 150, START_PX = 14;
  var x0 = null, y0 = 0, p0 = 0, bewegt = false, aus = false, spur = [], gezogen = 0;
  /* Bewegen und Loslassen am Fenster (kein setPointerCapture: so bekommt die Kugel die Bewegung mit und langes Drücken bricht beim Wischen ab) */
  el.addEventListener("pointerdown", function(e){
    x0 = e.clientX; y0 = e.clientY; p0 = pos; bewegt = false; aus = false; spur = [[e.clientX, Date.now()]]; lauf++;
    window.addEventListener("pointermove", zug); window.addEventListener("pointerup", los); window.addEventListener("pointercancel", los);
  });
  function zug(e){
    if(x0 === null || aus) return;
    var dx = e.clientX - x0, dy = e.clientY - y0;
    if(!bewegt){
      if(Math.abs(dy) > START_PX && Math.abs(dy) >= Math.abs(dx)){ aus = true; return; }   // eher senkrecht: die Seite scrollt, das Rondell bleibt
      if(Math.abs(dx) > START_PX && Math.abs(dx) > Math.abs(dy)*1.3){ bewegt = true; x0 = e.clientX; el.classList.add("zieht"); }
      return;
    }
    dx = e.clientX - x0;
    pos = p0 - dx/PX_JE_KUGEL; spur.push([e.clientX, Date.now()]); if(spur.length > 5) spur.shift(); zeichne();
  }
  function los(){
    window.removeEventListener("pointermove", zug); window.removeEventListener("pointerup", los); window.removeEventListener("pointercancel", los);
    if(x0 === null) return;
    x0 = null; el.classList.remove("zieht");
    if(!bewegt){ if(pos !== Math.round(pos)){ ziel = Math.round(pos); gleite(); } return; }
    gezogen = Date.now();
    var a = spur[0], b = spur[spur.length-1], v = (b[0] - a[0]) / Math.max(16, b[1] - a[1]);   // px je ms (negativ = nach links)
    var schwung = Math.abs(v) > .6 ? (v > 0 ? -1 : 1) : 0;   // nur ein deutlicher Wisch gibt eine Kugel Schwung
    ziel = Math.round(pos);
    if(ziel === Math.round(p0) && schwung) ziel += schwung;   // kurzer, schneller Wisch: genau eine Kugel weiter
    gleite();
  }
  /* Antippen: vorn startet (Klick geht an die Bindung der Kugel), weiter hinten dreht nach vorn; nach dem Wischen kein Start */
  var liste = el.querySelector("[data-favliste]");
  if(liste) liste.addEventListener("click", function(e){ e.stopPropagation(); if(Date.now() - gezogen >= 350) favListeOeffnen(); });
  el.addEventListener("click", function(e){
    var s = e.target.closest(".fr-sat");
    if(Date.now() - gezogen < 350 || (s && !s.classList.contains("vorn"))){
      e.stopPropagation(); e.preventDefault();
      if(s && Date.now() - gezogen >= 350){ var d = ((+s.getAttribute("data-i") - vornIndex()) % N + N) % N; if(d > N/2) d -= N; drehe(d); }
    }
  }, true);
  el.addEventListener("keydown", function(e){
    if(e.key === "ArrowRight"){ e.preventDefault(); drehe(1); }
    else if(e.key === "ArrowLeft"){ e.preventDefault(); drehe(-1); }
    else if((e.key === "Enter" || e.key === " ") && e.target === el){ e.preventDefault(); var s = sats[vornIndex()]; if(s) s.click(); }
  });
  mass(); zeichne();
  window.addEventListener("resize", function rs(){ if(!el.isConnected){ window.removeEventListener("resize", rs); return; } mass(); zeichne(); });
}
/* Favoritenliste (Kevin 2026-12-09: Tippen auf die Zahl im Rondell): alle Favoriten untereinander, Zeile antippen startet,
   der Stern nimmt den Favoriten heraus (und wieder hinein, solange die Liste offen ist). Beim Schließen baut sich die Startseite neu auf. */
function favListeOeffnen(){
  var list = favEntries(), raus = {}, root = document.getElementById("overlayRoot");
  root.innerHTML = '<div class="confirm-overlay"><div class="confirm-sheet act-sheet fav-liste" role="dialog" aria-label="'+esc(t("favorites"))+'">'+
    '<h3>'+esc(t("favorites"))+' <span class="fl-n">'+list.length+'</span></h3>'+
    list.map(function(e, i){
      var fo = favFoto(e);
      return '<div class="fl-zeile">'+
        '<button type="button" class="fs-opt act-opt fl-start" data-flgo="'+i+'"'+(e.ok ? '' : ' disabled')+'>'+
          '<span class="fs-ico" style="color:'+(FAV_FARBE[fo[2]] || "var(--accent)")+'">'+svgIcon(favSymbol(e))+'</span>'+
          '<span class="fl-txt"><b>'+esc(e.name)+'</b><small>'+e.sub+'</small></span></button>'+
        '<button type="button" class="fav-btn on" data-flstern="'+i+'" aria-pressed="true" aria-label="'+esc(t("favorite")+": "+e.name)+'">★</button>'+
      '</div>';
    }).join("")+
    '<button class="btn btn-secondary" data-flzu style="margin-top:8px;">'+t("close")+'</button>'+
  '</div></div>';
  var geaendert = false;
  function zu(){ root.innerHTML = ""; if(geaendert) render(); }
  root.querySelectorAll("[data-flgo]").forEach(function(b){
    b.addEventListener("click", function(){
      var e = list[+b.getAttribute("data-flgo")];
      if(raus[e.key]) return;
      root.innerHTML = "";
      if(e.cover){ coverDraft = null; go("#cover/"+e.cover); } else favGo(e.go);
    });
  });
  root.querySelectorAll("[data-flstern]").forEach(function(b){
    b.addEventListener("click", function(){
      var e = list[+b.getAttribute("data-flstern")];
      toggleFav(e.key); geaendert = true;
      raus[e.key] = !raus[e.key];
      b.classList.toggle("on", !raus[e.key]); b.textContent = raus[e.key] ? "☆" : "★"; b.setAttribute("aria-pressed", raus[e.key] ? "false" : "true");
      b.parentNode.classList.toggle("raus", !!raus[e.key]);
      root.querySelector(".fl-n").textContent = list.filter(function(x){ return !raus[x.key]; }).length;
    });
  });
  root.querySelector("[data-flzu]").addEventListener("click", zu);
  root.querySelector(".confirm-overlay").addEventListener("click", function(e){ if(e.target.classList.contains("confirm-overlay")) zu(); });
}
/* merkt sich, wann ein Favorit zuletzt gestartet wurde (für die Reihenfolge auf der Startseite) */
function markFavUsed(source){
  var k = null;
  if(source.type==="workout") k = "tw:"+source.id;
  else if(source.type==="block") k = "bl:"+source.id;
  else if(source.type==="libworkout") k = "lib:"+source.id;
  else if(source.type==="mine") k = "my:"+source.id;
  else if(source.type==="draft" && coverDraft && /^(lib|my):/.test(coverDraft.key || "")) k = coverDraft.key;
  if(!k) return;
  var u = state.db.settings.favUsed || {};
  u[k] = Date.now();
  state.db.settings.favUsed = u;
}
/* ---------- Kommazahlen (Kevin 29.12.: „12,5 oder 12.5“ ließ sich auf seinem Handy nicht eingeben) ----------
   Welche Tasten eine Zahlentastatur zeigt, entscheidet das Handy; manche haben kein oder nur ein wirkungsloses Komma. Darum steht am angetippten Feld eine kleine Leiste mit
   Komma, ,25, ,5 und ,75. Sie gilt für jedes Feld mit inputmode="decimal" (Textfeld, kein type=number: das verwirft je nach Sprache Punkt oder Komma). */
function kommaZahl(v){ var n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : 0; }
var kommaAn = null;   // { f: Feld, el: Leiste, h: sichtbare Höhe beim Zeigen }
function kommaWeg(){
  if(!kommaAn) return;
  var k = kommaAn; kommaAn = null; k.el.remove();
  if(k.neu && k.f.isConnected) k.f.dispatchEvent(new Event("change", { bubbles:true }));   // von Hand gesetzte Werte melden beim Verlassen kein „change“
}
function kommaSetzen(rest){
  var f = kommaAn && kommaAn.f; if(!f) return;
  var alt = String(f.value), ganz = alt.split(/[.,]/)[0].replace(/\D/g, "") || "0", z = currentLang() === "en" ? "." : ",";
  if(!rest && /[.,]/.test(alt)) return;
  f.value = ganz + z + rest; kommaAn.neu = true;
  try{ f.setSelectionRange(f.value.length, f.value.length); }catch(e){}
  f.dispatchEvent(new Event("input", { bubbles:true }));
}
function kommaPlatz(){
  if(!kommaAn) return;
  var f = kommaAn.f, vv = window.visualViewport, h = vv ? vv.height : window.innerHeight, oben = vv ? vv.offsetTop : 0;
  if(!f.isConnected || document.activeElement !== f || h > kommaAn.h + 120) return kommaWeg();   // Feld weg oder Tastatur zugeklappt
  kommaAn.h = Math.min(kommaAn.h, h);
  var r = f.getBoundingClientRect(), b = kommaAn.el.offsetWidth, hoch = kommaAn.el.offsetHeight, y = r.bottom + 8;
  if(r.bottom > oben + h*.55 && r.top - hoch - 8 > oben) y = r.top - hoch - 8;   // unten am Schirm darüber: der Knopf zum Eintragen bleibt frei
  kommaAn.el.style.top = Math.max(oben + 4, y) + "px";
  kommaAn.el.style.left = clamp(r.left + r.width/2 - b/2, 8, Math.max(8, window.innerWidth - b - 8)) + "px";
}
function kommaZeigen(f){
  kommaWeg();
  var el = document.createElement("div"), z = currentLang() === "en" ? "." : ",";
  el.className = "komma-leiste"; el.setAttribute("role", "group"); el.setAttribute("aria-label", t("kommaLeiste"));
  el.innerHTML = ["", "25", "5", "75"].map(function(r){ return '<button type="button" tabindex="-1" data-komma="'+r+'">'+z+r+'</button>'; }).join("");
  ["pointerdown", "mousedown"].forEach(function(e){ el.addEventListener(e, function(ev){ ev.preventDefault(); }); });   // das Feld behält den Fokus, die Tastatur bleibt offen
  el.addEventListener("click", function(ev){ var b = ev.target.closest("[data-komma]"); ev.stopPropagation(); if(b){ vibrate(8); kommaSetzen(b.getAttribute("data-komma")); } });
  document.body.appendChild(el);
  kommaAn = { f:f, el:el, h:window.visualViewport ? visualViewport.height : window.innerHeight, neu:false };
  f.addEventListener("change", function(){ if(kommaAn && kommaAn.f === f) kommaAn.neu = false; }, { once:true });
  kommaPlatz();
}
document.addEventListener("focusin", function(e){
  var f = e.target;
  if(f && f.matches && f.matches('input[inputmode="decimal"]') && ("ontouchstart" in window || navigator.maxTouchPoints > 0)) kommaZeigen(f); else kommaWeg();
});
document.addEventListener("focusout", function(){ kommaWeg(); });
document.addEventListener("click", function(){ setTimeout(kommaPlatz, 0); });
document.addEventListener("scroll", kommaPlatz, { capture:true, passive:true });
(window.visualViewport || window).addEventListener("resize", kommaPlatz);
