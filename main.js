(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 900px) and (min-height: 700px)');
  const menu = $('.menu'), nav = $('#nav');
  function setMenu(open, returnFocus = false) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.innerHTML = open ? 'Cerrar <span aria-hidden="true">×</span>' : 'Menú <span aria-hidden="true">+</span>';
    if (returnFocus) menu.focus();
  }
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) setMenu(false, true); });
  matchMedia('(min-width: 761px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
  document.addEventListener('pointerdown', e => { if (nav.classList.contains('open') && !e.target.closest('.header')) setMenu(false); });

  const art = $('#hero-art');
  const motionToggle = $('#motion-toggle');
  motionToggle.addEventListener('click', () => {
    const paused = document.documentElement.classList.toggle('motion-paused');
    motionToggle.setAttribute('aria-pressed', String(paused));
    motionToggle.setAttribute('aria-label', paused ? 'Reanudar movimiento decorativo' : 'Pausar movimiento decorativo');
    motionToggle.querySelector('.ticker-control-icon').textContent = paused ? '▶' : 'Ⅱ';
    motionToggle.querySelector('.sr-only').textContent = paused ? 'Reanudar movimiento decorativo' : 'Pausar movimiento decorativo';
    document.dispatchEvent(new Event('pulso-motion-change'));
  });
  art.addEventListener('pointermove', e => {
    if (motion.matches || document.documentElement.classList.contains('motion-paused') || e.pointerType !== 'mouse') return;
    const r = art.getBoundingClientRect();
    art.style.setProperty('--art-x', `${(e.clientX - r.left - r.width / 2) * .045}px`);
    art.style.setProperty('--art-y', `${(e.clientY - r.top - r.height / 2) * .045}px`);
  });
  art.addEventListener('pointerleave', () => { art.style.removeProperty('--art-x'); art.style.removeProperty('--art-y'); });

  const details = [...document.querySelectorAll('.service-list details')];
  details.forEach(item => item.addEventListener('toggle', () => { if (item.open) details.forEach(other => { if(other !== item) other.open = false; }); }));
  const form = $('#brief'), objective = $('#objective'), audience = $('#brief-audience');
  const one = $('#brief-step-one'), two = $('#brief-step-two'), done = $('#brief-done');
  const service = () => form.querySelector('input[name="service"]:checked')?.value;
  function showBrief(step, focus=true) {
    one.hidden=step!==1; two.hidden=step!==2; done.hidden=step!==3;
    form.dataset.step=String(step);
    $('#brief-progress').textContent=step===3?'Brief preparado':`Paso ${step} de 2`;
    if(focus) (step===1?one.querySelector('input'):step===2?two.querySelector('legend'):done.querySelector('h3')).focus({preventScroll:true});
  }
  $('#brief-next').addEventListener('click',()=>{
    if(!service()){ $('#brief-error').textContent='Elegí una opción para continuar.';one.querySelector('input').focus();return; }
    $('#brief-error').textContent='';$('#brief-selection').textContent=service();showBrief(2);
  });
  one.addEventListener('change',()=>{$('#brief-error').textContent='';});
  $('#brief-back').addEventListener('click',()=>showBrief(1));
  $('#brief-edit').addEventListener('click',()=>showBrief(2));
  objective.addEventListener('input',()=>objective.setCustomValidity(''));
  form.addEventListener('submit', e=>{
    e.preventDefault();
    if(!service()){showBrief(1);return;}
    if(two.hidden)return;
    const text=objective.value.trim();
    objective.setCustomValidity(text?'':'Escribí un objetivo de ejemplo.');
    if(!objective.reportValidity())return;
    $('#brief-result').textContent=`Proyecto: ${service()}\nObjetivo: ${text}\nAudiencia: ${audience.value.trim()||'Por definir'}\nPróximo paso: definir alcance y entregables.`;
    showBrief(3);
  });
  $('#brief-download').addEventListener('click',()=>{
    const blob=new Blob(['PULSO / Brief conceptual\n\n'+$('#brief-result').textContent+'\n\nDemostración local. No se realizó ningún envío.'],{type:'text/plain;charset=utf-8'});
    const url=URL.createObjectURL(blob), a=document.createElement('a');a.href=url;a.download='pulso-brief.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  });
  showBrief(1,false);
  if ('IntersectionObserver' in window && !motion.matches) {
    const items = document.querySelectorAll('.services-intro,.service-list,.manifesto-content,.contact>div');
    document.documentElement.classList.add('reveal-enabled');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}}),{threshold:.08});
    items.forEach(item => {item.classList.add('reveal-item');observer.observe(item);});
  }
  // Stop continuous decorative motion while the element is off screen.
  if ('IntersectionObserver' in window) {
    const ticker = $('.ticker-track');
    const obs = new IntersectionObserver(entries => entries.forEach(e => { e.target.querySelectorAll('.ticker-track,.pulse-rotor,.pulse-ring').forEach(el=>el.style.animationPlayState=e.isIntersecting?'running':'paused'); }));
    obs.observe(art); obs.observe(ticker.parentElement);
  }
})();
