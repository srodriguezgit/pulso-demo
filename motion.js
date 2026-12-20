(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const paused = () => motion.matches || document.documentElement.classList.contains('motion-paused');
  const clamp = (v,a,b) => Math.min(b, Math.max(a,v));
  const ease = v => v*v*(3-2*v);

  // Short brand reveal. Never holds up the page or waits for an asset.
  const intro = $('#brand-intro'), skip = $('#intro-skip'), letters = $('#intro-letters'), introInk = $('#intro-ink');
  let introFrame = 0, introActive = false, introStart = 0;
  function finishIntro() {
    if (!introActive) return;
    introActive = false; cancelAnimationFrame(introFrame);
    const focused = document.activeElement === skip;
    intro.hidden = true; skip.hidden = true;
    if (focused) $('.skip').focus({preventScroll:true});
  }
  function drawIntro(now) {
    const t = clamp((now-introStart)/1650,0,1);
    const zoom = 1 + 10*ease(clamp((t-.36)/.64,0,1));
    const transform = `translate(500 300) scale(${zoom}) translate(-500 -300)`;
    letters.setAttribute('transform', transform); introInk?.setAttribute('transform',transform);
    introInk?.setAttribute('opacity', String(1-ease(clamp((t-.34)/.19,0,1))));
    intro.style.opacity = String(1-ease(clamp((t-.68)/.32,0,1)));
    if(t<1 && introActive) introFrame=requestAnimationFrame(drawIntro); else finishIntro();
  }
  let first = true;
  try {first=!sessionStorage.getItem('pulso-intro-v3');sessionStorage.setItem('pulso-intro-v3','1');} catch (_) {}
  if (first && !paused() && !location.hash && scrollY < 10 && !document.hidden) {
    // Keep the red plane full-bleed while preserving the wordmark proportions.
    const ratio = innerWidth / Math.max(1,innerHeight);
    const h = Math.max(600, 1000 / ratio), w = h * ratio;
    const x = 500 - w/2, y = 300 - h/2;
    const svg = $('svg',intro), mask = $('#intro-cut');
    svg.setAttribute('viewBox',`${x} ${y} ${w} ${h}`);
    [mask,...svg.querySelectorAll('rect')].forEach(el=>{
      el.setAttribute('x',x);el.setAttribute('y',y);el.setAttribute('width',w);el.setAttribute('height',h);
    });
    introActive = true; intro.hidden=false;skip.hidden=false;introFrame=requestAnimationFrame(now=>{introStart=now;drawIntro(now);});
  }
  skip.addEventListener('click',finishIntro);
  window.addEventListener('pointerdown',e=>{if(e.target!==skip)finishIntro();},{passive:true});
  window.addEventListener('scroll',finishIntro,{passive:true});
  document.addEventListener('keydown',e=>{if(e.key!=='Tab'&&e.target!==skip)finishIntro();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finishIntro();});

  // Scroll choreography: a real scroll-driven mask, with no wheel interception.
  const bridge = $('.motion-bridge'), stage = $('.bridge-stage'), hero = $('.hero'), art = $('.hero-art'), copy = $('.hero-copy');
  let scrollFrame=0;
  function drawScroll(){
    scrollFrame=0;
    const off=paused(); bridge.classList.toggle('static',off);
    if(off){art.style.removeProperty('--hero-art-scale');art.style.removeProperty('--hero-art-turn');copy.style.removeProperty('--hero-title-offset');return;}
    const hr=hero.getBoundingClientRect(), hp=clamp(-hr.top/Math.max(1,hr.height*.8),0,1);
    art.style.setProperty('--hero-art-scale',String(1+hp*.25));art.style.setProperty('--hero-art-turn',`${hp*11}deg`);copy.style.setProperty('--hero-title-offset',`${hp*35}px`);
    const br=bridge.getBoundingClientRect(), sr=stage.getBoundingClientRect();
    const distance=br.height-sr.height;
    const p=distance>20 ? clamp(-br.top/distance,0,1):clamp((innerHeight*.85-br.top)/(innerHeight*.66),0,1);
    const q=ease(p);bridge.style.setProperty('--bridge-radius',`${q*115}%`);bridge.style.setProperty('--bridge-scale',String(1+q*.05));bridge.style.setProperty('--bridge-rotate',`${q*50}deg`);
  }
  function requestScroll(){if(!scrollFrame)scrollFrame=requestAnimationFrame(drawScroll);}
  window.addEventListener('scroll',requestScroll,{passive:true});window.addEventListener('resize',requestScroll,{passive:true});
  document.addEventListener('pulso-motion-change',()=>{finishIntro();requestScroll();});motion.addEventListener('change',()=>{finishIntro();requestScroll();});drawScroll();
  // Generative graphic lab: reusable SVG paths, deterministic geometry, local export.
  const lab=$('#laboratorio'), svg=$('#lab-svg'), group=$('#lab-lines'), bg=$('#lab-bg'), labels=$('#lab-labels');
  const shape=$('#lab-shape'), density=$('#lab-density'), scale=$('#lab-scale'), warp=$('#lab-warp'), speed=$('#lab-speed');
  const pauseButton=$('#lab-pause'), ns='http://www.w3.org/2000/svg';
  const palettes={red:['#f23b26','#171514'],lime:['#d9f440','#171514'],blue:['#2851bd','#f5f2e9'],paper:['#f5f2e9','#171514']};
  let phase=0,labFrame=0,last=0,visible=true,labPaused=false,paths=[];
  const canAnimate=()=>visible&&!document.hidden&&!paused()&&!labPaused&&Number(speed.value)>0;
  function syncPaths(n){while(paths.length<n){const p=document.createElementNS(ns,'path');group.append(p);paths.push(p);}while(paths.length>n)paths.pop().remove();}
  function point(x,y){return `${x.toFixed(1)} ${y.toFixed(1)}`;}
  function drawLab(){
    const n=+density.value,z=+scale.value/100,w=+warp.value/100,kind=shape.value;syncPaths(n);
    const [base,ink]=palettes[$('input[name="lab-color"]:checked').value];bg.setAttribute('fill',base);group.setAttribute('stroke',ink);labels.setAttribute('fill',ink);
    paths.forEach((path,i)=>{
      const u=i/(n-1);let d='';
      if(kind==='orbit'||kind==='fold'){
        const r=(34+u*156)*z;
        for(let j=0;j<=100;j++){
          const t=j/100*Math.PI*2, theta=t+phase*.15+u*.34;
          let x,y;
          if(kind==='orbit'){
            const rr=r*(1+w*.22*Math.sin(3*t+phase+u*4)+w*.08*Math.cos(5*t-phase));x=400+rr*Math.cos(theta)*1.32;y=310+rr*Math.sin(theta);
          }else{
            const pow=.47+w*.8;const ct=Math.cos(t),st=Math.sin(t);
            const xx=Math.sign(ct)*Math.pow(Math.abs(ct),pow)*r*1.23,yy=Math.sign(st)*Math.pow(Math.abs(st),pow)*r;
            const a=u*w*1.5+Math.sin(phase)*w*.34;x=400+xx*Math.cos(a)-yy*Math.sin(a);y=310+xx*Math.sin(a)+yy*Math.cos(a);
          }
          d+=(j?'L':'M')+point(x,y);
        }d+='Z';
      }else{
        for(let j=0;j<=100;j++){
          const t=j/100, envelope=Math.sin(Math.PI*t);const x=400+(t-.5)*570*z;const y=310+(u-.5)*290*z+Math.sin(t*Math.PI*3+u*3+phase)*w*95*envelope*z+Math.sin(t*Math.PI*6-phase+u*2)*w*18*envelope;
          d+=(j?'L':'M')+point(x,y);
        }
      }
      path.setAttribute('d',d);path.setAttribute('stroke-width',String(Math.max(1.4,5.5-n*.075)));path.setAttribute('opacity',String(.48+u*.52));
    });
  }
  function tick(now){labFrame=0;if(!canAnimate()){last=0;return;}if(last&&now-last<30){labFrame=requestAnimationFrame(tick);return;}const dt=last?Math.min((now-last)/1000,.08):0;last=now;phase=(phase+dt*Number(speed.value)/100*2)%(Math.PI*40);drawLab();labFrame=requestAnimationFrame(tick);}
  function syncLab(){
    $('#density-out').value=density.value;$('#scale-out').value=scale.value+'%';$('#warp-out').value=warp.value+'%';$('#speed-out').value=speed.value+'%';
    drawLab();
    if(canAnimate()&&!labFrame){last=0;labFrame=requestAnimationFrame(tick);}else if(!canAnimate()&&labFrame){cancelAnimationFrame(labFrame);labFrame=0;last=0;}
  }
  [shape,density,scale,warp,speed,...lab.querySelectorAll('input[name="lab-color"]')].forEach(el=>el.addEventListener('input',syncLab));
  pauseButton.addEventListener('click',()=>{labPaused=!labPaused;pauseButton.textContent=labPaused?'Reanudar pieza':'Pausar pieza';pauseButton.setAttribute('aria-pressed',String(labPaused));syncLab();});
  $('#lab-reset').addEventListener('click',()=>{shape.value='orbit';density.value='22';scale.value='100';warp.value='42';speed.value='35';$('input[name="lab-color"][value="red"]').checked=true;phase=0;syncLab();});
  const preset=$('#lab-preset'), transparent=$('#lab-transparent'), status=$('#lab-export-status');
  const presets={orbit:['orbit',22,100,42,35,'red'],wave:['wave',32,110,72,25,'lime'],fold:['fold',18,94,62,20,'blue']};
  function apply(values){const [form,n,z,w,spd,c]=values;shape.value=form;density.value=n;scale.value=z;warp.value=w;speed.value=spd;$(`input[name="lab-color"][value="${c}"]`).checked=true;phase=0;syncLab();}
  preset.addEventListener('change',()=>{if(presets[preset.value])apply(presets[preset.value]);});
  [shape,density,scale,warp,speed,...lab.querySelectorAll('input[name="lab-color"]')].forEach(el=>el.addEventListener('input',()=>{preset.value='';}));
  $('#lab-reset').addEventListener('click',()=>{preset.value='';transparent.checked=false;status.textContent='';});
  $('#lab-random').addEventListener('click',()=>{const pick=a=>a[Math.floor(Math.random()*a.length)],range=(a,b)=>Math.floor(a+Math.random()*(b-a+1));preset.value='';apply([pick(['orbit','wave','fold']),range(12,34),range(70,115),range(20,85),range(15,50),pick(Object.keys(palettes))]);});
  function snapshot(){const copy=svg.cloneNode(true);copy.setAttribute('width','800');copy.setAttribute('height','620');copy.removeAttribute('id');if(transparent.checked)copy.querySelector('#lab-bg').remove();return new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml;charset=utf-8'});}
  function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
  $('#lab-export').addEventListener('click',()=>{download(snapshot(),'pulso-composicion.svg');status.textContent='SVG preparado.';});
  $('#lab-png').addEventListener('click',async()=>{const button=$('#lab-png');button.disabled=true;status.textContent='Preparando PNG…';const url=URL.createObjectURL(snapshot());try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1240;canvas.getContext('2d').drawImage(image,0,0,1600,1240);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG no disponible');download(blob,'pulso-composicion.png');status.textContent='PNG preparado (1600 × 1240).';}catch(error){status.textContent='No se pudo exportar el PNG. Probá guardar el SVG.';}finally{URL.revokeObjectURL(url);button.disabled=false;}});
  if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;syncLab();},{threshold:.01}).observe($('.lab-stage'));
  document.addEventListener('visibilitychange',syncLab);document.addEventListener('pulso-motion-change',syncLab);motion.addEventListener('change',syncLab);syncLab();
})();
