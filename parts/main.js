/* =====================================================================
   MAIN — controls, scrolling (never hijacked), loop, replay
   ===================================================================== */
const body=document.body,storyEl=$('#story');
const QBASE=G.qMax;
let storyShown=false,userScrolled=false,autoDone=false,exploreShown=false,glideOn=false,glideId=0,storyH=0;
let lastW=0,lastH=0,rT=0,raf=0,last=0,sfr=0;

function setVH(){document.documentElement.style.setProperty('--vh',window.innerHeight+'px');}

/* ---------- UI state ---------- */
function updateSoundUI(){
  const on=A.isOn(),b=$('#btnSnd');
  b.classList.toggle('muted',!on);b.setAttribute('aria-pressed',String(on));
  b.setAttribute('aria-label',on?'Sound on — press to mute':'Sound off — press to unmute');
  $('#sndTxt').textContent=on?'Sound on':'Sound off';
}
function applyRM(on){
  G.rm=on;body.classList.toggle('rm',on);
  G.qMax=QBASE*(on?.5:1);G.q=G.qMax;
  const b=$('#btnMotion');b.setAttribute('aria-pressed',String(on));
  b.querySelector('.t').textContent=on?'Reduced motion: on':'Reduce motion';
}
$('#btnSnd').addEventListener('click',()=>{A.setOn(!A.isOn());updateSoundUI();if(A.isOn())A.ui();});
$('#btnMotion').addEventListener('click',()=>applyRM(!G.rm));
if(mqRM.addEventListener)mqRM.addEventListener('change',e=>applyRM(e.matches));
window.addEventListener('keydown',e=>{
  if((e.key==='m'||e.key==='M')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){A.setOn(!A.isOn());updateSoundUI();}
  if(['ArrowDown','ArrowUp','PageDown','PageUp',' ','Home','End','Spacebar'].includes(e.key)&&e.target===document.body)scrollIntent();
});

/* ---------- begin / skip ---------- */
const bBegin=$('#begin'),bSkip=$('#skip'),bExplore=$('#explore');
bBegin.addEventListener('click',()=>{
  if(ST.phase!=='idle')return;
  A.init();updateSoundUI();
  ST.phase='count';ST.t=0;ST.cnt={idx:-1,half:-1,burst:false};
  ['#label','#hint'].forEach(s=>$(s).classList.add('off'));bBegin.classList.add('off');bBegin.blur();
});
bSkip.addEventListener('click',()=>{skipToReveal();bSkip.blur();});

/* ---------- scrolling: native only; the page never takes control ---------- */
function showStory(){
  if(storyShown)return;storyShown=true;body.classList.add('story-on');
  storyLayout();storyH=storyEl.offsetHeight;
}
function cancelGlide(){if(glideOn){glideOn=false;cancelAnimationFrame(glideId);}}
function glide(to,dur){
  cancelGlide();
  if(G.rm||dur<=0){window.scrollTo(0,to);return;}
  const from=window.scrollY,t0=performance.now();glideOn=true;
  const step=now=>{if(!glideOn)return;const k=clamp((now-t0)/dur,0,1);window.scrollTo(0,from+(to-from)*eInOut(k));if(k<1)glideId=requestAnimationFrame(step);else glideOn=false;};
  glideId=requestAnimationFrame(step);
}
function goStory(dur){showStory();glide(H,dur);}
function scrollIntent(){
  cancelGlide();
  if(ST.phase==='boom'&&ST.celebT>=2&&!storyShown)showStory();   // visitor wants to scroll: simply make the next section available
  if(storyShown||ST.celebT>=0)userScrolled=true;
}
window.addEventListener('wheel',scrollIntent,{passive:true});
window.addEventListener('touchmove',scrollIntent,{passive:true});
window.addEventListener('mousedown',e=>{if(e.target===document.documentElement)scrollIntent();});
window.addEventListener('scroll',()=>{if(!glideOn&&window.scrollY>8&&storyShown)userScrolled=true;},{passive:true});
bExplore.addEventListener('click',()=>{autoDone=true;goStory(2200);});

/* ---------- replay (no page reload) ---------- */
function replay(){
  cancelGlide();window.scrollTo(0,0);
  body.classList.remove('story-on');storyShown=false;userScrolled=false;autoDone=false;exploreShown=false;
  resetStoryDom();A.reset();resetHero();
  bExplore.classList.add('off');bSkip.classList.add('off');
  ['#label','#hint'].forEach(s=>$(s).classList.remove('off'));bBegin.classList.remove('off');
  say('Experience reset. Press Let\'s Begin to start again.');
  setTimeout(()=>{try{bBegin.focus({preventScroll:true});}catch(e){}},50);
}
$('#replay').addEventListener('click',replay);

/* ---------- adaptive quality ---------- */
let pAcc=0,pN=0,pFast=0,pWarm=0;
function perf(dt){
  if(dt>=.1)return;pWarm+=dt;if(pWarm<2)return;
  pAcc+=dt;pN++;
  if(pAcc>=1){
    const avg=pAcc/pN;pAcc=0;pN=0;
    if(avg>.024&&G.q>.35){G.q=Math.max(.35,G.q-.15);pFast=0;}
    else if(avg<.0185){if(++pFast>=8&&G.q<G.qMax){G.q=Math.min(G.qMax,G.q+.1);pFast=0;}}
    else pFast=0;
  }
}

/* ---------- main loop ---------- */
let skipVisible=false;
function logic(){
  const show=ST.phase==='count'||ST.phase==='launch'||(ST.phase==='boom'&&ST.tb<T_REV-1);
  if(show!==skipVisible){skipVisible=show;bSkip.classList.toggle('off',!show);}
  if(ST.phase==='boom'&&ST.celebT>=0){
    if(!exploreShown&&ST.celebT>=5.8){exploreShown=true;bExplore.classList.remove('off');}
    if(!autoDone&&!userScrolled&&ST.celebT>=11){autoDone=true;goStory(2800);}
  }
  const vis=window.scrollY/Math.max(1,H);
  if(vis>.3&&exploreShown)bExplore.classList.add('off');
  else if(vis<=.05&&exploreShown&&ST.phase==='boom')bExplore.classList.remove('off');
  if(storyShown){
    if(vis>.55)A.setMode('calm');
    else if(vis<.3&&ST.phase==='boom'&&ST.celebT>=0)A.setMode('celeb');
  }
}
function frame(now){
  raf=requestAnimationFrame(frame);
  let dt=(now-last)/1000;last=now;if(!(dt>0))dt=.016;if(dt>.1)dt=.1;
  perf(dt);update(dt);logic();
  const sy=window.scrollY||0;
  if(sy<H*.98){simulate(dt);drawHero();}
  if(storyShown&&sy>2){
    sfr^=1;
    if(G.q>=.6||sfr){
      const start=H*.55,end=Math.max(start+1,storyH-H*.1);
      const p=clamp((sy-start)/(end-start),0,1);SV.pS+=(p-SV.pS)*Math.min(1,dt*6);
      drawStory(SV.pS,dt*(G.q>=.6?1:2));
    }
  }
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)A.suspend();else{A.resume();last=performance.now();}
});

/* ---------- resize / orientation ---------- */
function onResize(){
  clearTimeout(rT);
  rT=setTimeout(()=>{
    const iw=window.innerWidth,ih=window.innerHeight;
    if(G.mobile&&iw===lastW&&Math.abs(ih-lastH)<170)return;   // mobile address-bar show/hide: keep layout
    lastW=iw;lastH=ih;setVH();layout();
    if(storyShown){storyLayout();storyH=storyEl.offsetHeight;}
  },160);
}
window.addEventListener('resize',onResize);
window.addEventListener('orientationchange',onResize);

/* ---------- boot ---------- */
setVH();lastW=window.innerWidth;lastH=window.innerHeight;
buildStatic();initSplits();initReveal();layout();applyRM(G.rm);updateSoundUI();
requestAnimationFrame(t=>{last=t;frame(t);});
window.__NY={ST:ST,G:G,A:A,skip:skipToReveal,replay:replay};
