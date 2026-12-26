/* ============ Akustischer Taktgeber (Kevin 25.12.2026) ============
   Eine ruhige Klickfolge, solange man beim Laufen langsamer ist als die Zielpace (Tempolauf und Intervalle mit Zielpace). Je größer der Rückstand,
   desto schneller, lauter und etwas höher. Auf Zielpace oder schneller ist es still. Der Regler legt fest, ab welchem Rückstand er anfängt
   (settings.takt = { ab:0|5|10|15|20 s/km, laut:20–200 %, klang:"holz"|"tropfen" }, ab 0 = aus). Musik anderer Apps läuft weiter.
   Ohne eigene Wahl ist er ab 5 s/km an (Kevin 26.12.: soll bei „Tempo“ von Anfang an eingeschaltet sein), nur bei ausgeschalteten Tönen nicht.
   Stufen (Kevin): ab 10 schneller, ab 15 noch schneller, ab 20 ganz schnell; 5 bis 10 leise und ruhig. Unter 5 s/km ist immer Ruhe: so weit schwankt das GPS-Tempo.
   Die Klicks je Minute (60, 90, 132, 240) liegen neben dem üblichen Schritttakt von etwa 150 bis 190, damit sie ihn nicht verschieben. */
var TAKT_AB = [0, 5, 10, 15, 20], TAKT_KLAENGE = ["holz", "tropfen"];
var TAKT_STUFEN = [{ ab:5, n:1, laut:.24, hoch:1 }, { ab:10, n:1.5, laut:.43, hoch:1.08 }, { ab:15, n:2.2, laut:.62, hoch:1.17 }, { ab:20, n:4, laut:.78, hoch:1.26 }];
var TAKT_FENSTER = 25000, TAKT_KURZ = 12000, TAKT_ANLAUF = 5000, TAKT_HALTEN = 3, TAKT_RUHE = 3000;   // Tempo über 25 s gemittelt, die ersten 5 s (Antritt) zählen nicht
function taktEinst(){
  var s = state.db.settings, a = s.takt || {}, laut = Math.round(+a.laut);
  return { ab:a.ab != null && TAKT_AB.indexOf(+a.ab) > -1 ? +a.ab : s.sound === false ? 0 : 5, laut:laut >= 20 && laut <= 200 ? laut : 100, klang:TAKT_KLAENGE.indexOf(a.klang) > -1 ? a.klang : "holz" };
}
function taktSetzen(e){ state.db.settings.takt = { ab:e.ab, laut:e.laut, klang:e.klang }; save(); }

/* ---------- Tempo und Stufe ---------- */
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
/* Tempo in m/s im Mittel der letzten ms, 0 = noch nicht bekannt oder man steht. Meldet das Gerät kein Tempo, zählt die Strecke der letzten 30 s. */
function taktTempo(r, ms){
  var n = runZeit(r), t0 = (r.ab && abAkt(r) ? r.ab.t0 : 0) + TAKT_ANLAUF, von = Math.max(n - ms, t0), v = 0;
  var l = (r.tv || []).filter(function(q){ return q[0] > von; });
  if(l.length >= 6 && n - l[l.length-1][0] < 5000) v = l.reduce(function(a, q){ return a + q[1]; }, 0)/l.length;
  else if(!(r.tv || []).length){
    var w = (r.verlauf || []).filter(function(q){ return q.t >= Math.max(n - 30000, t0); }), a = w[0], b = w[w.length-1];
    if(w.length > 1 && b.t - a.t >= 15000 && n - b.t < 5000) v = (b.d - a.d)/((b.t - a.t)/1000);
  }
  return v >= 1 ? v : 0;
}
/* Rückstand in s/km → Stufe 0 (still) bis 4; unter ab ist es still */
function taktStufe(diff, ab){ var s = 0; if(ab) TAKT_STUFEN.forEach(function(q, i){ if(diff >= q.ab && q.ab >= ab) s = i + 1; }); return s; }
/* Ruhig statt zappelig, denn das GPS-Tempo schwankt: eine neue Stufe muss 3 s halten, dann geht es eine Stufe weiter; zurück erst 3 s/km unter der Schwelle.
   Still wird es sofort, sobald die letzten 12 s auf Zielpace oder schneller waren. st = { s, w, seit }, diff/kurz = Rückstand über 25 s/12 s */
function taktWeiter(st, diff, kurz, ab, jetzt){
  var n = taktStufe(diff, ab);
  if(st.s > n) n = Math.min(st.s, taktStufe(diff + TAKT_HALTEN, ab));
  if(kurz <= 0){ st.s = 0; st.w = -1; return 0; }
  if(n === st.s) st.w = -1;
  else if(n !== st.w){ st.w = n; st.seit = jetzt; }
  else if(jetzt - st.seit >= TAKT_RUHE - 1100){ st.s = !n ? 0 : n > st.s ? Math.max(st.s + 1, taktStufe(ab, ab)) : st.s - 1; st.w = -1; }
  return st.s;
}
/* Jede Sekunde im Lauf (runTakt) */
function taktTick(r){
  var e = taktEinst(), z = e.ab && r && !r.pauseAb && !r.stumm && !r.fehler ? taktZiel(r) : 0, v = z ? taktTempo(r, TAKT_FENSTER) : 0, k = v ? taktTempo(r, TAKT_KURZ) || v : 0, s = 0;
  if(v) s = taktWeiter(r.taktSt || (r.taktSt = { s:0, w:-1, seit:0 }), 1000/v - z, 1000/k - z, e.ab, Date.now());
  else if(r) r.taktSt = null;
  taktSpiele(s, e);
}
/* Läufer mit der Zielpace auf der Uhr: Vorsprung (+) oder Rückstand (−) in Metern, null = gerade keine Zielpace. Zwischen zwei Messungen wird bis 4 s weitergerechnet. */
function laeuferAbstand(r){
  var z = taktZiel(r);
  if(!z) return null;
  var n = runZeit(r), b = r.ab, d0 = b ? b.d0 : 0, t0 = b ? b.t0 : 0, seit = (n - r.tZ)/1000, l = r.tv || [], v = l.length ? l[l.length-1][1] : 0;
  return clamp(Math.round(r.dist + (seit > 0 && seit < 4 ? seit*v : 0) - d0 - (n - t0)/z), -9999, 9999);
}

/* ---------- Klang ----------
   Eine Stufe ist eine kurze Schleife mit einem Klick in der Mitte. In der App spielt sie Android selbst (Taktgeber.java, gleiche Rechnung): der WebView schweigt bei dunklem Display.
   Ohne Lebenszeichen hört sie nach 12 s von allein auf. */
function taktPuffer(stufe, klang, laut, rate){
  var s = TAKT_STUFEN[stufe-1], n = Math.round(rate/s.n), out = new Float32Array(n), a = s.laut*laut/100, h = s.hoch, m = Math.round(rate*(klang === "tropfen" ? .16 : .09)), ph = 0;
  for(var i = 0; i < m; i++){
    var x = i/rate, y;
    if(klang === "tropfen"){ ph += 2*Math.PI*430*h*(1 + .35*Math.min(1, x/.05))/rate; y = 1.05*Math.min(1, x/.004)*(Math.sin(ph) + .18*Math.sin(2*ph))*Math.exp(-x/.032); }
    else y = Math.min(1, x/.0015)*(Math.sin(2*Math.PI*620*h*x)*Math.exp(-x/.016) + .45*Math.sin(2*Math.PI*1490*h*x)*Math.exp(-x/.007));
    out[(Math.round(n/2) + i) % n] += a*y;
  }
  for(i = 0; i < n; i++){ var b = Math.abs(out[i]); if(b > .8) out[i] = (out[i] < 0 ? -1 : 1)*(.8 + .19*Math.tanh((b - .8)/.19)); }   // sanfter Begrenzer: wird lauter, übersteuert nie
  return out;
}
var taktStand = { sig:"", am:0, web:null };
function taktSpiele(s, e){
  e = e || taktEinst();
  var sig = s ? s+":"+e.klang+":"+e.laut : "", neu = sig !== taktStand.sig, sp = IST_NATIV ? nativPlugin("BlocSprache") : null;
  if(!neu && (!s || Date.now() - taktStand.am < (sp ? 3000 : 900))) return;
  taktStand.sig = sig; taktStand.am = Date.now();
  if(sp && typeof sp.takt === "function"){ sp.takt({ stufe:s, laut:e.laut/100, tropfen:e.klang === "tropfen" }).catch(function(){}); return; }
  try{
    if(neu && taktStand.web){ try{ taktStand.web.stop(); }catch(x){} taktStand.web = null; }
    if(!s) return;
    var ctx = audioCtx(); if(!ctx) return;
    if(ctx.state === "suspended") ctx.resume();
    if(!taktStand.web){
      var d = taktPuffer(s, e.klang, e.laut, ctx.sampleRate), b = ctx.createBuffer(1, d.length, ctx.sampleRate), q = ctx.createBufferSource();
      b.getChannelData(0).set(d); q.buffer = b; q.loop = true; q.connect(ctx.destination); q.start();
      taktStand.web = q;
    }
    taktStand.web.stop(ctx.currentTime + 12);
  }catch(x){ taktStand.web = null; }
}
function taktAus(){ taktProbeEnde(); taktSpiele(0); }
/* Hörprobe: die Stufen nacheinander, je 2,5 s; ein zweiter Tipp oder das Schließen des Fensters beendet sie */
var taktProbeUhr = 0;
function taktProbeEnde(){ if(taktProbeUhr){ clearInterval(taktProbeUhr); taktProbeUhr = 0; taktSpiele(0); } }
function taktProbe(lies){
  if(taktProbeUhr){ taktProbeEnde(); return; }
  if(run) return;
  var start = Date.now(), an = lies(), l = [1, 2, 3, 4].filter(function(s){ return TAKT_STUFEN[s-1].ab >= an.ab; });
  function schritt(){ var i = Math.floor((Date.now() - start)/2500); if(i >= l.length || run || !document.querySelector("[data-taktprobe]")) taktProbeEnde(); else taktSpiele(l[i], lies()); }
  taktProbeUhr = setInterval(schritt, 250);
  schritt();
}

/* ---------- Einstellung im Fenster „Vorgabe“, direkt unter der Zielpace ---------- */
function taktText(ab){ return ab ? t("taktAb", { n:ab }) : t("runAus"); }
function taktHTML(e){
  return '<div class="takt"><div class="takt-z"><span>'+esc(t("taktTitel"))+'</span>'+infoIHTML("taktgeber", t("taktInfo"))+'<b id="takt-ab-wert">'+esc(taktText(e.ab))+'</b></div>'+
    '<input type="range" id="takt-ab" min="0" max="4" step="1" value="'+TAKT_AB.indexOf(e.ab)+'" aria-label="'+esc(t("taktTitel"))+'" aria-valuetext="'+esc(taktText(e.ab))+'">'+
    '<div class="run-ziel-marken" aria-hidden="true"><span>'+esc(t("runAus"))+'</span><span>5</span><span>10</span><span>15</span><span>20 s</span></div>'+
    '<div class="takt-mehr"'+(e.ab ? '' : ' hidden')+'><div class="takt-z"><span>'+esc(t("runLaut"))+'</span><b id="takt-laut-wert">'+e.laut+' %</b></div>'+
    '<input type="range" id="takt-laut" min="20" max="200" step="10" value="'+e.laut+'" aria-label="'+esc(t("runLaut"))+'">'+
    '<div class="ans-chips" role="group" aria-label="'+esc(t("taktKlang"))+'">'+TAKT_KLAENGE.map(function(k){ return '<button type="button" class="ans-chip" data-taktklang="'+k+'" aria-pressed="'+(e.klang === k)+'"><i aria-hidden="true"></i>'+esc(t("takt_"+k))+'</button>'; }).join("")+'</div>'+
    '<button type="button" class="btn btn-secondary" data-taktprobe>'+esc(t("runTest"))+'</button></div></div>';
}
function taktBinden(box, e){   // e wird geändert, gespeichert wird erst mit „Übernehmen“
  var ab = box.querySelector("#takt-ab"), laut = box.querySelector("#takt-laut"); if(!ab) return;
  ab.addEventListener("input", function(){ e.ab = TAKT_AB[+ab.value]; var x = taktText(e.ab); box.querySelector("#takt-ab-wert").textContent = x; ab.setAttribute("aria-valuetext", x); box.querySelector(".takt-mehr").hidden = !e.ab; if(!e.ab) taktProbeEnde(); });
  laut.addEventListener("input", function(){ e.laut = +laut.value; box.querySelector("#takt-laut-wert").textContent = e.laut+" %"; });
  box.querySelectorAll("[data-taktklang]").forEach(function(b){ b.addEventListener("click", function(){ e.klang = b.getAttribute("data-taktklang"); box.querySelectorAll("[data-taktklang]").forEach(function(c){ c.setAttribute("aria-pressed", String(c === b)); }); }); });
  box.querySelector("[data-taktprobe]").addEventListener("click", function(){ taktProbe(function(){ return e; }); });
}
