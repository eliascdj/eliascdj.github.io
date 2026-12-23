(function(){
"use strict";
var d=document,$=function(s,r){return (r||d).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))};
var pt=d.documentElement.lang.indexOf("pt")===0;
var reduce=matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- fluxos: os mesmos pontos mudam de formação a cada etapa ---------- */
(function(){
  var root=$("[data-flows]");if(!root)return;
  var tabs=$$("[role=tab]",root),panels=$$("[data-flow]",root),cv=$("canvas",root),cx=cv.getContext("2d");
  var count=$(".fcount",root),review=$("[data-review]",root),prev=$("[data-prev]",root),next=$("[data-next]",root);
  if(!cx)return;
  var N=96,LOOSE=18,flow=0,step=0,W=0,H=0,raf=0,visible=true,C={};
  /* sorteio fixo: a mesma visita mostra sempre o mesmo desenho */
  var seed=7;function rnd(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646}
  var P=[];for(var i=0;i<N;i++)P.push({x:0,y:0,vx:0,vy:0,tx:0,ty:0,a:1,ta:1,r1:rnd(),r2:rnd(),g:i%4,loose:i%Math.round(N/LOOSE)===3});
  function colors(){var s=getComputedStyle(d.documentElement);C={a:s.getPropertyValue("--accent-primary").trim(),t:s.getPropertyValue("--text-primary").trim(),m:s.getPropertyValue("--text-muted").trim(),w:s.getPropertyValue("--feedback-warning").trim()}}
  function size(){var r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0)}
  function layout(){
    var on=review.checked,pad=Math.min(56,W*.08),top=56,w=W-pad*2,h=H-top-36,kept=0;
    var list=P.filter(function(p){return !(on&&p.loose&&step>=3)});
    list.forEach(function(p,k){
      var n=list.length;p.ta=1;
      if(step===0){p.tx=pad+p.r1*w;p.ty=top+p.r2*h}
      else if(step===1){var cols=Math.max(8,Math.round(w/44)),rows=Math.ceil(n/cols);p.tx=pad+(k%cols+.5)*w/cols;p.ty=top+(Math.floor(k/cols)+.5)*h/rows}
      else if(step===2){var gx=pad+(p.g+.5)*w/4,ang=p.r1*6.283,rad=Math.sqrt(p.r2)*Math.min(w/9,h/3);p.tx=gx+Math.cos(ang)*rad;p.ty=top+h/2+Math.sin(ang)*rad}
      else if(step===3){var hx=pad+(p.g+.5)*w/4,hy=top+h*(p.g%2?.68:.32),a2=(k/n)*6.283*9,r2=10+(k%3)*9;p.tx=hx+Math.cos(a2)*r2;p.ty=hy+Math.sin(a2)*r2}
      else{ /* seta: tudo converge para uma decisão */
        var tip=pad+w*.92,mid=top+h/2,part=k%5;
        if(part<3){p.tx=pad+w*.08+(Math.floor(k/5)*3+part)/(n*.6)*(w*.84);p.ty=mid}
        else{var u=Math.floor(k/5)/Math.ceil(n/5),dir=part===3?-1:1;p.tx=tip-u*w*.14;p.ty=mid+dir*u*h*.34}}
      if(!p.loose)kept++;
    });
    var out=P.filter(function(p){return list.indexOf(p)<0});
    out.forEach(function(p,k){p.tx=pad+(k+.5)*w/out.length;p.ty=H-18;p.ta=.45});
    var loose=list.length-kept;
    count.textContent=kept+" "+count.dataset.kept+" · "+loose+" "+count.dataset.loose;
  }
  function draw(){
    cx.clearRect(0,0,W,H);
    if(step>=2){ /* ligações dentro do mesmo grupo */
      cx.strokeStyle=C.a;cx.globalAlpha=.16;cx.lineWidth=1;cx.beginPath();
      var last={};P.forEach(function(p){if(p.ta<1)return;var q=last[p.g];if(q&&Math.hypot(p.x-q.x,p.y-q.y)<90){cx.moveTo(q.x,q.y);cx.lineTo(p.x,p.y)}last[p.g]=p});cx.stroke();
    }
    P.forEach(function(p){
      cx.globalAlpha=p.a;
      var group=step>=2?[C.a,C.t,C.a,C.m][p.g]:C.t;
      if(p.loose){cx.strokeStyle=C.w;cx.lineWidth=1.6;cx.beginPath();cx.arc(p.x,p.y,4,0,6.283);cx.stroke()}
      else{cx.fillStyle=group;cx.beginPath();cx.arc(p.x,p.y,step===4?4.2:3.4,0,6.283);cx.fill()}
    });
    cx.globalAlpha=1;
  }
  function tick(){
    var moving=false;
    P.forEach(function(p){
      p.vx=(p.vx+(p.tx-p.x)*.035)*.8;p.vy=(p.vy+(p.ty-p.y)*.035)*.8;p.x+=p.vx;p.y+=p.vy;p.a+=(p.ta-p.a)*.12;
      if(Math.abs(p.vx)+Math.abs(p.vy)>.02||Math.abs(p.ta-p.a)>.01)moving=true;
    });
    draw();raf=moving&&visible?requestAnimationFrame(tick):0;
  }
  function go(){
    layout();
    if(reduce.matches||!visible){P.forEach(function(p){p.x=p.tx;p.y=p.ty;p.a=p.ta});draw();return}
    if(!raf&&visible)raf=requestAnimationFrame(tick);
  }
  function render(){
    panels.forEach(function(p,k){p.hidden=k!==flow;$$("li",p).forEach(function(li,j){li.classList.toggle("on",j===step);li.classList.toggle("past",j<step);var b=$("button",li);if(j===step)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current")})});
    tabs.forEach(function(t,k){t.setAttribute("aria-selected",k===flow);t.tabIndex=k===flow?0:-1});
    prev.disabled=step===0;next.disabled=step===4;go();
  }
  tabs.forEach(function(t,k){
    t.addEventListener("click",function(){flow=k;step=0;render()});
    t.addEventListener("keydown",function(e){var j={ArrowRight:(k+1)%tabs.length,ArrowLeft:(k-1+tabs.length)%tabs.length,Home:0,End:tabs.length-1}[e.key];if(j===undefined)return;e.preventDefault();flow=j;step=0;render();tabs[j].focus();tabs[j].scrollIntoView({block:"nearest",inline:"nearest"})});
  });
  panels.forEach(function(p){$$(".fstep",p).forEach(function(b,j){b.addEventListener("click",function(){step=j;render()})})});
  prev.addEventListener("click",function(){if(step>0){step--;render()}});
  next.addEventListener("click",function(){if(step<4){step++;render()}});
  review.addEventListener("change",go);
  if("IntersectionObserver" in window)new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible&&!raf&&!reduce.matches)raf=requestAnimationFrame(tick);if(!visible){cancelAnimationFrame(raf);raf=0}}).observe(cv);
  var t;addEventListener("resize",function(){clearTimeout(t);t=setTimeout(function(){size();go()},120)});
  colors();size();P.forEach(function(p){p.x=p.r1*W;p.y=p.r2*H});render();
})();

/* ---------- mapa: filtro por nível ---------- */
(function(){
  var chips=$$(".ia-filter .ia-chip"),cards=$$(".sk");
  chips.forEach(function(c){c.addEventListener("click",function(){
    var l=c.dataset.l;chips.forEach(function(x){x.setAttribute("aria-pressed",x===c)});
    var apply=function(){cards.forEach(function(k){k.hidden=l!=="all"&&k.dataset.l!==l})};
    if(d.startViewTransition&&!reduce.matches)d.startViewTransition(apply);else apply();
  })});
})();

/* ---------- radar ---------- */
(function(){
  var r=$("[data-radar]");if(!r)return;
  var dots=$$(".dot",r),cards=$$(".rd",r),links=$$(".ring-list a");
  function pick(k){[dots,cards,links].forEach(function(g){g.forEach(function(n){n.classList.toggle("on",n.getAttribute("data-r")===k)})});links.forEach(function(a){if(a.dataset.r===k)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current")})}
  dots.forEach(function(n){n.addEventListener("click",function(){pick(n.getAttribute("data-r"))})});
  links.forEach(function(a){a.addEventListener("click",function(e){e.preventDefault();pick(a.dataset.r);if(innerWidth<=980)$(".rd-wrap",r).scrollIntoView({block:"center",behavior:reduce.matches?"auto":"smooth"})})});
  pick(dots[0].getAttribute("data-r"));
  if("IntersectionObserver" in window)new IntersectionObserver(function(es){r.classList.toggle("live",es[0].isIntersecting)}).observe(r);
})();

/* ---------- revisor de contexto: regras simples e visíveis, sem IA ---------- */
(function(){
  var f=$("[data-reviewer]");if(!f)return;
  var inp=$("textarea",f),out=$(".rv-out",f);
  var R=pt?[
    ["Objetivo",/(para (que|o|a)|objetivo|preciso|quero|meta)\b/i,"Diga para que serve o resultado."],
    ["Público",/(usu[aá]ri|p[uú]blico|cliente|pessoa|persona|quem)/i,"Diga quem vai usar."],
    ["Contexto",/(contexto|hoje|atual|sistema|produto|empresa|projeto)/i,"Explique a situação e o que já existe."],
    ["Limites",/(n[aã]o |sem |evite|somente|apenas|no m[aá]ximo|at[eé] \d)/i,"Diga o que não deve ser feito."],
    ["Formato",/(formato|lista|tabela|json|markdown|se[cç][oõ]es|linhas|palavras|exemplo)/i,"Diga como quer receber a resposta."],
    ["Critério de aceite",/(crit[eé]rio|pronto quando|considere|valid|teste|wcag|deve )/i,"Diga como saber que ficou bom."]]
  :[
    ["Goal",/(goal|objective|so that|i need|i want|in order)/i,"Say what the result is for."],
    ["Audience",/(user|audience|customer|person|persona|who)/i,"Say who will use it."],
    ["Context",/(context|today|current|system|product|company|project)/i,"Explain the situation and what exists."],
    ["Limits",/(not |no |avoid|only|at most|without)/i,"Say what must not be done."],
    ["Format",/(format|list|table|json|markdown|sections|lines|words|example)/i,"Say how you want the answer."],
    ["Acceptance",/(criteria|done when|must |validate|test|wcag)/i,"Say how to tell it is good."]];
  var PII=[[pt?"e-mail":"e-mail address",/[^\s@]+@[^\s@]+\.[a-z]{2,}/i],["CPF",/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/],[pt?"telefone":"phone number",/(\+?\d{2}\s?)?\(?\d{2}\)?\s?9?\d{4}-?\d{4}\b/],[pt?"possível senha ou chave":"possible password or key",/(senha|password|api[_ -]?key|token)\s*[:=]\s*\S+|\bsk-[A-Za-z0-9_-]{16,}/i]];
  function li(state,title,text){var n=d.createElement("li");n.dataset.ok=state;var b=d.createElement("b");b.textContent=title;n.appendChild(b);n.appendChild(d.createTextNode(text));return n}
  function run(){
    var v=inp.value.trim(),ul=d.createElement("ul");out.textContent="";
    if(!v){out.textContent=pt?"Escreva um pedido ou use o exemplo.":"Write a request or use the example.";inp.focus();return}
    var found=PII.filter(function(p){return p[1].test(v)}).map(function(p){return p[0]});
    if(found.length)ul.appendChild(li("alert",pt?"Dado sensível":"Sensitive data",(pt?"Parece haver: ":"Looks like it contains: ")+found.join(", ")+(pt?". Remova antes de enviar a qualquer IA.":". Remove it before sending to any AI.")));
    var ok=0;R.forEach(function(r){var has=r[1].test(v);if(has)ok++;ul.appendChild(li(String(has),r[0]+": "+(has?(pt?"presente":"present"):(pt?"faltando":"missing")),has?"":r[2]))});
    var h=d.createElement("p");h.textContent=ok+(pt?" de "+R.length+" itens encontrados. A verificação é por palavras e pode errar.":" of "+R.length+" items found. The check is word-based and can be wrong.");
    out.appendChild(h);out.appendChild(ul);
  }
  f.addEventListener("submit",function(e){e.preventDefault();run()});
  $("[data-example]",f).addEventListener("click",function(e){inp.value=e.currentTarget.dataset.example;run()});
})();

/* ---------- busca no portfólio ---------- */
(function(){
  var f=$("[data-search]");if(!f)return;
  var inp=$("input",f),out=$(".q-out",f),kb=null;
  var STOP="como onde qual quais que com para uma um de da do em no na os as ele tem ja usa usou experiencia sobre the how does his with what any and for has used experience about".split(" ");
  var ALIAS={desenvolvimento:"codigo development interface",development:"code desenvolvimento interface",produto:"product requisitos",product:"produto requirements",pesquisa:"research evidencia",research:"pesquisa evidence"};
  function norm(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()}
  function words(s){return norm(s).split(/[^a-z0-9]+/).filter(function(w){return w.length>1&&STOP.indexOf(w)<0})}
  function answer(q){
    var w=words(q);w.slice().forEach(function(x){if(ALIAS[x])w=w.concat(words(ALIAS[x]))});
    var res=kb.map(function(r){var t=" "+words(r.t).join(" ")+" ",x=" "+words(r.x+" "+r.p).join(" ")+" ",s=0;w.forEach(function(k){var key=k.length>5?k.slice(0,6):" "+k+" ";if(t.indexOf(key)>-1)s+=3;if(x.indexOf(key)>-1)s+=1});return [s,r]})
      .filter(function(a){return a[0]>0}).sort(function(a,b){return b[0]-a[0]}).slice(0,3);
    out.textContent="";
    if(!res.length){out.textContent=pt?"Não encontrei registro sobre isso. Pergunte direto por e-mail.":"I found no record about that. Ask directly by e-mail.";return}
    var ul=d.createElement("ul");
    res.forEach(function(a){var r=a[1],n=d.createElement("li"),h=d.createElement("a"),s=d.createElement("p"),m=d.createElement("p");
      h.className="link";h.href=r.u;h.textContent=r.t;s.textContent=r.l+" · "+r.x;m.className="small";m.textContent=(pt?"Limite: ":"Limit: ")+r.lim;n.appendChild(h);n.appendChild(s);n.appendChild(m);ul.appendChild(n)});
    out.appendChild(ul);
  }
  function run(){
    var q=inp.value.trim();
    if(!q){out.textContent=pt?"Escreva uma pergunta.":"Write a question.";inp.focus();return}
    if(kb)return answer(q);
    out.textContent=pt?"Buscando…":"Searching…";
    fetch("/assets/data/ia-"+(pt?"pt":"en")+".json").then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){kb=j;answer(q)}).catch(function(){out.textContent=pt?"Não consegui carregar a base. Recarregue a página ou use o mapa acima.":"Could not load the records. Reload the page or use the map above."});
  }
  f.addEventListener("submit",function(e){e.preventDefault();run()});
  $$("[data-q]",f).forEach(function(b){b.addEventListener("click",function(){inp.value=b.dataset.q;run()})});
})();
})();
