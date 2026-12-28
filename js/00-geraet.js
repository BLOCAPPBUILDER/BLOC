/* ============ Gerät erkennen (Kevin 28.12.2026: „Kann man das automatisch erkennen?“) ============
   1. data-ruhig (Android und Geräte mit wenig Speicher): die Glasflächen werden deckend statt laufend verwischt, Fotofilter und Schein fallen weg (Regeln am Ende von design-ivory.css).
      Das sieht fast gleich aus, weil dahinter ohnehin ein unscharfes Bild liegt, und spart dem Handy bei jedem Bild die teuerste Arbeit.
   2. Alte Webansicht (z. B. Huawei ohne Play Store): kennt sie color-mix() oder :has() nicht, wirft sie die betroffenen Regeln weg und die Seite sieht falsch aus.
      Dann werden die Stylesheets hier einmal umgeschrieben: color-mix() wird ausgerechnet, :has(…) wird eine Klasse, die bei jeder Änderung der Seite neu gesetzt wird. */
var GERAET_RUHIG = /Android/i.test(navigator.userAgent) || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4);
if(GERAET_RUHIG) document.documentElement.setAttribute("data-ruhig", "1");
var ALT = { mix:false, has:false, regeln:[], css:[] };
(function(){
  function kann(a, b){ try{ return !!(window.CSS && CSS.supports && (b == null ? CSS.supports(a) : CSS.supports(a, b))); }catch(e){ return false; } }
  ALT.mix = !kann("color", "color-mix(in srgb, red 50%, blue)"); ALT.has = !kann("selector(:has(a))");
  if(ALT.mix || ALT.has) altStarten();
})();
/* Schließende Klammer zu der, die bei i aufgeht */
function altKlammer(s, i){ for(var t = 0; i < s.length; i++){ if(s[i] === "(") t++; else if(s[i] === ")" && --t === 0) return i; } return -1; }
/* color-mix(in srgb, A n%, B): mit transparent → A mit Deckkraft n; sonst die Farbe mit dem größeren Anteil. Variablen werden über das Wurzelelement aufgelöst. */
function altMix(css, farbe){
  var i;
  while((i = css.lastIndexOf("color-mix(")) > -1){   // von hinten: innere zuerst
    var e = altKlammer(css, i + 9); if(e < 0) break;
    var teile = [], tief = 0, vor = i + 10;
    for(var k = vor; k <= e; k++){ var c = css[k]; if(c === "(") tief++; else if(c === ")" && k < e) tief--; else if((c === "," && !tief) || k === e){ teile.push(css.slice(vor, k).trim()); vor = k + 1; } }
    var a = /^(.*?)\s*([\d.]+)%$/.exec(teile[1]) || [0, teile[1], ""], b = /^(.*?)\s*([\d.]+)%$/.exec(teile[2] || "") || [0, teile[2], ""];
    var n = a[2] !== "" ? +a[2] : b[2] !== "" ? 100 - b[2] : 50;
    css = css.slice(0, i) + (b[1] === "transparent" ? altRgba(farbe(a[1]), n/100) : a[1] === "transparent" ? altRgba(farbe(b[1]), 1 - n/100) : n >= 50 ? a[1] : b[1]) + css.slice(e + 1);
  }
  return css;
}
function altRgba(rgb, d){ var m = /rgba?\(([^)]+)\)/.exec(rgb || ""), z = m ? m[1].split(/[,/\s]+/).filter(Boolean) : null; return z ? "rgba("+z[0]+","+z[1]+","+z[2]+","+(Math.round((z[3] != null ? +z[3] : 1)*d*1000)/1000)+")" : "transparent"; }
/* X:has(Y) → X.alt-h<Nummer>; die Liste der Paare wandert nach ALT.regeln */
function altHas(css){
  var i;
  while((i = css.indexOf(":has(")) > -1){
    var e = altKlammer(css, i + 4); if(e < 0) break;
    var a = i, tief = 0;
    while(a > 0){ var c = css[a-1]; if(c === ")") tief++; else if(c === "("){ if(!tief) break; tief--; } else if(!tief && /[\s,{}>+~]/.test(c)) break; a--; }
    var x = css.slice(a, i), y = css.slice(i + 5, e), n = 0;
    while(n < ALT.regeln.length && (ALT.regeln[n][0] !== x || ALT.regeln[n][1] !== y)) n++;
    if(n === ALT.regeln.length) ALT.regeln.push([x, y]);
    css = css.slice(0, i) + ".alt-h" + n + css.slice(e + 1);
  }
  return css;
}
function altKlassen(){
  ALT.regeln.forEach(function(r, n){
    var kl = "alt-h"+n, treffer = [];
    try{
      Array.prototype.forEach.call(document.querySelectorAll(r[0] || "*"), function(el){
        var y = r[1].trim(), ja = y[0] === ">" ? Array.prototype.some.call(el.children, function(k){ return k.matches(y.slice(1).trim()); }) :
          y[0] === "+" ? !!(el.nextElementSibling && el.nextElementSibling.matches(y.slice(1).trim())) : !!el.querySelector(y);
        if(ja) treffer.push(el);
      });
    }catch(e){ return; }
    Array.prototype.forEach.call(document.querySelectorAll("."+kl), function(el){ if(treffer.indexOf(el) < 0) el.classList.remove(kl); });
    treffer.forEach(function(el){ if(!el.classList.contains(kl)) el.classList.add(kl); });
  });
}
/* Beim Wechsel zwischen Hell und Dunkel ändern sich die Farben: dann neu ausrechnen (applyTheme) */
function altZeichnen(){
  if(!ALT.css.length) return;
  var st = getComputedStyle(document.documentElement), probe = document.createElement("i"), merk = {};
  probe.style.display = "none"; document.documentElement.appendChild(probe);
  function farbe(x){ if(!(x in merk)){ probe.style.color = ""; probe.style.color = x.indexOf("var(") > -1 ? x.replace(/var\((--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?[^()]*))?\)/g, function(m, n, r){ return st.getPropertyValue(n).trim() || r || ""; }) : x; merk[x] = probe.style.color ? getComputedStyle(probe).color : ""; } return merk[x]; }
  ALT.css.forEach(function(q){ q.el.textContent = ALT.mix ? altMix(q.roh, farbe) : q.roh; });
  probe.remove();
}
function altStarten(){
  document.documentElement.setAttribute("data-alt", "1");
  var links = Array.prototype.slice.call(document.querySelectorAll('link[rel="stylesheet"]'));
  Promise.all(links.map(function(l){ return fetch(l.href).then(function(r){ return r.text(); }); })).then(function(texte){
    texte.forEach(function(css, i){
      css = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(\d)dvh/g, "$1vh");
      if(ALT.has) css = altHas(css);
      var el = document.createElement("style"); links[i].parentNode.insertBefore(el, links[i]); links[i].remove();
      ALT.css.push({ el:el, roh:css });
    });
    altZeichnen();
    if(!ALT.regeln.length) return;
    var geplant = false;
    altKlassen();
    new MutationObserver(function(){ if(geplant) return; geplant = true; Promise.resolve().then(function(){ altKlassen(); setTimeout(function(){ geplant = false; }, 0); }); })
      .observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:["hidden", "open"] });
  }).catch(function(e){ console.error("BLOC: Stylesheets für ältere Webansicht", e); });
}
