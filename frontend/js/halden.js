// Halden-style motion for dinesh-pro landing — own code
const $=(s,c=document)=>c.querySelector(s), $$=(s,c=document)=>[...c.querySelectorAll(s)];
// header hide on scroll down
let lastY=0; const head=$('header');
addEventListener('scroll',()=>{const y=scrollY; head.classList.toggle('hide', y>140 && y>lastY); lastY=y;},{passive:true});
// custom cursor with labels
const cur=$('.cursor');
addEventListener('mousemove',e=>{cur.style.left=e.clientX+'px';cur.style.top=e.clientY+'px';});
$$('[data-cursor]').forEach(el=>{
  el.addEventListener('mouseenter',()=>{cur.textContent=el.dataset.cursor;cur.classList.add('big');});
  el.addEventListener('mouseleave',()=>{cur.textContent='';cur.classList.remove('big');});
});
// reveal on entry
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target);}}),{threshold:.18});
$$('.rv,.mask-line,.gbar').forEach(el=>io.observe(el));
// hero stack: tilt + cycle front image
const stack=$('.stack'); let order=[0,1,2,3];
function paintStack(){
  $$('figure',stack).forEach((f,i)=>{
    const p=order.indexOf(i), rots=[-7,-2,3,7], tx=[-46,-16,14,42];
    f.style.left=(p*21)+'%'; f.style.transform=`rotate(${rots[p]}deg) scale(${.94+p*.02})`;
    f.style.zIndex=p+1;
  });
}
paintStack();
stack.addEventListener('click',()=>{order.push(order.shift());paintStack();});
stack.addEventListener('mousemove',e=>{
  const r=stack.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  stack.style.transform=`perspective(900px) rotateY(${x*7}deg) rotateX(${-y*7}deg)`;
});
stack.addEventListener('mouseleave',()=>stack.style.transform='');
setInterval(()=>{ if(!document.hidden){order.push(order.shift());paintStack();} },4200);
// reel pin: words split + panel grows with scroll progress
const reel=$('.reel'), rwords=$$('.reel-words .w'), rvid=$('.reel-video');
addEventListener('scroll',()=>{
  const r=reel.getBoundingClientRect(), total=reel.offsetHeight-innerHeight;
  const p=Math.min(1,Math.max(0,-r.top/Math.max(1,total)));
  rwords.forEach((w,i)=>{ w.style.transform=`translateX(${(i-1.5)*p*2.2}vw)`; });
  rvid.style.width=(56+p*44)+'%'; rvid.style.borderRadius=(24*(1-p))+'px';
  // manifesto word reveal
  const m=$('.mani-text'); if(m){
    const mr=m.getBoundingClientRect(), mp=Math.min(1,Math.max(0,(innerHeight*.85-mr.top)/(mr.height+innerHeight*.3)));
    const ws=$$('.w',m); const n=Math.floor(mp*ws.length);
    ws.forEach((w,i)=>w.classList.toggle('on',i<n));
  }
  // services pin: step by scroll progress
  const svc=$('.svc'); if(svc){
    const sr=svc.getBoundingClientRect(), st=svc.offsetHeight-innerHeight;
    const sp=Math.min(.999,Math.max(0,-sr.top/Math.max(1,st)));
    setService(Math.floor(sp*SERVICES.length));
  }
},{passive:true});
// services carousel data
const SERVICES=[
 ['Business Websites','Found on Google, trusted in seconds — the site your customers check before they call.'],
 ['Brand & Identity','A look and a voice that stay the same everywhere your business shows up.'],
 ['3D & Animated Sites','Cinematic pages nobody forgets — motion, depth and light, built in code.'],
 ['Online Stores','Bought from without friction — clear products, easy checkout, no dead ends.'],
 ['AI Assistants','Working while you sleep — answers, bookings and follow-ups handled for you.'],
 ['Care & Growth','Updates, fixes and improvements after launch. One call away, not a ticket queue.']
];
let curSvc=-1;
function setService(i){
  if(i===curSvc) return; curSvc=i;
  $$('.svc-img img').forEach((im,j)=>im.classList.toggle('on',j===i));
  $('#svcCount').textContent=String(i+1).padStart(2,'0')+' / 06';
  $('#svcName').textContent=SERVICES[i][0];
  $('#svcDesc').textContent=SERVICES[i][1];
}
setService(0);
// Hyderabad clock (footer)
function clock(){
  const t=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'});
  const el=$('#hydClock'); if(el) el.textContent='Hyderabad '+t;
}
clock(); setInterval(clock,30000);
