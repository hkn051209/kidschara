/* Outings where gestures (and equivalent taps) leave a visible memory. */
(function(g) {
'use strict';
const names={2:'おはなばたけ',4:'ピクニック',6:'まいごさがし',7:'おでかけ写真',8:'風車のおてがみ',11:'きのみの木'};
const flowers=[['peach','ももいろ','#dd8998'],['cream','クリーム','#e4bd61'],['lavender','ふじいろ','#ab8bc8']];
const foods={cookie:['おでかけクッキー','🍪'],berry:['きのみ','🫐'],apple:['りんご','🍎']};
const positions=[[1.34,4.4],[1.83,4.35],[2.31,4.27],[2.77,4.16],[1.33,3.86],[1.79,3.84],[2.28,3.76],[2.75,3.70]];
const notes={
 star:{name:'星の 手紙',hint:'brook',text:'川べりの 石を よーく見て。星みたいな しるしが かくれてるよ。'},
 leaf:{name:'葉っぱの 手紙',hint:'roots',text:'大きな 木の 根元を 見てね。葉っぱの しるしが たからの 目印だよ。'}
};
function bedding(L){
 const c=L.outingCraft||{},source=Array.isArray(c.flowerSlots)?c.flowerSlots:[];
 const used=new Set();
 return (Array.isArray(L.beds)?L.beds:[]).slice(0,8).map((_,i)=>{
   let n=source[i];
   if(!Number.isInteger(n)||n<0||n>=positions.length||used.has(n))n=positions.findIndex((_,j)=>!used.has(j));
   used.add(n);return n;
 });
}
function harvestCount(L,trip){
 const c=L.outingCraft||{};
 return c.waterAt>=L.tree&&c.waterAt<trip&&!(c.lastFruit>c.waterAt)?2:1;
}
function open(i,u,s,finish,env={}){
 if(!names[i])return false;
 const L=s.life||{},c=L.outingCraft||{},trip=s.outings||0;
 const d=document.createElement('dialog');
 d.id='outingCraftDialog';d.className='outing-craft outing-memory';d.setAttribute('aria-labelledby','omTitle');
 const el=(p,tag,cls,txt)=>{
   const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;p.appendChild(e);return e;
 };
 const btn=(p,txt,fn,cls)=>{
   const b=el(p,'button',cls,txt);b.type='button';b.onclick=fn;return b;
 };
 const head=el(d,'header'),title=el(head,'h2',null,names[i]);title.id='omTitle';
 const close=btn(head,'とじる',()=>end(), 'oc-close');
 const note=el(d,'p','oc-caption'),scene=el(d,'div','om-scene om-'+i), controls=el(d,'div','om-controls'), msg=el(d,'p','oc-status');
 msg.setAttribute('role','status');
 let active=true;
 function end(value){
   if(!active)return;
   active=false;d.close();d.remove();if(value!==undefined)finish(value);
 }
 function paintHint(s){msg.textContent=s;}
 function select(b,group){for(const n of group.querySelectorAll('button'))n.setAttribute('aria-pressed',String(n===b));}
 function swatch(parent,name,icon,fn,color){
   const b=btn(parent,'',fn,'om-choice');const chip=el(b,'span','om-chip',icon);
   if(color)chip.style.setProperty('--swatch',color);
   chip.setAttribute('aria-hidden','true');el(b,'span',null,name);return b;
 }
 // A touch gesture is never required: these controls also work with two taps or the keyboard.
 function drag(origin,target,done){
   let dragging=null,lastDrag=0;
   origin.addEventListener('click',ev=>{if(performance.now()-lastDrag<350){ev.preventDefault();ev.stopImmediatePropagation();}},true);
   origin.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0||origin.disabled)return;
     origin.setPointerCapture?.(e.pointerId);dragging={id:e.pointerId,x:e.clientX,y:e.clientY};
   };
   function update(e){
     if(!dragging||dragging.id!==e.pointerId)return;
     if(!dragging.ghost){
       if(Math.hypot(e.clientX-dragging.x,e.clientY-dragging.y)<10)return;
       dragging.ghost=el(d,'span','om-ghost',origin.querySelector('.om-chip')?.textContent||'💧');
     }
     dragging.ghost.style.left=e.clientX+'px';dragging.ghost.style.top=e.clientY+'px';
     target.classList.toggle('om-hover',target.contains(document.elementFromPoint(e.clientX,e.clientY)));
   }
   function up(e,cancel){
     if(!dragging||dragging.id!==e.pointerId)return;
     const ghost=dragging.ghost;dragging=null;
     if(!ghost)return;
     lastDrag=performance.now();ghost.remove();target.classList.remove('om-hover');
     if(!cancel&&target.contains(document.elementFromPoint(e.clientX,e.clientY)))done();
   }
   origin.onpointermove=update;origin.onpointerup=e=>up(e,false);origin.onpointercancel=e=>up(e,true);
 }
 function vector(s){scene.insertAdjacentHTML('afterbegin',s);}
 if(i===2){
   note.textContent='色をえらんで、あいている土をタップ。次に来たら、そこに咲くよ。';
   const placed=bedding(L),grid=el(scene,'div','om-beds');let color='peach';
   for(let j=0;j<positions.length;j++){
     const k=placed.indexOf(j);
     const b=btn(grid,k>=0?'✿':'＋',()=>end({flower:color,slot:j}),'om-bed');
     b.setAttribute('aria-label',(j+1)+'番の '+(k<0?'あき地':'花'));
     b.disabled=k>=0;b.dataset.seed=String(k>=0&&(L.beds[k]>=trip));
     if(k>=0)b.style.setProperty('--swatch',flowers.find(v=>v[0]===c.flower?.[k])?.[2]||flowers[0][2]);
   }
   if(placed.length===positions.length)paintHint('この花だんは いっぱい。今ある花は そのまま残るよ。');
   flowers.forEach(([k,n,h],index)=>{
     const b=swatch(controls,n,'✿',()=>{color=k;select(b,controls);},h);b.setAttribute('aria-pressed',String(index===0));
   });
 }
 if(i===4){
   note.textContent='おやつを おさらに はこんで 分けよう。タップでも えらべるよ。';
   vector('<svg viewBox="0 0 360 122" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="omCloth" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#f0d2a7"/><path d="M0 9H32M0 22H32M9 0V32M22 0V32" stroke="#e6967d" stroke-opacity=".45" stroke-width="4"/></pattern></defs><path d="M54 17h252l29 93H27Z" fill="url(#omCloth)" stroke="#a56d50" stroke-width="2"/></svg>');
   const plate=btn(scene,'おともの おさら',()=>{if(pick)eat(pick);else paintHint('さきに おやつを えらんでね。');},'om-plate');
   let pick=null,fed=false,touched=0;
   const done=btn(d,'ごちそうさま',()=>end({food:pick,shared:true}),'om-confirm');done.disabled=true;
   function eat(k){
     if(fed)return;
     pick=k;fed=true;plate.textContent=foods[k][1];plate.disabled=true;
     const favorite=env.favorite||'berry', hasBuddy=env.hasBuddy;
     paintHint(hasBuddy?(k===favorite?'おともが 大よろこび！ '+foods[k][0]+'、好きみたい。':'おともと はんぶんこ。おいしそうに 食べたよ。'):'しきものに すわって、ゆっくり たべたよ。');
     scene.classList.add('om-fed');done.disabled=false;
     for(const b of controls.querySelectorAll('button'))b.disabled=true;
     env.munch?.();
   }
   for(const [k,[name,emoji]] of Object.entries(foods)){
     const b=swatch(controls,name,emoji,()=>{
       if(pick===k&&performance.now()-touched>120){eat(k);return;}
       pick=k;touched=performance.now();select(b,controls);paintHint('「'+name+'」を おさらへ！');
     });
     b.disabled=k!=='cookie'&&!(s.bag?.[k]>0);drag(b,plate,()=>eat(k));
   }
 }
 if(i===6){
   if(u.j){
     note.textContent='風車の ところまで ついてきたよ。ただいまを いおう。';
     el(scene,'span','om-finds','🐇　⌂');btn(controls,'おうちに ついた',()=>end({escort:true}),'om-confirm');
   }else{
     note.textContent='草の あいだから、小さな物音。目をこらして みつけてね。';
     const hidden=(trip+1)%3;let found=false;
     const brush=el(scene,'div','om-bushes');
     for(let j=0;j<3;j++){
       const b=btn(brush,'',()=>{
         if(found)return;
         if(j!==hidden){b.classList.add('om-quiet');paintHint('ここは しずか。葉っぱが ゆれている方を 見てみよう。');return;}
         found=true;b.classList.add('om-rabbit');b.textContent='🐇';
         note.textContent='うさぎさん だった！ 風車のおうちまで いっしょに歩こう。';
         btn(controls,'いっしょに いこう',()=>end({escort:true}),'om-confirm').focus();
       },'om-bush'+(j===hidden?' om-rustle':''));
       b.setAttribute('aria-label',(j+1)+'番の 草むら'+(j===hidden?'・葉っぱが ゆれてる':''));
     }
   }
 }
 if(i===7){
   note.textContent='ポーズと 写る広さを えらぼう。おともや 森も まんなかに 入れられるよ。';
   scene.classList.add('om-photo');
   const holder=el(scene,'div','om-view-holder');
   const view=el(holder,'img','om-photo-view');view.alt='いまの 景色';
   const preview=env.preview?.();if(preview){view.src=preview.src;holder.style.aspectRatio=String(preview.ratio);}
   const frame=el(holder,'div','om-camera-frame');frame.dataset.frame='wide';
   const row1=el(controls,'div','om-photo-buttons'),row2=el(controls,'div','om-photo-buttons');let pose='happy',crop='wide',frameX=.5;
   const compose=el(controls,'div','om-photo-buttons');compose.hidden=true;
   function frameAt(x){
     frameX=Math.max(.28,Math.min(.72,x));frame.style.setProperty('--om-frame-x',frameX*100+'%');
   }
   btn(compose,'← 左',()=>frameAt(frameX-.09));btn(compose,'まんなか',()=>frameAt(.5));btn(compose,'右 →',()=>frameAt(frameX+.09));
   for(const [value,name] of [['happy','にっこり'],['jump','ぴょん'],['look','森を 見る']]){
     const b=btn(row1,name,()=>{pose=value;select(b,row1);});b.setAttribute('aria-pressed',String(pose===value));
   }
   for(const [value,name] of [['wide','景色も'],['near','アップ']]){
     const b=btn(row2,name,()=>{crop=value;select(b,row2);frame.dataset.frame=value;compose.hidden=value!=='near';});b.setAttribute('aria-pressed',String(crop===value));
   }
   btn(d,'しゃしんを とる',()=>end({pose,frame:crop,frameX}),'om-confirm');
 }
 if(i===8){
   scene.classList.add('om-mail');el(scene,'span','om-finds',u.j?'✉　⌂':'✉　❧');
   if(u.j){
     note.textContent='風車のポストへ。次のお出かけで、印に合わせた おへんじが 届くよ。';
     btn(controls,'ポストに いれる',()=>end({send:true}),'om-confirm');
   }else{
     note.textContent='どの印の 手紙を とどけよう？';
     let read=false,hint=null;
     if(c.letter?.trip!=null&&c.letter.trip<trip&&!c.letter.read){
       const prev=notes[c.letter.stamp]||notes.star;
       btn(scene,'おへんじを ひらく',e=>{
         read=true;hint=prev.hint;paintHint(prev.text);e.currentTarget.disabled=true;
       },'om-openletter');
     }
     for(const [k,m] of Object.entries(notes))swatch(controls,m.name,k==='star'?'★':'❧',()=>end({stamp:k,read,hint}));
   }
 }
 if(i===11){
   el(scene,'span','om-finds',L.tree==null?'🌱':'♣');
   const ready=L.tree!=null&&trip-L.tree>=2&&c.lastFruit!==trip;
   if(L.tree==null){
     note.textContent='森で そだてたい木を えらぼう。あとで 実を つみに こようね。';
     swatch(controls,'りんごの木','🍎',()=>end({tree:'apple'}));swatch(controls,'きのみの木','🫐',()=>end({tree:'berry'}));
   }else if(ready){
     const n=harvestCount(L,trip);
     note.textContent=n===2?'お水の おかげで、実が ２つ なったよ！':'実が なったよ！ピクニックにも 持っていけるね。';
     btn(controls,'実を '+n+'こ つむ',()=>end({fruit:true}),'om-confirm');
   }else{
     note.textContent=c.waterAt===trip?'きょうの 水やりは できたよ。次に 実が なるのが 楽しみだね。':'じょうろを 根元に はこぶと、次の しゅうかくが １つ ふえるよ。';
     const target=btn(scene,'ここに お水',()=>end({water:true}),'om-water-target');
     const water=swatch(controls,'みずを あげる','💧',()=>end({water:true}));drag(water,target,()=>end({water:true}));
     target.disabled=water.disabled=c.waterAt===trip;
   }
 }
 d.addEventListener('cancel',e=>{e.preventDefault();end();});document.body.append(d);d.showModal();close.focus();
 return true;
}
g.OutingMemory={open,positions,bedding,harvestCount};
})(window);
