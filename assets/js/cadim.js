/* Case Cadim: melhorias progressivas. Sem JS, todo o conteúdo continua na página (abas empilhadas, lista de pontos, galeria de poses por link). */
(function(){
  "use strict";
  var d=document,$=function(s,r){return(r||d).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))};

  /* índice de capítulos: item ativo conforme a rolagem */
  var links=$$("[data-cd-nav]");
  if(links.length&&"IntersectionObserver"in window){
    var map={};links.forEach(function(a){map[a.getAttribute("href").slice(1)]=a});
    var ids=["cap-contexto","cap-experiencia","cap-identidade","cap-portfolio","cap-processo"];
    var secs=ids.map(function(i){return d.getElementById(i)}).filter(Boolean);
    var extra={"natal":"cap-portfolio","cap-portfolio-2":"cap-portfolio","resultado":"cap-processo"};
    ["natal","cap-portfolio-2","resultado"].forEach(function(i){var e=d.getElementById(i);if(e)secs.push(e)});
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(!e.isIntersecting)return;
        var id=extra[e.target.id]||e.target.id;
        links.forEach(function(a){a.removeAttribute("aria-current")});
        if(map[id])map[id].setAttribute("aria-current","true");
      });
    },{rootMargin:"-40% 0px -55% 0px"});
    secs.forEach(function(s){io.observe(s)});
  }

  /* abas computador/celular no bloco do site */
  $$("[data-cd-tabs]").forEach(function(box,n){
    var panels=$$(":scope > .cd-panel",box);if(panels.length<2)return;
    var bar=d.createElement("div");bar.className="cd-tabs";bar.setAttribute("role","tablist");bar.setAttribute("aria-label",box.getAttribute("data-l-lbl")||"");
    var tabs=panels.map(function(p,i){
      var b=d.createElement("button");b.type="button";b.setAttribute("role","tab");b.id="cdt-"+n+"-"+i;
      b.setAttribute("aria-controls","cdp-"+n+"-"+i);b.textContent=box.getAttribute(p.getAttribute("data-tab")==="desk"?"data-l-desk":"data-l-mob");
      p.id="cdp-"+n+"-"+i;p.setAttribute("role","tabpanel");p.setAttribute("aria-labelledby",b.id);
      bar.appendChild(b);return b});
    box.insertBefore(bar,box.firstChild);
    function sel(i,focus){tabs.forEach(function(b,k){var on=k===i;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1;panels[k].hidden=!on});if(focus)tabs[i].focus()}
    tabs.forEach(function(b,i){
      b.addEventListener("click",function(){sel(i)});
      b.addEventListener("keydown",function(e){
        var k=e.key,j=i;
        if(k==="ArrowRight")j=(i+1)%tabs.length;else if(k==="ArrowLeft")j=(i-1+tabs.length)%tabs.length;else if(k==="Home")j=0;else if(k==="End")j=tabs.length-1;else return;
        e.preventDefault();sel(j,true)})});
    sel(0);
  });

  /* pontos de decisão do CRM: destaca o item da lista; o foco vai para ele */
  $$("[data-cd-hs]").forEach(function(box){
    var pts=$$("[data-hs]",box),items=$$("[data-hs-item]",box);
    function on(k){pts.forEach(function(p){p.classList.toggle("is-on",p.getAttribute("data-hs")==k)});items.forEach(function(i){i.classList.toggle("is-on",i.getAttribute("data-hs-item")==k)})}
    pts.forEach(function(p){
      var k=p.getAttribute("data-hs");
      p.addEventListener("mouseenter",function(){on(k)});p.addEventListener("focus",function(){on(k)});
      p.addEventListener("click",function(e){e.preventDefault();on(k);var it=d.getElementById("hs-"+k);if(it){it.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})}})});
    items.forEach(function(i){i.addEventListener("mouseenter",function(){on(i.getAttribute("data-hs-item"))})});
  });

  /* seletor de poses da Capi */
  $$("[data-cd-capi]").forEach(function(box){
    var img=$(".cd-capi-img img",box),name=$("[data-pose-name]",box),poses=$$(".cd-pose",box);
    poses.forEach(function(a){a.setAttribute("role","button");a.setAttribute("aria-pressed",a.getAttribute("data-pose")==="acena")});
    poses.forEach(function(a){
      a.addEventListener("click",function(e){
        e.preventDefault();
        var src=a.getAttribute("href"),nm=a.getAttribute("data-name");
        poses.forEach(function(x){x.setAttribute("aria-pressed",x===a)});
        var swap=function(){img.src=src;img.alt="Capi, pose "+nm;img.classList.remove("sw");name.textContent=nm};
        var pre=new Image();pre.onload=function(){if(matchMedia("(prefers-reduced-motion:reduce)").matches){swap();return}img.classList.add("sw");setTimeout(swap,180)};pre.onerror=swap;pre.src=src;
      });
      a.addEventListener("keydown",function(e){if(e.key===" "){e.preventDefault();a.click()}});
    });
  });
})();
