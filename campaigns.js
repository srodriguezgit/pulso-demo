(() => {
  'use strict';
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const paused=()=>motion.matches||document.documentElement.classList.contains('motion-paused');
  const valid=['ruido','nudo','trama'];
  const preview=document.body.hasAttribute('data-preview');
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  document.querySelectorAll('.pack-section').forEach(section=>{
    const stage=section.querySelector('[data-pack-stage]'),angle=section.querySelector('[data-angle]'),tilt=section.querySelector('[data-tilt]');
    const variants={amber:['#df924c','#a65629','#f4e3c4','ORIGEN 01'],sage:['#a4b38d','#697b55','#eee8cf','ORIGEN 02'],rose:['#d48f79','#9a5a4b','#f3decc','ORIGEN 03']};
    let drag=null;
    function update(){stage.style.setProperty('--ry',`${angle.value}deg`);stage.style.setProperty('--rx',`${tilt.value}deg`);section.querySelector('[data-angle-out]').value=angle.value+'°';section.querySelector('[data-tilt-out]').value=tilt.value+'°';}
    function variant(key){const [color,dark,label,origin]=variants[key];stage.style.setProperty('--pack',color);stage.style.setProperty('--pack-dark',dark);stage.style.setProperty('--pack-label',label);stage.querySelector('[data-origin]').textContent=origin;section.querySelectorAll('[data-variant]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.variant===key)));}
    function light(key){stage.dataset.lightMode=key;section.querySelectorAll('[data-light]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.light===key)));}
    angle.addEventListener('input',update);tilt.addEventListener('input',update);
    section.querySelectorAll('[data-variant]').forEach(b=>b.addEventListener('click',()=>variant(b.dataset.variant)));
    section.querySelectorAll('[data-light]').forEach(b=>b.addEventListener('click',()=>light(b.dataset.light)));
    section.querySelector('[data-reset]').addEventListener('click',()=>{angle.value=-24;tilt.value=-8;variant('amber');light('soft');update();});
    stage.addEventListener('pointerdown',e=>{if(e.button!==0||e.pointerType==='touch')return;drag={x:e.clientX,y:e.clientY,angle:+angle.value,tilt:+tilt.value,id:e.pointerId};stage.setPointerCapture(e.pointerId);stage.classList.add('dragging');});
    stage.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;angle.value=((drag.angle+(e.clientX-drag.x)*.75+180)%360+360)%360-180;tilt.value=clamp(drag.tilt-(e.clientY-drag.y)*.32,-35,35);update();});
    const end=()=>{drag=null;stage.classList.remove('dragging');};stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);stage.addEventListener('lostpointercapture',end);update();
  });

  const noiseArt=document.querySelector('.campaign-ruido .wave-art');
  if(noiseArt){
    const svg=noiseArt.querySelector('svg'),rings=svg.querySelector('g[transform]'),defs=svg.querySelector('defs');
    if(rings&&defs){
      defs.insertAdjacentHTML('beforeend','<filter id="case-wave-warp" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".012 .021" numOctaves="2" seed="6" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>');
      const displacement=defs.querySelector('feDisplacementMap');
      const reset=()=>{rings.removeAttribute('filter');svg.style.transform='';};
      noiseArt.addEventListener('pointermove',e=>{if(paused()||e.pointerType!=='mouse')return;const r=noiseArt.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;rings.setAttribute('filter','url(#case-wave-warp)');displacement.setAttribute('scale',String(9+Math.hypot(x,y)*30));svg.style.transform=`scale(1.035) translate(${x*8}px,${y*8}px)`;});
      noiseArt.addEventListener('pointerleave',reset);motion.addEventListener('change',reset);document.addEventListener('pulso-motion-change',reset);
    }
  }

  // Each campaign is a real standalone HTML page in the ZIP. The single-file preview
  // uses equivalent routes within one document so no local server is necessary.
  if(!preview){
    const shared=document.querySelector('[data-shared-art]');if(shared&&!paused()) shared.style.viewTransitionName=`campaign-art-${shared.dataset.sharedArt}`;
    return;
  }
  const home=document.querySelector('#preview-home'),routes=document.querySelector('#preview-campaigns');
  const pages=[...routes.querySelectorAll('[data-campaign]')];
  let current='',homeScroll=0, busy=false,returnFocus=null;
  const getRoute=()=>{const k=location.hash.replace(/^#campana\//,'');return valid.includes(k)&&location.hash.startsWith('#campana/')?k:'';};
  function render(key,focus=true){
    if(!current&&key) homeScroll=scrollY;
    const last=current; current=key;
    home.hidden=!!key;routes.hidden=!key;document.body.classList.toggle('preview-case',!!key);
    pages.forEach(page=>{const active=page.dataset.campaign===key;page.hidden=!active;page.querySelector('[data-shared-art]').style.viewTransitionName=active&&!paused()?`campaign-art-${page.dataset.campaign}`:'none';});
    document.title=key?`${key.toUpperCase()} — PULSO | Campaña conceptual`:'PULSO — Estudio creativo | Demo conceptual';
    if(key){if(focus)pages.find(p=>p.dataset.campaign===key).querySelector('h1').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
    else if(last){window.dispatchEvent(new CustomEvent('pulso-select-campaign',{detail:last}));window.scrollTo({top:location.hash==='#inicio'?0:homeScroll||document.querySelector('#trabajos').offsetTop,behavior:'instant'});if(focus){const target=returnFocus&&document.contains(returnFocus)&&!returnFocus.hidden?returnFocus:document.querySelector(`[data-tab="${last}"]`);target?.focus({preventScroll:true});}}
  }
  function navigate(key,hash,focus=true,push=true){
    if(busy)return;if(push)try{history.pushState(null,'',hash);}catch(_){location.hash=hash;}
    const run=()=>render(key,focus);
    if(!paused()&&typeof document.startViewTransition==='function'){busy=true;const transition=document.startViewTransition(run);transition.finished.catch(()=>{}).finally(()=>{busy=false;if(getRoute()!==current)render(getRoute());});}else run();
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[data-project],a[data-back],a[data-home]');if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
    e.preventDefault();if(link.dataset.project){if(!current)returnFocus=link;navigate(link.dataset.project,`#campana/${link.dataset.project}`);}else if(link.hasAttribute('data-home')){navigate('','#inicio');}else navigate('','#trabajos');
  });
  window.addEventListener('popstate',()=>{if(getRoute()!==current){if(busy){render(getRoute());}else navigate(getRoute(),location.hash,true,false);}});
  window.addEventListener('hashchange',()=>{if(getRoute()!==current&&!busy)render(getRoute());});
  render(getRoute(),false);
})();
