/* ============ Akustischer Taktgeber (Kevin 25.12.2026, vereinfacht 28.12.) ============
   Ein Holzklick, der ab dem Start läuft, solange man beim Laufen langsamer ist als die Zielpace (Tempolauf und Intervalle mit Zielpace).
   Je größer der Rückstand, desto schneller der Takt, stufenlos bis 20 s/km; darüber bleibt er gleich. Auf Zielpace oder schneller ist es still.
   Solange noch kein Tempo gemessen ist (die ersten Sekunden), klickt der ruhige Grundtakt: so hört man sofort, dass er läuft.
   Einstellung: nur an/aus und die Lautstärke (settings.takt = { an, laut:20–200 % }), ohne eigene Wahl an, außer die Töne sind ausgeschaltet. Musik anderer Apps läuft weiter. */
var TAKT_MIN = 1, TAKT_MAX = 4, TAKT_VOLL = 20;          // Klicks je Sekunde bei 0 und ab 20 s/km Rückstand
var TAKT_FENSTER = 12000, TAKT_ANLAUF = 3000, TAKT_AB = 2;   // Tempo über 12 s gemittelt, die ersten 3 s (Antritt) zählen nicht; los geht es ab 2 s/km, weil das GPS-Tempo so weit schwankt
function taktEinst(){
  var s = state.db.settings, a = s.takt || {}, laut = Math.round(+a.laut);
  return { an:typeof a.an === "boolean" ? a.an : a.ab != null ? +a.ab !== 0 : s.sound !== false, laut:laut >= 20 && laut <= 200 ? laut : 100 };   // ab: Schwelle der ersten Fassung, 0 = aus
}
function taktSetzen(e){ state.db.settings.takt = { an:!!e.an, laut:e.laut }; save(); }

/* ---------- Tempo und Takt ---------- */
/* Zielpace, die gerade gilt (s/km), oder 0: im Intervall nur während der Belastung, sonst die Zielpace des Laufs (bis eine geplante Strecke geschafft ist) */
function taktZiel(r){
  if(!r || runIstRad(r) || r.art === "gehen") return 0;
  if(r.ab){ var c = abAkt(r); return c && c.a === "iv" && c.p > 0 ? c.p : 0; }
  var z = r.ziel;
  return z && z.pace > 0 && !(z.km > 0 && r.dist >= z.km*1000) ? z.pace : 0;
}
/* Jede gute Messung: das Tempo, das das GPS selbst meldet (Doppler). Es ist über wenige Sekunden viel genauer als die Strecke zwischen zwei Orten. */
function taktFix(r, v){
  if(v == null || !(v >= 0) || v > RUN_MAX_MS) return;
  var l = r.tv || (r.tv = []), n = runZeit(r);
  l.push([n, v]);
  while(l.length && n - l[0][0] > 30000) l.shift();
}
/* Tempo in m/s im Mittel der letzten ms, −1 = noch nicht bekannt. Meldet das Gerät kein Tempo, zählt die Strecke der letzten 20 s. */
function taktTempo(r, ms){
  var n = runZeit(r), t0 = (r.ab && abAkt(r) ? r.ab.t0 : 0) + TAKT_ANLAUF;
  var l = (r.tv || []).filter(function(q){ return q[0] > Math.max(n - ms, t0); });
  if(l.length >= 3 && n - l[l.length-1][0] < 5000) return l.reduce(function(a, q){ return a + q[1]; }, 0)/l.length;
  if(!(r.tv || []).length){
    var w = (r.verlauf || []).filter(function(q){ return q.t >= Math.max(n - 20000, t0); }), a = w[0], b = w[w.length-1];
    if(w.length > 1 && b.t - a.t >= 8000 && n - b.t < 5000) return (b.d - a.d)/((b.t - a.t)/1000);
  }
  return -1;
}
/* Rückstand in s/km → Klicks je Sekunde */
function taktRate(diff){ return diff <= 0 ? 0 : TAKT_MIN + (TAKT_MAX - TAKT_MIN)*Math.min(1, diff/TAKT_VOLL); }
/* Jede Sekunde im Lauf (runTakt). r.taktSt = { z:Zielpace, seit:Beginn des Abschnitts, je:Klicks je Sekunde } */
function taktTick(r){
  var e = taktEinst(), z = e.an && r && !r.pauseAb && !r.stumm ? taktZiel(r) : 0;
  if(!z){ if(r) r.taktSt = null; taktSpiele(0, e); return; }
  var ab = r.ab ? r.ab.t0 : 0, st = r.taktSt;
  if(!st || st.z !== z || st.seit !== ab) st = r.taktSt = { z:z, seit:ab, je:TAKT_MIN };
  var v = taktTempo(r, TAKT_FENSTER);
  if(v >= 0){   // ohne neue Messung (Tunnel) bleibt der Takt, wie er ist
    var diff = v >= 1 ? 1000/v - z : 0, je = v < 1 ? TAKT_MIN : diff < TAKT_AB && !st.je ? 0 : taktRate(diff);   // im Stand der Grundtakt, bis die Auto-Pause greift
    st.je = !je || !st.je ? je : st.je + (je - st.je)*.5;   // gleitend statt sprunghaft
  }
  taktSpiele(Math.round(st.je*10)/10, e);
}
/* Läufer mit der Zielpace auf der Uhr: Vorsprung (+) oder Rückstand (−) in Metern, null = gerade keine Zielpace. Zwischen zwei Messungen wird bis 4 s weitergerechnet. */
function laeuferAbstand(r){
  var z = taktZiel(r);
  if(!z) return null;
  var n = runZeit(r), b = r.ab, d0 = b ? b.d0 : 0, t0 = b ? b.t0 : 0, seit = (n - r.tZ)/1000, l = r.tv || [], v = l.length ? l[l.length-1][1] : 0;
  return clamp(Math.round(r.dist + (seit > 0 && seit < 4 ? seit*v : 0) - d0 - (n - t0)/z), -9999, 9999);
}

/* ---------- Klang ----------
   In der App klickt Android selbst (Taktgeber.java, gleiche Rechnung): der WebView schweigt bei dunklem Display. Ohne Lebenszeichen hört es nach 12 s von allein auf. */
function taktKlick(laut, rate){   // ein Holzklick, 90 ms
  var m = Math.round(rate*.09), out = new Float32Array(m), a = .7*laut/100;
  for(var i = 0; i < m; i++){
    var x = i/rate, y = a*Math.min(1, x/.0015)*(Math.sin(2*Math.PI*680*x)*Math.exp(-x/.016) + .45*Math.sin(2*Math.PI*1630*x)*Math.exp(-x/.007)), b = Math.abs(y);
    out[i] = b > .8 ? (y < 0 ? -1 : 1)*(.8 + .19*Math.tanh((b - .8)/.19)) : y;   // sanfter Begrenzer: wird lauter, übersteuert nie
  }
  return out;
}
var taktStand = { sig:"", am:0, puffer:null, laut:0, letzt:0, plan:[] };
function taktSpiele(je, e){
  e = e || taktEinst();
  var st = taktStand, sig = je ? je+":"+e.laut : "", sp = IST_NATIV ? nativPlugin("BlocSprache") : null;
  if(sig === st.sig && (!je || Date.now() - st.am < (sp ? 3000 : 400))) return;
  st.sig = sig; st.am = Date.now();
  if(sp && typeof sp.takt === "function"){ sp.takt({ je:je, laut:e.laut/100 }).catch(function(){}); return; }
  try{   // Browser: die Klicks der nächsten 2,5 s einplanen; ändert sich der Takt, neu ab dem letzten gespielten
    var ctx = je || st.plan.length ? audioCtx() : null; if(!ctx) return;
    if(ctx.state === "suspended") ctx.resume();
    var n = ctx.currentTime;
    st.plan = st.plan.filter(function(q){ if(q.at > n + .03) try{ q.k.stop(); }catch(x){} else st.letzt = Math.max(st.letzt, q.at); return false; });
    if(!je) return;
    if(!st.puffer || st.laut !== e.laut){ var d = taktKlick(e.laut, ctx.sampleRate); st.puffer = ctx.createBuffer(1, d.length, ctx.sampleRate); st.puffer.getChannelData(0).set(d); st.laut = e.laut; }
    for(var at = Math.max(n + .04, st.letzt + 1/je); at < n + 2.5; at += 1/je){ var k = ctx.createBufferSource(); k.buffer = st.puffer; k.connect(ctx.destination); k.start(at); st.plan.push({ at:at, k:k }); }
  }catch(x){}
}
function taktAus(){ taktProbeEnde(); taktSpiele(0); }
/* Beim Einschalten und beim Schieben der Lautstärke klickt es kurz, damit man hört, was man einstellt (nicht während eines Laufs) */
var taktProbeUhr = 0;
function taktProbeEnde(){ if(taktProbeUhr){ clearTimeout(taktProbeUhr); taktProbeUhr = 0; taktSpiele(0); } }
function taktProbe(e){
  if(run) return;
  clearTimeout(taktProbeUhr);
  taktSpiele(2, e);
  taktProbeUhr = setTimeout(taktProbeEnde, 1600);
}

/* ---------- Einstellung im Fenster „Vorgabe“, direkt unter der Zielpace ---------- */
function taktHTML(e){
  return '<div class="takt"><div class="takt-z"><span>'+esc(t("taktTitel"))+'</span>'+infoIHTML("taktgeber", t("taktInfo"))+
    '<label class="switch"><input type="checkbox" id="takt-an" aria-label="'+esc(t("taktTitel"))+'"'+(e.an ? " checked" : "")+'><span class="track"></span><span class="thumb"></span></label></div>'+
    '<div class="takt-mehr"'+(e.an ? '' : ' hidden')+'><div class="takt-z"><span>'+esc(t("runLaut"))+'</span><b id="takt-laut-wert">'+e.laut+' %</b></div>'+
    '<input type="range" id="takt-laut" min="20" max="200" step="10" value="'+e.laut+'" aria-label="'+esc(t("runLaut"))+'"></div></div>';
}
function taktBinden(box, e){   // e wird geändert, gespeichert wird erst mit „Übernehmen“
  var an = box.querySelector("#takt-an"), laut = box.querySelector("#takt-laut"); if(!an) return;
  an.addEventListener("change", function(){ e.an = an.checked; box.querySelector(".takt-mehr").hidden = !e.an; if(e.an) taktProbe(e); else taktProbeEnde(); });
  laut.addEventListener("input", function(){ e.laut = +laut.value; box.querySelector("#takt-laut-wert").textContent = e.laut+" %"; });
  laut.addEventListener("change", function(){ taktProbe(e); });
}
