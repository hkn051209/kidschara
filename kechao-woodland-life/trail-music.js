/* 星あかりの森 | original live score. No external samples.
   Adjacent phrases share a 6/8 pulse: the same little three-note signal is
   passed from bell to reed as the trail gives way to a chase, then returns. */
(function(g){
'use strict';
function create({X,A,Sound}){
  const road=[
    [50,57,62,66,69,74], [45,52,61,64,69,71], [47,54,59,62,66,69], [43,50,59,62,67,69],
    [50,57,62,66,69,74], [42,49,57,61,66,69], [43,50,59,62,66,69], [45,52,57,61,64,69]
  ];
  const night=[
    [47,54,59,62,66,71],[43,50,59,62,67,71],[50,57,62,66,69,74],[45,52,61,64,69,73],
    [40,47,55,59,64,66],[45,52,57,61,64,69],[47,54,59,62,66,71],[42,49,58,61,66,70]
  ];
  const walkMel=[
    [0,0,74,76,78,0],[76,0,0,73,0,69],[71,0,0,0,69,66],[67,0,0,0,0,0],
    [69,0,74,0,76,0],[78,0,0,73,0,0],[71,74,0,69,0,67],[69,0,0,0,0,0]
  ];
  const fightMel=[
    [71,0,74,78,76,74],[79,0,0,78,74,0],[69,74,0,76,78,0],[76,0,73,69,0,0],
    [67,71,0,76,0,74],[73,0,69,0,73,76],[78,0,74,71,69,0],[70,0,73,78,0,0]
  ];
  let ac,bus,master,reverb,filter,noise,timer,time=0,i=0,threat=0,live=false,settle=0,bar=0,played=0,quiet=null,win=0;
  let sceneNote=null,flute=0,wood=0,air=0,after=0;
  const hz=n=>440*Math.pow(2,(n-69)/12);
  const echoNotes={chime:[81,78,74],pool:[66,69,76],caps:[62,65,69],done:[62,69,74,78,81]};
  function start(){
    if(bus||!Sound.ready||!Sound.context)return;
    ac=Sound.context;
    master=ac.createGain();master.gain.value=.63;master.connect(ac.destination);
    bus=ac.createGain();bus.gain.value=.75;bus.connect(master);
    // A short, filtered room makes the isolated notes sound like a single group.
    const echo=ac.createDelay(1);echo.delayTime.value=.267;
    reverb=ac.createGain();reverb.gain.value=.13;
    filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1400;
    bus.connect(echo);echo.connect(filter);filter.connect(reverb);reverb.connect(master);
    noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.32),ac.sampleRate);
    const buf=noise.getChannelData(0);let s=5431;
    for(let j=0;j<buf.length;j++){s=(s*16807)%2147483647;buf[j]=(s/1073741824-1);}
    time=ac.currentTime+.035;
  }
  function tone(p,t,len,amp,type='sine',to=0,att=.009,pan=0){
    const o=ac.createOscillator(),v=ac.createGain();
    o.type=type;o.frequency.value=p;
    if(to>0){o.frequency.setValueAtTime(p,t);o.frequency.exponentialRampToValueAtTime(to,t+len*.85);}
    v.gain.setValueAtTime(.00001,t);v.gain.linearRampToValueAtTime(amp,t+att);v.gain.exponentialRampToValueAtTime(.00001,t+len);
    o.connect(v);
    if(pan&&ac.createStereoPanner){const lr=ac.createStereoPanner();lr.pan.value=pan;v.connect(lr);lr.connect(bus);}else v.connect(bus);
    o.start(t);o.stop(t+len+.02);
  }
  function shush(t,dur,freq,amp){
    const o=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();
    f.type='bandpass';f.frequency.value=freq;f.Q.value=.84;o.buffer=noise;
    v.gain.setValueAtTime(.00001,t);v.gain.linearRampToValueAtTime(amp,t+.005);v.gain.exponentialRampToValueAtTime(.00001,t+dur);
    o.connect(f);f.connect(v);v.connect(bus);o.start(t);o.stop(t+dur);
  }
  const bell=(p,t,amp,len,pan=0)=>{
    tone(hz(p),t,len,amp,'sine',0,.012,pan);
    tone(hz(p)*2.005,t,len*.39,amp*.32,'sine',0,.006,pan);
  };
  function tick(){
    if(!live)return;
    start();if(!ac||!bus)return;
    const now=ac.currentTime,muted=Sound.muted||!Sound.ready||document.hidden||A.paused||!!X.s().life?.quietMusic;
    if(quiet!==muted){quiet=muted;master.gain.setTargetAtTime(quiet?0:.68,now,.023);}
    if(muted){time=now+.05;return;}
    if(time<now)time=now+.01;
    while(time<now+.21){
      const danger=threat>.35;
      const j=i%6;
      if(j===0){bar=Math.floor(i/6)%8;settle=danger?Math.min(1,settle+.56):Math.max(0,settle-.5);}
      const chord=(settle>.5?night:road)[bar],melody=(settle>.5?fightMel:walkMel)[bar][j];
      const step=.292-.086*settle;
      if(j===0||j===3){
        const bass=chord[j===0?0:1]-12;
        tone(hz(bass),time,step*3.5,.086,'triangle',0,.023);
        if(j===0){
          tone(hz(chord[2]),time,step*6,.018,'sine',0,.24,-.22);
          tone(hz(chord[3]),time,step*5.8,.014,'sine',0,.28,.27);
        }
      }
      const n=chord[[1,3,4,2,4,3][j]];
      if(j!==2||settle>.18)bell(n,time+.01,.031+(j===0?.021:0),step*2.7,j%2?.26:-.28);
      if(melody&&win<now){
        const p=hz(melody);
        tone(p*.994,time,step*2.25,.055,'sine',p,.052,-.16);
        tone(p,time+.008,step*1.65,.021,'triangle',0,.029,.10);
      }
      if(settle<.85){
        // One score, three local instrument colours. Field ambience isn't
        // played during attacks, and the extra notes leave room for cues.
        const fade=(1-settle)*(win<now?1:.22);
        if(air>.03&&j===0){bell(chord[5]+12,time+.03,.019*air*fade,step*4,.62);}
        if(flute>.03){
          if(j===1||j===4)tone(hz(chord[3]+12),time,step*2.1,.039*flute*fade,'sine',0,.065,.24);
          if(j===3)shush(time,step*1.8,1080,.027*flute*fade);
        }
        if(wood>.03&&(j===2||j===5))tone(hz(chord[j===2?1:2]-12),time,step*.89,.073*wood*fade,'triangle',0,.011,-.28);
        if(after>now&&j===0)tone(hz(road[bar][4]),time,step*5,.028*fade,'sine',0,.11);
      }
      if(settle>.04){
        if(j===0||j===3||j===5&&bar%2===1)tone(j===0?166:233,time,.28,.124*settle,'sine',j===0?59:87);
        if(j===2||j===5)shush(time,.12,2840,.063*settle);
        if(j===3)shush(time,.14,990,.103*settle);
      }
      time+=step;i++;played++;
    }
  }
  function effect(id){
    if(!live||document.hidden||Sound.muted||!Sound.ready)return;
    const S=Sound, t=(f,d,a,p,e=0,typ='sine')=>S.tone(f,d,typ,a,e||null,p);
    if(id==='wind'){S.noise(.23,.052,1020);t(340,.2,.041,0,760,'triangle');t(580,.16,.033,.078,1160);}
    if(id==='bloom'){t(241,.22,.073,0,116);S.noise(.19,.08,1140);t(588,.28,.045,.04,740);}
    if(id==='break'){S.huntWeak?.();t(440,.21,.042,.035,881);t(660,.28,.041,.095,1320);}
    if(id==='crest'){[62,69,74].forEach((n,j)=>t(hz(n),.22,.06,j*.052));}
    if(id==='nova'){S.noise(.36,.12,550);t(170,.49,.105,.04,57);[57,64,69,74,78,81].forEach((n,j)=>t(hz(n),.48,.054,j*.052,0,'triangle'));}
    if(id==='turn'){S.huntDodge?.();t(850,.19,.06,.07,1480);}
    if(id==='step'){S.noise(.059,.025,530);t(117,.07,.018,0,68);}
    if(id==='leap'){S.noise(.21,.048,1950);t(230,.13,.036,0,390);}
    if(id==='tell')S.huntTelegraph?.();
    if(id==='tellWater'){S.noise(.21,.042,2310);t(731,.14,.057,0,410);t(1094,.18,.037,.038,661);}
    if(id==='tellRing'){t(174,.26,.081,0,94,'triangle');t(305,.18,.049,.09,188);}
    if(id.startsWith('echo-')){
      const key=id.slice(5),phrase=echoNotes[key]||echoNotes.chime;
      const delay=key==='done'?.42:0;
      phrase.forEach((n,j)=>{
        t(hz(n),.61,key==='pool'?.078:.071,delay+j*.141,0,key==='caps'?'triangle':'sine');
        t(hz(n)*2.01,.24,.026,delay+j*.141+.012,0,'sine');
      });
      win=(ac?.currentTime||0)+1.18;
      if(key==='done')after=win+4.0;
    }
    if(id==='rush'){S.noise(.42,.078,361);t(178,.24,.054,.012,48);}
    if(id==='splash')S.huntWater?.();
    if(id==='hit')S.huntHit?.();
    if(id==='zap')S.huntThunder?.();
    if(id==='lamp'||id==='stamp'){
      win=(ac?.currentTime||0)+1.25;
      const m=id==='lamp'?[69,74,78,81]:[62,66,69,74,78,81,86];
      m.forEach((n,j)=>{t(hz(n),.47,.051,j*.084);t(hz(n-12),.55,.044,j*.084,0,'triangle');});
    }
  }
  function enter(){
    live=true;quiet=null;threat=settle=win=played=i=0;time=0;sceneNote=null;flute=wood=air=after=0;
    tick();timer=setInterval(tick,74);
    document.addEventListener('visibilitychange',tick);
  }
  function exit(){
    clearInterval(timer);document.removeEventListener('visibilitychange',tick);live=false;
    if(master&&ac){const old=master;old.gain.setTargetAtTime(0,ac.currentTime,.02);setTimeout(()=>old.disconnect(),240);}
    bus=ac=master=reverb=filter=noise=null;
  }
  return {enter,exit,effect,update(dt,active,near){
    threat=active?1:Math.max(0,threat-dt*.64);sceneNote=near;
    const q=1-Math.exp(-dt*1.3);
    air+=((near==='chime'?1:0)-air)*q;
    flute+=((near==='pool'?1:0)-flute)*q;
    wood+=((near==='caps'?1:0)-wood)*q;
  },
    status:()=>({playing:!!master&&!quiet,bar,played,battle:settle>.5,room:sceneNote,colours:[air,flute,wood]})};
}
g.StarMusic={create};
})(window);
