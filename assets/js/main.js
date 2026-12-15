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

/* mapa de competências: uma aberta por vez; acende os projetos ligados. Sem JS, todas ficam abertas. */
(function(){
  var m=$("[data-cmap]");if(!m)return;
  var rows=$$(".cmap-row",m),heads=$$(".cmap-head span[data-i]",m);
  function show(row,open){
    var b=$(".cmap-btn",row),p=$(".cmap-panel",row);
    b.setAttribute("aria-expanded",open?"true":"false");p.hidden=!open;row.classList.toggle("open",open);
  }
  function sync(){
    var on=[];rows.forEach(function(r){if(r.classList.contains("open")&&r.dataset.cols)on=on.concat(r.dataset.cols.split(","))});
    heads.forEach(function(h){h.classList.toggle("on",on.indexOf(h.dataset.i)>-1)});
  }
  rows.forEach(function(r,i){
    show(r,i===0);
    $(".cmap-btn",r).addEventListener("click",function(){
      var willOpen=!r.classList.contains("open");
      rows.forEach(function(x){show(x,false)});show(r,willOpen);sync();
      track("lab_interaction",{tool:"competency_map",skill:String(i),open:willOpen});
    });
  });
  sync();
})();

/* anatomia de uma decisão: um ponto por vez; sem JS, os três painéis ficam abertos */
(function(){
  var a=$("[data-anatomy]");if(!a)return;
  var spots=$$(".hs",a),panels=$$(".ap",a);
  function pick(i,fromUser){
    spots.forEach(function(s,k){s.setAttribute("aria-pressed",k===i?"true":"false")});
    panels.forEach(function(p,k){p.hidden=k!==i;p.classList.toggle("on",k===i)});
    if(fromUser)track("lab_interaction",{tool:"decision_anatomy",item:String(i)});
  }
  spots.forEach(function(s,i){s.addEventListener("click",function(){pick(i,true)})});
  pick(0,false);
})();

/* verificador de contraste WCAG 2.2: tudo local, sem envio de dados */
(function(){
  var root=$("[data-contrast]");if(!root)return;
  var pt=(document.documentElement.lang||"pt").indexOf("pt")===0;
  var fg=$("#c-fg"),bg=$("#c-bg"),fgp=$("#c-fg-p"),bgp=$("#c-bg-p"),err=$("#c-err"),out=$("[data-ratio]",root),smp=$("[data-sample]",root);
  function parse(v){
    v=(v||"").trim().replace(/^#/,"");
    if(/^[0-9a-f]{3}$/i.test(v))v=v.replace(/(.)/g,"$1$1");
    return /^[0-9a-f]{6}$/i.test(v)?[0,2,4].map(function(i){return parseInt(v.substr(i,2),16)}):null;
  }
  function lum(c){
    var r=c.map(function(x){x/=255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4)});
    return 0.2126*r[0]+0.7152*r[1]+0.0722*r[2];
  }
  function hex(c){return "#"+c.map(function(x){return ("0"+x.toString(16)).slice(-2)}).join("")}
  var tracked=false;
  function run(fromUser){
    var a=parse(fg.value),b=parse(bg.value);
    fg.setAttribute("aria-invalid",a?"false":"true");bg.setAttribute("aria-invalid",b?"false":"true");
    if(!a||!b){
      err.textContent=pt?"Use 3 ou 6 dígitos hexadecimais, como #0A0B0C.":"Use 3 or 6 hexadecimal digits, like #0A0B0C.";
      out.textContent="—";$$("[data-chk]",root).forEach(function(li){li.removeAttribute("data-ok");li.firstChild.textContent=""});
      return;
    }
    err.textContent="";
    fgp.value=hex(a);bgp.value=hex(b);
    var l1=lum(a),l2=lum(b),hi=Math.max(l1,l2),lo=Math.min(l1,l2);
    var ratio=(hi+0.05)/(lo+0.05);
    var shown=(Math.floor(ratio*100)/100).toFixed(2); /* sem arredondar para cima: 4,499 não vira 4,50 */
    out.textContent=pt?shown.replace(".",","):shown;
    var rules={aa:4.5,aal:3,aaa:7};
    Object.keys(rules).forEach(function(k){
      var li=$('[data-chk="'+k+'"]',root),ok=ratio>=rules[k];
      li.setAttribute("data-ok",ok);li.firstChild.textContent=ok?(pt?"Passa":"Pass"):(pt?"Não passa":"Fail");
    });
    smp.style.color=hex(a);smp.style.background=hex(b);
    if(fromUser&&!tracked){tracked=true;track("lab_interaction",{tool:"contrast_checker"})}
  }
  [fg,bg].forEach(function(i){i.addEventListener("input",function(){run(true)})});
  fgp.addEventListener("input",function(){fg.value=fgp.value.toUpperCase();run(true)});
  bgp.addEventListener("input",function(){bg.value=bgp.value.toUpperCase();run(true)});
  run(false);
})();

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
