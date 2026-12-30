/* =====================================================================
   AUDIO — 100% procedural Web Audio (no files). SFX + generative music.
   ===================================================================== */
const A=(function(){
  let ctx=null,master,comp,noiseBuf,conv,revOut;
  let sfx,mus,mCeleb,mCalm,revIn,arpBus,dly,sess=[];
  let on=true;
  try{ if(sessionStorage.getItem('ny27snd')==='0') on=false; }catch(e){}
  let mode='none',timer=null,lastBurst=0;
  const SIX=(60/112)/4;               // celebration 16th note
  const M={celeb:{act:false,next:0,step:0},calm:{act:false,next:0,step:0}};
  const mtof=m=>440*Math.pow(2,(m-69)/12);
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const ok=()=>ctx&&on&&ctx.state!=='closed';

  function build(){
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false;
    try{ ctx=new AC({latencyHint:'interactive'}); }catch(e){ ctx=null; return false; }
    master=ctx.createGain(); master.gain.value=on?0.8:0;
    comp=ctx.createDynamicsCompressor();
    comp.threshold.value=-17; comp.knee.value=14; comp.ratio.value=9; comp.attack.value=.004; comp.release.value=.25;
    master.connect(comp); comp.connect(ctx.destination);
    const n=ctx.sampleRate*2; noiseBuf=ctx.createBuffer(1,n,ctx.sampleRate);
    const d=noiseBuf.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1;
    // procedural reverb impulse
    const rl=Math.floor(ctx.sampleRate*2.4), ir=ctx.createBuffer(2,rl,ctx.sampleRate);
    for(let c=0;c<2;c++){ const ch=ir.getChannelData(c); for(let i=0;i<rl;i++) ch[i]=(Math.random()*2-1)*Math.pow(1-i/rl,2.7); }
    conv=ctx.createConvolver(); conv.buffer=ir; revOut=ctx.createGain(); revOut.gain.value=.6;
    conv.connect(revOut); revOut.connect(master);
    newSession();
    return true;
  }
  function newSession(){
    sess=[];
    const g=(v,to)=>{const n=ctx.createGain(); n.gain.value=v; if(to) n.connect(to); sess.push(n); return n;};
    sfx=g(1,master); mus=g(.9,master);
    mCeleb=g(0,mus); mCalm=g(0,mus);
    revIn=g(1,conv);
    arpBus=g(1,mCeleb);
    dly=ctx.createDelay(1); dly.delayTime.value=(60/112)*.75; sess.push(dly);
    const fb=g(.33,dly); dly.connect(fb); const wet=g(.34,mCeleb); dly.connect(wet); arpBus.connect(dly);
  }
  function init(){
    if(!ctx&&!build()) return false;
    if(ctx.state==='suspended'){ const p=ctx.resume(); if(p&&p.catch) p.catch(()=>{}); }
    return true;
  }
  function out(n,o){
    let node=n;
    if(o.pan!=null&&ctx.createStereoPanner){ const p=ctx.createStereoPanner(); p.pan.value=o.pan; n.connect(p); node=p; }
    node.connect(o.dest||sfx);
    if(o.rev){ const r=ctx.createGain(); r.gain.value=o.rev; node.connect(r); r.connect(revIn); }
  }
  // oscillator voice. o: a (attack) r (release) perc lp f2 fd det dest rev pan
  function voice(type,f,t,dur,vol,o){
    o=o||{};
    const os=ctx.createOscillator(), g=ctx.createGain(); os.type=type;
    os.frequency.setValueAtTime(f,t);
    if(o.f2) os.frequency.exponentialRampToValueAtTime(o.f2,t+(o.fd||dur));
    if(o.det) os.detune.value=o.det;
    const a=o.a!=null?o.a:.006, r=o.r!=null?o.r:.08;
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(vol,t+a);
    let end;
    if(o.perc){ g.gain.exponentialRampToValueAtTime(0.0001,t+dur); end=t+dur+.05; }
    else{ g.gain.setValueAtTime(vol,Math.max(t+a,t+dur)); g.gain.setTargetAtTime(0,t+dur,r/3); end=t+dur+r*1.6+.05; }
    let node=os;
    if(o.lp){ const f=ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=o.lp; f.Q.value=.5; os.connect(f); node=f; }
    node.connect(g); out(g,o);
    os.start(t); os.stop(end);
  }
  // filtered-noise voice. o: type f f2 fd q shape('perc'|'swell') a dest rev pan
  function noise(t,dur,vol,o){
    o=o||{};
    const s=ctx.createBufferSource(); s.buffer=noiseBuf; s.loop=true;
    const f=ctx.createBiquadFilter(); f.type=o.type||'bandpass';
    f.frequency.setValueAtTime(o.f||1000,t);
    if(o.f2) f.frequency.exponentialRampToValueAtTime(o.f2,t+(o.fd||dur));
    f.Q.value=o.q||.8;
    const g=ctx.createGain(); g.gain.setValueAtTime(0.0001,t);
    if(o.shape==='swell'){ g.gain.exponentialRampToValueAtTime(vol,t+dur*.86); g.gain.linearRampToValueAtTime(0.0001,t+dur); }
    else{ g.gain.linearRampToValueAtTime(vol,t+(o.a||.004)); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); }
    s.connect(f); f.connect(g); out(g,o);
    s.start(t,Math.random()*1.5); s.stop(t+dur+.05);
  }

  /* ----------------------------- SFX ----------------------------- */
  const sfxApi={
    tick(){ if(!ok())return; const t=ctx.currentTime+.005;
      voice('sine',1700,t,.05,.03,{perc:true}); noise(t,.03,.035,{type:'highpass',f:6000}); },
    count(n){ if(!ok())return; const t=ctx.currentTime+.005;
      const f={3:220,2:261.63,1:329.63}[n];
      voice('sine',f,t,1.0,.2,{perc:true,rev:.3});
      voice('triangle',f/2,t,.9,.15,{perc:true});
      voice('sawtooth',f*2,t,.7,.03,{perc:true,lp:900,rev:.2});
      noise(t,.07,.06,{type:'highpass',f:5000});
      if(n===1){
        voice('sine',58,t,1.3,.42,{perc:true,f2:38});
        [220,261.63,329.63,440].forEach((q,i)=>voice('sawtooth',q,t,1.1,.04,{perc:true,lp:1500,rev:.4,det:i*3}));
        noise(t,1.0,.13,{type:'bandpass',f:400,f2:6500,q:.9,shape:'swell',rev:.2});
      }else voice('sine',f/4,t,.8,.2,{perc:true});
    },
    ignition(){ if(!ok())return; const t=ctx.currentTime+.01;
      noise(t,1.4,.3,{type:'lowpass',f:180,f2:1700,fd:1.2,shape:'swell'});
      for(let k=0;k<26;k++) noise(t+rnd(0,1.1),.035,.1,{type:'highpass',f:rnd(2500,6000),a:.002});
      voice('sawtooth',46,t,3.4,.13,{a:.35,lp:240,f2:88,fd:3,r:.4});
      voice('sine',38,t,1.0,.3,{a:.05,perc:true});
    },
    rise(dur){ if(!ok())return; const t=ctx.currentTime+.05;
      noise(t,dur,.26,{type:'bandpass',f:260,f2:3800,q:.9,shape:'swell',rev:.2});
      voice('sawtooth',70,t,dur,.08,{a:.5,lp:700,f2:420,fd:dur,r:.2});
      voice('sine',110,t,dur,.09,{f2:560,fd:dur,r:.1});
      noise(t+dur*.55,dur*.45,.17,{type:'highpass',f:2600,shape:'swell'});
    },
    explosion(){ if(!ok())return; const t=ctx.currentTime+.005;
      voice('sine',92,t,1.9,.62,{perc:true,f2:28,fd:1.5,a:.004});
      voice('triangle',190,t,.55,.38,{perc:true,f2:48,fd:.5,a:.002});
      noise(t,1.9,.46,{type:'lowpass',f:6500,f2:240,fd:1.7,q:.5,rev:.35,a:.002});
      noise(t,.14,.34,{type:'highpass',f:2200,a:.001});
      for(let i=0;i<15;i++){
        const tt=t+.1+Math.pow(Math.random(),1.5)*2.4, f=rnd(900,3300), p=rnd(-.8,.8);
        voice('sine',f,tt,rnd(.1,.32),.05,{perc:true,pan:p,rev:.35});
        voice('sine',f*2.76,tt,.12,.025,{perc:true,pan:p});
      }
      for(let i=0;i<30;i++) voice('sine',rnd(4000,10000),t+.25+Math.random()*3,.07,.014,{perc:true,pan:rnd(-1,1),rev:.4});
    },
    riser(dur){ if(!ok())return; const t=ctx.currentTime+.02;
      [60,64,67,72,76,79,84].forEach((m,i)=>voice('sine',mtof(m),t+i*.12,dur-i*.12,.05,{a:dur*.7,r:.5,rev:.6}));
      noise(t,dur,.1,{type:'highpass',f:2000,f2:9000,shape:'swell',rev:.3});
      voice('sine',50,t,dur,.18,{a:dur*.8,f2:70,fd:dur});
    },
    reveal(){ if(!ok())return; const t=ctx.currentTime+.01;
      voice('sine',55,t,2.2,.5,{perc:true,f2:36,fd:1.8});
      [60,64,67,72,76,79,84].forEach((m,i)=>{ voice('sine',mtof(m),t,3.4,.075,{perc:true,rev:.7,pan:(i-3)/4}); voice('triangle',mtof(m+12),t+.03*i,2.2,.02,{perc:true,rev:.7}); });
      noise(t,1.3,.17,{type:'bandpass',f:1500,f2:9000,q:.7,rev:.4});
      for(let i=0;i<22;i++) voice('sine',rnd(3000,9500),t+.1+Math.random()*2,.09,.015,{perc:true,pan:rnd(-1,1),rev:.5});
    },
    shell(pan){ if(!ok())return; const t=ctx.currentTime+.005;
      noise(t,.7,.05,{type:'bandpass',f:700,f2:2600,q:1,shape:'swell',pan});
    },
    burst(pan,size){ if(!ok())return; const now=ctx.currentTime;
      if(now-lastBurst<.06) return; lastBurst=now; const t=now+.005, s=size||1;
      voice('sine',130,t,.42,.22*s,{perc:true,f2:44,fd:.35,pan,a:.003});
      noise(t,.3,.1*s,{type:'bandpass',f:1700,q:.7,pan,rev:.3,a:.002});
      const nc=Math.floor(5+4*s);
      for(let i=0;i<nc;i++) noise(t+.12+Math.random()*1.2,.025,.028,{type:'highpass',f:rnd(3500,7000),pan:pan+rnd(-.2,.2),a:.001});
      for(let i=0;i<3;i++) voice('sine',rnd(3500,8000),t+.1+Math.random()*.8,.08,.012,{perc:true,pan,rev:.4});
    },
    sparkle(){ if(!ok())return; const t=ctx.currentTime;
      voice('sine',rnd(4500,9000),t,.1,.012,{perc:true,pan:rnd(-.8,.8),rev:.5}); },
    ui(){ if(!ok())return; const t=ctx.currentTime;
      voice('sine',880,t,.12,.05,{perc:true,rev:.2}); voice('sine',1320,t+.05,.14,.035,{perc:true,rev:.2}); }
  };

  /* --------------------------- MUSIC --------------------------- */
  const CH=[[48,52,55,60,64],[43,50,55,59,62],[45,52,57,60,64],[41,48,53,57,60]];
  const ROOT=[36,31,33,29];
  const MEL=[[[0,76,3],[4,79,3],[8,84,4]],[[0,74,3],[4,79,3],[8,83,4]],[[0,72,3],[4,76,3],[8,81,4]],[[0,72,3],[4,77,3],[8,81,2],[12,79,2]]];
  const ARP=[0,2,3,4,3,2,1,2];
  function celebStep(s,t){
    const bar=Math.floor(s/16), p=s%16, ci=bar%4, ch=CH[ci], spb=SIX*4;
    if(p===0){
      ch.forEach((m,k)=>{
        voice('sawtooth',mtof(m),t,spb*3.4,.017,{a:.5,r:.8,lp:1050,det:-8,dest:mCeleb,rev:.25});
        voice('sawtooth',mtof(m),t,spb*3.4,.017,{a:.5,r:.8,lp:1050,det:8,dest:mCeleb});
      });
    }
    if(p===0||p===6||p===10){
      const f=mtof(ROOT[ci]);
      voice('sine',f,t,spb*.4,.2,{perc:true,dest:mCeleb,a:.01});
      voice('triangle',f*2,t,spb*.3,.05,{perc:true,dest:mCeleb});
    }
    if(bar>=1){
      if(p===0||p===8||(p===14&&bar%2)){ voice('sine',150,t,.28,.3,{perc:true,f2:42,fd:.2,dest:mCeleb,a:.002}); }
      if(p===4||p===12){ noise(t,.16,.06,{type:'bandpass',f:1800,q:.7,dest:mCeleb,rev:.2}); voice('triangle',200,t,.08,.04,{perc:true,dest:mCeleb}); }
      if(p%2===0) noise(t,.045,p%4===2?.03:.016,{type:'highpass',f:7000,dest:mCeleb,a:.001});
      if(p%2===0){
        const m=ch[ARP[(p/2)|0]]+(bar>=3&&p>=8?24:12);
        voice('triangle',mtof(m),t,.2,.042,{perc:true,dest:arpBus,rev:.15,pan:((p/2)%4-1.5)/3});
      }
    }
    if(bar>=2){
      MEL[ci].forEach(n=>{ if(p===n[0]){
        voice('sine',mtof(n[1]),t,n[2]*SIX,.055,{a:.02,r:.35,dest:mCeleb,rev:.4});
        voice('triangle',mtof(n[1]),t,n[2]*SIX,.02,{a:.02,r:.3,det:7,dest:mCeleb});
      }});
    }
  }
  const CC=[[48,55,59,62,64],[45,52,55,59,64],[41,48,52,57,60],[43,50,55,57,62]];
  const PENT=[72,74,76,79,81,84,88];
  function calmStep(s,t){
    const ci=Math.floor(s/8)%4, p=s%8;
    if(p===0){
      CC[ci].forEach((m,i)=>{
        voice('sine',mtof(m),t,8,.034,{a:3,r:4,lp:1700,dest:mCalm,rev:.55,pan:(i-2)/5});
        voice('triangle',mtof(m+12),t,8,.01,{a:3.5,r:4,lp:1800,dest:mCalm,rev:.6,det:5});
      });
      voice('sine',mtof(CC[ci][0]-12),t,8.4,.1,{a:2.6,r:3.6,dest:mCalm});
    }
    if(p===0||p===4||Math.random()<.38){
      const m=PENT[(Math.random()*PENT.length)|0], tt=t+(p%4===0?0:rnd(0,.6)), pan=rnd(-.7,.7);
      voice('sine',mtof(m),tt,3.4,.045,{perc:true,a:.01,dest:mCalm,rev:.8,pan});
      voice('sine',mtof(m)*2.01,tt,1.3,.011,{perc:true,dest:mCalm,rev:.6,pan});
    }
  }
  function tick(){
    if(!ctx||ctx.state!=='running') return;
    const now=ctx.currentTime, lim=now+.32;
    let c=M.celeb;
    if(c.act){
      if(c.next<now-.2) c.next=now+.05;
      while(c.next<lim){ if(on) celebStep(c.step,c.next); c.next+=SIX; c.step++; }
    }
    c=M.calm;
    if(c.act){
      if(c.next<now-.2) c.next=now+.05;
      while(c.next<lim){ if(on) calmStep(c.step,c.next); c.next+=1; c.step++; }
    }
  }
  function setMode(m){
    if(!ctx||m===mode) return;
    const prev=mode; mode=m; const t=ctx.currentTime;
    if(!timer) timer=setInterval(tick,70);
    if(m==='celeb'){
      if(!M.celeb.act){ M.celeb.act=true; M.celeb.next=t+.05; M.celeb.step=0; }
      mCeleb.gain.cancelScheduledValues(t); mCeleb.gain.setTargetAtTime(1,t,.4);
      mCalm.gain.cancelScheduledValues(t); mCalm.gain.setTargetAtTime(0,t,1.0);
      setTimeout(()=>{ if(mode==='celeb') M.calm.act=false; },4500);
    }else if(m==='calm'){
      if(!M.calm.act){ M.calm.act=true; M.calm.next=t+.1; M.calm.step=0; }
      mCalm.gain.cancelScheduledValues(t); mCalm.gain.setTargetAtTime(1,t,1.6);
      mCeleb.gain.cancelScheduledValues(t); mCeleb.gain.setTargetAtTime(0,t,1.1);
      setTimeout(()=>{ if(mode==='calm') M.celeb.act=false; },6000);
    }
    return prev;
  }
  function reset(){
    mode='none'; M.celeb.act=false; M.calm.act=false;
    if(timer){ clearInterval(timer); timer=null; }
    if(!ctx) return;
    const t=ctx.currentTime, old=sess.slice();
    old.forEach(n=>{ try{ if(n.gain){ n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(0,t,.03);} }catch(e){} });
    setTimeout(()=>old.forEach(n=>{ try{ n.disconnect(); }catch(e){} }),450);
    newSession();
  }
  function setOn(v){
    on=!!v; try{ sessionStorage.setItem('ny27snd',on?'1':'0'); }catch(e){}
    if(ctx){ const t=ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(on?0.8:0,t,.05); }
  }
  function suspend(){ if(ctx&&ctx.state==='running'){ const p=ctx.suspend(); if(p&&p.catch)p.catch(()=>{}); } }
  function resume(){ if(ctx&&ctx.state==='suspended'){ const p=ctx.resume(); if(p&&p.catch)p.catch(()=>{}); } }
  return Object.assign({init,reset,setMode,setOn,suspend,resume,isOn:()=>on,has:()=>!!ctx,mode:()=>mode},sfxApi);
})();
