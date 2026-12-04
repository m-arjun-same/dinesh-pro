// Halden motion for dinesh-pro landing — v8: native scroll only.
// No Lenis, no GSAP pinning: CSS sticky pins + one light scroll handler.
// Scroll can never jump, lock or lag behind an animation engine.
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];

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
  $('#svcCount').textContent=String(i+1).padStart(2,'0')+' / 06';
  $('#svcName').textContent=SERVICES[i][0];
  $('#svcDesc').textContent=SERVICES[i][1];
  const side=$('.svc-side'); if(side){ side.animate([{opacity:.25,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:450,easing:'cubic-bezier(.8,0,.2,1)'}); }
}
setService(0);

// hero deck: cycle + tilt (transform only, no scroll involvement)
const stack=$('.stack'); let order=[0,1,2,3];
function paintStack(){
  if(!stack) return;
  const rots=[-5,-1.5,2,4.5], ox=[-4,-1.5,2,0], oy=[-5,-6,-3,0];
  $$('figure',stack).forEach((f,i)=>{
    const p=order.indexOf(i);
    f.style.transform=`translate(${ox[p]}%,${oy[p]}%) rotate(${rots[p]}deg)`;
    f.style.zIndex=p+1;
  });
}
paintStack();
if(stack){
  stack.addEventListener('click',()=>{order.push(order.shift());paintStack();});
  setInterval(()=>{ if(!document.hidden){order.push(order.shift());paintStack();} },4600);
}

// reveals
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target);}}),{threshold:.16});
$$('.rv,.gbar,.head-row').forEach(el=>io.observe(el));

// custom cursor (fine pointers only)
if(matchMedia('(pointer:fine)').matches){
  const cur=$('.cursor'); let mx=innerWidth/2,my=innerHeight/2,cx=mx,cy=my;
  addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;});
  (function loop(){ cx+=(mx-cx)*.2; cy+=(my-cy)*.2; if(cur){cur.style.left=cx+'px';cur.style.top=cy+'px';} requestAnimationFrame(loop); })();
  $$('[data-cursor]').forEach(el=>{
    el.addEventListener('mouseenter',()=>{cur.textContent=el.dataset.cursor;cur.classList.add('big');});
    el.addEventListener('mouseleave',()=>{cur.textContent='';cur.classList.remove('big');});
  });
} else { const c=$('.cursor'); if(c) c.style.display='none'; }

// one passive scroll handler: header, reel growth, manifesto words, services step
let lastY=0, ticking=false; const head=$('header');
function onScroll(){
  ticking=false;
  const y=scrollY;
  head.classList.toggle('hide',y>140&&y>lastY); lastY=y;
  // reel: panel grows while its sticky stage is in view
  const reel=$('.reel'), rv=$('.reel-video');
  if(reel&&rv){
    const total=reel.offsetHeight-innerHeight, p=Math.min(1,Math.max(0,-reel.getBoundingClientRect().top/Math.max(1,total)));
    rv.style.width=(56+p*55.6)+'%'; rv.style.marginLeft=(-p*5.6)+'%'; rv.style.borderRadius=(24*(1-p))+'px';
    const ws=$$('.reel-words .w');
    ws.forEach((w,i)=>{ w.style.transform=`translateX(${(i-1.5)*p*3.4}vw)`; });
  }
  // manifesto word reveal
  const m=$('.mani-text');
  if(m){
    const mr=m.getBoundingClientRect(), mp=Math.min(1,Math.max(0,(innerHeight*.85-mr.top)/(mr.height+innerHeight*.35)));
    const ws=$$('.w',m), n=Math.floor(mp*ws.length);
    ws.forEach((w,i)=>w.classList.toggle('on',i<n));
  }
  // gentle parallax on work covers + manifesto photo (transform only)
  $$('[data-plx]').forEach(el=>{
    const r=el.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight) return;
    const off=(r.top+r.height/2-innerHeight/2)*parseFloat(el.dataset.plx);
    el.style.transform=`translateY(${off.toFixed(1)}px)`;
  });
  // services step from sticky scroll distance
  const svc=$('.svc');
  if(svc){
    const total=svc.offsetHeight-innerHeight, sp=Math.min(.999,Math.max(0,-svc.getBoundingClientRect().top/Math.max(1,total)));
    setService(Math.floor(sp*6));
  }
}
addEventListener('scroll',()=>{ if(!ticking){ ticking=true; requestAnimationFrame(onScroll); } },{passive:true});
onScroll();

// footer clock
function clock(){ const t=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'}); const el=$('#hydClock'); if(el) el.textContent='Hyderabad '+t; }
clock(); setInterval(clock,30000);
