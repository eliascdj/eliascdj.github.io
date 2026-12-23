/* Auditoria de integridade visual. Roda no console de qualquer página, em iframe, ou no Playwright.
   Uso: const r = ECAudit.run(document, window);  // devolve lista de achados {tipo, alvo, detalhe}
   Não substitui a inspeção visual humana. Exceções legítimas: rolagem horizontal declarada (overflow-x:auto/scroll),
   elementos [data-qa-ignore], o skip-link e textos só para leitor de tela (.sr). */
(function(){
  function sel(e){var s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;var c=(typeof e.className==='string'?e.className:'').trim().split(/\s+/)[0];if(c)s+='.'+c;return s}
  var _cv,_cx;function parse(c){if(!c||c==='transparent')return[0,0,0,0];var m=c.match(/^rgba?\(([^)]+)\)$/);if(m){var p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return[p[0],p[1],p[2],p.length>3?p[3]:1]}
    if(!_cx){_cv=document.createElement('canvas');_cv.width=_cv.height=1;_cx=_cv.getContext('2d',{willReadFrequently:true})}
    _cx.clearRect(0,0,1,1);_cx.fillStyle='#000';_cx.fillStyle=c;_cx.fillRect(0,0,1,1);var d=_cx.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]}
  function lin(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}
  function lum(c){return .2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2])}
  function ratio(a,b){var x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
  function over(f,b){var a=f[3];return[f[0]*a+b[0]*(1-a),f[1]*a+b[1]*(1-a),f[2]*a+b[2]*(1-a),1]}
  function bgOf(e,win){var chain=[];for(var n=e;n&&n.nodeType===1;n=n.parentElement){var cs=win.getComputedStyle(n);if(cs.backgroundImage&&cs.backgroundImage!=='none')return null;chain.push(parse(cs.backgroundColor))}
    var bg=[10,11,12,1];for(var i=chain.length-1;i>=0;i--)bg=over(chain[i],bg);return bg}
  function inScroller(e,win){for(var p=e.parentElement;p;p=p.parentElement){var o=win.getComputedStyle(p).overflowX;if(o==='auto'||o==='scroll')return true}return false}
  function hidden(e,win){for(var n=e;n&&n.nodeType===1;n=n.parentElement){var c=win.getComputedStyle(n);if(c.display==='none'||c.visibility==='hidden'||n.hasAttribute('hidden')||n.hasAttribute('data-qa-ignore')||(n.parentElement&&n.parentElement.tagName==='DETAILS'&&!n.parentElement.open&&n.tagName!=='SUMMARY'))return true}return false}

  function run(doc,win,opt){
    opt=opt||{};var out=[];var W=win.innerWidth;var de=doc.documentElement;
    function add(t,e,d){out.push({tipo:t,alvo:e?sel(e):'',detalhe:d||''})}
    if(de.scrollWidth>W+1)add('scroll-horizontal',de,de.scrollWidth+'px > '+W+'px');
    var all=[].slice.call(doc.body.querySelectorAll('*'));
    all.forEach(function(e){
      if(hidden(e,win))return;
      var cs=win.getComputedStyle(e),r=e.getBoundingClientRect();
      if(!r.width&&!r.height)return;
      /* fora da viewport horizontal */
      if(!inScroller(e,win)&&(r.right>W+1||r.left<-1)&&cs.position!=='fixed'&&!e.closest('.sr,.skip,[aria-hidden=true]'))add('fora-da-viewport',e,Math.round(r.left)+'→'+Math.round(r.right)+' (viewport '+W+')');
      /* texto cortado por overflow hidden */
      if((cs.overflowX==='hidden'||cs.overflowY==='hidden')&&e.children.length&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2)&&e.textContent.trim()&&!/^(IMG|svg|VIDEO|CANVAS)$/i.test(e.tagName)&&cs.textOverflow!=='ellipsis')add('conteudo-cortado',e,'scroll '+e.scrollWidth+'x'+e.scrollHeight+' / box '+e.clientWidth+'x'+e.clientHeight);
      /* texto encostado na borda de cartão (superfície com borda ou fundo próprio) */
      var bw=['Top','Right','Bottom','Left'].every(function(k){return parseFloat(cs['border'+k+'Width'])>0&&cs['border'+k+'Style']!=='none'});
      var surf=bw||(parse(cs.backgroundColor)[3]>.5&&parseFloat(cs.borderTopLeftRadius)>=8);
      if(surf&&r.width>=120&&r.height>=48&&e.children.length&&!/^(BUTTON|A|INPUT|SELECT|TEXTAREA|TD|TH|TR|TABLE|SUMMARY|LABEL)$/.test(e.tagName)&&!e.closest('button,a,.btn,[role=button],pre')&&!inScroller(e,win)&&cs.overflowX!=='auto'&&cs.overflowX!=='scroll'){
        var min=1e9,tw=doc.createTreeWalker(e,NodeFilter.SHOW_TEXT),n;
        while((n=tw.nextNode())){if(!n.textContent.trim()||hidden(n.parentElement,win)||(n.parentElement&&n.parentElement.closest('.cd-hs,[data-qa-overhang],.sr')))continue;var rg=doc.createRange();rg.selectNodeContents(n);var rs=rg.getClientRects();for(var i=0;i<rs.length;i++){var q=rs[i];if(!q.width)continue;min=Math.min(min,q.left-r.left,q.top-r.top,r.right-q.right,r.bottom-q.bottom)}}
        if(min<(opt.minPad||12)&&min!==1e9)add('texto-encostado',e,'folga mínima '+Math.round(min)+'px');
      }
    });
    /* imagens */
    [].slice.call(doc.images).forEach(function(im){
      if(hidden(im,win))return;
      if(im.complete&&im.naturalWidth===0&&im.currentSrc)add('imagem-quebrada',im,im.currentSrc);
      var r=im.getBoundingClientRect();if(!r.width||!im.naturalWidth)return;
      var fit=win.getComputedStyle(im).objectFit;
      if(fit==='fill'||fit===''){var d=Math.abs((r.width/r.height)/(im.naturalWidth/im.naturalHeight)-1);if(d>.04)add('imagem-deformada',im,'proporção renderizada difere '+Math.round(d*100)+'%')}
    });
    /* contraste de texto */
    var seen=0;
    all.forEach(function(e){
      if(hidden(e,win)||seen>4000)return;
      var has=[].some.call(e.childNodes,function(n){return n.nodeType===3&&n.textContent.trim().length>1});
      if(!has)return;seen++;
      var cs=win.getComputedStyle(e);if(parseFloat(cs.opacity)<1&&false)return;
      var bg=bgOf(e,win);if(!bg){return}
      var fg=parse(cs.color);fg=over(fg,bg);
      var size=parseFloat(cs.fontSize),bold=parseInt(cs.fontWeight,10)>=700,large=size>=24||(size>=18.66&&bold);
      var need=large?3:4.5,rt=ratio(fg,bg);
      if(rt<need-.01&&!e.closest('.sr')&&!e.closest('[data-reveal],.reveal')&&!(e.closest('[aria-disabled=true],:disabled')))add('contraste',e,rt.toFixed(2)+':1 (mín. '+need+':1)');
    });
    /* alvos pequenos (WCAG 2.5.8: 24px) */
    [].slice.call(doc.querySelectorAll('button,[role=button],input:not([type=hidden]),select,textarea,nav a,.btn')).forEach(function(e){
      if(hidden(e,win))return;var r=e.getBoundingClientRect();if(r.width&&(r.width<24||r.height<24))add('alvo-pequeno',e,Math.round(r.width)+'x'+Math.round(r.height))
    });
    /* sem nome acessível */
    [].slice.call(doc.querySelectorAll('button,a[href]')).forEach(function(e){
      if(hidden(e,win))return;var n=(e.getAttribute('aria-label')||e.textContent||'').trim()||(e.querySelector('img[alt]:not([alt=""])')?'x':'');if(!n&&!e.getAttribute('aria-labelledby')&&!e.getAttribute('title'))add('sem-nome-acessivel',e,'')
    });
    return dedupe(out);
  }
  function dedupe(a){var m={},o=[];a.forEach(function(x){var k=x.tipo+'|'+x.alvo;if(!m[k]){m[k]=1;o.push(x)}});return o}

  /* variáveis CSS usadas e nunca definidas (analisa as folhas de estilo da própria origem) */
  function varsAusentes(doc){
    var used={},def={};
    function eat(css){(css.match(/var\(--[\w-]+/g)||[]).forEach(function(v){used[v.slice(4)]=1});
      (css.match(/(^|[;{\s*/])--[\w-]+(?=\s*:)/g)||[]).forEach(function(v){def[v.replace(/[;{\s*/]/g,'')]=1});
      (css.match(/@property\s+(--[\w-]+)/g)||[]).forEach(function(v){def[v.split(/\s+/)[1]]=1})}
    [].slice.call(doc.styleSheets).forEach(function(ss){
      var rules;try{rules=ss.cssRules}catch(e){return}
      (function walk(rs){[].slice.call(rs).forEach(function(r){
        try{if(r.cssRules&&r.cssRules.length&&!r.selectorText)walk(r.cssRules);else eat(r.cssText||'')}catch(e){}
      })})(rules)});
    /* custom properties definidas por atributo style (ex.: --x, --y, --d usadas em animações e pontos) */
    (doc.documentElement.outerHTML.match(/--[\w-]+(?=\s*:)/g)||[]).forEach(function(v){def[v]=1});
    return Object.keys(used).filter(function(k){return!def[k]});
  }
  window.ECAudit={run:run,varsAusentes:varsAusentes};
})();
