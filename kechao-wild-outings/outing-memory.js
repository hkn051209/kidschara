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
     const hit=document.elementFromPoint(e.clientX,e.clientY);if(!cancel&&target.contains(hit))done(hit);
   }
   origin.onpointermove=update;origin.onpointerup=e=>up(e,false);origin.onpointercancel=e=>up(e,true);
 }
 function localArt(theme){
   const lead={2:'#e5cc8d',4:'#d4b27e',6:'#9aab70',8:'#c3ae83',11:'#b5c991'}[theme];
   vector(`<svg viewBox="0 0 360 165" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
   <defs><linearGradient id="woodNotes" x2=".2" y2="1"><stop stop-color="#f4df9d"/><stop offset="1" stop-color="#90b389"/></linearGradient>
   <pattern id="grainNotes" width="29" height="23" patternUnits="userSpaceOnUse"><path d="m5 12 3-1m11 5 2 1m4-12 1 2" stroke="#fff6c6" opacity=".6"/></pattern></defs>
   <rect width="360" height="165" fill="url(#woodNotes)"/><path d="M0 82Q32 56 63 79T138 66T217 87T288 66T360 77V165H0Z" fill="#7fa47c"/>
   <path d="M0 105Q119 76 202 116Q285 145 360 98V165H0Z" fill="${lead}"/><path d="M0 101Q117 126 192 113T360 106V165H0Z" fill="url(#grainNotes)"/>
   ${[11,24,335,352].map((x,j)=>`<path d="M${x} 151q5-12 5-20m-5 20q-1-13-6-15m6 15q5-10 10-8" stroke="#526f4f" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="${x+5}" cy="133" r="3" fill="${j%2?'#f4ded4':'#ffdf92'}"/>`).join('')}
   </svg>`);
 }
 function vector(s){scene.insertAdjacentHTML('beforeend',s);}
 if(i===2){
   localArt(i);
   note.textContent='色をえらんで、あいている土をタップ。次に来たら、そこに咲くよ。';
   const placed=bedding(L),grid=el(scene,'div','om-beds');let color='peach',slot=null;
   const art=new Image();
   art.onload=()=>d.classList.add('om-art');art.src='story/garden-blooms.webp';
   function preview(){
     for(const [j,b] of Array.from(grid.children).entries()){
       if(b.disabled)continue;
       if(slot===j)b.dataset.bloom=color;else delete b.dataset.bloom;
     }
     if(slot!==null)paintHint((slot+1)+'ばんに '+flowers.find(f=>f[0]===color)[1]+'を まくよ。');
   }
   const plant=btn(d,'ここに たねを まく',()=>{if(slot!==null)end({flower:color,slot});},'om-confirm');plant.disabled=true;
   for(let j=0;j<positions.length;j++){
     const k=placed.indexOf(j);
     const b=btn(grid,k>=0?'✿':'＋',()=>{slot=j;select(b,grid);plant.disabled=false;preview();},'om-bed');
     b.setAttribute('aria-label',(j+1)+'番の '+(k<0?'あき地':'花'));
     b.disabled=k>=0;b.dataset.seed=String(k>=0&&(L.beds[k]>=trip));
     if(k>=0){
       const flower=flowers.find(v=>v[0]===c.flower?.[k])||flowers[0],young=L.beds[k]>=trip;
       b.style.setProperty('--swatch',flower[2]);b.dataset.bloom=young?'sprout':flower[0];
       b.setAttribute('aria-label',(j+1)+'番の '+flower[1]+(young?'の ふたば':'の 花'));
     }
   }
   if(placed.length===positions.length)paintHint('この花だんは いっぱい。今ある花は そのまま残るよ。');
   flowers.forEach(([k,n,h],index)=>{
     const b=swatch(controls,n,'✿',()=>{color=k;select(b,controls);preview();},h);b.setAttribute('aria-pressed',String(index===0));
     b.querySelector('.om-chip').dataset.bloom=k;
   });
 }
 if(i===4){
   localArt(i);
   note.textContent='おやつを おさらに はこんで 分けよう。タップでも えらべるよ。';
   vector('<svg viewBox="0 0 360 122" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="omCloth" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#f0d2a7"/><path d="M0 9H32M0 22H32M9 0V32M22 0V32" stroke="#e6967d" stroke-opacity=".45" stroke-width="4"/></pattern></defs><path d="M54 17h252l29 93H27Z" fill="url(#omCloth)" stroke="#a56d50" stroke-width="2"/></svg>');
   const plate=btn(scene,env.hasBuddy?'おともの おさら':'おさら',()=>{if(pick)eat(pick,'pal');else paintHint('さきに おやつを えらんでね。');},'om-plate');
   const hand=env.hasBuddy?btn(scene,'じぶんの おさら',()=>{if(pick)eat(pick,'self');else paintHint('おやつを えらぼう。');},'om-plate om-own'):null;
   let pick=null,fed=false,touched=0;const portions=new Set();
   const done=btn(d,'ごちそうさま',()=>end({food:pick,shared:true}),'om-confirm');done.disabled=true;
   function eat(k,side='pal'){
     if(fed||portions.has(side))return;
     if(!portions.size)pick=k;
     portions.add(side);
     const target=side==='self'?hand:plate;target.textContent=foods[pick][1];target.disabled=true;
     if(hand&&portions.size<2){
       for(const b of controls.querySelectorAll('button'))b.disabled=b.dataset.food!==pick;
       paintHint('ひとつ 分けたよ。もう半分を もう一つのおさらに。');env.munch?.();return;
     }
     fed=true;k=pick;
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
     b.dataset.food=k;b.disabled=k!=='cookie'&&!(s.bag?.[k]>0);
     drag(b,scene,hit=>{const to=hit?.closest('.om-plate');if(to===hand&&hand)eat(k,'self');else if(to===plate)eat(k,'pal');else paintHint('おさらの 上に おこう。');});
   }
 }
 if(i===6){
   localArt(i);
   if(u.j){
     scene.classList.add('om-arrived');
     note.textContent='風車の ところまで ついてきたよ。ただいまを いおう。';
     el(scene,'span','om-finds','🐇　⌂');btn(controls,'おうちに ついた',()=>end({escort:true}),'om-confirm');
   }else{
     note.textContent='草の あいだから、小さな物音。目をこらして みつけてね。';
     const hidden=(trip+1)%3;let found=false;
     const clue=el(scene,'p','om-paw-clue','まるい あしあとが 草へ つづいてるよ');clue.setAttribute('aria-hidden','true');
     const brush=el(scene,'div','om-bushes');
     for(let j=0;j<3;j++){
       const b=btn(brush,'',()=>{
         if(found)return;
         if(j!==hidden){b.classList.add('om-quiet');paintHint('ここは しずか。葉っぱが ゆれている方を 見てみよう。');return;}
         found=true;b.classList.add('om-rabbit');b.textContent='🐇';clue.remove();
         for(const q of brush.children)q.disabled=q!==b;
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
   localArt(i);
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
     let selected=null;
     const seal=btn(d,'手紙を とじる',()=>{if(selected)end({stamp:selected,read,hint});},'om-confirm');seal.disabled=true;
     for(const [k,m] of Object.entries(notes)){
       const b=swatch(controls,m.name,k==='star'?'★':'❧',()=>{selected=k;select(b,controls);seal.disabled=false;paintHint(m.name+'を 風車に 届けよう。');});
     }
   }
 }
 if(i===11){
   localArt(i);
   vector('<svg viewBox="0 0 360 165" aria-hidden="true"><path d="M176 155q12-38 7-68m-2 34-30-28m30 15 30-22" stroke="#8e5f40" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M121 93q-22-40 27-56 29-36 59-7 50-12 49 35 21 32-28 39-24 25-60 6-34 8-47-17Z" fill="#7eab66" stroke="#577c52" stroke-width="2"/><path d="M133 81q18-11 36-7m-6-25q13-10 24-5m19 39q13-13 31-10" stroke="#a7c884" stroke-width="6" fill="none" stroke-linecap="round"/></svg>');
   const ready=L.tree!=null&&trip-L.tree>=2&&c.lastFruit!==trip;
   if(L.tree==null){
     note.textContent='森で そだてたい木を えらぼう。あとで 実を つみに こようね。';
     swatch(controls,'りんごの木','🍎',()=>end({tree:'apple'}));swatch(controls,'きのみの木','🫐',()=>end({tree:'berry'}));
   }else if(ready){
     const n=harvestCount(L,trip);
     note.textContent=n===2?'お水の おかげで、実が ２つ なったよ！':'実が なったよ！ピクニックにも 持っていけるね。';
     let picked=0;
     const gather=el(scene,'div','om-fruit-cluster');
     const collect=btn(controls,'かごへ 入れる',()=>end({fruit:true}),'om-confirm');collect.disabled=true;
     for(let k=0;k<n;k++){
       const f=btn(gather,c.tree==='berry'?'🫐':'🍎',()=>{
         f.disabled=true;f.classList.add('picked');picked++;
         paintHint('かご　'+picked+' / '+n+'こ');collect.disabled=picked!==n;
       },'om-tree-fruit');
       f.setAttribute('aria-label',(k+1)+'ばんの 実を つむ');
     }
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
