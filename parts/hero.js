/* =====================================================================
   HERO — the cinematic scene (canvas 2D)
   ===================================================================== */
const cv=$('#cv'), cx=cv.getContext('2d',{alpha:false});
let W=1,H=1,DPR=1,S=1;
const L={pos:[],portrait:false};
const SP={};
let BG=null; const BGM=28;
let GL=[],SG=[],SM=[],GLINT=null,RAYS=null;
let WORD26=null,WORD27=null,ROCK=null,LR=120;
let TW=[],MO=[];
const T_GATHER=2.3, T_REV=4.7;

const ST={phase:'idle',t:0,tb:0,clock:0,shake:0,flash:0,rflash:0,lu:0,fl:{},cnt:{idx:-1,half:-1,burst:false},celebT:-1,fwT:0};
const live=$('#live'); const say=s=>{live.textContent='';setTimeout(()=>{live.textContent=s;},30);};

/* ---------- particle pool (struct of arrays) ---------- */
class Pool{
  constructor(n){this.n=n;this.i=0;const F=()=>new Float32Array(n);
    this.x=F();this.y=F();this.vx=F();this.vy=F();this.life=F();this.max=F();this.sz=F();this.szv=F();this.drag=F();this.gr=F();this.a=F();
    this.col=new Uint8Array(n);this.fl=new Uint8Array(n);}
  add(x,y,vx,vy,life,sz,szv,drag,gr,a,col,fl){
    const i=this.i;this.i=(i+1)%this.n;
    this.x[i]=x;this.y[i]=y;this.vx[i]=vx;this.vy[i]=vy;this.life[i]=life;this.max[i]=life;this.sz[i]=sz;this.szv[i]=szv;this.drag[i]=drag;this.gr[i]=gr;this.a[i]=a;this.col[i]=col;this.fl[i]=fl||0;
  }
  step(dt){
    const n=this.n,life=this.life,x=this.x,y=this.y,vx=this.vx,vy=this.vy,drag=this.drag,gr=this.gr;
    for(let i=0;i<n;i++){
      if(life[i]<=0)continue;
      life[i]-=dt; if(life[i]<=0)continue;
      const k=1-Math.min(.95,drag[i]*dt);
      vx[i]*=k; vy[i]=vy[i]*k+gr[i]*dt;
      x[i]+=vx[i]*dt; y[i]+=vy[i]*dt;
    }
  }
  clear(){this.life.fill(0);}
}
const PA=new Pool(3200), PS=new Pool(520), PF=new Pool(2600);
const LT=[], RINGS=[], SHELLS=[], FWQ=[], SL=[];
const CHP=[];for(let i=0;i<150;i++)CHP.push({on:false,x:0,y:0,vx:0,vy:0,rot:0,vr:0,sz:0,life:0,max:1,ph:0});
const CHIPC=['#fff1b0','#ffd66b','#f1b43e','#cf8f22','#9b6212','#ffe9a0','#ffc94d','#7d4c0d'];
let DG=[]; const SHD=[]; const SH={cache:[],n:0};
const ROC={on:false,u:0,x:0,y:0,ang:0,sc:1,power:0,trail:[],acc:0,sacc:0,tx:0,ty:-1};
const B={x:0,y:0};
let GPn=0,GP={};

/* ---------- layout & sprite construction ---------- */
function buildStatic(){
  GL=PAL.map(c=>glowSprite(c,true,64)); SG=PAL.map(c=>glowSprite(c,false,128));
  SM=[smokeSprite('92,84,86'),smokeSprite('176,118,50'),smokeSprite('70,66,74')];
  GLINT=glintSprite(); RAYS=raysSprite();
}
function makeWord(items){
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  items.forEach(it=>{x0=Math.min(x0,it.x-it.sp.cw/2);x1=Math.max(x1,it.x+it.sp.cw/2);y0=Math.min(y0,it.y-it.sp.ch/2);y1=Math.max(y1,it.y+it.sp.ch/2);});
  const c=mkCanvas((x1-x0)*DPR,(y1-y0)*DPR),x=c.getContext('2d');
  items.forEach(it=>x.drawImage(it.sp.cv,(it.x-it.sp.cw/2-x0)*DPR,(it.y-it.sp.ch/2-y0)*DPR));
  return{cv:c,shine:mkCanvas(c.width,c.height),x:x0,y:y0,w:x1-x0,h:y1-y0,cx:(x0+x1)/2,cy:(y0+y1)/2};
}
function buildBG(){
  const w=W+BGM*2,h=H+BGM*2;
  BG=mkCanvas(w*DPR,h*DPR);const x=BG.getContext('2d');x.scale(DPR,DPR);
  const sky=x.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#01030a');sky.addColorStop(.45,'#030a1d');sky.addColorStop(.8,'#07173a');sky.addColorStop(1,'#0e2352');
  x.fillStyle=sky;x.fillRect(0,0,w,h);
  for(let i=0;i<6;i++){
    const px=rnd(0,w),py=rnd(0,h*.8),r=rnd(.25,.6)*Math.max(w,h)*.5;
    const g=x.createRadialGradient(px,py,0,px,py,r);
    const col=i%2?'40,70,170':'70,40,140';
    g.addColorStop(0,'rgba('+col+',.10)');g.addColorStop(1,'rgba('+col+',0)');x.fillStyle=g;x.fillRect(0,0,w,h);
  }
  const wg=x.createRadialGradient(w/2,h*1.04,0,w/2,h*1.04,h*.75);
  wg.addColorStop(0,'rgba(255,150,50,.2)');wg.addColorStop(.5,'rgba(255,130,40,.06)');wg.addColorStop(1,'rgba(255,120,40,0)');
  x.fillStyle=wg;x.fillRect(0,0,w,h);
  // thousands of stars (with a milky-way band)
  let cnt=clamp(w*h/620,900,G.mobile?1800:3600);
  const ang=-.45,ca=Math.cos(ang),sa=Math.sin(ang),diag=Math.hypot(w,h);
  for(let i=0;i<cnt;i++){
    let px,py;
    if(Math.random()<.38){const u=rnd(-.5,.5)*diag,v=(Math.random()+Math.random()+Math.random()-1.5)*h*.22;px=w/2+u*ca-v*sa;py=h/2+u*sa+v*ca;}
    else{px=rnd(0,w);py=rnd(0,h);}
    const r=Math.pow(Math.random(),5)*1.5+.3,a=.3+Math.random()*.7,t=Math.random();
    x.fillStyle=t<.7?'rgba(255,255,255,'+a+')':t<.86?'rgba(255,230,170,'+a+')':'rgba(170,200,255,'+a+')';
    if(r<.75)x.fillRect(px,py,r*1.5,r*1.5);else{x.beginPath();x.arc(px,py,r,0,TAU);x.fill();}
  }
  for(let i=0;i<46;i++){
    const px=rnd(0,w),py=rnd(0,h*.85),r=rnd(6,13);
    const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,.75)');g.addColorStop(.25,'rgba(210,225,255,.22)');g.addColorStop(1,'rgba(200,220,255,0)');
    x.fillStyle=g;x.fillRect(px-r,py-r,r*2,r*2);
  }
  const vg=x.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.hypot(w,h)*.55);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.6)');x.fillStyle=vg;x.fillRect(0,0,w,h);
}
function layout(){
  const hero=$('#hero'); W=hero.clientWidth||innerWidth; H=hero.clientHeight||innerHeight; S=Math.min(W,H);
  DPR=Math.min(window.devicePixelRatio||1,G.mobile?1.75:2);
  cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  const portrait=H/W>1.1; L.portrait=portrait; document.body.classList.toggle('portrait',portrait);
  const gm=glyphMetrics(),cwF=gm.cw+.06,asc=gm.asc;
  let fs;
  if(!portrait){fs=Math.min(W*.86/(4*cwF),H*.36/asc);L.cy=H*.44;}
  else{fs=Math.min(W*.86/(2*cwF),H*.38/(2*asc+.16));L.cy=H*.40;}
  L.fs=fs;L.cellW=fs*cwF;L.cellH=fs*asc;L.gap=fs*.16;
  L.bh=portrait?2*L.cellH+L.gap:L.cellH;L.top=L.cy-L.bh/2;L.bottom=L.cy+L.bh/2;
  for(let i=0;i<4;i++){
    if(!portrait)L.pos[i]={x:W/2+(i-1.5)*L.cellW,y:L.cy};
    else{const c=i%2,r=i>>1;L.pos[i]={x:W/2+(c-.5)*L.cellW,y:L.cy+(r-.5)*(L.cellH+L.gap)};}
  }
  SP.d2=metalSprite('2',fs,L.cellW,DPR);SP.d0=metalSprite('0',fs,L.cellW,DPR);SP.d6=metalSprite('6',fs,L.cellW,DPR);SP.d7=metalSprite('7',fs,L.cellW,DPR);
  SP.digits26=[SP.d2,SP.d0,SP.d2,SP.d6];
  const fsC=Math.min(fs*1.12,H*.5/asc,W*.7/cwF);
  ['3','2','1'].forEach(n=>{SP['n'+n]=metalSprite(n,fsC,fsC*cwF,DPR);SP['n'+n].pts=null;});
  WORD26=makeWord(SP.digits26.map((sp,i)=>({sp:sp,x:L.pos[i].x,y:L.pos[i].y})));
  WORD27=makeWord([SP.d2,SP.d0,SP.d2,SP.d7].map((sp,i)=>({sp:sp,x:L.pos[i].x,y:L.pos[i].y})));
  L.glp=sampleWord(WORD27,16);
  LR=clamp(S*.24,110,230);ROCK=rocketSprite(LR,DPR);
  SH.cache=[];SH.n=0;
  buildBG();
  TW=[];for(let i=0;i<qs(140);i++)TW.push({x:rnd(0,W),y:rnd(0,H*.9),ph:rnd(0,TAU),sp:rnd(.6,2.4),sz:rnd(2.5,6)});
  MO=[];for(let i=0;i<qs(34);i++)MO.push({x:rnd(0,W),y:rnd(0,H),vy:rnd(6,20),ph:rnd(0,TAU),sz:rnd(4,9)});
  // DOM placement
  const lab=$('#label'),bs=$('#beginSlot'),hint=$('#hint'),hny=$('#hny'),exp=$('#expSlot');
  lab.style.top=Math.max(14,L.top-clamp(H*.065,26,56))+'px';
  const bt=L.bottom+clamp(H*.07,26,80);bs.style.top=bt+'px';hint.style.top=(bt+54+22)+'px';
  const hf=!portrait?Math.min(W*.84/13.7,H*.075,86):Math.min(W*.84/7.9,H*.07,62);
  hny.style.fontSize=hf+'px';hny.style.top=(L.bottom+L.fs*.1)+'px';
  exp.style.bottom=Math.max(22,H*.045)+'px';
}

/* ---------- number dust (countdown disintegration) ---------- */
function numberDust(n){
  const sp=SP['n'+n]; if(!sp)return;
  if(!sp.pts){const d=sp.cv.getContext('2d').getImageData(0,0,sp.w,sp.h).data,pts=[];for(let y=0;y<sp.h;y+=3)for(let x=0;x<sp.w;x+=3)if(d[(y*sp.w+x)*4+3]>230)pts.push(x,y);sp.pts=pts;}
  const cnt=qs(190),np=sp.pts.length/2; if(!np)return;
  for(let i=0;i<cnt;i++){
    const k=((Math.random()*np)|0)*2, ox=(sp.pts[k]-sp.w/2)/DPR, oy=(sp.pts[k+1]-sp.h/2)/DPR;
    const x=W/2+ox,y=L.cy+oy, r=Math.hypot(ox,oy)||1;
    PA.add(x,y,ox/r*rnd(10,90)+rnd(-40,40),oy/r*rnd(10,70)+rnd(-170,-30),rnd(.7,1.4),rnd(4,10),-3,1.1,-30,rnd(.7,1),[0,0,8,1,2][(Math.random()*5)|0],Math.random()<.4?2:0);
  }
}

/* ---------- rocket ---------- */
function rpos(u){
  const P0=[W*.28,H*1.07],P3=[W/2,L.cy],P1=[W*.06,H*.6],P2=[W*.5+W*.22,L.cy+H*.3];
  const m=1-u,a=m*m*m,b=3*m*m*u,c=3*m*u*u,d=u*u*u;
  const x=a*P0[0]+b*P1[0]+c*P2[0]+d*P3[0],y=a*P0[1]+b*P1[1]+c*P2[1]+d*P3[1];
  const da=3*m*m,db=6*m*u,dc=3*u*u;
  const tx=da*(P1[0]-P0[0])+db*(P2[0]-P1[0])+dc*(P3[0]-P2[0]),ty=da*(P1[1]-P0[1])+db*(P2[1]-P1[1])+dc*(P3[1]-P2[1]);
  const l=Math.hypot(tx,ty)||1;return{x:x,y:y,tx:tx/l,ty:ty/l};
}
function startLaunch(){
  ST.phase='launch';ST.t=0;ST.lu=0;ROC.on=true;ROC.trail.length=0;ROC.u=0;ROC.power=0;ROC.acc=0;ROC.sacc=0;
  A.ignition();A.rise(2.4);say('Launch');
}
function updLaunch(dt){
  ST.t+=dt;const IG=.62,D=2.35,t=ST.t;
  let u=0,tau=0;
  if(t>IG){tau=Math.min(1,(t-IG)/D);u=tau*tau*(1.35-.35*tau);}
  ST.lu=tau;ROC.u=u;ROC.power=Math.min(1,t/IG);
  const p=rpos(u);ROC.x=p.x;ROC.y=p.y;ROC.tx=p.tx;ROC.ty=p.ty;
  ROC.ang=Math.atan2(p.ty,p.tx)+Math.PI/2;
  ROC.sc=lerp(1.12,.82,u);
  if(t<IG){ROC.x+=(Math.random()-.5)*2;ROC.y+=(Math.random()-.5)*2;}
  // exhaust emission
  const dx=Math.sin(ROC.ang),dy=-Math.cos(ROC.ang),nd=LR*.47*ROC.sc;
  const nx=ROC.x-dx*nd,ny=ROC.y-dy*nd,px=-dy,py=dx;
  ROC.acc+=dt*(70+110*ROC.power)*G.q*(G.rm?.6:1);
  while(ROC.acc>=1){ROC.acc--;
    const sp=rnd(140,460)*(.6+u);
    PA.add(nx+rnd(-5,5),ny+rnd(-5,5),-dx*sp+px*rnd(-130,130),-dy*sp+py*rnd(-130,130),rnd(.35,1.0),rnd(6,14),-4,1.4,S*.22,rnd(.7,1),[0,0,8,2,1][(Math.random()*5)|0],1);}
  ROC.sacc+=dt*(34*G.q+10);
  while(ROC.sacc>=1){ROC.sacc--;
    PS.add(nx+rnd(-6,6),ny+rnd(-6,6),-dx*rnd(10,70)+rnd(-30,30),-dy*rnd(10,70)+rnd(-30,30),rnd(1.4,2.6),rnd(26,44),rnd(70,130),.9,-6,rnd(.28,.5),Math.random()<.3?1:0,0);}
  if(t<IG+.2&&Math.random()<.9){ // ignition billows
    const n=G.q>.5?3:1;for(let i=0;i<n;i++)PS.add(ROC.x+rnd(-.3,.3)*LR,H+4,rnd(-240,240),rnd(-70,-10),rnd(1.8,3),rnd(50,90),rnd(90,170),1.4,-8,rnd(.4,.7),Math.random()<.4?1:0,0);}
  ROC.trail.push({x:nx,y:ny,age:0});
  if(u>.25&&G.q>.45&&!G.rm){ // speed streaks
    const n=Math.random()<.7?1:0;for(let i=0;i<n;i++)SL.push({x:rnd(0,W),y:rnd(0,H),vx:-dx*(900+1600*u),vy:-dy*(900+1600*u),len:rnd(.05,.12),life:.28,max:.28});}
  if(tau>=1)boom();
}
function updRocketTrail(dt){
  const T=ROC.trail;for(let i=T.length-1;i>=0;i--){T[i].age+=dt;if(T[i].age>1.5)T.splice(0,i+1),i=-1;}
  for(let i=SL.length-1;i>=0;i--){const s=SL[i];s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.life<=0)SL.splice(i,1);}
}

/* ---------- explosion ---------- */
function ensureShards(i){
  if(!SH.cache[i])SH.cache[i]=makeShards(SP.digits26[i],G.q<.55?4:5,G.q<.55?5:6);
  return SH.cache[i];
}
function boom(){
  ST.phase='boom';ST.tb=0;ROC.on=false;ST.flash=1;ST.shake=1;ST.fl={sh:[0,0,0,0]};ST.fwT=1e9;
  B.x=W/2;B.y=L.cy;A.explosion();say('2026 destroyed');
  const n=qs(280);
  for(let i=0;i<n;i++){const a=rnd(0,TAU),v=S*(.08+1.25*Math.pow(Math.random(),1.7));
    PA.add(B.x,B.y,Math.cos(a)*v,Math.sin(a)*v,rnd(.7,2.3),rnd(7,18),-5,1.1,S*.35,1,[0,0,8,1,2][(Math.random()*5)|0],Math.random()<.5?1:0);}
  for(let i=0;i<qs(28);i++){const a=rnd(0,TAU),r=Math.random()*L.cellW*1.6;
    PS.add(B.x+Math.cos(a)*r,B.y+Math.sin(a)*r*.6,Math.cos(a)*rnd(40,180),Math.sin(a)*rnd(30,140)-20,rnd(2.4,4.6),rnd(90,170),rnd(90,220),1.3,-10,rnd(.4,.65),i%2?1:0,0);}
  RINGS.push({x:B.x,y:B.y,t:0,dur:1.1,maxR:Math.hypot(W,H)*.62,lw:16,c:1},{x:B.x,y:B.y,t:-.09,dur:1.3,maxR:Math.hypot(W,H)*.5,lw:9,c:0},{x:B.x,y:B.y,t:-.2,dur:1.5,maxR:Math.hypot(W,H)*.4,lw:5,c:8});
  LT.push({x:B.x,y:B.y,s:S*2.6,col:8,a:.9,life:1.3,max:1.3});
  for(const c of CHP){ if(Math.random()>G.q*(G.rm?.6:1))continue;const a=rnd(0,TAU),v=S*rnd(.2,1.1);
    c.on=true;c.x=B.x+rnd(-1,1)*L.cellW;c.y=B.y+rnd(-.5,.5)*L.cellH;c.vx=Math.cos(a)*v;c.vy=Math.sin(a)*v-S*.2;c.rot=rnd(0,TAU);c.vr=rnd(-14,14);c.sz=rnd(3,9);c.life=c.max=rnd(2.2,5);c.ph=rnd(0,TAU);}
  const dirs=[[-.8,-.9],[.75,-1],[-.95,.4],[.85,.6]],mags=[1.15,1.3,.95,1.2],vrs=[-5,4.4,-6.2,3.6],vscs=[-.35,1,-.2,.85],shT=[.34,.48,.4,.58];
  DG=L.pos.map((p,i)=>({i:i,sp:SP.digits26[i],x:p.x,y:p.y,vx:dirs[i][0]*S*mags[i]*.9,vy:dirs[i][1]*S*mags[i]*.9,rot:0,vr:vrs[i],sc:1,vsc:vscs[i],alive:true,shT:shT[i]}));
}
function shatter(d){
  d.alive=false;const list=ensureShards(d.i);const cs=Math.cos(d.rot),sn=Math.sin(d.rot);
  for(const sh of list){
    const ox=sh.ox*d.sc,oy=sh.oy*d.sc,wx=d.x+ox*cs-oy*sn,wy=d.y+ox*sn+oy*cs;
    const rd=Math.hypot(wx-d.x,wy-d.y)||1,ux=(wx-d.x)/rd,uy=(wy-d.y)/rd,kick=S*rnd(.08,.5);
    const t=Math.random();let gf,drag,life;
    if(t<.58){gf=1;drag=.15;life=rnd(3,5.2);}else if(t<.8){gf=.35;drag=.6;life=rnd(4.5,7.5);}else{gf=.05;drag=1.3;life=rnd(8,13);}
    SHD.push({sh:sh,x:wx,y:wy,vx:d.vx*.75+ux*kick+rnd(-.06,.06)*S,vy:d.vy*.75+uy*kick-S*rnd(0,.2),rot:d.rot,vr:d.vr*.6+rnd(-9,9),sc:d.sc,vsc:rnd(-.15,.3),life:life,max:life,gf:gf,drag:drag,heat:1,ht:gf<.1?rnd(2.5,4.5):rnd(1.2,2.8)});
  }
  const n=qs(70);for(let i=0;i<n;i++){const a=rnd(0,TAU),v=S*rnd(.1,.8);PA.add(d.x,d.y,Math.cos(a)*v+d.vx*.3,Math.sin(a)*v+d.vy*.3,rnd(.5,1.5),rnd(6,13),-4,1.3,S*.3,1,[0,8,1,2][(Math.random()*4)|0],Math.random()<.5?1:0);}
  for(let i=0;i<qs(5);i++)PS.add(d.x+rnd(-20,20),d.y+rnd(-20,20),rnd(-60,60),rnd(-60,40),rnd(1.5,3),rnd(60,110),rnd(60,120),1.2,-8,rnd(.3,.5),i%2,0);
  LT.push({x:d.x,y:d.y,s:S*.9,col:8,a:.5,life:.5,max:.5});
  A.sparkle();A.sparkle();
}
function updBoom(dt){
  ST.tb+=dt;const tb=ST.tb;
  for(const d of DG){ if(!d.alive)continue;
    d.vy+=S*.75*dt;d.vx*=1-.35*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.rot+=d.vr*dt;d.sc=clamp(d.sc+d.vsc*dt,.4,2.4);
    if(Math.random()<.9)PA.add(d.x+rnd(-20,20),d.y+rnd(-20,20),rnd(-40,40),rnd(-40,40),rnd(.3,.7),rnd(8,16),-6,1.5,60,.8,[8,2,0][(Math.random()*3)|0],1);
    if(tb>=d.shT)shatter(d);
  }
  for(let i=SHD.length-1;i>=0;i--){const s=SHD[i];
    s.life-=dt;if(s.life<=0||s.y>H+180||s.x<-220||s.x>W+220){SHD[i]=SHD[SHD.length-1];SHD.pop();continue;}
    s.vy+=S*.75*s.gf*dt;const k=1-Math.min(.95,s.drag*dt);s.vx*=k;s.vy*=k;s.x+=s.vx*dt;s.y+=s.vy*dt;s.rot+=s.vr*dt;
    s.sc=clamp(s.sc+s.vsc*dt,.4,2.4);s.vsc*=1-1.5*dt;s.vr*=1-.25*dt;s.heat=Math.max(0,s.heat-dt/s.ht);
    if(s.heat>.3&&Math.random()<dt*5*G.q*s.heat)PA.add(s.x,s.y,rnd(-30,30),rnd(-30,30),rnd(.4,.9),rnd(5,10),-3,1,40,.9,8,0);
  }
  for(const c of CHP){ if(!c.on)continue;c.life-=dt;if(c.life<=0){c.on=false;continue;}
    c.vy+=S*.8*dt;c.vx*=1-.3*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.rot+=c.vr*dt;c.ph+=dt*9; if(c.y>H+60)c.on=false;}
  const fl=ST.fl;
  if(tb>=T_GATHER&&!fl.gather){fl.gather=1;initGather();A.riser(2.4);}
  if(tb>=T_REV-1.05&&!fl.fwStart){fl.fwStart=1;finale(tb);}
  if(tb>=T_REV&&!fl.reveal){fl.reveal=1;reveal();}
  if(tb>=T_REV+.9&&!fl.hny){fl.hny=1;$('#hny').classList.add('in');say('Happy New Year 2027');}
  ST.celebT=tb-T_REV;
  // continuous fireworks
  if(tb>=T_REV-.2){ST.fwT-=dt;if(ST.fwT<=0){ST.fwT=rnd(.28,.72)/Math.max(.55,G.q);if(SHELLS.length<9)spawnShell();}}
  for(let i=FWQ.length-1;i>=0;i--){if(tb>=FWQ[i].at){const f=FWQ.splice(i,1)[0];spawnShell(f.x,f.y,f.type);}}
}
function reveal(){
  ST.rflash=1;A.reveal();A.setMode('celeb');
  RINGS.push({x:W/2,y:L.cy,t:0,dur:1.7,maxR:Math.hypot(W,H)*.6,lw:6,c:0});
  LT.push({x:W/2,y:L.cy,s:S*2.2,col:0,a:.55,life:1.3,max:1.3});
  ST.fwT=.6;
}

/* ---------- 2027 gather ---------- */
function sampleWord(wd,n){
  const sc=Math.min(1,300/wd.cv.width),sw=Math.max(40,Math.round(wd.cv.width*sc)),sh=Math.max(20,Math.round(wd.cv.height*sc));
  const t=mkCanvas(sw,sh),x=t.getContext('2d');x.drawImage(wd.cv,0,0,sw,sh);
  const d=x.getImageData(0,0,sw,sh).data,pts=[];
  for(let y=0;y<sh;y++)for(let xx=0;xx<sw;xx++)if(d[(y*sw+xx)*4+3]>225)pts.push(xx,y);
  const out=[],np=pts.length/2;
  for(let i=0;i<n;i++){const k=((Math.random()*np)|0)*2;out.push(wd.x+(pts[k]+Math.random())/sw*wd.w,wd.y+(pts[k+1]+Math.random())/sh*wd.h);}
  return out;
}
function initGather(){
  const n=qs(1900),pts=sampleWord(WORD27,n);GPn=n;
  const F=()=>new Float32Array(n);
  GP={sx:F(),sy:F(),cx:F(),cy:F(),tx:F(),ty:F(),dl:F(),du:F(),sz:F(),ph:F(),c:new Uint8Array(n)};
  const R=Math.hypot(W,H)/2;
  for(let i=0;i<n;i++){
    const a=rnd(0,TAU),r=rnd(.35,.95)*R,sx=W/2+Math.cos(a)*r,sy=L.cy+Math.sin(a)*r;
    GP.sx[i]=sx;GP.sy[i]=sy;GP.tx[i]=pts[i*2];GP.ty[i]=pts[i*2+1];
    const mx=(sx+GP.tx[i])/2,my=(sy+GP.ty[i])/2,sw=rnd(-.5,.5)*r,dx=GP.tx[i]-sx,dy=GP.ty[i]-sy,dl=Math.hypot(dx,dy)||1;
    GP.cx[i]=mx-dy/dl*sw;GP.cy[i]=my+dx/dl*sw;GP.dl[i]=rnd(0,.9);GP.du[i]=rnd(1.3,1.9);GP.sz[i]=rnd(3,7);GP.ph[i]=rnd(0,TAU);GP.c[i]=[0,0,8,1][i%4];
  }
}

/* ---------- fireworks ---------- */
function spawnShell(x,ty,type){
  const sx=x!=null?x:rnd(.07,.93)*W, apex=ty!=null?ty:rnd(.1,.5)*H;
  const types=['peony','peony','ring','willow','crackle','double'];
  SHELLS.push({x:sx,x0:sx,y:H+10,y0:H+10,ty:apex,drift:rnd(-.05,.05)*W,p:0,dur:rnd(.85,1.2),type:type||types[(Math.random()*types.length)|0],c1:[0,3,4,5,6,7,9,2][(Math.random()*8)|0],c2:[0,1,8,6,4][(Math.random()*5)|0]});
  A.shell((sx/W-.5)*1.6);
}
function finale(tb){
  const f=[[.2,.28,'peony'],[.8,.25,'double'],[.5,.14,'willow'],[.33,.4,'ring'],[.68,.37,'crackle'],[.1,.2,'willow'],[.9,.18,'peony'],[.5,.3,'double']];
  f.forEach((e,i)=>FWQ.push({at:tb+i*.17,x:e[0]*W,y:e[1]*H,type:e[2]}));
}
function burst(x,y,type,c1,c2){
  const base={peony:96,ring:74,willow:84,double:110,crackle:78}[type]||90;
  const n=Math.max(16,Math.round(base*G.q*(G.rm?.6:1)*(W<600?.8:1)));
  const V=S*(type==='willow'?.36:.42)*rnd(.85,1.1),trail=G.q>.5?1:0;
  const tilt=rnd(0,Math.PI),ey=rnd(.35,1),ct=Math.cos(tilt),st=Math.sin(tilt);
  for(let i=0;i<n;i++){
    let vx,vy,life=rnd(1.2,1.9),col=c1,fl=trail,sz=rnd(10,16),gr=S*.1,drag=1.55;
    const a=type==='ring'?i/n*TAU:rnd(0,TAU);
    let v=V*(type==='ring'?1:rnd(.78,1));
    if(type==='double'&&i%3===0){v*=.55;col=c2;}
    if(type==='willow'){col=i%4?0:8;life=rnd(2.2,3.3);gr=S*.17;drag=1.3;sz=rnd(9,13);}
    if(type==='crackle'){fl|=2;life=rnd(1.4,2.3);col=i%3?c1:1;}
    if(type==='peony'&&i%5===0)col=c2;
    vx=Math.cos(a)*v;vy=Math.sin(a)*v;
    if(type==='ring'){const rx=vx*ct-vy*ey*st,ry=vx*st+vy*ey*ct;vx=rx;vy=ry;}
    PF.add(x,y,vx,vy,life,sz,-5,drag,gr,.95,col,fl);
  }
  LT.push({x:x,y:y,s:S*1.5,col:c1,a:.3,life:.8,max:.8});
  A.burst(clamp((x/W-.5)*1.6,-.9,.9),type==='willow'||type==='double'?1.2:1);
}
function updFW(dt){
  for(let i=SHELLS.length-1;i>=0;i--){const s=SHELLS[i];
    s.p+=dt/s.dur;const e=1-Math.pow(1-Math.min(1,s.p),2);
    s.x=s.x0+s.drift*e;s.y=lerp(s.y0,s.ty,e);
    PF.add(s.x+rnd(-1.5,1.5),s.y,rnd(-20,20),rnd(30,90),rnd(.3,.6),rnd(5,9),-2,1,40,.8,Math.random()<.5?0:8,0);
    if(s.p>=1){SHELLS.splice(i,1);burst(s.x,s.y,s.type,s.c1,s.c2);}
  }
  for(let i=LT.length-1;i>=0;i--){LT[i].life-=dt;if(LT[i].life<=0)LT.splice(i,1);}
  for(let i=RINGS.length-1;i>=0;i--){RINGS[i].t+=dt;if(RINGS[i].t>RINGS[i].dur)RINGS.splice(i,1);}
}

/* ---------- timeline ---------- */
function updCount(dt){
  ST.t+=dt;const t=ST.t,idx=Math.min(2,Math.floor(t)),n=3-idx,c=ST.cnt;
  if(idx!==c.idx){c.idx=idx;c.burst=false;A.count(n);say(String(n));}
  const half=Math.floor(t*2);if(half!==c.half){c.half=half;if(half%2===1)A.tick();}
  if(t-idx>.66&&!c.burst){c.burst=true;numberDust(n);}
  if(t>=3)startLaunch();
}
function prepShards(){ if(SH.n<4&&SP.d2){ensureShards(SH.n);SH.n++;} }
function update(dt){
  ST.clock+=dt;
  if(ST.shake>0)ST.shake=Math.max(0,ST.shake-dt/.95);
  if(ST.flash>0)ST.flash=Math.max(0,ST.flash-dt/.6);
  if(ST.rflash>0)ST.rflash=Math.max(0,ST.rflash-dt/.9);
  if(ST.phase==='idle'||ST.phase==='count'||ST.phase==='launch')prepShards();
  if(ST.phase==='count')updCount(dt);
  else if(ST.phase==='launch')updLaunch(dt);
  else if(ST.phase==='boom')updBoom(dt);
}
/* particle simulation (only while hero visible) */
function simulate(dt){
  PA.step(dt);PS.step(dt);PF.step(dt);updRocketTrail(dt);updFW(dt);
  for(const m of MO){m.y-=m.vy*dt;m.x+=Math.sin(ST.clock*.6+m.ph)*dt*8;if(m.y<-10){m.y=H+10;m.x=rnd(0,W);}}
}

/* ---------- drawing ---------- */
function drawAdd(p){
  const c=cx;c.globalCompositeOperation='lighter';
  const n=p.n,life=p.life;
  for(let i=0;i<n;i++){
    const l=life[i];if(l<=0)continue;const k=l/p.max[i];
    let al=p.a[i]*Math.min(1,k*2.2);
    if(p.fl[i]&2)al*=.5+.5*Math.sin(l*42+i*1.7);
    if(al<.02)continue;
    const s=p.sz[i]+p.szv[i]*(1-k),spr=GL[p.col[i]],x=p.x[i],y=p.y[i];
    c.globalAlpha=al>1?1:al;c.drawImage(spr,x-s/2,y-s/2,s,s);
    if(p.fl[i]&1){const s2=s*.72;c.globalAlpha=al*.5;c.drawImage(spr,x-p.vx[i]*.024-s2/2,y-p.vy[i]*.024-s2/2,s2,s2);const s3=s*.5;c.globalAlpha=al*.26;c.drawImage(spr,x-p.vx[i]*.05-s3/2,y-p.vy[i]*.05-s3/2,s3,s3);}
  }
  c.globalAlpha=1;
}
function drawSmoke(p){
  const c=cx;c.globalCompositeOperation='source-over';
  for(let i=0;i<p.n;i++){
    const l=p.life[i];if(l<=0)continue;const k=l/p.max[i],u=1-k;
    const al=p.a[i]*smooth(0,.1,u)*Math.pow(k,1.15);if(al<.01)continue;
    const s=p.sz[i]+p.szv[i]*u;c.globalAlpha=al;c.drawImage(SM[p.col[i]],p.x[i]-s/2,p.y[i]-s/2,s,s);
  }
  c.globalAlpha=1;
}
function drawSpr(sp,x,y,rot,sc,al){
  const c=cx;c.globalAlpha=al;
  if(rot||sc!==1){c.save();c.translate(x,y);c.rotate(rot);c.scale(sc,sc);c.drawImage(sp.cv,-sp.cw/2,-sp.ch/2,sp.cw,sp.ch);c.restore();}
  else c.drawImage(sp.cv,x-sp.cw/2,y-sp.ch/2,sp.cw,sp.ch);
  c.globalAlpha=1;
}
function shineWord(wd,pos,a){
  const s=wd.shine.getContext('2d'),w=wd.cv.width,h=wd.cv.height;
  s.globalCompositeOperation='source-over';s.setTransform(1,0,0,1,0,0);s.clearRect(0,0,w,h);
  const bw=w*.2,x=lerp(-bw-h*.3,w+bw,pos);
  s.save();s.transform(1,0,-.3,1,h*.3*.5,0);
  const g=s.createLinearGradient(x-bw,0,x+bw,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,250,215,.95)');g.addColorStop(1,'rgba(255,255,255,0)');
  s.fillStyle=g;s.fillRect(x-bw,-5,bw*2,h+10);s.restore();
  s.globalCompositeOperation='destination-in';s.drawImage(wd.cv,0,0);
  cx.globalCompositeOperation='lighter';cx.globalAlpha=a;cx.drawImage(wd.shine,wd.x,wd.y,wd.w,wd.h);cx.globalAlpha=1;
}
function drawHero(){
  const c=cx,clock=ST.clock,ph=ST.phase;
  c.setTransform(DPR,0,0,DPR,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  let shx=0,shy=0,zoom=1;
  if(!G.rm){
    if(ST.shake>0){const a=ST.shake*ST.shake*15*(S/800);shx=(Math.random()-.5)*2*a;shy=(Math.random()-.5)*2*a;}
    if(ph==='launch'){const a=(ST.t<.62?.7:.7+2.4*ST.lu)*(S/800);shx+=(Math.random()-.5)*a;shy+=(Math.random()-.5)*a;zoom=1+.04*smooth(0,1,ST.lu);}
  }
  c.save();c.translate(W/2+shx,H/2+shy);c.scale(zoom,zoom);c.translate(-W/2,-H/2);
  // sky
  const dx=G.rm?0:Math.sin(clock*.05)*12,dy=G.rm?0:Math.cos(clock*.04)*7;
  c.drawImage(BG,-BGM+dx,-BGM+dy,W+BGM*2,H+BGM*2);
  c.globalCompositeOperation='lighter';
  if(G.q>.4){for(let i=0;i<3;i++){const fx=W*(.2+.3*i)+Math.sin(clock*.07+i*2)*W*.08,fy=H*(.3+.25*((i+1)%3));c.globalAlpha=.07;c.drawImage(SG[5],fx-W*.4,fy-H*.3,W*.8,H*.6);}}
  for(const t of TW){c.globalAlpha=.25+.75*(.5+.5*Math.sin(clock*t.sp+t.ph));const s=t.sz*(G.rm?1:1+.2*Math.sin(clock*t.sp+t.ph));c.drawImage(GL[1],t.x-s,t.y-s,s*2,s*2);}
  for(const m of MO){c.globalAlpha=(.25+.45*(.5+.5*Math.sin(clock*1.3+m.ph)))*(ph==='idle'||ph==='count'?1:.7);c.drawImage(GL[0],m.x-m.sz,m.y-m.sz,m.sz*2,m.sz*2);}
  // lights
  for(const l of LT){const k=l.life/l.max;c.globalAlpha=l.a*Math.pow(k,1.4);c.drawImage(SG[l.col],l.x-l.s/2,l.y-l.s/2,l.s,l.s);}
  c.globalAlpha=1;
  drawSmoke(PS);
  drawAdd(PF);
  // god rays behind 2027
  const wa=ph==='boom'?smooth(4.1,5.0,ST.tb):0;
  if(wa>0&&G.q>.35){
    const rs=Math.max(W,H)*(G.q>.6?2.3:1.6);c.globalCompositeOperation='lighter';
    c.save();c.translate(WORD27.cx,WORD27.cy);c.rotate(G.rm?0:clock*.04);c.globalAlpha=.34*wa*(.8+.2*Math.sin(clock*.9));c.drawImage(RAYS,-rs/2,-rs/2,rs,rs);
    if(!G.rm){c.rotate(-clock*.085);c.globalAlpha*=.6;c.drawImage(RAYS,-rs/2,-rs/2,rs,rs);}c.restore();
    c.globalAlpha=.4*wa;const gs=Math.max(WORD27.w,WORD27.h)*1.6;c.drawImage(SG[0],WORD27.cx-gs/2,WORD27.cy-gs/2,gs,gs);c.globalAlpha=1;
  }
  c.globalCompositeOperation='source-over';
  // 2026 whole
  if(ph==='idle'||ph==='count'||ph==='launch'){
    let a=1;if(ph==='count')a=lerp(1,.6,smooth(0,.6,ST.t));else if(ph==='launch')a=lerp(.6,1,smooth(0,2.4,ST.t));
    for(let i=0;i<4;i++){const p=L.pos[i],by=(ph==='idle'&&!G.rm)?Math.sin(clock*.8+i*.9)*2.2:0;drawSpr(SP.digits26[i],p.x,p.y+by,0,1,a);}
    if(ph==='idle'){
      c.globalCompositeOperation='lighter';c.globalAlpha=.06+.05*Math.sin(clock*1.1);
      for(let i=0;i<4;i++){const p=L.pos[i],sp=SP.digits26[i];c.drawImage(sp.cv,p.x-sp.cw/2,p.y-sp.ch/2,sp.cw,sp.ch);}
      c.globalAlpha=1;c.globalCompositeOperation='source-over';
      if(!G.rm&&G.q>.4){const cyc=clock%5.5;if(cyc<1.5)shineWord(WORD26,cyc/1.5,.65);c.globalCompositeOperation='source-over';}
    }
  }
  if(ph==='boom'){
    for(const d of DG)if(d.alive){drawSpr(d.sp,d.x,d.y,d.rot,d.sc,1);}
    // shards: glow pass
    c.globalCompositeOperation='lighter';
    for(const s of SHD){if(s.heat<.03)continue;const fa=Math.min(1,s.life/s.max/.3),gs=s.sh.r*s.sc*3.2;c.globalAlpha=s.heat*.8*fa;c.drawImage(SG[8],s.x-gs/2,s.y-gs/2,gs,gs);}
    c.globalCompositeOperation='source-over';
    for(const s of SHD){const fa=Math.min(1,s.life/s.max/.3);c.globalAlpha=fa*(s.gf<.1?.8:1);
      c.save();c.translate(s.x,s.y);c.rotate(s.rot);c.scale(s.sc,s.sc);c.drawImage(s.sh.cv,-s.sh.px/DPR,-s.sh.py/DPR,s.sh.bw/DPR,s.sh.bh/DPR);c.restore();}
    c.globalAlpha=1;
    // metal chips
    for(const k of CHP){if(!k.on)continue;const sh=Math.cos(k.ph),fa=Math.min(1,k.life/k.max/.3);
      c.globalAlpha=fa;c.fillStyle=CHIPC[((Math.abs(Math.sin(k.rot*2+k.ph))*7.99)|0)];
      c.save();c.translate(k.x,k.y);c.rotate(k.rot);c.scale(1,Math.max(.15,Math.abs(sh)));c.fillRect(-k.sz,-k.sz*.5,k.sz*2,k.sz);c.restore();}
    c.globalAlpha=1;
    // 2027
    if(wa>0){
      const pulse=1+(G.rm?0:.006*Math.sin(clock*1.6)),sc=pulse*(1+(1-wa)*.1);
      c.save();c.translate(WORD27.cx,WORD27.cy);c.scale(sc,sc);c.translate(-WORD27.cx,-WORD27.cy);
      c.globalAlpha=wa;c.drawImage(WORD27.cv,WORD27.x,WORD27.y,WORD27.w,WORD27.h);
      c.globalCompositeOperation='lighter';c.globalAlpha=wa*(.14+.1*Math.sin(clock*2));c.drawImage(WORD27.cv,WORD27.x,WORD27.y,WORD27.w,WORD27.h);
      c.globalAlpha=1;
      if(wa>.9&&G.q>.4){const cyc=(ST.tb-T_REV)%3.6;if(cyc>=0&&cyc<1.4)shineWord(WORD27,cyc/1.4,.8);
        if(!G.rm){c.globalCompositeOperation='lighter';for(let i=0;i<10;i++){const v=Math.max(0,Math.sin(clock*1.7+i*2.3));const gs=(26+i%3*14)*v;if(gs<4)continue;c.globalAlpha=v*.9;c.drawImage(GLINT,L.glp[i*2]-gs,L.glp[i*2+1]-gs,gs*2,gs*2);}c.globalAlpha=1;}}
      c.restore();
    }
    // gathering particles
    if(GPn&&wa<1){
      const g=ST.tb-T_GATHER;c.globalCompositeOperation='lighter';
      if(g>0){const ea=smooth(0,2.3,g)*(1-smooth(2.2,2.8,g))*.45,es=S*1.1;c.globalAlpha=ea;c.drawImage(SG[0],WORD27.cx-es/2,WORD27.cy-es/2,es,es);}
      for(let i=0;i<GPn;i++){
        const lg=g-GP.dl[i];if(lg<=0)continue;
        const p=Math.min(1,lg/GP.du[i]),q=1-Math.pow(1-p,3),m=1-q;
        const x=m*m*GP.sx[i]+2*m*q*GP.cx[i]+q*q*GP.tx[i],y=m*m*GP.sy[i]+2*m*q*GP.cy[i]+q*q*GP.ty[i];
        let al=(.25+.75*p)*(1-wa);if(p>=1)al*=.65+.35*Math.sin(clock*8+GP.ph[i]);
        if(al<.03)continue;const s=GP.sz[i]*(1+(1-p)*1.1)*2.2;
        c.globalAlpha=al;c.drawImage(GL[GP.c[i]],x-s/2,y-s/2,s,s);
      }
      c.globalAlpha=1;
    }
  }
  // rocket + trail
  if(ph==='launch'||ROC.trail.length){
    c.globalCompositeOperation='lighter';c.lineCap='round';
    const T=ROC.trail,rw=LR*.2;
    for(let i=1;i<T.length;i++){
      const a=T[i-1],b=T[i],k=1-b.age/1.4;if(k<=0)continue;
      c.lineCap='butt';c.lineWidth=rw*k*2.4+2;c.strokeStyle='rgba(255,150,40,'+(k*.2).toFixed(3)+')';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
      c.lineCap='round';c.lineWidth=rw*k*.8+1;c.strokeStyle=k>.55?'rgba(255,238,175,'+(k*.9).toFixed(3)+')':'rgba(255,170,60,'+(k*.9).toFixed(3)+')';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
    }
    for(const s of SL){const k=s.life/s.max,l=s.len;c.strokeStyle='rgba(255,236,190,'+(k*.28).toFixed(3)+')';c.lineWidth=1.2;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(s.x-s.vx*l,s.y-s.vy*l);c.stroke();}
  }
  drawAdd(PA);
  if(ph==='launch'&&ROC.on){
    const rx=ROC.x,ry=ROC.y;c.globalCompositeOperation='lighter';
    c.globalAlpha=.4*ROC.power;const g1=S*1.5;c.drawImage(SG[0],rx-g1/2,ry-g1/2,g1,g1);
    c.globalAlpha=.55*ROC.power*(1-ST.lu*.4);const g2=S*2;c.drawImage(SG[8],W/2-g2/2,H-g2*.28,g2,g2*.56);
    c.globalAlpha=1;
    c.save();c.translate(rx,ry);c.rotate(ROC.ang);c.scale(ROC.sc,ROC.sc);
    const ny=LR*142/300,fl=LR*(.85+.9*ROC.power)*(.88+.24*Math.random()),fw=LR*.095;
    let g=c.createLinearGradient(0,ny,0,ny+fl);g.addColorStop(0,'rgba(255,235,170,.95)');g.addColorStop(.3,'rgba(255,165,45,.75)');g.addColorStop(1,'rgba(255,80,10,0)');
    c.fillStyle=g;c.beginPath();c.moveTo(-fw,ny);c.quadraticCurveTo(-fw*1.2,ny+fl*.5,0,ny+fl);c.quadraticCurveTo(fw*1.2,ny+fl*.5,fw,ny);c.closePath();c.fill();
    g=c.createLinearGradient(0,ny,0,ny+fl*.55);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,220,130,0)');
    c.fillStyle=g;c.beginPath();c.moveTo(-fw*.5,ny);c.quadraticCurveTo(-fw*.6,ny+fl*.28,0,ny+fl*.55);c.quadraticCurveTo(fw*.6,ny+fl*.28,fw*.5,ny);c.closePath();c.fill();
    const gs=LR*1.5;c.globalAlpha=.85*ROC.power;c.drawImage(GL[0],-gs/2,ny-gs*.35,gs,gs*.9);c.globalAlpha=1;
    c.globalCompositeOperation='source-over';
    c.drawImage(ROCK.cv,-ROCK.w/DPR/2,-ROCK.h/DPR/2,ROCK.w/DPR,ROCK.h/DPR);
    c.restore();
  }
  // explosion core + shockwaves
  c.globalCompositeOperation='lighter';
  if(ph==='boom'&&ST.tb<1.4){
    const k=ST.tb/1.4,s1=S*(.3+2.1*eOut(k));c.globalAlpha=Math.pow(1-k,1.6)*.95;c.drawImage(GL[1],B.x-s1/2,B.y-s1/2,s1,s1);
    const s2=S*(.5+2.8*eOut(k));c.globalAlpha=Math.pow(1-k,1.3)*.6;c.drawImage(SG[2],B.x-s2/2,B.y-s2/2,s2,s2);
  }
  for(const r of RINGS){if(r.t<0)continue;const p=r.t/r.dur,rad=r.maxR*eOut(p);
    c.globalAlpha=Math.pow(1-p,1.5)*.9;c.lineWidth=r.lw*(1-p)+1.5;c.strokeStyle='rgb('+PAL[r.c]+')';c.beginPath();c.arc(r.x,r.y,rad,0,TAU);c.stroke();
    c.globalAlpha=Math.pow(1-p,2)*.25;c.lineWidth=r.lw*(1-p)*4+3;c.stroke();}
  c.globalAlpha=1;
  // countdown number
  if(ph==='count'&&ST.t<3){
    const t=ST.t,idx=Math.min(2,Math.floor(t)),lt=t-idx,sp=SP['n'+(3-idx)];
    const sIn=eOut(clamp(lt/.32,0,1));let sc=G.rm?lerp(1.12,1,sIn):lerp(1.7,1,sIn),al=clamp(lt/.14,0,1);
    if(lt>.66){const p=(lt-.66)/.34;al*=1-p;sc*=1+p*.07;}
    const y=L.cy;
    c.globalCompositeOperation='source-over';
    const vg=c.createRadialGradient(W/2,y,0,W/2,y,sp.ch*.95);vg.addColorStop(0,'rgba(2,5,14,'+(.6*al).toFixed(3)+')');vg.addColorStop(1,'rgba(2,5,14,0)');c.fillStyle=vg;c.fillRect(0,0,W,H);
    c.globalCompositeOperation='lighter';
    const gs=sp.ch*2.3;c.globalAlpha=.5*al;c.drawImage(SG[0],W/2-gs/2,y-gs/2,gs,gs);
    if(lt<.7){const p=lt/.7;c.globalAlpha=(1-p)*.45*(G.rm?.5:1);c.lineWidth=3;c.strokeStyle='rgb(255,210,120)';c.beginPath();c.arc(W/2,y,sp.ch*(.3+1.1*eOut(p)),0,TAU);c.stroke();}
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    drawSpr(sp,W/2,y,0,sc,al);
  }
  c.restore();
  // flashes (no strobing: single soft decay)
  c.setTransform(DPR,0,0,DPR,0,0);
  if(ST.flash>0){c.globalCompositeOperation='lighter';c.globalAlpha=Math.pow(ST.flash,1.6)*(G.rm?.22:.8);c.fillStyle='#ffe2a0';c.fillRect(0,0,W,H);}
  if(ST.rflash>0){c.globalCompositeOperation='lighter';c.globalAlpha=Math.pow(ST.rflash,2)*(G.rm?.06:.22);c.fillStyle='#ffdca0';c.fillRect(0,0,W,H);}
  c.globalAlpha=1;c.globalCompositeOperation='source-over';
}

/* ---------- reset & skip ---------- */
function resetHero(){
  PA.clear();PS.clear();PF.clear();SHD.length=0;DG=[];CHP.forEach(c=>{c.on=false;});
  LT.length=0;RINGS.length=0;SHELLS.length=0;FWQ.length=0;SL.length=0;GPn=0;GP={};
  ROC.on=false;ROC.trail.length=0;
  Object.assign(ST,{phase:'idle',t:0,tb:0,shake:0,flash:0,rflash:0,lu:0,fl:{},cnt:{idx:-1,half:-1,burst:false},celebT:-1,fwT:0});
  $('#hny').classList.remove('in');
}
function skipToReveal(){
  if(ST.phase==='idle'||(ST.phase==='boom'&&ST.tb>=T_REV-1))return false;
  A.reset();
  PA.clear();PS.clear();PF.clear();SHD.length=0;DG=[];CHP.forEach(c=>{c.on=false;});
  LT.length=0;RINGS.length=0;SHELLS.length=0;SL.length=0;ROC.on=false;ROC.trail.length=0;GPn=0;GP={};
  ST.phase='boom';ST.flash=0;ST.shake=0;ST.tb=T_REV-.05;
  ST.fl={sh:[1,1,1,1],gather:1,fwStart:1};ST.fwT=1e9;
  FWQ.length=0;finale(ST.tb+.2);
  return true;
}
