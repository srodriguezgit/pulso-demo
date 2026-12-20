(() => {
  'use strict';
  const section=document.querySelector('#estudio'), group=document.querySelector('#studio-wave-lines');
  if(!section||!group)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mouse=matchMedia('(hover:hover) and (pointer:fine)');
  const paths=Array.from({length:18},()=>{const path=document.createElementNS('http://www.w3.org/2000/svg','path');group.append(path);return path;});
  let target={x:780,y:310,a:0}, current={...target}, frame=0;
  const enabled=()=>!reduced.matches&&mouse.matches&&!document.documentElement.classList.contains('motion-paused');
  function draw(){
    paths.forEach((path,i)=>{
      let d='';
      for(let j=0;j<=100;j++){
        const x=380+j*7.5, base=40+i*33+37*Math.sin(x*.007+i*.12)+23*Math.sin(x*.014-i*.07);
        const dist=Math.hypot(x-current.x,base-current.y);
        const y=base+current.a*52*Math.sin(dist*.026)*Math.exp(-dist/170);
        d+=(j?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);
      }
      path.setAttribute('d',d);
    });
  }
  function tick(){frame=0;for(const key of ['x','y','a'])current[key]+=(target[key]-current[key])*.14;draw();if(Math.abs(target.a-current.a)>.003||Math.hypot(target.x-current.x,target.y-current.y)>.5)frame=requestAnimationFrame(tick);}
  function request(){if(!frame)frame=requestAnimationFrame(tick);}
  function reset(){target.a=0;if(!enabled()){cancelAnimationFrame(frame);frame=0;current.a=0;draw();}else request();}
  section.addEventListener('pointermove',e=>{if(!enabled()||e.pointerType!=='mouse')return;const r=section.getBoundingClientRect(),scale=Math.max(r.width/1000,r.height/600);target={x:(e.clientX-r.left-(r.width-1000*scale)/2)/scale,y:(e.clientY-r.top-(r.height-600*scale)/2)/scale,a:1};request();},{passive:true});
  section.addEventListener('pointerleave',reset);document.addEventListener('pulso-motion-change',reset);reduced.addEventListener('change',reset);mouse.addEventListener('change',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;target.a=current.a=0;draw();}});
  draw();
})();
