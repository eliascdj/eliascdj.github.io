(function(){
"use strict";
var d=document,$=function(s,c){return (c||d).querySelector(s)},$$=function(s,c){return Array.prototype.slice.call((c||d).querySelectorAll(s))};
var pt=(d.documentElement.lang||"pt").indexOf("pt")===0;
var money=function(n){return new Intl.NumberFormat(pt?"pt-BR":"en-US",{style:"currency",currency:"BRL"}).format(n)};

/* abas WAI-ARIA */
function tabs(root){
  var t=$$("[role=tab]",root),list=t.length&&t[0].parentNode;if(!list)return;
  function sel(i,focus){t.forEach(function(b,k){var on=k===i;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1;var p=d.getElementById(b.getAttribute("aria-controls"));if(p)p.hidden=!on});if(focus)t[i].focus()}
  t.forEach(function(b,i){b.addEventListener("click",function(){sel(i)});b.addEventListener("keydown",function(e){var n=t.length,j=e.key==="ArrowRight"?(i+1)%n:e.key==="ArrowLeft"?(i-1+n)%n:e.key==="Home"?0:e.key==="End"?n-1:null;if(j===null)return;e.preventDefault();sel(j,true)})});
  sel(0);
}

/* capítulos */
var cn=$(".cn");
if(cn){
  var links=$$("a",cn),targets=links.map(function(a){return d.getElementById(a.hash.slice(1))}),bar=$(".cn-bar i",cn),art=$("main"),raf=0,now=-1;
  function upd(){raf=0;var y=innerHeight*.4,c=-1;targets.forEach(function(s,i){if(s&&s.getBoundingClientRect().top<y)c=i});
    if(c!==now){now=c;links.forEach(function(a,i){if(i===c){a.setAttribute("aria-current","true");var ol=a.closest("ol");ol.scrollLeft=a.parentNode.offsetLeft-(ol.clientWidth-a.offsetWidth)/2}else a.removeAttribute("aria-current")})}
    var r=art.getBoundingClientRect();bar.parentNode.style.setProperty("--p",Math.max(0,Math.min(1,-r.top/(r.height-innerHeight))).toFixed(3))}
  addEventListener("scroll",function(){if(!raf)raf=requestAnimationFrame(upd)},{passive:true});addEventListener("resize",upd);upd();
}

/* antes e depois */
var ba=$("[data-ba]");
if(ba){
  $("[role=tablist]",ba).hidden=false;
  $$(".ba-panel",ba).forEach(function(p){
    p.classList.add("is-live");
    var live=$(".ba-live",p),fig=$("figure",p),view=$(".ba-view",p),range=$("input[type=range]",p),btns=$$("[data-cut]",p),side=$("[data-side]",p);
    live.hidden=false;fig.hidden=true;
    function cut(v){view.style.setProperty("--cut",v+"%");range.value=v;btns.forEach(function(b){b.setAttribute("aria-pressed",String(+b.getAttribute("data-cut")===+v))})}
    range.addEventListener("input",function(){cut(range.value)});
    btns.forEach(function(b){b.addEventListener("click",function(){cut(b.getAttribute("data-cut"))})});
    side.addEventListener("click",function(){fig.hidden=!fig.hidden;side.setAttribute("aria-pressed",String(!fig.hidden))});
    cut(50);
  });
  tabs(ba);
}

/* regras testáveis */
var rl=$("[data-rules]");
if(rl){
  rl.hidden=false;tabs(rl);
  var T=JSON.parse($("#rl-t").textContent);
  var role=$("#rl-role"),reg=$("#rl-reg"),lock=$("#rl-lock"),sig=$("#rl-sig"),sb=$("#rl-sign"),done=false;
  function signRule(){
    var ok=false,why;
    if(role.value!=="ato")why=role.value==="apoio"?T.whyApoio:T.whyRole;
    else if(reg.value!=="ok")why=T.whyReg;
    else if(lock.checked)why=T.whyLock;
    else{ok=true;why=T.whyOk}
    sig.setAttribute("data-ok",ok);$("strong",sig).textContent=done&&ok?T.signed:ok?T.can:T.cannot;$("p",sig).textContent=done&&ok?T.signedWhy:why;
    sb.setAttribute("aria-disabled",String(!ok||done));
  }
  [role,reg,lock].forEach(function(e){e.addEventListener("change",function(){done=false;signRule()})});
  sb.addEventListener("click",function(){if(sb.getAttribute("aria-disabled")==="true")return;done=true;signRule()});
  signRule();

  var rows=$$(".rl-row",rl),modes=$$("input[name=rl-mode]",rl),sums=$("#rl-sums");
  function calc(){
    var groups={},total=0,out="";
    rows.forEach(function(r){var q=$("[data-q]",r),v=$("[data-v]",r),t=Math.max(0,+q.value||0)*Math.max(0,+v.value||0);total+=t;var g=r.getAttribute("data-g");groups[g]=(groups[g]||0)+t;
      if(!modes[1].checked)out+='<div class="rl-sum"><span>'+$("span",r).textContent+"</span><span>"+money(t)+"</span></div>"});
    if(modes[1].checked)Object.keys(groups).forEach(function(g){out+='<div class="rl-sum"><span>'+T.group+" "+g+" · "+T.groups[g]+"</span><span>"+money(groups[g])+"</span></div>"});
    sums.innerHTML=out;$("#rl-total").textContent=T.total+": "+money(total);
  }
  $$("[data-q],[data-v]",rl).concat(modes).forEach(function(e){e.addEventListener("input",calc);e.addEventListener("change",calc)});calc();

  var text=$("#rl-text"),ins=$("#rl-ins"),gen=$("#rl-gen"),ai=$("#rl-ai"),use=$("#rl-use"),drop=$("#rl-drop"),orig=text.value,pend=false;
  function aiState(title,body){$("strong",ai).textContent=title;$("p",ai).textContent=body;use.hidden=drop.hidden=!pend}
  function ready(){gen.setAttribute("aria-disabled",String(!(text.value.trim()&&ins.value.trim())))}
  text.addEventListener("input",ready);ins.addEventListener("input",ready);
  gen.addEventListener("click",function(){if(gen.getAttribute("aria-disabled")==="true")return;pend=true;aiState(T.sugT,T.sug)});
  use.addEventListener("click",function(){text.value=T.sug;pend=false;aiState(T.usedT,T.used);ready();gen.focus()});
  drop.addEventListener("click",function(){pend=false;aiState(T.dropT,T.drop);gen.focus()});
  aiState(T.idleT,T.idle);ready();
}

/* sacola de demonstração */
var bag=$("[data-bag]");
if(bag){
  bag.hidden=false;
  var B=JSON.parse($("#bag-t").textContent),q={},msg=$(".bag-msg",bag);
  function write(){
    var l=[];$$("li[data-item]",bag).forEach(function(li){var n=q[li.getAttribute("data-item")]||0;$("output",li).textContent=n;$("button",li).setAttribute("aria-disabled",String(!n));if(n)l.push(n+"× "+li.getAttribute("data-item")+" ("+$("small",li).textContent+")")});
    msg.textContent=l.length?B.hi+"\n"+l.join("\n")+"\n\n"+B.bye:B.empty;
  }
  bag.addEventListener("click",function(e){var b=e.target.closest("button[data-d]");if(!b)return;var k=b.closest("li").getAttribute("data-item");q[k]=Math.max(0,Math.min(20,(q[k]||0)+ +b.getAttribute("data-d")));write()});
  write();
}
})();
