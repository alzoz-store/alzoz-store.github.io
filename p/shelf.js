
(function(){
  var rail=document.getElementById('shRail');
  if(!rail) return;
  var cards=[].slice.call(rail.querySelectorAll('.sh__card'));
  var countEl=document.getElementById('shCount');
  var prev=document.getElementById('shPrev'), next=document.getElementById('shNext');
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rtl=getComputedStyle(rail).direction==='rtl';
  var step=1, current=Math.max(0,cards.findIndex(function(c){return c.classList.contains('is-on');}));
  function measure(){var b=cards[0].getBoundingClientRect().width;var gap=parseFloat(getComputedStyle(rail).columnGap||'0')||0;step=Math.max(1,b+gap);}
  function maxScroll(){return Math.max(0,rail.scrollWidth-rail.clientWidth);}
  function atMax(){return maxScroll()>0&&Math.abs(rail.scrollLeft)>=maxScroll()-4;}
  function index(){var m=Math.abs(rail.scrollLeft);var i=atMax()?Math.ceil(m/step):Math.round(m/step);return Math.min(cards.length-1,Math.max(0,i));}
  var pinned=null;
  function paint(){
    var i=(pinned!==null)?pinned:index();
    if(i!==current){current=i;cards.forEach(function(c,n){c.classList.toggle('is-on',n===i);});}
    if(countEl) countEl.innerHTML='<b>'+(current+1)+'</b> من '+cards.length;
    if(prev) prev.disabled=Math.abs(rail.scrollLeft)<4;
    if(next) next.disabled=atMax()||current===cards.length-1;
  }
  function goTo(i,smooth){i=Math.min(cards.length-1,Math.max(0,i));rail.scrollTo({left:(rtl?-1:1)*i*step,behavior:(smooth&&!reduce)?'smooth':'auto'});}
  var ticking=false;
  rail.addEventListener('scroll',function(){if(ticking)return;ticking=true;requestAnimationFrame(function(){ticking=false;paint();});},{passive:true});
  var lock=false;
  function go(d){if(lock)return;var t=Math.min(cards.length-1,Math.max(0,current+d));if(t===current)return;lock=true;goTo(t,true);setTimeout(function(){lock=false;paint();},reduce?80:560);}
  if(prev) prev.addEventListener('click',function(){go(-1);});
  if(next) next.addEventListener('click',function(){go(1);});
  cards.forEach(function(c,i){c.addEventListener('focus',function(){pinned=null;current=i;cards.forEach(function(o,n){o.classList.toggle('is-on',n===i);});if(countEl)countEl.innerHTML='<b>'+(i+1)+'</b> من '+cards.length;if(prev)prev.disabled=i===0;if(next)next.disabled=i===cards.length-1;});});
  window.addEventListener('resize',function(){measure();paint();});
  measure();
  var onIdx=cards.findIndex(function(c){return c.classList.contains('is-on');});
  if(onIdx>0){pinned=onIdx;current=onIdx;rail.scrollTo({left:(rtl?-1:1)*onIdx*step,behavior:'auto'});}
  ['wheel','touchstart','pointerdown','keydown'].forEach(function(ev){rail.addEventListener(ev,function(){pinned=null;},{passive:true});});
  if(prev) prev.addEventListener('click',function(){pinned=null;});
  if(next) next.addEventListener('click',function(){pinned=null;});
  paint();

  /* clip: poster only when reduced motion is asked for */
  var v=document.getElementById('revClip');
  if(v){
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      v.removeAttribute('autoplay');v.setAttribute('preload','none');try{v.pause();}catch(e){}
    }else{
      var pr=v.play();if(pr&&pr.catch)pr.catch(function(){});
    }
  }

  /* design page: name the design in the WhatsApp draft, and keep it there when p.js rewrites the link */
  var dn=document.body.getAttribute('data-design-name');
  var wa=document.getElementById('wa');
  if(dn&&wa){
    var applying=false;
    var apply=function(){
      if(applying) return;
      var h=wa.getAttribute('href')||'';
      if(h.indexOf('wa.me')<0) return;
      if(decodeURIComponent(h).replace(/\+/g,' ').indexOf('التصميم: '+dn)>-1) return;
      if(apply.n>40) return; apply.n=(apply.n||0)+1;
      applying=true;
      try{
        var u=new URL(h,location.href);
        u.searchParams.set('text',(u.searchParams.get('text')||'')+'\nالتصميم: '+dn);
        wa.setAttribute('href',u.toString());
      }catch(e){}
      applying=false;
    };
    apply();
    new MutationObserver(apply).observe(wa,{attributes:true,attributeFilter:['href']});
    wa.addEventListener('click',apply);
  }
})();
