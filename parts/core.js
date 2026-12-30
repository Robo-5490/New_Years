/* =====================================================================
   CORE — helpers, settings, procedural sprites
   ===================================================================== */
const $=s=>document.querySelector(s);
const TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(a,b)=>a+Math.random()*(b-a);
const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
const eOut=t=>1-Math.pow(1-t,3);
const eInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const mkCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;};

const mqRM=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
const mqCoarse=window.matchMedia?window.matchMedia('(pointer: coarse)'):{matches:false};
const G={
  rm:!!mqRM.matches,
  mobile:!!mqCoarse.matches||Math.min(screen.width||1000,screen.height||1000)<700,
  q:1,qMax:1
};
(function(){
  const cores=navigator.hardwareConcurrency||4;
  G.qMax=G.mobile?.65:(cores<=4?.85:1);
  G.q=G.qMax*(G.rm?.5:1);
})();
const qs=n=>Math.max(1,Math.round(n*G.q*(G.rm?.55:1)));   // scaled particle count

/* ---------- palette & glow sprites ---------- */
const PAL=['255,200,90','255,250,235','255,130,40','255,70,80','255,90,200','90,150,255','90,240,255','120,255,150','255,170,60','170,110,255'];
// 0 gold 1 white 2 orange 3 red 4 magenta 5 blue 6 cyan 7 green 8 amber 9 purple
function glowSprite(rgb,core,size){
  size=size||64; const c=mkCanvas(size,size),x=c.getContext('2d'),h=size/2;
  const g=x.createRadialGradient(h,h,0,h,h,h);
  if(core){ g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.12,'rgba('+rgb+',.95)');g.addColorStop(.4,'rgba('+rgb+',.3)');g.addColorStop(1,'rgba('+rgb+',0)'); }
  else{ g.addColorStop(0,'rgba('+rgb+',.6)');g.addColorStop(.35,'rgba('+rgb+',.22)');g.addColorStop(.7,'rgba('+rgb+',.05)');g.addColorStop(1,'rgba('+rgb+',0)'); }
  x.fillStyle=g;x.fillRect(0,0,size,size);return c;
}
function smokeSprite(rgb){
  const s=128,c=mkCanvas(s,s),x=c.getContext('2d');
  for(let i=0;i<10;i++){
    const a=rnd(0,TAU),d=rnd(0,15),r=rnd(22,33),px=64+Math.cos(a)*d,py=64+Math.sin(a)*d;
    const g=x.createRadialGradient(px,py,0,px,py,r);
    g.addColorStop(0,'rgba('+rgb+',.38)');g.addColorStop(.6,'rgba('+rgb+',.14)');g.addColorStop(1,'rgba('+rgb+',0)');
    x.fillStyle=g;x.fillRect(0,0,s,s);
  }
  return c;
}
function glintSprite(){
  const s=128,c=mkCanvas(s,s),x=c.getContext('2d');
  for(let k=0;k<2;k++){
    x.save();x.translate(64,64);x.rotate(k*Math.PI/2);x.scale(1,.055);
    const g=x.createRadialGradient(0,0,0,0,0,62);
    g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(.5,'rgba(255,225,150,.55)');g.addColorStop(1,'rgba(255,200,100,0)');
    x.fillStyle=g;x.beginPath();x.arc(0,0,62,0,TAU);x.fill();x.restore();
  }
  const g=x.createRadialGradient(64,64,0,64,64,16);
  g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,220,140,0)');
  x.fillStyle=g;x.fillRect(0,0,s,s);return c;
}
function raysSprite(){
  const s=900,c=mkCanvas(s,s),x=c.getContext('2d'),m=s/2;
  for(let i=0;i<30;i++){
    const a=i/30*TAU+rnd(-.05,.05),w=rnd(.018,.06);
    const g=x.createRadialGradient(m,m,0,m,m,m);
    g.addColorStop(0,'rgba(255,220,140,'+rnd(.35,.8).toFixed(2)+')');g.addColorStop(.55,'rgba(255,200,110,.12)');g.addColorStop(1,'rgba(255,190,90,0)');
    x.fillStyle=g;x.beginPath();x.moveTo(m,m);x.lineTo(m+Math.cos(a-w)*m*1.05,m+Math.sin(a-w)*m*1.05);x.lineTo(m+Math.cos(a+w)*m*1.05,m+Math.sin(a+w)*m*1.05);x.closePath();x.fill();
  }
  return c;
}
function cloudSprite(rgbTop,rgbBot){
  const w=300,h=110,c=mkCanvas(w,h),x=c.getContext('2d');
  const blobs=[];let seed=7;const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let i=0;i<13;i++) blobs.push([50+r()*200,55+(r()-.5)*26,12+r()*24]);
  x.fillStyle='#fff';
  blobs.forEach(b=>{const g=x.createRadialGradient(b[0],b[1],0,b[0],b[1],b[2]);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.6,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,w,h);});
  x.globalCompositeOperation='source-in';
  const g=x.createLinearGradient(0,20,0,100);g.addColorStop(0,'rgb('+rgbTop+')');g.addColorStop(1,'rgb('+rgbBot+')');
  x.fillStyle=g;x.fillRect(0,0,w,h);
  return c;
}

/* ---------- gold metallic 3D digit ---------- */
const FONT='"Arial Black","Segoe UI Black","Helvetica Neue",Helvetica,Arial,sans-serif';
const _m=mkCanvas(4,4).getContext('2d');
function glyphMetrics(){
  _m.font='900 100px '+FONT;
  let mw=0;for(const ch of '0123567'){mw=Math.max(mw,_m.measureText(ch).width);}
  const asc=_m.measureText('0').actualBoundingBoxAscent;
  return{cw:mw/100,asc:(asc&&asc>10?asc:72)/100};
}
/* returns {cv,w,h,cw,ch} — device-pixel canvas + css size */
function metalSprite(ch,fs,cellW,R){
  const s=fs*R, asc=glyphMetrics().asc*s, depth=Math.max(3,Math.round(s*.05));
  const pad=Math.round(s*.2), w=Math.ceil(cellW*R+pad*2+depth), h=Math.ceil(asc+pad*2+depth);
  const sc=mkCanvas(w,h),c=sc.getContext('2d');
  const x=pad+cellW*R/2, y=pad+asc;
  c.font='900 '+s+'px '+FONT; c.textAlign='center'; c.textBaseline='alphabetic'; c.lineJoin='round';
  const BIG=w*3;
  // atmospheric glow (shadow-only render)
  c.save();c.shadowColor='rgba(255,170,50,.6)';c.shadowBlur=s*.15;c.shadowOffsetX=BIG;c.fillStyle='#ffb040';c.fillText(ch,x-BIG,y);c.restore();
  // dramatic cast shadow
  c.save();c.shadowColor='rgba(0,0,0,.65)';c.shadowBlur=s*.07;c.shadowOffsetX=BIG+depth*.4;c.shadowOffsetY=depth*1.4;c.fillStyle='#000';c.fillText(ch,x+depth-BIG,y+depth);c.restore();
  // extrusion (bevel depth)
  for(let i=depth;i>=1;i--){
    const t=i/depth, r=Math.round(lerp(176,44,t)), g=Math.round(lerp(118,22,t)), b=Math.round(lerp(30,4,t));
    c.fillStyle='rgb('+r+','+g+','+b+')'; c.fillText(ch,x+i,y+i);
  }
  c.strokeStyle='rgba(255,214,130,.45)';c.lineWidth=Math.max(1,s*.006);c.strokeText(ch,x+depth,y+depth);
  // face
  const f=mkCanvas(w,h),fc=f.getContext('2d');
  fc.font=c.font;fc.textAlign='center';fc.lineJoin='round';
  const g=fc.createLinearGradient(0,y-asc,0,y);
  g.addColorStop(0,'#fffbe2');g.addColorStop(.16,'#ffe590');g.addColorStop(.38,'#eab244');g.addColorStop(.49,'#8d5a14');g.addColorStop(.55,'#cf962a');g.addColorStop(.76,'#fbd878');g.addColorStop(1,'#b9791d');
  fc.fillStyle=g;fc.fillText(ch,x,y);
  fc.globalCompositeOperation='source-atop';
  // diagonal reflection band
  const sg=fc.createLinearGradient(x-asc*.7,y-asc,x+asc*.25,y);
  sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.38,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,255,245,.5)');sg.addColorStop(.62,'rgba(255,255,255,0)');
  fc.fillStyle=sg;fc.fillRect(0,0,w,h);
  // brushed-metal streaks
  for(let i=0;i<70;i++){fc.fillStyle=Math.random()<.5?'rgba(255,255,255,.05)':'rgba(60,30,0,.06)';fc.fillRect(0,y-asc+Math.random()*asc,w,Math.max(1,R*.8));}
  // bevel: highlight top-left, shade bottom-right
  const bw=s*.04;
  fc.strokeStyle='rgba(255,252,228,.95)';fc.lineWidth=bw;fc.strokeText(ch,x+bw*.5,y+bw*.5);
  fc.strokeStyle='rgba(98,52,6,.85)';fc.lineWidth=bw;fc.strokeText(ch,x-bw*.5,y-bw*.5);
  fc.strokeStyle='rgba(255,226,140,.95)';fc.lineWidth=Math.max(1,s*.007);fc.strokeText(ch,x,y);
  c.drawImage(f,0,0);
  // glowing edge
  c.strokeStyle='rgba(255,232,160,.6)';c.lineWidth=Math.max(1,s*.006);c.strokeText(ch,x,y);
  return{cv:sc,w:w,h:h,cw:w/R,ch:h/R,R:R,cx:(x+depth*.5)};
}
/* break a sprite into irregular metallic shards */
function makeShards(sp,cols,rows){
  const w=sp.w,h=sp.h,R=sp.R;
  const d=sp.cv.getContext('2d').getImageData(0,0,w,h).data;
  const solid=(px,py)=>{px|=0;py|=0;if(px<0||py<0||px>=w||py>=h)return false;return d[(py*w+px)*4+3]>235;};
  const V=[];
  for(let r=0;r<=rows;r++){V[r]=[];for(let c=0;c<=cols;c++){
    const jx=(c>0&&c<cols)?rnd(-.34,.34)*w/cols:0, jy=(r>0&&r<rows)?rnd(-.34,.34)*h/rows:0;
    V[r][c]=[c/cols*w+jx,r/rows*h+jy];}}
  const out=[];
  const addTri=(a,b,c)=>{
    const cx=(a[0]+b[0]+c[0])/3,cy=(a[1]+b[1]+c[1])/3;
    let hit=solid(cx,cy)?2:0;
    [a,b,c].forEach(p=>{if(solid(lerp(p[0],cx,.3),lerp(p[1],cy,.3)))hit++;});
    [[a,b],[b,c],[c,a]].forEach(e=>{if(solid((e[0][0]+e[1][0])/2*.7+cx*.3,(e[0][1]+e[1][1])/2*.7+cy*.3))hit++;});
    if(!hit) return;
    const minx=Math.floor(Math.min(a[0],b[0],c[0]))-2,maxx=Math.ceil(Math.max(a[0],b[0],c[0]))+2;
    const miny=Math.floor(Math.min(a[1],b[1],c[1]))-2,maxy=Math.ceil(Math.max(a[1],b[1],c[1]))+2;
    const bw=maxx-minx,bh=maxy-miny; if(bw<4||bh<4) return;
    const sc=mkCanvas(bw,bh),x=sc.getContext('2d');
    x.beginPath();x.moveTo(a[0]-minx,a[1]-miny);x.lineTo(b[0]-minx,b[1]-miny);x.lineTo(c[0]-minx,c[1]-miny);x.closePath();
    x.save();x.clip();x.drawImage(sp.cv,-minx,-miny);x.restore();
    x.strokeStyle='rgba(255,200,110,.55)';x.lineWidth=Math.max(1,R);x.stroke();
    out.push({cv:sc,bw:bw,bh:bh,px:cx-minx,py:cy-miny,ox:(cx-w/2)/R,oy:(cy-h/2)/R,r:Math.sqrt(bw*bh)/R});
  };
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const p=V[r][c],q=V[r][c+1],s=V[r+1][c+1],t=V[r+1][c];
    if(Math.random()<.5){addTri(p,q,s);addTri(p,s,t);}else{addTri(p,q,t);addTri(q,s,t);}
  }
  return out;
}

/* ---------- procedural rocket (drawn once) ---------- */
function rocketSprite(Lr,R){
  const k=Lr*R/300, w=Math.ceil(180*k), h=Math.ceil(320*k);
  const sc=mkCanvas(w,h),c=sc.getContext('2d');
  c.translate(w/2,h/2);c.scale(k,k);
  const lg=(x0,x1,stops)=>{const g=c.createLinearGradient(x0,0,x1,0);stops.forEach(s=>g.addColorStop(s[0],s[1]));return g;};
  const bodyPath=()=>{c.beginPath();c.moveTo(0,-150);c.bezierCurveTo(15,-132,27,-96,28,-60);c.lineTo(28,104);c.lineTo(20,118);c.lineTo(-20,118);c.lineTo(-28,104);c.lineTo(-28,-60);c.bezierCurveTo(-27,-96,-15,-132,0,-150);c.closePath();};
  // boosters
  [-1,1].forEach(sd=>{
    const bx=sd*41;
    c.beginPath();c.moveTo(bx-8,112);c.lineTo(bx-8,-6);c.quadraticCurveTo(bx,-50,bx+8,-6);c.lineTo(bx+8,112);c.closePath();
    c.fillStyle=lg(bx-8,bx+8,[[0,'#0d1a38'],[.3,'#8fa4c8'],[.5,'#f2f6fd'],[.75,'#506690'],[1,'#0b1430']]);c.fill();
    c.strokeStyle='rgba(255,200,110,.5)';c.lineWidth=1;c.stroke();
    c.fillStyle=lg(bx-6,bx+6,[[0,'#1a1f2e'],[.5,'#9aa5bb'],[1,'#222a3d']]);c.fillRect(bx-6,112,12,9);
  });
  // fins
  [-1,1].forEach(sd=>{
    c.beginPath();c.moveTo(sd*26,52);c.lineTo(sd*66,122);c.lineTo(sd*66,146);c.lineTo(sd*26,112);c.closePath();
    c.fillStyle=lg(sd*26,sd*66,sd<0?[[0,'#e7b550'],[.5,'#9a6516'],[1,'#3b2306']]:[[0,'#e7b550'],[.5,'#9a6516'],[1,'#3b2306']]);c.fill();
    c.strokeStyle='rgba(255,226,150,.7)';c.lineWidth=1.3;c.stroke();
  });
  // nozzle
  c.beginPath();c.moveTo(-19,116);c.lineTo(-27,142);c.lineTo(27,142);c.lineTo(19,116);c.closePath();
  c.fillStyle=lg(-27,27,[[0,'#171c2b'],[.4,'#a2adc2'],[.6,'#6a7690'],[1,'#1b2133']]);c.fill();
  const eg=c.createRadialGradient(0,142,2,0,142,26);eg.addColorStop(0,'rgba(255,240,190,1)');eg.addColorStop(.5,'rgba(255,150,40,.8)');eg.addColorStop(1,'rgba(255,100,20,0)');
  c.fillStyle=eg;c.fillRect(-30,124,60,40);
  // body
  bodyPath();c.fillStyle=lg(-28,28,[[0,'#0b1631'],[.12,'#2b4373'],[.33,'#e6edf8'],[.46,'#ffffff'],[.6,'#b4c2d9'],[.82,'#475e8c'],[1,'#0a1430']]);c.fill();
  c.save();bodyPath();c.clip();
  c.fillStyle=lg(-28,28,[[0,'#4e2d06'],[.2,'#c98b24'],[.4,'#ffeaa5'],[.5,'#fff8d8'],[.64,'#e2aa3a'],[.86,'#82500f'],[1,'#34200a']]);c.fillRect(-30,-152,60,92);
  c.fillStyle=lg(-28,28,[[0,'#5a3408'],[.3,'#d49a2c'],[.5,'#fff0b4'],[.75,'#a8701a'],[1,'#3b2306']]);
  c.fillRect(-30,-62,60,7);c.fillRect(-30,64,60,9);c.fillRect(-30,102,60,5);
  c.strokeStyle='rgba(10,20,52,.45)';c.lineWidth=1.1;
  [8,34,90].forEach(y=>{c.beginPath();c.moveTo(-28,y);c.lineTo(28,y);c.stroke();});
  c.fillStyle='rgba(10,18,48,.55)';[[-12,-6],[0,-6],[12,-6]].forEach(()=>{});
  c.restore();
  // window
  c.beginPath();c.arc(0,-18,13,0,TAU);c.fillStyle=lg(-13,13,[[0,'#6b410b'],[.4,'#ffe9a2'],[.6,'#d29a2e'],[1,'#4a2b07']]);c.fill();
  const wg=c.createRadialGradient(-3,-22,1,0,-18,10);wg.addColorStop(0,'#9ed0ff');wg.addColorStop(.4,'#244d92');wg.addColorStop(1,'#050e26');
  c.beginPath();c.arc(0,-18,9.5,0,TAU);c.fillStyle=wg;c.fill();
  c.beginPath();c.arc(-3,-21,3,0,TAU);c.fillStyle='rgba(255,255,255,.75)';c.fill();
  // illuminated edges
  bodyPath();c.strokeStyle='rgba(255,208,125,.6)';c.lineWidth=1.2;c.stroke();
  c.beginPath();c.moveTo(27.5,-62);c.lineTo(27.5,104);c.strokeStyle='rgba(255,196,100,.95)';c.lineWidth=2;c.stroke();
  return{cv:sc,w:w,h:h,k:k};
}
