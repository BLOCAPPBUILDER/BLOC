/* Quellen, Impressum, Datenschutz, Lizenzen: Hell/Dunkel wie in der App gewählt (sonst wie das Gerät) und „Zur App“ dorthin, wo man herkam. */
(function(){
  try{
    var d = JSON.parse(localStorage.getItem("sporttimer-data-v1") || "null"), t = d && d.settings && d.settings.theme;
    if(t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
  }catch(e){}
  document.addEventListener("DOMContentLoaded", function(){
    var ziel = "";
    try{ var z = JSON.parse(localStorage.getItem("bloc-zurueck") || "null"); if(z && Date.now() - z.at < 36e5) ziel = String(z.h); }catch(e){}   // localStorage: ein neuer Tab erbt sessionStorage nicht
    if(!/^#[a-z]/.test(ziel)) return;
    document.querySelectorAll('nav a[href="./"]').forEach(function(a){ a.setAttribute("href", "./" + ziel); });
  });
})();
