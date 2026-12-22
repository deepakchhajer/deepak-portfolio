(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-ready');
  const menu = document.querySelector('.menu-toggle'), nav = document.querySelector('.site-nav');
  const setMenu = open => { if (!menu || !nav) return; menu.setAttribute('aria-expanded',String(open)); menu.setAttribute('aria-label',open?'Close navigation':'Open navigation'); nav.classList.toggle('is-open',open); };
  menu?.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
  nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu?.getAttribute('aria-expanded')==='true'){setMenu(false);menu.focus();}});
  document.addEventListener('click',e=>{if(nav&&menu&&!nav.contains(e.target)&&!menu.contains(e.target))setMenu(false);});
  const year=document.querySelector('#year');if(year)year.textContent=String(new Date().getFullYear());
  document.querySelectorAll('.tool-logo').forEach(img=>img.addEventListener('error',()=>img.closest('.tool-logo-surface')?.classList.add('logo-unavailable'),{once:true}));
  const progress=document.querySelector('.scroll-progress span');
  const updateProgress=()=>{if(!progress)return;const range=document.documentElement.scrollHeight-innerHeight;progress.style.transform=`scaleX(${range>0?scrollY/range:0})`;};
  updateProgress();addEventListener('scroll',updateProgress,{passive:true});addEventListener('resize',updateProgress);
  if(!reduced){let glowPending=false;addEventListener('pointermove',e=>{if(glowPending)return;glowPending=true;requestAnimationFrame(()=>{document.body.style.setProperty('--pointer-x',e.clientX+'px');document.body.style.setProperty('--pointer-y',e.clientY+'px');glowPending=false;});},{passive:true});}
  const navLinks=[...(nav?.querySelectorAll('a[href^="#"]')||[])];
  if('IntersectionObserver'in window&&navLinks.length){const sectionObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(!entry.isIntersecting)return;navLinks.forEach(link=>{const active=link.hash==='#'+entry.target.id;link.classList.toggle('is-current',active);if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});}),{rootMargin:'-28% 0px -62% 0px'});navLinks.forEach(link=>{const target=document.querySelector(link.hash);if(target)sectionObserver.observe(target);});}
  const reveals=document.querySelectorAll('.reveal');
  if('IntersectionObserver'in window&&!reduced){const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}}),{threshold:.08});reveals.forEach(el=>observer.observe(el));}else reveals.forEach(el=>el.classList.add('is-visible'));
  document.querySelectorAll('[data-tilt]').forEach(el=>{if(reduced||!matchMedia('(pointer:fine)').matches)return;const heroObject=el.classList.contains('hero-object');el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;if(heroObject)el.style.animationPlayState='paused';el.style.transform=heroObject?`rotateY(${-15+x*8}deg) rotateX(${8-y*8}deg) translateY(-4px)`:`perspective(700px) rotateY(${x*12}deg) rotateX(${-y*12}deg) translateY(-4px) scale(1.015)`;});el.addEventListener('pointerleave',()=>{el.style.transform='';if(heroObject)el.style.animationPlayState='running';});});
  const cards=[...document.querySelectorAll('.gallery-card')],filters=[...document.querySelectorAll('.filter-button')],status=document.querySelector('.gallery-status'),expandGallery=document.querySelector('.gallery-expand'),galleryGrid=document.querySelector('.gallery-grid');
  cards.forEach((card,index)=>card.style.setProperty('--gallery-index',String(index)));
  expandGallery?.addEventListener('click',()=>{galleryGrid?.classList.add('is-expanded');expandGallery.setAttribute('aria-expanded','true');expandGallery.hidden=true;if(status)status.textContent='Showing all 20 thumbnails.';});
  filters.forEach(btn=>btn.addEventListener('click',()=>{const key=btn.dataset.filter;let shown=0;galleryGrid?.classList.add('is-expanded');if(expandGallery){expandGallery.hidden=true;expandGallery.setAttribute('aria-expanded','true');}cards.forEach(card=>{card.hidden=key!=='all'&&card.dataset.category!==key;if(!card.hidden)shown++;});filters.forEach(f=>{const active=f===btn;f.classList.toggle('is-active',active);f.setAttribute('aria-pressed',String(active));});if(status)status.textContent=`Showing ${shown} ${shown===1?'thumbnail':'thumbnails'}.`;}));
  const dialog=document.querySelector('.lightbox'),preview=document.querySelector('.lightbox-image'),caption=document.querySelector('.lightbox-caption'),counter=document.querySelector('.lightbox-counter');
  const close=dialog?.querySelector('.lightbox-close'),prev=dialog?.querySelector('.lightbox-prev'),next=dialog?.querySelector('.lightbox-next');let active=0,returnFocus=null;
  const visible=()=>cards.filter(c=>!c.hidden);
  const show=i=>{const list=visible();if(!list.length)return;active=(i+list.length)%list.length;const card=list[active],img=card.querySelector('img');preview.src=card.dataset.image;preview.alt=img.alt;caption.textContent=card.dataset.title;counter.textContent=`${active+1} / ${list.length}`;};
  const open=card=>{returnFocus=card;dialog.hidden=false;document.body.style.overflow='hidden';show(visible().indexOf(card));close.focus();};
  const shut=()=>{dialog.hidden=true;document.body.style.overflow='';preview.removeAttribute('src');returnFocus?.focus();};
  cards.forEach(card=>card.addEventListener('click',()=>open(card)));close?.addEventListener('click',shut);prev?.addEventListener('click',()=>show(active-1));next?.addEventListener('click',()=>show(active+1));
  dialog?.addEventListener('click',e=>{if(e.target===dialog)shut();});
  document.addEventListener('keydown',e=>{if(!dialog||dialog.hidden)return;if(e.key==='Escape')shut();if(e.key==='ArrowLeft')show(active-1);if(e.key==='ArrowRight')show(active+1);if(e.key==='Tab'){const items=[close,prev,next].filter(el=>el&&!el.disabled);const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
})();
