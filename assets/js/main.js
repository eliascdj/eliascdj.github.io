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

/* região viva única para anúncios de estado */
var live=d.createElement("div");live.className="sr";live.setAttribute("role","status");live.setAttribute("aria-live","polite");d.body.appendChild(live);
function announce(m){live.textContent="";setTimeout(function(){live.textContent=m},30)}

/* copiar e-mail: sucesso e erro mudam rótulo, ícone e cor; o erro mostra o endereço para cópia manual */
function copyText(t,done,fail,btn){
  var okf=function(){if(btn)flash(btn,"success",done);announce(done)};
  var errf=function(){if(btn)flash(btn,"error",fail||t);announce(fail||t)};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(okf,errf);else errf();
}
function flash(b,state,text){
  var lab=$("[data-label]",b),ic=$(".ico",b),oldT=lab?lab.textContent:"",oldC=ic?ic.className:"";
  b.setAttribute("data-state",state);if(lab)lab.textContent=text;if(ic)ic.className="ico "+(state==="success"?"ico--check":"ico--alert");
  clearTimeout(b._t);b._t=setTimeout(function(){b.removeAttribute("data-state");if(lab)lab.textContent=oldT;if(ic)ic.className=oldC},state==="success"?1800:4500);
}
$$("[data-copy]").forEach(function(b){b.addEventListener("click",function(){
  var t=b.getAttribute("data-copy"),done=b.getAttribute("data-done")||"OK";
  if(!$("[data-label]",b)){var sp=d.createElement("span");sp.setAttribute("data-label","");while(b.lastChild&&b.lastChild.nodeType===3){sp.insertBefore(b.lastChild,sp.firstChild)}b.appendChild(sp)}
  copyText(t,done,t,b);track("contact_click",{where:"copy",lang:lang});
})});

/* revelação editorial, uma vez, só com movimento permitido */
var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
de.classList.add("js");
if(!reduce&&"IntersectionObserver" in window){
  var sel=".sec-head,.rail-head,.pc,.chain li,.skills li,.flow li,.rules>div,.nota,.tldr>div,.tl li,.metrics li,.decs>div,.chap-grid,.row,.heur section";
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

/* indicador de navegação: desliza entre links com mola controlada; sem JS fica o sublinhado estático */
(function(){
  var ul=$("ul[data-nav]"),ind=ul&&$(".nav-ind",ul);if(!ind)return;
  var wide=matchMedia("(min-width:1001px)");
  function pos(a){var r=a.getBoundingClientRect(),u=ul.getBoundingClientRect();ul.style.setProperty("--x",(r.left-u.left)+"px");ul.style.setProperty("--w",r.width+"px");ind.style.setProperty("--x",(r.left-u.left)+"px");ind.style.setProperty("--w",r.width+"px")}
  function rest(){var c=$("a[aria-current]",ul);if(c&&wide.matches){pos(c);ul.classList.add("has-ind")}else ul.classList.remove("has-ind")}
  $$("a",ul).forEach(function(a){["pointerenter","focus"].forEach(function(ev){a.addEventListener(ev,function(){if(wide.matches){pos(a);ul.classList.add("has-ind")}})})});
  ul.addEventListener("pointerleave",rest);ul.addEventListener("focusout",function(e){if(!ul.contains(e.relatedTarget))rest()});
  addEventListener("resize",rest);rest();if(d.fonts&&d.fonts.ready)d.fonts.ready.then(rest);
})();

/* trilho "do insight ao software": padrão de abas da WAI-ARIA APG, seleção segue o foco */
(function(){
  var r=$("[data-rail]");if(!r)return;
  var tabs=$$("[role=tab]",r),panels=$$("[role=tabpanel]",r),list=$("[role=tablist]",r);
  function sel(i,focus,quiet){
    tabs.forEach(function(t,k){var on=k===i;t.setAttribute("aria-selected",on);t.tabIndex=on?0:-1;if(k<i)t.setAttribute("data-passed","");else t.removeAttribute("data-passed");panels[k].hidden=!on});
    list.style.setProperty("--i",i);if(focus)tabs[i].focus();
    if(!quiet)track("lab_interaction",{tool:"insight_rail",stage:panels[i].id});
  }
  tabs.forEach(function(t,i){
    t.addEventListener("click",function(){sel(i)});
    t.addEventListener("keydown",function(e){var n=tabs.length,k=e.key,j;
      if(k==="ArrowRight"||k==="ArrowDown")j=(i+1)%n;else if(k==="ArrowLeft"||k==="ArrowUp")j=(i-1+n)%n;else if(k==="Home")j=0;else if(k==="End")j=n-1;else return;
      e.preventDefault();sel(j,true)});
  });
  sel(0,false,true);
})();

/* paleta de comandos (Ctrl/Cmd+K): padrão combobox + listbox, foco volta ao ponto de origem */
(function(){
  var dlg=$("#cmdk"),src=$("#cmdk-data");if(!dlg||!src||typeof dlg.showModal!=="function")return;
  var D=JSON.parse(src.textContent),q=$("#cmdk-q"),list=$("#cmdk-list"),st=$("#cmdk-status"),view=[],act=0,last=null,tm;
  function norm(x){return x.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}
  function filter(){
    var toks=norm(q.value.trim()).split(/\s+/).filter(Boolean);
    view=D.items.filter(function(it){var h=norm(it.t+" "+(it.k||"")+" "+it.g);return toks.every(function(t){return h.indexOf(t)>-1})});
    var full=norm(q.value.trim());
    if(full){var sc=function(it){var t=norm(it.t);return t.indexOf(full)===0?0:t.indexOf(full)>-1?1:2};
      view=view.map(function(it,i){return{it:it,i:i,s:sc(it)}}).sort(function(a,b){return a.s-b.s||a.i-b.i}).map(function(o){return o.it})}
    act=0;render();
    clearTimeout(tm);tm=setTimeout(function(){st.textContent=view.length?D.n.replace("{n}",view.length):D.none},350);
  }
  function render(){
    list.textContent="";
    if(!view.length){var e=d.createElement("p");e.className="cmdk-empty";e.textContent=D.none;list.appendChild(e);q.removeAttribute("aria-activedescendant");return}
    var g=null,grp=null;
    view.forEach(function(it,i){
      if(it.g!==g){g=it.g;grp=d.createElement("div");grp.setAttribute("role","group");grp.setAttribute("aria-label",g);var h=d.createElement("div");h.className="cmdk-group";h.setAttribute("aria-hidden","true");h.textContent=g;grp.appendChild(h);list.appendChild(grp)}
      var o=d.createElement("div");o.id="cmdk-o-"+i;o.className="cmdk-item";o.setAttribute("role","option");o.setAttribute("aria-selected",i===act);
      var a=d.createElement("span");a.textContent=it.t;o.appendChild(a);
      if(it.h&&it.h.charAt(0)!=="#"&&!it.a){var sm=d.createElement("small");sm.textContent=it.h.replace(/^https?:\/\//,"").replace(/^mailto:/,"").slice(0,34);o.appendChild(sm)}
      o.addEventListener("click",function(){run(it)});o.addEventListener("pointermove",function(){if(act!==i){act=i;mark()}});
      grp.appendChild(o);
    });
    mark();
  }
  function mark(){
    $$(".cmdk-item",list).forEach(function(o,i){var on=i===act;o.setAttribute("aria-selected",on);if(on){q.setAttribute("aria-activedescendant",o.id);o.scrollIntoView({block:"nearest"})}});
  }
  function run(it){
    var a=it.a||{};
    if(a.copy){dlg.close();copyText(a.copy,D.done,a.copy,null);return}
    if(a.lang){var lg=$(".lang");dlg.close();if(lg)location.href=lg.getAttribute("href");return}
    dlg.close();
    if(a.ext)window.open(it.h,"_blank","noopener");else if(it.h)location.href=it.h;
    track("lab_interaction",{tool:"command_palette",item:it.t});
  }
  function open(){last=d.activeElement;q.value="";filter();dlg.showModal();q.focus();track("lab_interaction",{tool:"command_palette",item:"open"})}
  q.addEventListener("input",filter);
  q.addEventListener("keydown",function(e){
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(!view.length)return;act=(act+(e.key==="ArrowDown"?1:-1)+view.length)%view.length;mark()}
    else if(e.key==="Enter"){e.preventDefault();if(view[act])run(view[act])}
  });
  dlg.addEventListener("click",function(e){if(e.target===dlg)dlg.close()});
  dlg.addEventListener("close",function(){if(last&&last.focus)last.focus()});
  $$("[data-cmdk-open]").forEach(function(b){b.addEventListener("click",function(){var m=$("#menu"),mb=$(".menu-btn");if(m&&m.classList.contains("open")){m.classList.remove("open");if(mb)mb.setAttribute("aria-expanded","false")}open()})});
  d.addEventListener("keydown",function(e){if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==="k"){e.preventDefault();dlg.open?dlg.close():open()}});
})();
})();

/* rodada 7: luz que acompanha o cursor e profundidade do hero. Só ponteiro fino, nunca com movimento reduzido. */
;(function(){
  if(!matchMedia("(hover:hover) and (pointer:fine)").matches||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  var sel=".btn,.pc,.hero2-figure",raf=0,last=null;
  document.addEventListener("pointermove",function(e){
    var t=e.target.closest&&e.target.closest(sel);if(!t)return;
    last=[t,e.clientX,e.clientY];
    if(!raf)raf=requestAnimationFrame(function(){raf=0;var b=last[0],ref=b.classList.contains("pc")?(b.querySelector(".stage")||b):b,r=ref.getBoundingClientRect();
      b.style.setProperty("--mx",(last[1]-r.left).toFixed(0)+"px");b.style.setProperty("--my",(last[2]-r.top).toFixed(0)+"px")});
  },{passive:true});
  var h=document.querySelector(".hero2");
  if(h){
    h.addEventListener("pointermove",function(e){var r=h.getBoundingClientRect();h.style.setProperty("--px",((e.clientX-r.left)/r.width*2-1).toFixed(3));h.style.setProperty("--py",((e.clientY-r.top)/r.height*2-1).toFixed(3))},{passive:true});
    h.addEventListener("pointerleave",function(){h.style.setProperty("--px",0);h.style.setProperty("--py",0)});
  }
})();
