/* case Correios. Demonstração local: nada é enviado. */
(function(){
"use strict";
var d=document,$$=function(s,r){return [].slice.call((r||d).querySelectorAll(s))};
var pt=(d.documentElement.lang||"pt").indexOf("pt")===0,T=function(a,b){return pt?a:b};
var demo=d.querySelector("[data-cor]");
if(demo){
  var tabs=$$("[role=tab]",demo),panels=$$("[role=tabpanel]",demo);
  var sel=function(i,focus){tabs.forEach(function(t,k){var on=k===i;t.setAttribute("aria-selected",on);t.tabIndex=on?0:-1;panels[k].hidden=!on});if(focus)tabs[i].focus()};
  tabs.forEach(function(t,i){
    t.addEventListener("click",function(){sel(i)});
    t.addEventListener("keydown",function(e){var n=tabs.length,k=e.key,j;
      if(k==="ArrowRight"||k==="ArrowDown")j=(i+1)%n;else if(k==="ArrowLeft"||k==="ArrowUp")j=(i-1+n)%n;else if(k==="Home")j=0;else if(k==="End")j=n-1;else return;
      e.preventDefault();sel(j,true)});
  });
  sel(0);
  var el=function(tag,text,cls){var n=d.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n};
  var fill=function(out,title,text,steps){
    out.textContent="";var p=el("p");p.appendChild(el("b",title));out.appendChild(p);if(text)out.appendChild(el("p",text));
    if(steps){var ol=el("ol","","cor-steps");steps.forEach(function(s){ol.appendChild(el("li",s[0],s[1]))});out.appendChild(ol)}
  };
  $$("form",demo).forEach(function(f){f.addEventListener("submit",function(e){
    e.preventDefault();
    var out=f.parentNode.querySelector(".cor-out"),kind=f.getAttribute("data-kind"),v=$$("input,select",f).map(function(i){return i.value.trim()});
    if(v.some(function(x){return !x})){fill(out,T("Falta preencher um campo.","A field is missing."),T("Use os valores de exemplo ou digite qualquer texto.","Use the sample values or type any text."));return}
    if(kind==="track")fill(out,T("Objeto em trânsito","Parcel in transit"),T("Próximo passo: saiu para a unidade da cidade de destino.","Next step: sent to the unit in the destination city."),
      [[T("Postado","Posted"),"ok"],[T("Em transferência entre unidades","Moving between units"),"now"],[T("Saiu para entrega","Out for delivery"),""],[T("Entregue","Delivered"),""]]);
    else if(kind==="price")fill(out,T("Duas opções para este envio","Two options for this parcel"),T("Valores e prazos fictícios, só para mostrar a comparação lado a lado.","Made-up prices and times, only to show the side-by-side comparison."),
      [[T("Expressa: R$ 38,00 · 2 dias úteis","Express: R$ 38.00 · 2 business days"),"now"],[T("Econômica: R$ 24,00 · 6 dias úteis","Economy: R$ 24.00 · 6 business days"),""]]);
    else fill(out,T("Endereço de exemplo","Sample address"),T("Rua das Palmeiras, Bairro Centro, Cidade Exemplo. Ao lado, o próximo passo: ver a agência mais próxima.","Rua das Palmeiras, Centro, Example City. Next step: find the nearest branch."));
  })});
}
var an=d.querySelector("[data-anat]");
if(an){
  var view=an.querySelector(".cor-view"),img=view.querySelector("img"),txt=an.querySelector(".cor-an-txt"),bs=$$("button",an);
  var go=function(b){bs.forEach(function(x){x.setAttribute("aria-pressed",x===b)});txt.textContent=b.getAttribute("data-txt");view.scrollTop=img.clientHeight*(+b.getAttribute("data-y"))/2678};
  bs.forEach(function(b){b.addEventListener("click",function(){go(b)})});
  var first=function(){var on=bs.filter(function(x){return x.getAttribute("aria-pressed")==="true"})[0];go(on||bs[0])};
  img.addEventListener("load",first);if(img.complete&&img.naturalWidth)first();
}
})();
