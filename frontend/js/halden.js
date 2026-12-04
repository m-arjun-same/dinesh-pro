// Halden motion system for dinesh-pro landing — own code, GSAP + Lenis driven
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- services data / switching (used by pin + fallback) ----
const SERVICES=[
 ['Business Websites','Found on Google, trusted in seconds — the site your customers check before they call.'],
 ['Brand & Identity','A look and a voice that stay the same everywhere your business shows up.'],
 ['Websites & Products','Designed, engineered and verified live — not a template with your name pasted in.'],
 ['Motion & 3D','Cinematic pages nobody forgets — motion, depth and light, built in code.'],
 ['Online Stores','Bought from without friction — clear products, easy checkout, no dead ends.'],
 ['AI Assistants','Working while you sleep — answers, bookings and follow-ups handled for you.']
];
let curSvc=-1;
function setService(i){
  if(i===curSvc||i<0||i>5) return; curSvc=i;
  $$('.svc-img img').forEach((im,j)=>im.classList.toggle('on',j===i));
  const n=$('#svcName'),d=$('#svcDesc'),c=$('#svcCount');
  if(window.gsap&&n){gsap.fromTo([n,d],{y:26,opacity:0},{y:0,opacity:1,duration:.55,ease:'power3.out',stagger:.06});}
  c.textContent=String(i+1).padStart(2,'0')+' / 06'; n.textContent=SERVICES[i][0]; d.textContent=SERVICES[i][1];
}
setService(0);

// ---- hero stack paint / cycle ----
const stack=$('.stack'); let order=[0,1,2,3];
function paintStack(){
  if(!stack) return;
  $$('figure',stack).forEach((f,i)=>{
    const p=order.indexOf(i), rots=[-7,-2,3,7];
    f.style.left=(p*18)+'%';
    f.dataset.rot=rots[p];
    if(!window.gsap) f.style.transform=`rotate(${rots[p]}deg) scale(${.94+p*.02})`;
    f.style.zIndex=p+1;
  });
}
paintStack();
if(stack){
  stack.addEventListener('click',()=>{order.push(order.shift());paintStack();animateStack();});
  stack.addEventListener('mousemove',e=>{
    const r=stack.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    if(window.gsap) gsap.to(stack,{rotationY:x*7,rotationX:-y*7,transformPerspective:900,duration:.5});
    else stack.style.transform=`perspective(900px) rotateY(${x*7}deg) rotateX(${-y*7}deg)`;
  });
  stack.addEventListener('mouseleave',()=>{ if(window.gsap) gsap.to(stack,{rotationX:0,rotationY:0,duration:.6}); else stack.style.transform=''; });
  setInterval(()=>{ if(!document.hidden){order.push(order.shift());paintStack();animateStack();} },4600);
}
function animateStack(){
  if(!window.gsap||!stack) return;
  $$('figure',stack).forEach(f=>gsap.to(f,{rotation:parseFloat(f.dataset.rot||0),scale:.96,duration:.7,ease:'power3.out'}));
}

// ---- custom cursor, lerped ----
const cur=$('.cursor'); let mx=innerWidth/2,my=innerHeight/2,cx=mx,cy=my;
addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;});
(function loop(){ cx+=(mx-cx)*.18; cy+=(my-cy)*.18; if(cur){cur.style.left=cx+'px';cur.style.top=cy+'px';} requestAnimationFrame(loop); })();
$$('[data-cursor]').forEach(el=>{
  el.addEventListener('mouseenter',()=>{cur.textContent=el.dataset.cursor;cur.classList.add('big');});
  el.addEventListener('mouseleave',()=>{cur.textContent='';cur.classList.remove('big');});
});

// ---- header hide ----
let lastY=0; const head=$('header');
addEventListener('scroll',()=>{const y=scrollY; head.classList.toggle('hide',y>140&&y>lastY); lastY=y;},{passive:true});

// ---- footer clock ----
function clock(){ const t=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'}); const el=$('#hydClock'); if(el) el.textContent='Hyderabad '+t; }
clock(); setInterval(clock,30000);

if(!window.gsap||reduced){
  const iv=$('.intro'); if(iv) iv.style.display='none';
  // fallback: simple reveals, scroll-driven pins via CSS sticky
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target);}}),{threshold:.18});
  $$('.rv,.mask-line,.gbar').forEach(el=>io.observe(el));
  addEventListener('scroll',()=>{
    const m=$('.mani-text'); if(m){ const mr=m.getBoundingClientRect(),mp=Math.min(1,Math.max(0,(innerHeight*.85-mr.top)/(mr.height+innerHeight*.3))); const ws=$$('.w',m); const n=Math.floor(mp*ws.length); ws.forEach((w,i)=>w.classList.toggle('on',i<n)); }
    const svc=$('.svc'); if(svc){ const sr=svc.getBoundingClientRect(),st=svc.offsetHeight-innerHeight; const sp=Math.min(.999,Math.max(0,-sr.top/Math.max(1,st))); setService(Math.floor(sp*SERVICES.length)); }
    const reel=$('.reel'),rv2=$('.reel-video');
    if(reel&&rv2){ const r=reel.getBoundingClientRect(),total=reel.offsetHeight-innerHeight; const p=Math.min(1,Math.max(0,-r.top/Math.max(1,total))); rv2.style.width=(56+p*44)+'%'; }
  },{passive:true});
}else{
  document.documentElement.classList.add('gsap-on');
  gsap.registerPlugin(ScrollTrigger);
  // Lenis smooth scroll on the GSAP ticker
  let lenis=null;
  if(window.Lenis){ lenis=new Lenis({lerp:.09,smoothWheel:true}); lenis.on('scroll',ScrollTrigger.update); gsap.ticker.add(t=>lenis.raf(t*1000)); gsap.ticker.lagSmoothing(0); }
  $$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{ const t=$(a.getAttribute('href')); if(t&&lenis){e.preventDefault(); lenis.scrollTo(t,{offset:0,duration:1.4});} }));

  // hero intro: overlay words sweep, then stack flies in, intro + giant rise
  if(lenis) lenis.stop();
  const tl=gsap.timeline({defaults:{ease:'power3.out'},onComplete:()=>{ if(lenis) lenis.start(); }});
  tl.from('.intro p',{yPercent:60,opacity:0,duration:.8,ease:'power4.out'})
    .from('.intro small',{opacity:0,y:14,duration:.5},'-=.4')
    .to('.intro',{yPercent:-100,duration:.85,ease:'power4.inOut',delay:.55});
  tl.from('.hero-intro',{y:40,opacity:0,duration:.9},.15)
    .from('.stack figure',{y:120,opacity:0,rotation:14,stagger:.13,duration:1.05,ease:'power4.out'},'-=.5')
    .from('.hero .giant',{yPercent:46,duration:1.1,ease:'power4.out'},'-=.8')
    .from('header',{y:-30,opacity:0,duration:.7},'-=.7')
    .from('.scroll-cue',{opacity:0,duration:.5},'-=.3');
  animateStack();
  gsap.to('.scroll-cue',{y:8,repeat:-1,yoyo:true,duration:.9,ease:'sine.inOut'});
  // hero parallax on scroll
  gsap.to('.stack',{yPercent:-8,scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  gsap.to('.hero .giant',{yPercent:8,scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});

  // heading mask reveals
  $$('.h2,.cta-h').forEach(h=>{ gsap.from(h,{yPercent:60,opacity:0,duration:1,ease:'power3.out',scrollTrigger:{trigger:h,start:'top 86%'}}); });
  // generic reveals with stagger groups
  $$('.rv').forEach(el=>{ gsap.fromTo(el,{y:44,opacity:0},{y:0,opacity:1,duration:.9,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 88%'}}); });

  // reel pin: words split, panel grows to full-bleed
  const reelTl=gsap.timeline({scrollTrigger:{trigger:'.reel',start:'top top',end:'+=110%',scrub:.6,pin:'.reel-sticky',anticipatePin:1}});
  reelTl.to('.reel-words .w:nth-child(1)',{xPercent:-46,duration:1},0)
        .to('.reel-words .w:nth-child(2)',{xPercent:-14,duration:1},0)
        .to('.reel-words .w:nth-child(3)',{xPercent:16,duration:1},0)
        .to('.reel-words .w:nth-child(4)',{xPercent:48,duration:1},0)
        .fromTo('.reel-video',{width:'56%',borderRadius:24},{width:'111.2%',x:'-5.6%',borderRadius:0,duration:1,ease:'power2.inOut'},0)
        .fromTo('.reel-video img',{scale:1.18},{scale:1,duration:1},0)
        .fromTo('.reel-video figcaption',{opacity:0,y:20},{opacity:1,y:0,duration:.4},.65);

  // manifesto: word-by-word colour scrub + photo parallax
  const ws=$$('.mani-text .w');
  if(ws.length) gsap.to(ws,{color:'#080708',stagger:.06,ease:'none',scrollTrigger:{trigger:'.mani-text',start:'top 78%',end:'bottom 45%',scrub:.4}});
  gsap.fromTo('.mani-photo img',{yPercent:-8,scale:1.12},{yPercent:8,scale:1.12,ease:'none',scrollTrigger:{trigger:'.mani-photo',start:'top bottom',end:'bottom top',scrub:true}});
  gsap.from('.stat',{y:36,opacity:0,stagger:.08,duration:.7,ease:'power3.out',scrollTrigger:{trigger:'.stats',start:'top 85%'}});

  // work + journal: clip reveal, inner image settles
  $$('.work-card,.jcard').forEach((card,i)=>{
    const fig=$('figure',card), img=$('img',card);
    gsap.fromTo(fig,{clipPath:'inset(24% 10% 24% 10% round 18px)',opacity:0,y:50},{clipPath:'inset(0% 0% 0% 0% round 18px)',opacity:1,y:0,duration:1.25,delay:(i%2)*.12,ease:'power3.out',scrollTrigger:{trigger:card,start:'top 90%'}});
    if(img) gsap.fromTo(img,{scale:1.28},{scale:1,duration:1.2,ease:'power3.out',scrollTrigger:{trigger:card,start:'top 88%'}});
  });
  // clients: cells rise in stagger
  gsap.from('.client',{y:54,opacity:0,stagger:.07,duration:.8,ease:'power3.out',scrollTrigger:{trigger:'.clients-grid',start:'top 85%'}});
  // gantt bars grow with scrub
  $$('.gbar').forEach((b,i)=>gsap.fromTo(b,{scaleX:0},{scaleX:1,duration:.6,ease:'power2.out',scrollTrigger:{trigger:'.gantt',start:'top 82%'},delay:i*.12}));
  // services pin: 6 steps, image panel tilts mid-change
  ScrollTrigger.create({trigger:'.svc',start:'top top',end:'+=260%',pin:'.svc-sticky',scrub:.5,
    onUpdate:self=>{ const i=Math.min(5,Math.floor(self.progress*6)); if(i!==curSvc){ setService(i); gsap.fromTo('.svc-img',{rotation:-1.6},{rotation:0,duration:.6,ease:'power2.out'}); } }});
  // quotes parallax
  gsap.fromTo('.quote-feat figure img',{yPercent:-6,scale:1.1},{yPercent:6,scale:1.1,ease:'none',scrollTrigger:{trigger:'.quote-feat',start:'top bottom',end:'bottom top',scrub:true}});
  // footer giant rises in
  gsap.from('footer .giant',{yPercent:34,duration:1,ease:'power3.out',scrollTrigger:{trigger:'footer',start:'top 92%'}});
  addEventListener('load',()=>ScrollTrigger.refresh());
}
