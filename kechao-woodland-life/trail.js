/* Shared normal-adventure director. The separate practice clone does not start it. */
(function(g){
'use strict';
const min=Math.min,max=Math.max;
const water=new Set(['hidora','drop','kiradora','suiren','yamidora']);
const line=/^(wind)?(lunge|charge|tackle)$/;
const vulnerable=/^(dizzy|land|tired|weary|flinch)$/;
const recover=/^(charge|tackle|lunge|spin|stomp|jump|throw|quake)$/;
const $=id=>document.getElementById(id);
function create(ctx){
  const {X,A,ROLES,nearest,alive,power,aimAt,hitMonster,advData,busy,hunterArt}=ctx;
  const {me,T,Sound,Care}=X, pos=()=>me.root.position;
  const collected={};
  let lootTime=0,grace=0,calm=0,live=false,art=null,wand=null,holder=null,model=null,weapon='normal',meter=0,cs=0,castLock=0,burstLock=0,quiet=0,pace=0,
    moving=0,lastText='',buddyText='',feedback=0,kind='',focusText='',last=null,guide=null,mode='',combos=0,stepChecks=0;
  const spells=[], music=g.StarMusic.create({X,A,Sound});
  const course=g.StarCourse.create({...ctx,$,Sound,Care,sfx:id=>music.effect(id),shower:()=>art.shower(),light:c=>art.light(c),gain});
  const echoes=g.StarEcho.create({...ctx,Care,sound:music.effect,addNote:n=>course.notes.push(n)});
  const wet=m=>water.has(m?.kind);
  const marked=m=>!!m&&m.starOpen>0;
  const hard=m=>!!m&&(m.st==='shell'||m.st==='windshell');
  const range=m=>m?Math.hypot(m.pos.x-pos().x,m.pos.z-pos().z)-m.def.r:Infinity;
  const target=()=>alive(A.target)&&range(A.target)<14?A.target:nearest(13,m=>m.aggro)||nearest(12.6);
  function setHud(text,type){
    if(text!==lastText){$('trailReaction').textContent=text;lastText=text;}
    if(type!==mode){$('trailReaction').dataset.tone=type;mode=type;}
    $('trailReaction').hidden=!text;
  }
  function notice(text,t=1.6,style='good'){feedback=t;focusText=text;kind=style;}
  function gain(n){
    const before=meter;meter=min(100,meter+n);
    if(before<100&&meter===100){music.effect('crest');notice('★ ひっさつが つかえる！',1.55,'ready');}
  }
  function select(key,persist){
    weapon=key==='thunder'?'thunder':'normal';
    const ice=weapon==='thunder';
    $('pickWood').setAttribute('aria-pressed',String(!ice));
    $('pickBolt').setAttribute('aria-pressed',String(ice));
    $('trailWeapon').dataset.element=weapon;
    $('trailWeapon').querySelector('span').textContent=ice?'かみなり':'木のつえ';
    $('trailWeapon').setAttribute('aria-label',(ice?'かみなり':'木')+'のつえ。タップで もちかえ');
    $('advUI').dataset.element=weapon;
    $('trailDropName').textContent=ice?'いなずま':'星おとし';
    if(live){
      if(wand)holder.grp.remove(wand);
      holder=ctx.W();
      if(A.style==='magic'&&holder.inner){
        holder.inner.visible=false;
        wand=hunterArt(weapon);holder.grp.add(wand);
      }
      if(persist)advData().starWand=weapon;
    }
  }
  function prepare(){
    course.prepare();
    select(advData().starWand,false);
    $('pickWood').onclick=()=>{Sound.pop();select('normal',false);};
    $('pickBolt').onclick=()=>{Sound.pop();select('thunder',false);};
    $('advPick').scrollTop=0;
  }
  function enter(){
    live=true;calm=0;grace=0;lootTime=0;
    $('starLoot').hidden=true;meter=cs=castLock=burstLock=quiet=pace=moving=combos=feedback=stepChecks=0;last=null;
    spells.length=0;mode='';lastText='';holder=ctx.W();model=holder.inner?.visible;
    $('advUI').classList.add('star-trip');
    $('trailWeapon').hidden=false;$('trailSkills').hidden=false;
    $('skillBtn').setAttribute('aria-label','わざ１　ひらく');$('skillBtn').querySelector('span').textContent='わざ１';
    setHud('','none');select(weapon,true);
    if(!art)art=g.StarArt.create(ctx);art.begin();
    for(const m of ctx.mons()){m.starOpen=0;m.starGuard=0;m.starWind=false;m.starTurn=0;m.starStay=0;m.starJolt=0;}
    course.enter();music.enter();skillUi();
  }
  function exit(){
    if(!live)return;
    live=false;spells.length=0;music.exit();art.exit();
    if(wand)holder.grp.remove(wand);wand=null;
    if(holder?.inner)holder.inner.visible=model!==false;
    holder?.grp.quaternion.identity();holder=null;
    $('advUI').classList.remove('star-trip','star-battle');delete $('advUI').dataset.element;
    for(const k of ['trailWeapon','trailSkills','starGuide','trailReaction'])$(k).hidden=true;
    $('skillBtn').querySelector('span').textContent='わざ';$('skillBtn').setAttribute('aria-label','わざ');
    $('skillBtn').classList.remove('star-up');$('skillBtn').removeAttribute('data-cd');
    $('dodgeBtn').classList.remove('star-up');$('advMon').removeAttribute('data-weak');
    $('advMonName').textContent='';A.holdAtk=false;
  }
  function swap(){
    if(!live||busy()||A.paused||quiet>0)return;
    select(weapon==='normal'?'thunder':'normal',true);quiet=.26;
    Sound.pop();notice(weapon==='normal'?'木のつえ　はやく 連打':'かみなり　水の子に つよい',1.45,'soft');
  }
  function animate(dt,at,wq,k){
    const w=ctx.W(),p=ctx.P();if(!wand||w!==holder)return false;
    const a=p.atk,y=me.root.rotation.y,sz=ctx.size(),stroke=a?Math.sin(Math.PI*min(1,a.t/a.dur)):0;
    const lift=castLock>0?.12:.045*Math.sin(moving*4.6),reach=sz*(.08+.40*stroke+(castLock>0?.27:0));
    const side=.425*sz,dy=.48*sz+lift;
    at.set(pos().x+Math.cos(y)*side+Math.sin(y)*reach,pos().y+dy,pos().z-Math.sin(y)*side+Math.cos(y)*reach);
    w.grp.position.lerp(at,k);w.grp.scale.setScalar((.70+.48*sz)*(ctx.knows('ring')?1.18:1.04));
    wq.setFromAxisAngle(new T.Vector3(Math.cos(y),0,-Math.sin(y)),a?.19+.82*stroke:castLock>0?.57:.15);
    w.grp.quaternion.slerp(wq,k);return true;
  }
  function duration(base){return live?base*(weapon==='thunder'?1.46:.94):base;}
  function bolt(b,a){
    if(!live)return;
    const beam=(a.starWeapon||weapon)==='thunder';
    b.starWeapon=a.starWeapon||weapon;
    b.dmg*=beam?1.36:1;b.v.multiplyScalar(beam?1.40:1.07);
    b.m.material.emissive.set(beam?'#85acff':'#9cd851');b.m.material.color.set(beam?'#d9fbff':'#f6ff92');
    b.m.scale.setScalar(a.n===2?1.05:.81);
    if(beam)b.m.scale.y=1.37;
  }
  function fire(which){
    if(!live||busy()||A.paused)return;
    const p=ctx.P(),role=ctx.role(),m=target();
    if(which===3&&meter<100){notice('★ '+meter+' / 100　あてて ためよう',1.3,'soft');return;}
    if(p.dodge||castLock>0||(which===1&&p.skillCd>0)||(which===2&&cs>0)||(which===3&&burstLock>0))return;
    if(!m&&!(which===1&&['heal','guard'].includes(role))){
      notice('あいてに もう少し 近づこう',1.35,'soft');return;
    }
    if(which===1){
      p.skillCd=role==='heal'?10:role==='guard'?10:role==='slow'?7.3:5.4;
      if(role==='heal'){p.hp=min(p.max,p.hp+2);X.hearts(3);}
      if(role==='guard'){p.guardT=ctx.knows('ring')?5:4;}
      ctx.team();if(ctx.knows('star')&&m)ctx.stars();
      music.effect('wind');
    }
    if(which===2){cs=4.2;music.effect(weapon==='thunder'?'zap':'bloom');}
    if(which===3){meter=0;burstLock=1.3;music.effect('nova');}
    if(m&&alive(m)){
      A.target=m;aimAt(16);
      const shot=art.spell(pos(),m,which,weapon==='thunder');
      shot.weapon=weapon;shot.role=role;shot.origin=pos().clone();
      spells.push(shot);
    }else if(which===1){notice(role==='heal'?'はっぱで たいりょく 回復！':'まもりの こうら',1.35);}
    castLock=which===3?.55:.27;
    p.atk=null;p.queue=false;me.doAct('attack',castLock+.09);ctx.ui();skillUi();
  }
  function land(b){
    const {tg,kind,weapon,role}=b;
    if(!alive(tg)||range(tg)>19)return;
    const dmg=power()*(kind===1?(role==='power'?19:11):kind===2?(weapon==='thunder'?32:30):92);
    const blast=kind===3?6.9:kind===2&&weapon==='normal'?3.95:kind===1&&weapon==='normal'?2.78:0;
    const list=ctx.mons().filter(m=>m!==tg&&blast&&alive(m)&&m.aggro&&m.st!=='weary'&&m.pos.distanceTo(tg.pos)<m.def.r+blast);
    for(const m of [...list.slice(0,4),tg]){
      if(!alive(m))continue;
      const combo=kind===2&&marked(m)&&!hard(m);
      if(kind===1&&!hard(m)){
        m.starOpen=4.35;
        if(role==='slow')m.slowT=5.25;
      }
      if(combo){m.starOpen=0;if(m===tg)combos++;}
      const tech={kind,weapon,combo,main:m===tg};
      hitMonster(m,dmg*(m===tg?1:.57)*(combo?2.24:1),b.origin,tech);
    }
  }
  function scale(m,dmg,tech){
    if(!live||!tech)return dmg;
    tech.strong=wet(m)&&tech.weapon==='thunder'&&!hard(m);
    const opportunistic=tech.kind===0&&(marked(m)||vulnerable.test(m.st));
    return dmg*(tech.strong?1.36:1)*(opportunistic?1.17:1);
  }
  function impact(m,at,damage,tech={},weak,isHard=false){
    if(!live)return;
    tech=tech||{};
    const info={...tech,weak,hard:isHard,damage:Math.round(damage)};
    if(m.hp>0&&tech.kind===1&&!isHard)m.starOpen=4.35;
    if(tech.main!==false){
      if(tech.kind!==3)gain(tech.combo?22:tech.kind===1?13:tech.kind===2?11:tech.kind===0?8:3);
      last={...info,target:m.kind};
      const blast=tech.kind===2||tech.kind===3;
      if(isHard)notice('かたい！　こうらを 待とう',1.24,'soft');
      else if(tech.combo){notice('★ れんけい！　'+Math.round(damage),1.45,'ready');music.effect('break');}
      else if(tech.kind===1&&m.hp>0)notice('★ が ついた！　つぎは わざ２',1.16);
      else if(tech.kind===3)notice('ひっさつ！　'+Math.round(damage),1.43,'ready');
      else if(tech.strong)notice('かみなりが きいた！',.77,'good');
      if(blast&&m.hp>0)m.starJolt=.28;
      if(tech.kind!==3&&!tech.combo)music.effect(tech.weapon==='thunder'?'zap':tech.kind===1?'wind':'hit');
      if(tech.combo||tech.kind===3)ctx.punch(tech.kind===3?.17:.09);
    }
    art.strike(m,at,info);
  }
  function state(m,st,old){
    if(!live||!m.aggro)return;
    if(st.startsWith('wind')){
      m.starWind=false;m.starTurn=0;
      if(range(m)<13)music.effect(wet(m)?'tellWater':st==='windspin'||st==='windshell'?'tellRing':'tell');
    }
    if(recover.test(st)&&st!=='jump'){
      const water=st==='lunge'||st==='stomp'&&m.kind==='suiren';
      if(range(m)<15)music.effect(water?'splash':'rush');
    }
    if(recover.test(old)&&['idle','land','dizzy'].includes(st)&&!m.def.flee){
      // Dodging leaves a genuine opening without spending either attack skill.
      if(m.starWind){m.starOpen=max(2.6,m.starOpen||0);m.starWind=false;
        notice('よけた！　わざ２ の チャンス',1.1);gain(9);music.effect('turn');
      }
      if(old==='charge'&&st==='idle')m.t=-.54;
    }
    if(st==='down'||st==='friend'||st==='return')m.starOpen=0;
    art.enemyState(m,st,old);
  }
  function dodge(dir,stick){
    if(!live)return;
    const m=nearest(12.5,m=>m.aggro&&(/^(wind|charge|tackle|lunge|jump|spin)/.test(m.st)))||A.target;
    if(m&&alive(m)){
      const p=pos(),dx=p.x-m.pos.x,dz=p.z-m.pos.z;
      if(!stick&&line.test(m.st)){
        const c=Math.cos(m.yaw),s=Math.sin(m.yaw),k=dx*c-dz*s<-.01?-1:1;
        dir.set(k*c,0,-k*s);
      }else if(!stick&&m.st!=='wander'&&Math.hypot(dx,dz)>.05)dir.set(dx,0,dz).normalize();
      if((/^wind/.test(m.st)&&m.t>.24)||recover.test(m.st))m.starTurn=.65;
    }
    art.dodge(pos());music.effect('leap');
  }
  function handleTurn(m,dt){
    if(!m.starTurn)return;
    m.starTurn=max(0,m.starTurn-dt);
    if(m.starWind||m.starTurn<=0||ctx.P().hp<=0)return;
    if(!recover.test(m.st))return;
    const dx=pos().x-m.pos.x,dz=pos().z-m.pos.z;
    if(line.test(m.st)){
      if(Math.abs(dx*Math.cos(m.yaw)-dz*Math.sin(m.yaw))>m.def.r+.31)m.starWind=true;
    }else if(m.st==='jump'){if(m.target.distanceTo(pos())>m.def.jumpR)m.starWind=true;}
    else if(m.st==='spin'||m.st==='stomp'){
      if(Math.hypot(dx,dz)>(m.st==='spin'?m.def.spinR:m.def.stompR))m.starWind=true;
    }else m.starWind=!!ctx.P().dodge;
  }
  function skillUi(){
    if(!live||!ctx.P())return;
    const p=ctx.P(),one=$('skillBtn'),two=$('starSecond'),nova=$('starNova');
    const mark=marked(A.target)&&!hard(A.target);
    const cd=(b,t,maxSec,up)=>{
      const num=t>0?Math.ceil(t)+'':'';
      if(b.dataset.cd!==num)b.dataset.cd=num;
      const disabled=String(t>0);if(b.getAttribute('aria-disabled')!==disabled)b.setAttribute('aria-disabled',disabled);
      b.style.setProperty('--cd',(max(0,min(1,t/maxSec))*360).toFixed(0)+'deg');
      b.classList.toggle('star-up',!!up&&t<=0);
    };
    cd(one,p.skillCd,ctx.role()==='power'?5.4:ctx.role()==='slow'?7.3:10,false);
    cd(two,cs,4.2,mark);cd($('dodgeBtn'),p.dodgeCd,.55,false);
    const txt=ctx.buddy()&&ctx.hearts()>0?'♥'.repeat(ctx.hearts())+'♡'.repeat(3-ctx.hearts()):'ひらく';
    if($('skillLbl').textContent!==txt)$('skillLbl').textContent=txt;
    one.classList.toggle('link',!!ctx.buddy()&&ctx.hearts()===3&&p.skillCd<=0);
    nova.setAttribute('aria-disabled',String(meter<100));
    nova.classList.toggle('star-up',meter>=100);
    nova.style.setProperty('--charge',meter*3.6+'deg');
    const text=meter>=100?'ひっさつ':meter+'%';
    if($('trailMeter').textContent!==text)$('trailMeter').textContent=text;
  }
  function hud(m,threat){
    let text='',style='soft';
    if(threat){
      const st=threat.st;
      text=threat.kind==='kiradora'&&st==='windlunge'?'水の みちから よけて！':st==='windspin'?'光る 輪の そとへ！':line.test(st)?'よこに よけて！':st==='windcall'?'なかまを よぶよ！':st==='windshell'?'こうらを かまえた！':st==='windthrow'||st==='windquake'?'足もとを 見て よけて！':'わっかの 外へ！';
      style='warn';
    }else if(feedback>0){
      text=focusText;style=kind;
    }else if(m){
      if(hard(m))text='こうらが ひらくまで 待とう';
      else if(marked(m)){
        text='★ わざ２ で おいうち　'+Math.ceil(m.starOpen)+'秒';style='good';
      }else if(m.st==='weary')text='へとへと…　こうぶつを あげる？';
      else if(meter>=100){text='★ ひっさつ　いつでも！';style='ready';}
      else if(ctx.P().skillCd<=0)text='わざ１ → ★ が ついたら わざ２';
      else if(wet(m)&&weapon==='normal')text='水の子には かみなりが きくよ';
      else text='こうげき 長おしで ★ を ためよう';
    }
    setHud(text,style);
    $('dodgeBtn').classList.toggle('star-up',!!threat&&ctx.P().dodgeCd<=0);
    $('advUI').classList.toggle('star-battle',!!m);
    const badge=m?wet(m)?'雷が きく':marked(m)?'★':'' : '';
    if($('advMon').dataset.weak!==badge)$('advMon').dataset.weak=badge;
  }
  function beginFrame(dt){
    if(!live)return;
    const p=pos();art.frame(dt,p);
    if(lootTime>0){lootTime=Math.max(0,lootTime-dt);if(!lootTime)$('starLoot').hidden=true;}
    grace=max(0,grace-dt);
    calm=Math.hypot(A.input.x,A.input.y)>.12?0:calm+dt;
    castLock=max(0,castLock-dt);quiet=max(0,quiet-dt);cs=max(0,cs-dt);feedback=max(0,feedback-dt);burstLock=max(0,burstLock-dt);moving+=dt;
    for(const m of ctx.mons()){
      if(m.starOpen>0)m.starOpen=max(0,m.starOpen-dt);
      if(m.starGuard>0)m.starGuard=max(0,m.starGuard-dt);
      if(m.starJolt>0)m.starJolt=max(0,m.starJolt-dt);
    }
    for(let i=spells.length-1;i>=0;i--){
      const b=spells[i];
      if(ctx.P().hp<=0||!alive(b.tg)){spells.splice(i,1);continue;}
      if(b.step(dt)){spells.splice(i,1);land(b);}
    }
  }
  function endFrame(dt,speed){
    if(!live)return;
    const p=pos(),m=alive(A.target)?A.target:null;
    const danger=nearest(13,z=>z.aggro&&z.st?.startsWith('wind'));
    if(speed>0&&p.y<.035){
      pace+=speed*dt;if(pace>1.55){pace=0;music.effect('step');}
    }
    for(const z of ctx.mons())if(z.starTurn)handleTurn(z,dt);
    guide=course.step(dt,p,m||feedback>0);
    art.paint(dt,p,guide,m,ctx.mons());
    const zone=echoes.step(dt,p,!!m||!!danger);
    music.update(dt,!!m,zone);
    skillUi();hud(m,danger);
  }
  function status(){
    if(!live)return null;
    return {weapon,meter,casts:spells.length,cs,casting:castLock,opened:A.target?.starOpen||0,feedback:lastText,mode,combos,last,
      course:course.status(),music:music.status(),fx:art.status(),echo:echoes.status(),sight:ctx.beforeSight()};
  }
  return {get active(){return live;},get casting(){return live&&castLock>0;},get weapon(){return weapon;},get notes(){return live?course.notes:[];},
    prepare(...a){prepare(...a);echoes.prepare();},enter(...a){enter(...a);echoes.enter();},exit(...a){echoes.exit();exit(...a);},
    fire,swap,animate,bolt,dodge,scale,impact,state,skillUi,beginFrame,endFrame,status,duration,
    // A named trail directs the camera to its guardian, not every friendly creature
    // wandering across a fork. Free exploration and intentional encounters still work.
    canNotice(m,d){
      if(!live||m.kind===course.target||m.def.big||m.owner||m.temp)return true;
      if(grace>0)return false;
      // Permit listening beside small wildlife. Already active fights and
      // the guardian being tracked remain active (nothing resets by stepping
      // off the trail), but curious minor creatures do not ambush a listener.
      if(!m.aggro&&echoes.quietSpot(pos()))return false;
      if(!course.target)return true;
      if(alive(A.target)&&A.target.kind===course.target)return false;
      return d<2.65&&calm>.55&&!busy();
    },
    focus(){
      if(!live||!course.target)return null;
      return nearest(12.8,z=>z.kind===course.target&&z.aggro&&!z.temp&&!z.owner);
    },
    take(k,n){
      if(!live)return;
      if(!lootTime)for(const a in collected)delete collected[a];
      collected[k]=(collected[k]||0)+n;lootTime=2.25;
      const z=$('starLoot'),keys=Object.keys(collected);
      z.textContent=keys.length<=2?keys.map(a=>X.itemName(a)+' ＋'+collected[a]).join('　'):'おみやげ　＋'+Object.values(collected).reduce((a,b)=>a+b,0)+'こ';
      z.hidden=false;
    },
    ward(m){if(m.starGuard>0)return false;m.starGuard=3.4;return true;},
    defeated(m){if(live){
      if(!m.temp&&!m.owner){A.holdAtk=false;ctx.P().queue=false;ctx.P().atk=null;}
      feedback=0;if(!m.temp&&!m.owner)grace=6.5;course.defeated(m);
    }},
    spark(b){if(live)art.spark(b);},turn(){if(live)gain(12);},map(c,x,y){if(live){course.map(c,x,y);echoes.map(c,x,y);}}
  };
}
g.StarTrail={create};
})(window);
