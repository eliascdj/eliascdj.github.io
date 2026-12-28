/* evolução 2026-12. Tudo é progressivo: sem JS a página continua completa. */
(function(){
"use strict";
var d=document,de=d.documentElement,$$=function(s,r){return [].slice.call((r||d).querySelectorAll(s))};
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
var pt=(de.lang||"pt").indexOf("pt")===0, T=function(a,b){return pt?a:b};
var main=d.getElementById("conteudo")||d.querySelector("main");
var isCase=/\/work\//.test(location.pathname);
var hue=parseFloat(de.style.getPropertyValue("--accent-h"))||170;
d.body.classList.add("has-amb");
de.style.setProperty("--amb-h",hue);

/* home: a cor ambiente acompanha o projeto em vista */
var cards=$$(".pc");
if(cards.length&&"IntersectionObserver" in window){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var h=e.target.style.getPropertyValue("--case-h");de.style.setProperty("--amb-h",h||170)}})},{rootMargin:"-45% 0px -45% 0px"});
  cards.forEach(function(c){io.observe(c)});
}

if(isCase&&main){
  /* progresso de leitura */
  var bar=d.createElement("div");bar.className="evo-bar";bar.setAttribute("aria-hidden","true");d.body.appendChild(bar);
  var raf=0,paint=function(){raf=0;var m=de.scrollHeight-innerHeight;bar.style.transform="scaleX("+(m>0?Math.min(1,scrollY/m):0)+")"};
  addEventListener("scroll",function(){if(!raf)raf=requestAnimationFrame(paint)},{passive:true});paint();

  /* índice de capítulos (cases que já têm o próprio ficam como estão) */
  var secs=$$("section[id]",main).filter(function(s){return s.querySelector("h2")});
  if(secs.length>2&&!d.querySelector(".cn,.cd-nav")&&"IntersectionObserver" in window){
    var nav=d.createElement("nav");nav.className="evo-toc";nav.setAttribute("aria-label",T("Capítulos deste case","Chapters in this case"));
    var links=secs.map(function(s){var a=d.createElement("a"),t=d.createElement("span");a.href="#"+s.id;t.textContent=s.querySelector("h2").textContent.replace(/\.$/,"");a.appendChild(t);nav.appendChild(a);return a});
    main.appendChild(nav);
    var io2=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)links.forEach(function(a,i){if(secs[i]===e.target)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current")})})},{rootMargin:"-30% 0px -60% 0px"});
    secs.forEach(function(s){io2.observe(s)});
  }
}

/* números que contam uma vez */
if(!reduce&&"IntersectionObserver" in window){
  var io3=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting)return;io3.unobserve(e.target);
    var el=e.target,end=+el.textContent,t0=null;
    (function step(t){t0=t0||t||performance.now();var k=Math.min(1,((t||t0)-t0)/900);el.textContent=Math.round(end*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(step)})();
  })},{threshold:.6});
  $$(".metrics li>b").forEach(function(b){if(/^\d{2,4}$/.test(b.textContent.trim()))io3.observe(b)});
}

/* protótipo navegável */
var root=d.querySelector("[data-proto]");
if(root){
  var data=JSON.parse(root.querySelector("script").textContent),img=root.querySelector("img"),box=root.querySelector(".proto-screen"),
      name=root.querySelector(".proto-name"),status=root.querySelector("[role=status]"),hist=[],cur=data.start,timer=0;
  var bBack=root.querySelector("[data-p=back]"),bPlay=root.querySelector("[data-p=play]"),bShow=root.querySelector("[data-p=show]");
  var render=function(id,dir,focus){
    var s=data.screens[id];cur=id;
    $$(".proto-hot",box).forEach(function(b){b.remove()});
    img.src=s.img;img.alt=T("Tela do protótipo: ","Prototype screen: ")+s.name;
    if(dir){img.classList.remove("in","back");void img.offsetWidth;img.classList.add("in");if(dir<0)img.classList.add("back")}
    s.hot.forEach(function(h){
      var b=d.createElement("button");b.type="button";b.className="proto-hot";b.setAttribute("aria-label",h[0]);
      b.style.left=h[1]/4.28+"%";b.style.top=h[2]/9.26+"%";b.style.width=h[3]/4.28+"%";b.style.height=h[4]/9.26+"%";
      b.addEventListener("click",function(){stop();go(h[5],true)});box.appendChild(b);
    });
    name.textContent=s.name;bBack.disabled=!hist.length;
    s.hot.forEach(function(h){new Image().src=data.screens[h[5]].img});
    if(focus){var f=box.querySelector(".proto-hot");if(f)f.focus({preventScroll:true})}
  };
  var go=function(id,focus){hist.push(cur);render(id,1,focus);status.textContent=data.screens[id].name};
  var stop=function(){if(timer){clearInterval(timer);timer=0;bPlay.setAttribute("aria-pressed","false");bPlay.textContent=T("Reproduzir o fluxo","Play the flow")}};
  bBack.addEventListener("click",function(){stop();if(hist.length){render(hist.pop(),-1);status.textContent=data.screens[cur].name}});
  root.querySelector("[data-p=reset]").addEventListener("click",function(){stop();hist=[];render(data.start,-1);status.textContent=data.screens[cur].name});
  bShow.addEventListener("click",function(){var on=root.classList.toggle("show");bShow.setAttribute("aria-pressed",on)});
  bPlay.addEventListener("click",function(){
    if(timer)return stop();
    bPlay.setAttribute("aria-pressed","true");bPlay.textContent=T("Pausar","Pause");
    var i=data.play.indexOf(cur);if(i<0||i===data.play.length-1){i=0;hist=[];render(data.play[0],1)}
    timer=setInterval(function(){i++;if(i>=data.play.length)return stop();go(data.play[i])},1800);
  });
  $$("[data-jump]",root).forEach(function(b){b.addEventListener("click",function(){stop();go(b.getAttribute("data-jump"))})});
  root.querySelector(".proto-side").hidden=false;
  render(cur,0);
}
})();
