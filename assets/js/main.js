(function(){
"use strict";
var d=document,de=d.documentElement,$=function(s,r){return (r||d).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))};
var lang=d.body.getAttribute("data-lang")||"pt";

/* analytics: sem coleta por padrão. Emite um evento local; se um provedor com privacidade (ex.: Plausible) existir, repassa. Sem dados pessoais. */
function track(name,props){
  try{d.dispatchEvent(new CustomEvent("portfolio:event",{detail:{name:name,props:props||{}}}));
  if(typeof window.plausible==="function")window.plausible(name,{props:props||{}});}catch(e){}
}
d.addEventListener("click",function(e){
  var el=e.target.closest("[data-evt]");if(!el)return;
  var p={};Object.keys(el.dataset).forEach(function(k){if(k.indexOf("evt")===0&&k!=="evt"){p[k.charAt(3).toLowerCase()+k.slice(4)]=el.dataset[k];}});
  p.lang=lang;track(el.dataset.evt,p);
});
track("portfolio_view",{page:d.body.getAttribute("data-page"),lang:lang});

/* ano */
$$("[data-year]").forEach(function(n){n.textContent=new Date().getFullYear()});

/* menu mobile */
var btn=$(".menu-btn"),menu=$("#menu");
if(btn&&menu){
  btn.addEventListener("click",function(){var o=menu.classList.toggle("open");btn.setAttribute("aria-expanded",o)});
  d.addEventListener("keydown",function(e){if(e.key==="Escape"&&menu.classList.contains("open")){menu.classList.remove("open");btn.setAttribute("aria-expanded","false");btn.focus()}});
  $$("a",menu).forEach(function(a){a.addEventListener("click",function(){menu.classList.remove("open");btn.setAttribute("aria-expanded","false")})});
}

/* troca de idioma preserva a seção */
var lg=$(".lang");
if(lg){var base=lg.getAttribute("href");function sync(){lg.setAttribute("href",base.split("#")[0]+(location.hash||""))}sync();addEventListener("hashchange",sync);}

/* copiar e-mail */
$$("[data-copy]").forEach(function(b){b.addEventListener("click",function(){
  var t=b.getAttribute("data-copy"),done=b.getAttribute("data-done"),old=b.textContent;
  var ok=function(){b.textContent=done;setTimeout(function(){b.textContent=old},1800)};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,function(){window.prompt("E-mail",t)});else window.prompt("E-mail",t);
  track("contact_click",{where:"copy",lang:lang});
})});

/* revelação editorial, uma vez, só com movimento permitido */
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
de.classList.add("js");
if(!reduce&&"IntersectionObserver" in window){
  var sel=".sec-head,.feat,.chain li,.skills li,.flow li,.rules>div,.nota,.tldr>div,.tl li,.metrics li,.decs>div,.chap-grid,.row,.heur section";
  var els=$$(sel);
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target)}})},{rootMargin:"0px 0px -8% 0px",threshold:.05});
  els.forEach(function(el,i){el.classList.add("rv");el.style.setProperty("--d",((i%3)*.06)+"s");
    var r=el.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0){el.classList.add("in")}else io.observe(el)});
}else{$$(".rv").forEach(function(e){e.classList.add("in")})}

/* case concluído */
var end=$("#evidencias");
if(end&&"IntersectionObserver" in window){var o2=new IntersectionObserver(function(es){if(es[0].isIntersecting){track("case_complete",{case:location.pathname.split("/").pop().replace(".html",""),lang:lang});o2.disconnect()}},{threshold:.3});o2.observe(end)}

/* galeria: filtro por área */
var gal=$("[data-gallery]");
if(gal){
  var chips=$$(".chip"),st=$("#g-status");
  chips.forEach(function(c){c.addEventListener("click",function(){
    var g=c.getAttribute("data-g"),n=0;
    chips.forEach(function(x){x.setAttribute("aria-pressed",x===c?"true":"false")});
    $$("li",gal).forEach(function(li){var show=li.getAttribute("data-g")===g;li.hidden=!show;if(show)n++});
    if(st)st.textContent=c.textContent.replace(/\s+\d+$/,"")+": "+n+(lang==="pt"?" imagens":" images");
  })});
}

/* lightbox acessível sobre <dialog> */
var lb=$("#lb");
if(lb&&lb.showModal){
  var li_=$("#lb-img"),cap=$("#lb-cap"),cur=null,list=[];
  function visible(){var ul=cur&&cur.closest("ul");return $$("[data-lb]",ul).filter(function(b){return !b.closest("li").hidden})}
  function show(b){cur=b;li_.src=b.getAttribute("data-full");li_.alt=($("img",b)||{}).alt||"";cap.textContent=b.getAttribute("data-cap")||""}
  function step(n){list=visible();var i=list.indexOf(cur);show(list[(i+n+list.length)%list.length])}
  var last=null;
  d.addEventListener("click",function(e){var b=e.target.closest("[data-lb]");if(!b)return;last=b;show(b);lb.showModal();$("#lb-x").focus()});
  $("#lb-x").addEventListener("click",function(){lb.close()});
  $("#lb-prev").addEventListener("click",function(){step(-1)});
  $("#lb-next").addEventListener("click",function(){step(1)});
  lb.addEventListener("keydown",function(e){if(e.key==="ArrowLeft")step(-1);if(e.key==="ArrowRight")step(1)});
  lb.addEventListener("click",function(e){if(e.target===lb)lb.close()});
  lb.addEventListener("close",function(){if(last)last.focus()});
}
})();
