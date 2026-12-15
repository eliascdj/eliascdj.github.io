(function(){
"use strict";
var data=JSON.parse(document.getElementById("lab-data").textContent),pt=data.lang==="pt";
var T=function(a,b){return pt?a:b};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
function track(n,p){try{document.dispatchEvent(new CustomEvent("portfolio:event",{detail:{name:"lab_interaction",props:Object.assign({tool:n},p||{})}}));if(typeof window.plausible==="function")window.plausible("lab_interaction",{props:Object.assign({tool:n},p||{})})}catch(e){}}

/* ---------- Auditor heurístico ---------- */
var KEY="lab.auditor.v2",root=document.getElementById("auditor-app");
var S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){S=null}
if(!S||!Array.isArray(S.issues))S={product:"",set:"nielsen",issues:[]};if(!data.sets[S.set])S.set="nielsen";
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function sevCount(){var c=[0,0,0,0,0];S.issues.forEach(function(i){c[i.sev]++});return c}
function md(){
  var out=["# "+T("Auditoria heurística","Heuristic audit")+(S.product?": "+S.product:""),"",T("Escala de severidade de Nielsen (0 a 4). Avaliação feita por: pessoa avaliadora.","Nielsen severity scale (0 to 4). Evaluated by: the human reviewer."),""];
  var sorted=S.issues.map(function(i,ix){return Object.assign({ix:ix},i)}).filter(function(i){return i.text.trim()}).sort(function(a,b){return b.sev-a.sev});
  out.push("## "+T("Problemas por prioridade","Issues by priority"),"");
  if(!sorted.length)out.push(T("Nenhum problema registrado.","No issues logged."));
  sorted.forEach(function(i){out.push("- ["+data.sev[i.sev]+"] "+(data.sets[i.set]||data.sets.nielsen)[i.h].n+": "+i.text.trim().replace(/\n+/g," ")+(i.rec&&i.rec.trim()?" → "+T("Recomendação: ","Recommendation: ")+i.rec.trim().replace(/\n+/g," "):""))});
  out.push("","## "+T("Resumo","Summary"),"");var c=sevCount();data.sev.forEach(function(s,k){out.push("- "+s+": "+c[k])});
  return out.join("\n");
}
function renderAuditor(){
  var html='<div class="grid"><div><label for="aud-set">'+T("Conjunto de critérios","Criteria set")+'</label><select id="aud-set"><option value="nielsen"'+(S.set==="nielsen"?" selected":"")+'>'+T("Heurísticas de Nielsen (10)","Nielsen heuristics (10)")+'</option><option value="humanai"'+(S.set==="humanai"?" selected":"")+'>'+T("Diretrizes humano-IA (18)","Human-AI guidelines (18)")+'</option></select></div><div><label for="aud-p">'+T("Produto ou tela avaliada","Product or screen under review")+'</label><input id="aud-p" value="'+esc(S.product)+'" autocomplete="off"></div></div><div class="heur">';
  data.sets[S.set].forEach(function(h,hi){
    html+='<section aria-labelledby="heur'+hi+'"><h3 id="heur'+hi+'">'+(hi+1)+'. '+esc(h.n)+'</h3><p class="d">'+esc(h.d)+'</p>';
    S.issues.forEach(function(is,ii){if(is.h!==hi||(is.set||"nielsen")!==S.set)return;
      html+='<div class="issue"><div><label for="t'+ii+'">'+T("Problema observado","Observed issue")+'</label><textarea id="t'+ii+'" data-i="'+ii+'" data-f="text">'+esc(is.text)+'</textarea></div>'+
      '<div><label for="r'+ii+'">'+T("Recomendação","Recommendation")+'</label><textarea id="r'+ii+'" data-i="'+ii+'" data-f="rec">'+esc(is.rec||"")+'</textarea></div>'+
      '<div><label for="s'+ii+'">'+T("Severidade","Severity")+'</label><select id="s'+ii+'" data-i="'+ii+'" data-f="sev">'+data.sev.map(function(s,k){return '<option value="'+k+'"'+(k===is.sev?" selected":"")+'>'+esc(s)+'</option>'}).join("")+'</select></div>'+
      '<button class="btn btn--destructive btn--sm" type="button" data-del="'+ii+'" aria-label="'+T("Remover este problema","Remove this issue")+'">'+T("Remover","Remove")+'</button></div>'});
    html+='<button class="btn btn--secondary btn--md" type="button" data-add="'+hi+'">'+T("Adicionar problema","Add issue")+'</button></section>'});
  html+='</div><div class="out" aria-live="polite"><div class="summary">';
  var c=sevCount();data.sev.forEach(function(s,k){html+='<div><b>'+c[k]+'</b><span>'+esc(s)+'</span></div>'});
  html+='</div><div class="actions"><button class="btn btn--primary btn--md" type="button" id="aud-copy">'+T("Copiar relatório (Markdown)","Copy report (Markdown)")+'</button><button class="btn btn--secondary btn--md" type="button" id="aud-dl">'+T("Baixar .md","Download .md")+'</button><button class="btn btn--destructive btn--md" type="button" id="aud-clear">'+T("Limpar tudo","Clear all")+'</button></div><p class="hint">'+T("Os dados ficam só neste navegador (localStorage). Nada é enviado.","Data stays in this browser only (localStorage). Nothing is sent.")+'</p></div>';
  var keep=document.activeElement&&document.activeElement.id;
  root.innerHTML=html;if(keep){var k=document.getElementById(keep);if(k){k.focus();if(k.setSelectionRange&&k.value!==undefined){try{k.setSelectionRange(k.value.length,k.value.length)}catch(e){}}}}
}
root.addEventListener("input",function(e){var t=e.target;
  if(t.id==="aud-p"){S.product=t.value;save();return}
  var i=t.getAttribute("data-i");if(i===null)return;
  if(t.getAttribute("data-f")==="text"){S.issues[i].text=t.value;save()}
  if(t.getAttribute("data-f")==="rec"){S.issues[i].rec=t.value;save()}});
root.addEventListener("change",function(e){var t=e.target;if(t.id==="aud-set"){S.set=t.value;save();renderAuditor();track("auditor",{action:"set",set:S.set});return}if(t.getAttribute("data-f")==="sev"){S.issues[t.getAttribute("data-i")].sev=+t.value;save();renderAuditor();track("auditor",{action:"severity"})}});
root.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;
  if(b.hasAttribute("data-add")){S.issues.push({set:S.set,h:+b.getAttribute("data-add"),text:"",rec:"",sev:2});save();renderAuditor();var ta=root.querySelectorAll("textarea");var last=null;ta.forEach(function(x){if(x.getAttribute("data-i")==String(S.issues.length-1))last=x});if(last)last.focus();track("auditor",{action:"add"})}
  else if(b.hasAttribute("data-del")){var ix=+b.getAttribute("data-del");S.issues.splice(ix,1);save();renderAuditor()}
  else if(b.id==="aud-copy"){var m=md();(navigator.clipboard?navigator.clipboard.writeText(m):Promise.reject()).then(function(){var o=b.textContent;b.textContent=T("Copiado","Copied");b.setAttribute("data-state","success");setTimeout(function(){b.textContent=o;b.removeAttribute("data-state")},1800)},function(){window.prompt("Markdown",m)});track("auditor",{action:"copy"})}
  else if(b.id==="aud-dl"){var blob=new Blob([md()],{type:"text/markdown"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="auditoria-heuristica.md";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},500);track("auditor",{action:"download"})}
  else if(b.id==="aud-clear"){if(confirm(T("Apagar todos os problemas e o nome do produto?","Delete all issues and the product name?"))){S={product:"",set:"nielsen",issues:[]};save();renderAuditor()}}});
renderAuditor();

/* ---------- Simulador de impacto ---------- */
var sim=document.getElementById("sim-app");
var fields=[["sb",T("Etapas hoje","Steps today"),12],["sa",T("Etapas propostas","Proposed steps"),8],["tb",T("Tempo hoje por operação (min)","Time today per operation (min)"),10],["ta",T("Tempo novo por operação (min)","New time per operation (min)"),7],["vol",T("Operações por mês","Operations per month"),400],["cost",T("Custo por hora (na sua moeda)","Cost per hour (your currency)"),60]];
var scen=[[T("Conservador","Conservative"),50],[T("Moderado","Moderate"),75],[T("Otimista","Optimistic"),100]];
var h='<div class="grid">'+fields.map(function(f){return '<div><label for="f-'+f[0]+'">'+esc(f[1])+'</label><input id="f-'+f[0]+'" type="number" min="0" step="any" inputmode="decimal" value="'+f[2]+'"></div>'}).join("")+'</div>';
h+='<div class="grid" style="margin-top:1.5rem">'+scen.map(function(s,i){return '<div><label for="sc'+i+'">'+esc(s[0])+': '+T("% do ganho que se realiza","% of the gain that is realized")+'</label><input id="sc'+i+'" type="number" min="0" max="100" step="5" inputmode="numeric" value="'+s[1]+'"></div>'}).join("")+'</div>';
h+='<p class="hint">'+T("Os valores iniciais são exemplos para você substituir. Eles não vêm de nenhum projeto meu.","The starting values are placeholders for you to replace. They do not come from any project of mine.")+'</p><div class="out" id="sim-out" aria-live="polite"></div>';
h+='<p class="formula">'+T("Fórmulas: redução de etapas = (antes − depois) ÷ antes × 100. Horas por mês = (tempo hoje − tempo novo) × fator do cenário × operações ÷ 60. Economia mensal = horas × custo por hora.","Formulas: step reduction = (before − after) ÷ before × 100. Hours per month = (time today − new time) × scenario factor × operations ÷ 60. Monthly savings = hours × hourly cost.")+'</p>';
sim.innerHTML=h;
function num(id){var v=parseFloat(document.getElementById(id).value);return isFinite(v)?v:NaN}
var nf=new Intl.NumberFormat(pt?"pt-BR":"en-US",{maximumFractionDigits:1});
function calc(){
  var out=document.getElementById("sim-out"),v={};var bad=[];
  fields.forEach(function(f){v[f[0]]=num("f-"+f[0]);if(!(v[f[0]]>=0))bad.push(f[1])});
  if(bad.length){out.innerHTML='<p class="err">'+T("Preencha com números maiores ou iguais a zero: ","Fill in numbers greater than or equal to zero: ")+esc(bad.join(", "))+'</p>';return}
  var red=v.sb>0?(v.sb-v.sa)/v.sb*100:NaN,saved=v.tb-v.ta,html="";
  html+='<p>'+(isNaN(red)?T("Informe as etapas de hoje para calcular a redução.","Enter today's steps to compute the reduction."):T("Redução de etapas: ","Step reduction: ")+'<b>'+nf.format(red)+'%</b>')+'</p>';
  if(saved<0)html+='<p class="err">'+T("O tempo novo é maior que o atual: o ganho sai negativo.","The new time is longer than today's: the gain is negative.")+'</p>';
  html+='<div class="scen">'+scen.map(function(s,i){var f=num("sc"+i);if(!(f>=0))f=0;var hrs=saved*(f/100)*v.vol/60;return '<div><span>'+esc(s[0])+' ('+nf.format(f)+'%)</span><b>'+nf.format(hrs)+' h</b><span>'+T("por mês. Economia: ","per month. Savings: ")+nf.format(hrs*v.cost)+' · '+T("por ano: ","per year: ")+nf.format(hrs*v.cost*12)+'</span></div>'}).join("")+'</div>';
  out.innerHTML=html;
}
sim.addEventListener("input",function(){calc();track("simulator",{action:"edit"})});calc();
})();
