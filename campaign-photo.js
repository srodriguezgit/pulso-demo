/* Editorial photograph, optional and local. Never imply a real campaign. */
(() => {
 const page=document.querySelector('[data-campaign]'), data=window.PULSO_PHOTOS?.[page?.dataset.campaign];
 if(!page||!data)return;
 const section=page.querySelector('.case-mockup');if(!section)return;
 const info={ruido:['En vivo','La energía de estar ahí','Cultura compartida a través del sonido. Una referencia fotográfica para el lenguaje de RUIDO.'],nudo:['Origen','El ritual del café','Textura, materia y temperatura como punto de partida de la identidad.'],trama:['Ciudad','La geometría cotidiana','Ritmo, repetición y espacio como referencias para el sistema modular.']}[page.dataset.campaign];
 const figure=document.createElement('figure');figure.className='campaign-photo';
 const media=document.createElement('div');media.className='campaign-photo-media';
 const image=new Image();image.alt=data.alt;image.decoding='async';image.loading='lazy';image.fetchPriority='low';if(data.width&&data.height){image.width=data.width;image.height=data.height;}media.append(image);
 const copy=document.createElement('div');copy.className='campaign-photo-copy';const label=document.createElement('p');label.className='eyebrow';label.textContent=info[0]+' / Referencia visual';const title=document.createElement('h2');title.textContent=info[1];const text=document.createElement('p');text.textContent=info[2];copy.append(label,title,text);
 const credit=document.createElement('figcaption');const link=document.createElement('a');link.href=data.source;link.target='_blank';link.rel='noopener noreferrer';link.textContent=data.author+' · CC0 / Wikimedia Commons';credit.append('Fotografía de referencia, no registro de la campaña ficticia. ',link);
 figure.append(media,copy,credit);section.append(figure);image.addEventListener('error',()=>figure.remove(),{once:true});image.src='../assets/'+data.file;
})();
