/* PULSO / GPU displacement. One temporary canvas, native WebGL, no dependency. */
(() => {
  'use strict';
  const stage = document.querySelector('#gallery-stage');
  if (!stage) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const disabled = () => document.documentElement.hasAttribute('data-campaign-transition') || motion.matches || !fine.matches || document.hidden || document.documentElement.classList.contains('motion-paused');
  const canvas = document.createElement('canvas');
  canvas.className = 'gallery-shader'; canvas.setAttribute('aria-hidden','true');
  let gl, program, buffer, texture, locations, art, frame=0, last=0, energy=0, target=0, x=.5,y=.5,px=.5,py=.5,dx=0,dy=0, lastPointer=0, active=false, failed=false;
  const vertex = `attribute vec2 a; varying vec2 uv; void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
  const fragment = `precision mediump float;
    varying vec2 uv; uniform sampler2D uImage; uniform vec2 cursor, direction, cover, aspect; uniform float strength, time;
    void main(){
      vec2 delta=(uv-cursor)*aspect; float radius=length(delta);
      float falloff=exp(-radius*radius*9.0);
      vec2 normal=delta/max(radius,.001);
      float wave=sin(radius*24.0-time*4.0)*.45+.55;
      vec2 shift=(normal*wave*.018+direction*.035)*falloff*strength/aspect;
      vec2 tex=(uv-.5+shift)*cover+.5;
      gl_FragColor=texture2D(uImage,clamp(tex,vec2(.001),vec2(.999)));
    }`;
  function compile(type, source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const err=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(err);}return s;}
  function init(){
    if(gl)return true;if(failed)return false;
    try{
      gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
      if(!gl)throw Error('WebGL no disponible');
      const vs=compile(gl.VERTEX_SHADER,vertex), fs=compile(gl.FRAGMENT_SHADER,fragment);
      program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
      texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      for(const [key,value] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,value);
      locations=Object.fromEntries(['uImage','cursor','direction','cover','aspect','strength','time'].map(n=>[n,gl.getUniformLocation(program,n)]));gl.uniform1i(locations.uImage,0);return true;
    }catch(e){failed=true;release();console.info('PULSO: galería CSS activa.',e.message);return false;}
  }
  function stop(){cancelAnimationFrame(frame);frame=0;active=false;energy=target=0;last=lastPointer=0;dx=dy=0;canvas.remove();if(art)delete art.dataset.gpuLens;art=null;}
  function release(){stop();stage.querySelectorAll('[data-gpu-lens]').forEach(el=>delete el.dataset.gpuLens);if(gl){if(texture)gl.deleteTexture(texture);if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);}gl=null;program=buffer=texture=null;}
  function tick(now){
    frame=0;if(!art||disabled()||art.closest('[data-card]').dataset.position!=='0'){stop();return;}
    const dt=last?Math.min(50,now-last):16;last=now;const smooth=1-Math.exp(-dt/75);
    energy+=(target-energy)*smooth;px+=(x-px)*smooth;py+=(y-py)*smooth;dx*=Math.exp(-dt/150);dy*=Math.exp(-dt/150);
    if(!active&&energy<.012){stop();return;}
    if(active&&now-lastPointer>120)target=.16;
    const w=art.clientWidth,h=art.clientHeight;if(!w||!h){stop();return;}
    const ratio=Math.min(devicePixelRatio||1,1.4,1100/w);const cw=Math.max(1,Math.round(w*ratio)),ch=Math.max(1,Math.round(h*ratio));
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    const image=art.querySelector('img'), ar=w/h, ir=image.naturalWidth/image.naturalHeight;
    gl.viewport(0,0,cw,ch);gl.uniform2f(locations.cover,Math.min(1,ar/ir),Math.min(1,ir/ar));gl.uniform2f(locations.aspect,Math.max(1,ar),Math.max(1,1/ar));
    gl.uniform2f(locations.cursor,px,py);gl.uniform2f(locations.direction,dx,dy);gl.uniform1f(locations.strength,energy);gl.uniform1f(locations.time,(now/1000)%1000);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);canvas.style.opacity='1';
    // If pointer rests, settle to a static image; no idle rendering loop.
    if(active&&now-lastPointer>650){active=false;target=0;}
    frame=requestAnimationFrame(tick);
  }
  function move(event){
    if(disabled()||event.pointerType!=='mouse'||event.target.closest('.gallery-caption,.gallery-open'))return;
    const next=event.currentTarget;if(next.closest('[data-card]').dataset.position!=='0')return;
    const image=next.querySelector('img');if(!image.complete||!image.naturalWidth||!init())return;
    const r=next.getBoundingClientRect();if(!r.width||!r.height)return;
    const nx=Math.min(1,Math.max(0,(event.clientX-r.left)/r.width)), ny=1-Math.min(1,Math.max(0,(event.clientY-r.top)/r.height));
    const now=performance.now();
    if(art!==next){stop();art=next;x=px=nx;y=py=ny;try{gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);}catch(e){stop();return;}if(gl.getError()!==gl.NO_ERROR){stop();return;}art.dataset.gpuLens='true';canvas.style.opacity='0';art.append(canvas);}
    const dt=Math.max(12,now-lastPointer);dx=Math.max(-1,Math.min(1,(nx-x)*180/dt));dy=Math.max(-1,Math.min(1,(ny-y)*180/dt));x=nx;y=ny;lastPointer=now;target=Math.min(1,.30+Math.hypot(dx,dy)*.65);active=true;if(!frame)frame=requestAnimationFrame(tick);
  }
  stage.querySelectorAll('.gallery-art').forEach(el=>{el.addEventListener('pointermove',move);el.addEventListener('pointerleave',()=>{if(art===el){active=false;target=0;}});});
  document.addEventListener('pulso-gallery-change',stop);document.addEventListener('pulso-motion-change',stop);document.addEventListener('visibilitychange',stop);motion.addEventListener('change',stop);fine.addEventListener('change',stop);
  if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{if(!e.isIntersecting)stop();}).observe(stage);
  document.addEventListener('pulso-navigation-start',stop);window.addEventListener('pageswap',stop);window.addEventListener('pagehide',e=>{if(e.persisted)stop();else release();});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;release();});
})();
