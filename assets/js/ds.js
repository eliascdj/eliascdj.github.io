/* Página Design System: editor de tokens ao vivo e laboratório de movimento. Só carrega nesta página. */
(function(){
"use strict";
var d=document,$=function(s,r){return (r||d).querySelector(s)};
var lang=d.body.getAttribute("data-lang")||"pt";
var T=function(a,b){return lang==="pt"?a:b};

/* ---- cor: OKLCH para sRGB, só para estimar o contraste (sem mapeamento de gamut) ---- */
function oklch2rgb(L,C,h){
  var a=C*Math.cos(h*Math.PI/180),b=C*Math.sin(h*Math.PI/180);
  var l=Math.pow(L+.3963377774*a+.2158037573*b,3),m=Math.pow(L-.1055613458*a-.0638541728*b,3),s=Math.pow(L-.0894841775*a-1.291485548*b,3);
  var r=4.0767416621*l-3.3077115913*m+.2309699292*s,g=-1.2684380046*l+2.6097574011*m-.3413193965*s,bl=-.0041960863*l-.7034186147*m+1.707614701*s;
  return [r,g,bl].map(function(v){return Math.min(1,Math.max(0,v))});
}
function lum(rgb){return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]}  /* já linear */
function ratio(a,b){var x=lum(a),y=lum(b);var hi=Math.max(x,y),lo=Math.min(x,y);return (hi+.05)/(lo+.05)}

/* ---- editor de tokens ---- */
var ed=$("[data-ds-editor]");
if(ed){
  var scope=$("#ds-live"),el={h:$("#t-h"),r:$("#t-r"),m:$("#t-m"),d:$("#t-d")},out={h:$("#o-h"),r:$("#o-r"),m:$("#o-m"),d:$("#o-d")};
  var json=$("#t-json"),con=$("#t-contrast"),defaults={h:170.6,r:12,m:1,d:44};
  var ground=[10/255,11/255,12/255].map(function(v){return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
  function apply(){
    var h=+el.h.value,r=+el.r.value,m=+el.m.value,dd=+el.d.value;
    scope.style.setProperty("--accent-h",h);scope.style.setProperty("--radius-base",r+"px");scope.style.setProperty("--motion-scale",m);scope.style.setProperty("--btn-h-md",dd+"px");
    out.h.textContent=h.toFixed(1)+"°";out.r.textContent=r+" px";out.m.textContent=m===0?T("reduzido","reduced"):m.toFixed(1)+"×";out.d.textContent=dd+" px";
    var acc=oklch2rgb(.839,.132,h),on=oklch2rgb(.167,.024,h);
    var c1=ratio(acc,on),c2=ratio(acc,ground);
    var ok=function(v){return v>=4.5?T("passa AA","passes AA"):T("falha AA","fails AA")};
    con.textContent=T("Contraste estimado: rótulo do botão principal ","Estimated contrast: primary button label ")+c1.toFixed(1)+":1 ("+ok(c1)+T("); acento sobre o fundo ","); accent on the page ground ")+c2.toFixed(1)+":1 ("+ok(c2)+").";
    var tok={"$description":"Elias Cândido, tokens editados ao vivo (Design Tokens Format)",
      color:{accent:{"$type":"color","$value":"oklch(.839 .132 "+h.toFixed(1)+")"},"accent-on":{"$type":"color","$value":"oklch(.167 .024 "+h.toFixed(1)+")"}},
      radius:{base:{"$type":"dimension","$value":r+"px"}},
      motion:{scale:{"$type":"number","$value":m},"standard":{"$type":"duration","$value":Math.round(200*m)+"ms"},"fast":{"$type":"duration","$value":Math.round(120*m)+"ms"}},
      size:{"button-md":{"$type":"dimension","$value":dd+"px"}}};
    json.textContent=JSON.stringify(tok,null,2);
  }
  ["h","r","m","d"].forEach(function(k){el[k].addEventListener("input",apply)});
  $("#t-reset").addEventListener("click",function(){el.h.value=defaults.h;el.r.value=defaults.r;el.m.value=defaults.m;el.d.value=defaults.d;apply();var s=$("#t-contrast");s.focus&&0});
  $("#t-copy").addEventListener("click",function(e){var b=e.currentTarget;
    var done=function(){b.setAttribute("data-state","success");var l=b.lastChild;var o=l.textContent;l.textContent=T("JSON copiado","JSON copied");setTimeout(function(){b.removeAttribute("data-state");l.textContent=o},1800)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(json.textContent).then(done,function(){b.setAttribute("data-state","error")});else b.setAttribute("data-state","error");
  });
  var ld=$("#t-load");
  ld.addEventListener("click",function(){
    ld.setAttribute("aria-busy","true");
    setTimeout(function(){ld.removeAttribute("aria-busy");ld.setAttribute("data-state","success");setTimeout(function(){ld.removeAttribute("data-state")},1400)},1600);
  });
  apply();
}

/* ---- laboratório de movimento ---- */
var play=$("#m-play");
if(play){
  var ball=$("#m-ball"),selD=$("#m-d"),selE=$("#m-e"),read=$("#m-read"),lane=ball.parentNode,on=false;
  var cubic={standard:"cubic-bezier(.25,.46,.45,.94)",entrance:"cubic-bezier(0,0,.2,1)",exit:"cubic-bezier(.4,0,1,1)",emphasized:"cubic-bezier(.16,1,.3,1)","in-out":"cubic-bezier(.65,0,.35,1)"};
  var spring={"spring-soft":"var(--spring-soft)","spring-responsive":"var(--spring-responsive)","spring-controlled":"var(--spring-controlled)"};
  var dur={instant:80,fast:120,standard:200,moderate:280,complex:440,cinematic:720};
  function setup(){
    var ms=matchMedia("(prefers-reduced-motion: reduce)").matches?0:dur[selD.value],ease=cubic[selE.value]||spring[selE.value];
    ball.style.transition="transform "+ms+"ms "+ease;
    ball.style.setProperty("--run",(lane.clientWidth-56)+"px");
    read.textContent="--dur-"+selD.value+" · "+ms+" ms · "+selE.value;
  }
  [selD,selE].forEach(function(s){s.addEventListener("change",setup)});
  play.addEventListener("click",function(){
    setup();on=!on;ball.classList.toggle("run",on);play.setAttribute("aria-pressed",on);
  });
  addEventListener("resize",setup);setup();
}

  /* raios aninhados: raio interno = raio externo (32) menos o respiro */
  (function(){var i=$("#n-pad"),o=$("#n-out");if(!i||!o)return;var po=$("#n-po"),ro=$("#n-ro");
    function up(){var p=+i.value;o.style.setProperty("--pad",p+"px");po.textContent=p+" px";ro.textContent=Math.max(4,32-p)+" px"}
    i.addEventListener("input",up);up()})();
})();
