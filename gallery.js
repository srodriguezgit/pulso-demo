(() => {
  'use strict';
  const stage = document.querySelector('#gallery-stage');
  if (!stage) return;
  const cards = [...stage.querySelectorAll('[data-card]')];
  const tabs = [...document.querySelectorAll('[data-tab]')];
  const gallery = stage.closest('.gallery-v3');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const paused = () => motion.matches || document.documentElement.classList.contains('motion-paused');
  const meta = [ ['RUIDO','Identidad y campaña','#d9f440'], ['NUDO','Identidad y packaging','#c5b5e5'], ['TRAMA','Sistema editorial y señalética','#809bff'] ];
  let active = 0, start = null, suppressClick = false;
  function select(index) {
    const previous = active;
    active = (index + cards.length) % cards.length;
    if (previous !== active) document.dispatchEvent(new Event('pulso-gallery-change'));
    try { sessionStorage.setItem('pulso-selected-campaign',cards[active].dataset.card); } catch (_) {}
    cards.forEach((card,i) => {
      const delta = (i - active + cards.length) % cards.length;
      card.dataset.position = delta === 0 ? '0' : delta === 1 ? '1' : '-1';
      card.querySelector('[data-select]').setAttribute('aria-pressed', String(i === active));
      card.querySelector('[data-project]').hidden = i !== active;
      card.querySelector('.gallery-art').style.viewTransitionName = i === active && !paused() ? `campaign-art-${card.dataset.card}` : 'none';
    });
    tabs.forEach((tab,i) => tab.setAttribute('aria-pressed',String(i===active)));
    const [name,scope,color] = meta[active];
    gallery.style.setProperty('--gallery-accent',color);
    stage.querySelector('.gallery-ghost').textContent = name;
    document.querySelector('#gallery-status').textContent = `${name} · ${scope}`;
  }
  cards.forEach((card,i) => {
    card.querySelector('[data-select]').addEventListener('click', () => { if (!suppressClick) select(i); });
    card.addEventListener('pointermove', e => {
      if(paused() || e.pointerType !== 'mouse' || i !== active) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--card-x',`${(e.clientX-r.left-r.width/2)*.025}px`);
      card.style.setProperty('--card-y',`${(e.clientY-r.top-r.height/2)*.025}px`);
    });
    card.addEventListener('pointerleave', () => {card.style.removeProperty('--card-x');card.style.removeProperty('--card-y');});
  });
  tabs.forEach((tab,i) => tab.addEventListener('click', () => select(i)));
  document.querySelector('#gallery-prev').addEventListener('click', () => select(active-1));
  document.querySelector('#gallery-next').addEventListener('click', () => select(active+1));
  stage.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();select(active+(e.key==='ArrowRight'?1:-1));});
  stage.addEventListener('pointerdown', e => {
    if(e.pointerType==='touch'||e.pointerType==='pen') start={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  stage.addEventListener('pointermove',e=>{
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.4&&!stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointercancel',()=>{start=null;});
  stage.addEventListener('pointerup',e=>{
    if(!start||start.id!==e.pointerId)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4){select(active+(dx<0?1:-1));suppressClick=true;setTimeout(()=>suppressClick=false,350);}
  });
  stage.addEventListener('click',e=>{if(suppressClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();}},true);
  motion.addEventListener('change',()=>select(active));document.addEventListener('pulso-motion-change',()=>select(active));
  window.addEventListener('pulso-select-campaign',e=>{const i=cards.findIndex(c=>c.dataset.card===e.detail);if(i>=0)select(i);});
  let requested = new URLSearchParams(location.search).get('campana');
  if (!requested && performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
    try { requested = sessionStorage.getItem('pulso-selected-campaign'); } catch (_) {}
  }
  const requestedIndex = cards.findIndex(c => c.dataset.card === requested);
  select(requestedIndex >= 0 ? requestedIndex : 0);
})();
