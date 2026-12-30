/* =====================================================================
   STORY — scroll-driven sunrise scene + text reveals (native scrolling)
   ===================================================================== */
const SV={cv:$('#sv'),c:null,w:0,h:0,dpr:1,layers:[],clouds:[],stars:null,motes:[],cl:null,pS:0,ready:false};
SV.c=SV.cv.getContext('2d',{alpha:false});
const mixc=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const rgb=c=>'rgb('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+')';
const rgba=(c,a)=>'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+a+')';
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);};
const vn=(x,seed)=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return lerp(hash(i+seed*57.3),hash(i+1+seed*57.3),u);};
const ridge=(x,seed)=>.55*(1-Math.abs(2*vn(x,seed)-1))+.3*(1-Math.abs(2*vn(x*2.3+9,seed)-1))+.15*vn(x*5.1,seed);
const SKY={ // [top, mid, horizon] at p = 0, .55, 1
  k:[[[4,8,22],[8,20,52],[20,40,86]],[[14,28,70],[62,62,128],[222,124,98]],[[32,62,122],[168,118,150],[255,204,124]]]};
const MTN={ night:[[26,42,90],[17,30,68],[10,19,44],[4,9,22]],
            dawn:[[124,98,152],[90,72,122],[54,42,80],[24,19,42]],
            day:[[238,164,112],[204,124,88],[134,80,64],[50,31,36]]};
const CLOUDS=[];
function storyLayout(){
  const par=SV.cv.parentElement,w=par.clientWidth,h=par.clientHeight;if(!w||!h)return;
  SV.w=w;SV.h=h;SV.dpr=Math.min(window.devicePixelRatio||1,1.5)*(G.q<.5?.8:1);
  SV.cv.width=Math.round(w*SV.dpr);SV.cv.height=Math.round(h*SV.dpr);
  const step=Math.max(5,w/120);SV.layers=[];
  const bases=[.64,.7,.77,.86],amps=[.24,.18,.13,.09],freq=[1.5,2.3,3.1,4.2];
  for(let i=0;i<4;i++){
    const base=h*bases[i],amp=h*amps[i]*(w<h?.8:1),path=new Path2D();path.moveTo(-10,h+10);
    const pts=[];
    for(let x=-10;x<=w+10;x+=step){const y=base-amp*ridge(x/w*freq[i]*(w<h?.8:1)+i*3.7,i+1);pts.push(x,y);path.lineTo(x,y);}
    path.lineTo(w+10,h+10);path.closePath();
    SV.layers.push({path:path,pts:pts,base:base,amp:amp});
  }
  // stars
  const sc=mkCanvas(w*SV.dpr,h*SV.dpr),x=sc.getContext('2d');x.scale(SV.dpr,SV.dpr);
  const n=clamp(w*h/1400,260,1100);
  for(let i=0;i<n;i++){const r=Math.pow(Math.random(),4)*1.4+.3;x.fillStyle='rgba(255,255,255,'+(.3+Math.random()*.7)+')';x.fillRect(Math.random()*w,Math.random()*h*.72,r*1.4,r*1.4);}
  SV.stars=sc;
  if(!SV.cl)SV.cl=[cloudSprite('30,48,100','14,24,60'),cloudSprite('232,150,150','120,80,130'),cloudSprite('255,226,170','236,150,100')];
  SV.clouds=[];for(let i=0;i<(G.mobile?5:8);i++)SV.clouds.push({x:rnd(0,1),y:rnd(.08,.5),s:rnd(.35,.8),v:rnd(.004,.012),f:Math.random()});
  SV.motes=[];for(let i=0;i<qs(60);i++)SV.motes.push({x:rnd(0,w),y:rnd(0,h),vy:rnd(8,26),ph:rnd(0,TAU),sz:rnd(4,10)});
  SV.ready=true;
}
function skyAt(p){
  const K=SKY.k;let a,b,t;if(p<.55){a=K[0];b=K[1];t=p/.55;}else{a=K[1];b=K[2];t=(p-.55)/.45;}
  t=t*t*(3-2*t);return[mixc(a[0],b[0],t),mixc(a[1],b[1],t),mixc(a[2],b[2],t)];
}
function drawStory(p,dt){
  if(!SV.ready)return;
  const c=SV.c,w=SV.w,h=SV.h;c.setTransform(SV.dpr,0,0,SV.dpr,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  const sk=skyAt(p),hz=h*.74;
  const g=c.createLinearGradient(0,0,0,h*.86);g.addColorStop(0,rgb(sk[0]));g.addColorStop(.5,rgb(sk[1]));g.addColorStop(.9,rgb(sk[2]));g.addColorStop(1,rgb(sk[2]));
  c.fillStyle=g;c.fillRect(0,0,w,h);
  const sa=clamp(1-p*1.5,0,1);
  if(sa>0){c.globalAlpha=sa*.95;c.drawImage(SV.stars,0,0,w,h);c.globalAlpha=1;}
  // sun
  const e=1-Math.pow(1-clamp(p*1.05,0,1),2.2),sx=w*(w<h?.5:.62),sy=lerp(h*.95,h*.55,e),sr=Math.min(w,h)*.07;
  c.globalCompositeOperation='lighter';
  const ga=clamp(p*1.6,0,1);
  if(ga>0){
    const gs=Math.max(w,h)*1.5;c.globalAlpha=ga*.55;c.drawImage(SG[8],sx-gs/2,sy-gs/2,gs,gs);
    c.globalAlpha=ga*.9;const g2=sr*9;c.drawImage(SG[0],sx-g2/2,sy-g2/2,g2,g2);
    const ra=smooth(.2,1,p)*.5;if(ra>0&&G.q>.35){const rs=Math.max(w,h)*2.4;c.save();c.translate(sx,sy);c.rotate(G.rm?0:ST.clock*.02);c.globalAlpha=ra;c.drawImage(RAYS,-rs/2,-rs/2,rs,rs);c.restore();}
    c.globalAlpha=1;
  }
  c.globalCompositeOperation='source-over';
  if(ga>0){const dg=c.createRadialGradient(sx,sy,0,sx,sy,sr);dg.addColorStop(0,'rgba(255,255,235,'+ga+')');dg.addColorStop(.7,'rgba(255,235,170,'+ga+')');dg.addColorStop(1,'rgba(255,215,130,'+(ga*.85)+')');c.fillStyle=dg;c.beginPath();c.arc(sx,sy,sr,0,TAU);c.fill();}
  // clouds
  const wN=Math.max(0,1-p/.5),wD=1-Math.abs(p-.5)/.5,wY=clamp((p-.5)/.5,0,1);
  for(const cl of SV.clouds){
    cl.x+=cl.v*dt*(G.rm?.2:1)*(h/w>1?1.6:1);if(cl.x>1.3)cl.x=-.35;
    const cw=w*cl.s*.9,ch=cw*.37,x=cl.x*w-cw/2,y=cl.y*h;
    [[0,wN*.55],[1,Math.max(0,wD)*.7],[2,wY*.8]].forEach(a=>{if(a[1]>.02){c.globalAlpha=a[1];c.drawImage(SV.cl[a[0]],x,y,cw,ch);}});
  }
  c.globalAlpha=1;
  // mountains with atmospheric haze + warm rim light
  const q=p<.55?p/.55:(p-.55)/.45,A1=p<.55?MTN.night:MTN.dawn,B1=p<.55?MTN.dawn:MTN.day,qq=q*q*(3-2*q);
  for(let i=0;i<4;i++){
    const L2=SV.layers[i],col=mixc(A1[i],B1[i],qq);
    c.save();c.translate(0,(1-p)*(i*5));
    c.fillStyle=rgb(col);c.fill(L2.path);
    if(i<3){const hz2=mixc(sk[2],col,.35),hg=c.createLinearGradient(0,L2.base-L2.amp*.5,0,L2.base+h*.14);hg.addColorStop(0,rgba(hz2,0));hg.addColorStop(1,rgba(hz2,.5-i*.1));c.fillStyle=hg;c.fill(L2.path);}
    if(p>.25&&i<3){c.beginPath();const pts=L2.pts;c.moveTo(pts[0],pts[1]);for(let k=2;k<pts.length;k+=2)c.lineTo(pts[k],pts[k+1]);c.strokeStyle='rgba(255,214,140,'+(smooth(.25,1,p)*(.55-i*.14)).toFixed(3)+')';c.lineWidth=1.3;c.stroke();}
    c.restore();
  }
  // floating golden particles
  c.globalCompositeOperation='lighter';
  const pa=.3+.7*p;
  for(const m of SV.motes){m.y-=m.vy*dt;m.x+=Math.sin(ST.clock*.5+m.ph)*dt*10;if(m.y<-10){m.y=h+10;m.x=rnd(0,w);}
    c.globalAlpha=pa*(.25+.45*(.5+.5*Math.sin(ST.clock*1.2+m.ph)));c.drawImage(GL[0],m.x-m.sz,m.y-m.sz,m.sz*2,m.sz*2);}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
  // soft vignette for legibility
  const vg=c.createLinearGradient(0,0,0,h);vg.addColorStop(0,'rgba(2,6,20,.28)');vg.addColorStop(.35,'rgba(2,6,20,0)');vg.addColorStop(1,'rgba(2,6,20,.12)');
  c.fillStyle=vg;c.fillRect(0,0,w,h);
}

/* ---------- text splitting & reveal observer ---------- */
function splitText(el,mode,start){
  const txt=el.textContent;el.setAttribute('aria-label',txt);el.textContent='';
  let i=start||0;
  if(mode==='words'){
    txt.split(/\s+/).forEach((wd,k,arr)=>{const s=document.createElement('span');s.className='c';s.style.setProperty('--i',i++);s.textContent=wd;s.setAttribute('aria-hidden','true');el.appendChild(s);if(k<arr.length-1)el.appendChild(document.createTextNode(' '));});
  }else{
    txt.split(' ').forEach((wd,k,arr)=>{
      const w=document.createElement('span');w.className='w';w.setAttribute('aria-hidden','true');
      for(const ch of wd){const s=document.createElement('span');s.className='c';s.style.setProperty('--i',i++);s.textContent=ch;w.appendChild(s);}
      el.appendChild(w);if(k<arr.length-1){el.appendChild(document.createTextNode(' '));}
    });
  }
  return i;
}
function initSplits(){
  document.querySelectorAll('#story .split').forEach(el=>splitText(el,el.dataset.mode||'chars'));
  const h=$('#hny');let k=0;
  [...h.children].forEach(sp=>{k=splitText(sp,'chars',k);sp.removeAttribute('aria-label');});
}
let storyIO=null;
function initReveal(){
  if(!('IntersectionObserver' in window)){document.querySelectorAll('#story .rv').forEach(e=>{e.classList.add('in');e.querySelectorAll('.split').forEach(s=>s.classList.add('in'));});return;}
  storyIO=new IntersectionObserver(es=>{
    es.forEach(en=>{
      const el=en.target,keep=el.dataset.keep;
      const set=on=>{el.classList.toggle('in',on);el.querySelectorAll('.split').forEach(s=>s.classList.toggle('in',on));if(el.classList.contains('split'))el.classList.toggle('in',on);};
      if(en.isIntersecting)set(true);else if(!keep)set(false);
    });
  },{rootMargin:'-26% 0px -26% 0px',threshold:0});
  document.querySelectorAll('#story .rv').forEach(e=>storyIO.observe(e));
}
function resetStoryDom(){
  document.querySelectorAll('#story .in').forEach(e=>e.classList.remove('in'));
}
