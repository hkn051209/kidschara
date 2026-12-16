/* Two self-contained outings. Only a finished challenge hands off a reward. */
(function(g){
'use strict';
let active=null;
let dialog;
const $=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
const svg=(attrs)=>'<svg viewBox="0 0 360 165" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+attrs+'</svg>';
const directions=['ひだり','まんなか','みぎ'];
const eddy=lane=>(lane+2)%3;
const wood=[{n:'みじかい',w:46},{n:'ふつう',w:69},{n:'ながい',w:91}];
const riverNames=['すいれんの水門','丸石のせ','野ばらの川岸','向こう岸'];
const decor=(kind=0)=>[0,1].map((n)=>{
 const x=n?345:17, k=n?1:-1;
 return [0,1,2].map((j)=>{
   const y=36+j*47;
   return `<g transform="translate(${x+k*j*3} ${y})"><path d="M0 5q5-12 8-14M0 5q-1-10-7-13M0 5q-4-4-10-5" fill="none" stroke="#62794f" stroke-width="2.6" stroke-linecap="round"/><path d="M-8 -10q-5-7 5-5 1-7 8-3 1 9-7 10Z" fill="${kind===2?'#dd9a9f':'#a9c47b'}"/><circle cx="-2" cy="-13" r="2.4" fill="#fde7a9"/><ellipse cx="3" cy="10" rx="8" ry="3" fill="#756f4f" opacity=".28"/></g>`;
 }).join('');
}).join('');
const gapOrders=[[2,0,1],[1,2,0],[0,1,2]];
function sound(name,fallback){try{(g.Sound?.[name]||g.Sound?.[fallback])?.();}catch(_){}}
const lanesX=[67,180,293];
function coords(scene,event){
 const r=scene.querySelector('svg').getBoundingClientRect();
 return {x:(event.clientX-r.left)*360/r.width,y:(event.clientY-r.top)*165/r.height};
}
function setup(){
 if(dialog)return;
 dialog=$('dialog','ow-dialog');dialog.id='outingWaterDialog';dialog.setAttribute('aria-labelledby','owTitle');
 dialog.addEventListener('cancel',e=>{e.preventDefault();close(false);});
 document.body.append(dialog);
}
function close(win){
 const q=active;if(!q)return;
 active=null;clearTimeout(q.timer);
 dialog.close();
 if(win)q.finish?.();else q.cancel?.();
}
function button(label,cls,fn){
 const e=$('button',cls,label);e.type='button';e.addEventListener('click',fn);return e;
}
function header(q,title,tag,help,total){
 const h=$('div','ow-top');
 const badge=$('img','ow-badge');badge.src='icons/trail'+q.i+'.svg';badge.alt='';
 const labels=$('div','ow-labels');
 labels.append($('span','ow-kicker',tag));const heading=$('h2','',title);heading.id='owTitle';labels.append(heading);
 h.append(badge,labels,button('とじる','ow-close',()=>close(false)));
 const intro=$('p','ow-help',help),bar=$('div','ow-progress');
 bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','すすみぐあい');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(total));bar.setAttribute('aria-valuenow',String(q.step));
 for(let i=0;i<total;i++)bar.append($('i',i<q.step?'is-done':''));
 dialog.append(h,intro,bar);
}
function river(q,lanes){
 const y=q.step===3?143:31,x=lanesX[q.start];
 return svg(`<defs><linearGradient id="owRiv" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#83caba"/><stop offset="1" stop-color="#4b9b9a"/></linearGradient>
 <pattern id="owRiverSpecks" width="30" height="19" patternUnits="userSpaceOnUse"><path d="M4 11q6-2 11 0M24 3h2" fill="none" stroke="#d9f2d9" opacity=".50" stroke-linecap="round"/></pattern></defs>
 <path fill="#b6be78" d="M0 0h360v165H0z"/><path fill="#e3cf98" d="M13 0Q29 42 12 79T17 165h327q15-37 1-71T346 0Z"/>
 <path fill="url(#owRiv)" d="M23 0q18 42 0 83t2 82h310q15-38 1-76T336 0Z"/><path fill="url(#owRiverSpecks)" d="M27 0h306v165H27z"/>
 ${[0,1,2].map(j=>{const p=[67,180,293][j],open=lanes[j]==='open',loop=lanes[j]==='eddy',good=open||loop;return `<path d="M${x} ${Math.min(y+9,84)}Q${x} 89 ${p} 119v25" fill="none" stroke="${good?'#e2f3ce':'#dceddb'}" stroke-width="${good?3:2}" opacity="${good?.85:.53}" stroke-dasharray="5 5"/>`+((loop?`<path d="M${p+7} 114c-11 2-15-5-12-11 4-7 17-7 21 0 7 13-10 21-24 17" fill="none" stroke="#d0ecdf" stroke-width="2.5" stroke-linecap="round"/><path d="m${p-4} 108-3 5 6 1" fill="none" stroke="#eaf5d3" stroke-width="2"/>`:'')+(good?`<path d="m${p-5} 139 5 6 5-6" fill="none" stroke="#eef7d5" stroke-width="2" stroke-linecap="round"/>`:`<ellipse cx="${p}" cy="129" rx="24" ry="6" fill="#35645e" opacity=".42"/><path d="M${p-26} 124q2-15 15-20 12-1 21 13 9-2 16 6 3 7-13 9h-29q-11 0-10-8" fill="#8d9684" stroke="#516656" stroke-width="2"/><path d="M${p-20} 121q9-11 20-8" fill="none" stroke="#c0c2a1" stroke-width="3" stroke-linecap="round"/><path d="M${p+7} 85l22-13m-12 6 2-8m3 7 8 2" fill="none" stroke="#735545" stroke-width="3" stroke-linecap="round"/>`));}).join('')}
 ${decor(q.step)}
 ${q.step<3?`<g class="ow-petal" transform="translate(${lanesX[lanes.indexOf('open')]+16} 80)"><path d="M0 6C-15 0-8-13-1-6 7-14 16-1 0 6Z" fill="#f8b1bd" stroke="#b3687f" stroke-width="1.7"/><path d="M0 2Q4-1 6-5" fill="none" stroke="#ffdde0" stroke-width="1.5"/></g>`:''}
 <g class="ow-boat-icon" transform="translate(${x} ${y})"><ellipse cx="1" cy="13" rx="21" ry="6" fill="#3f7d70" opacity=".42"/><path d="M-18 7q17 2 32-7 0 17-20 17-8 0-12-10" fill="#789c4f" stroke="#435b38" stroke-width="2"/><path d="M0 13V-15" stroke="#805b43" stroke-width="2"/><path d="M2-14 16 2H2Z" fill="#fcdf9c" stroke="#9d7354" stroke-width="1.5"/></g>
 ${[12,348].map(x=>`<path d="M${x} 158q2-16 8-26m-8 26q-4-15-9-22m9 22q4-9 9-11" fill="none" stroke="#647f50" stroke-width="2"/>`).join('')}`);
}
function bridge(q){
 return svg(`<defs><pattern id="owBridgeRipples" width="27" height="16" patternUnits="userSpaceOnUse"><path d="M2 8h8m8 5h5" fill="none" stroke="#ecf1c2" stroke-linecap="round" opacity=".64"/></pattern></defs>
 <path fill="#95a966" d="M0 0h360v165H0z"/><path fill="#d7bd82" d="M0 24q75-5 180 0t180 0v116q-86 6-180 0t-180 0Z"/>
 <path fill="#66a69d" d="M0 30q75-5 180 0t180 0v104q-86 6-180 0t-180 0Z"/><path fill="url(#owBridgeRipples)" d="M0 31h360v102H0z"/>
 <path d="M144 145h72M144 21h72" stroke="#8f7450" stroke-width="20" stroke-linecap="round"/>
 <path d="M129 146V20m102 0v126" stroke="#654f37" stroke-width="8" stroke-linecap="round"/>
 <path d="M129 137V22m102 0v115" stroke="#a37b52" stroke-width="3" stroke-linecap="round"/>
 ${q.order.map((j,k)=>{const w=wood[j].w,y=42+k*34,x=180-w/2;
 const rim=`<path d="M132 ${y+1}h${x-132}v13h-${x-132}Zm${x+w-132} 0h${228-x-w}v13h-${228-x-w}Z" fill="#ba9269" stroke="#886d4c" stroke-width="1.3"/>`;
 return rim+(q.step>k?`<rect x="${x}" y="${y}" rx="4" width="${w}" height="15" fill="#bf8b59" stroke="#805c42" stroke-width="2"/><path d="m${x+5} ${y+6}h${w-10}" stroke="#dfb982" stroke-width="1.8"/>`:`<rect x="${x}" y="${y}" rx="3" width="${w}" height="15" fill="${k===q.step?'#fff6cb':'#d9e7c4'}" opacity="${k===q.step?'.94':'.50'}" stroke="#546750" stroke-width="2" stroke-dasharray="4 3"/>`);}).join('')}
 ${decor(2)}
 ${q.step<3?`<path d="m253 ${49+q.step*34}-12 0m4-5-5 5 5 5" fill="none" stroke="#fff5cf" stroke-width="3" stroke-linecap="round"/>`:''}`);
}
function bindBoat(q,scene,correct){
 if(q.step>=3)return;
 const icon=scene.querySelector('.ow-boat-icon'),petal=scene.querySelector('.ow-petal');
 const x0=lanesX[q.start], y0=31;
 let pid=null,x=x0,y=y0,petalPicked=!!q.picked[q.step];if(petalPicked)petal?.setAttribute('visibility','hidden');
 const status=()=>dialog.querySelector('.ow-status');
 const move=(a,b)=>{x=a;y=b;icon.setAttribute('transform',`translate(${x} ${y})`);};
 function release(){pid=null;scene.classList.remove('ow-dragging');}
 function bump(){
   release();move(x0,y0);
   status().textContent='枝や 岩に あたったよ。もういちど！';
   sound('boatBump','splash');
 }
 function where(event){
   const dest=coords(scene,event);
   dest.x=Math.max(30,Math.min(330,dest.x));dest.y=Math.max(y0,Math.min(152,dest.y));
   const beforeX=x,beforeY=y,dx=dest.x-x,dy=dest.y-y;
   const n=Math.ceil(Math.hypot(dx,dy)/4)||1;
   for(let i=1;i<=n;i++){
     const a=beforeX+dx*i/n,b=beforeY+dy*i/n;
     if(lanesX.some((lane,j)=>j!==correct&&j!==eddy(correct)&&((b>=104&&b<=134&&Math.abs(a-lane)<33)||(b>=67&&b<=91&&Math.abs(a-lane-18)<13)))){bump();return;}
     if(!petalPicked&&Math.hypot(a-lanesX[correct]-16,b-80)<18){
       petalPicked=true;q.picked[q.step]=true;q.petals++;petal?.setAttribute('visibility','hidden');
       status().textContent='花びらを ひろった！';sound('pick');
     }
     if(b>=140){
       const end=[correct,eddy(correct)].find(j=>Math.abs(a-lanesX[j])<43);
       if(end!=null){release();choose(q,end,correct);return;}
     }
   }
   move(dest.x,dest.y);
 }
 scene.addEventListener('pointerdown',e=>{
   if(e.button!==0||pid!=null||!e.isPrimary)return;
   const p=coords(scene,e);
   if(Math.hypot(p.x-x,p.y-y)>37){status().textContent='ふねを つかんで うごかそう。';return;}
   pid=e.pointerId;scene.setPointerCapture?.(pid);scene.classList.add('ow-dragging');sound('boatGlide','pop');
 });
 scene.addEventListener('pointermove',e=>{if(e.pointerId===pid&&active===q)where(e);});
 scene.addEventListener('pointerup',e=>{if(e.pointerId===pid){where(e);release();}});
 scene.addEventListener('pointercancel',release);scene.addEventListener('lostpointercapture',release);
}
function bindPlank(q,b,scene,n,correct){
 if(q.step>=3)return;
 let grab=null,ignore=false,ghost;
 const cleanup=()=>{ghost?.remove();ghost=null;grab=null;};
 b.addEventListener('pointerdown',e=>{
   if(e.button!==0||grab!=null)return;
   ignore=false;grab={id:e.pointerId,x:e.clientX,y:e.clientY};
   b.setPointerCapture?.(e.pointerId);
 });
 b.addEventListener('pointermove',e=>{
   if(grab?.id!==e.pointerId)return;
   if(!ghost&&Math.hypot(e.clientX-grab.x,e.clientY-grab.y)>7){
     ignore=true;ghost=$('span','ow-drag-plank');ghost.style.width=(17+wood[n].w*.67)+'px';dialog.append(ghost);
   }
   if(ghost){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';}
 });
 b.addEventListener('pointerup',e=>{
   if(grab?.id!==e.pointerId)return;
   const dragged=!!ghost,p=coords(scene,e);cleanup();
   if(!dragged)return;
   const targetY=49+q.step*34;
   if(p.x>=126&&p.x<=235&&Math.abs(p.y-targetY)<17)choose(q,n,correct);
   else dialog.querySelector('.ow-status').textContent='光っている すきまへ はこぼう。';
 });
 b.addEventListener('pointercancel',cleanup);b.addEventListener('lostpointercapture',cleanup);
 b.addEventListener('click',e=>{
   if(e.detail!==0&&ignore){ignore=false;return;}
   choose(q,n,correct);
 });
}
function render(){
 const q=active;if(!q)return;
 dialog.replaceChildren();
 if(q.i===5){
   const correct=q.route[Math.min(q.step,2)], lanes=directions.map((_,j)=>j===correct?'open':j===eddy(correct)?'eddy':'rock');
   header(q,'はっぱの ふね',riverNames[q.step],'花びらの 流れか、うずの 回り道へ。岩を よけて 向こう岸を めざそう。',3);
   const scene=$('div','ow-scene ow-steer');scene.innerHTML=river(q,lanes);dialog.append(scene);bindBoat(q,scene,correct);
   const row=$('div','ow-choices');
   directions.forEach((label,j)=>{const b=button('','ow-choice',()=>choose(q,j,correct));
     b.dataset.owChoice=j;b.append($('strong','',label),$('small','','この 流れへ'));row.append(b);});
   dialog.append(row);
 }else{
   const correct=q.order[Math.min(q.step,2)];
   header(q,'はしの しゅうり','かわの あそび','板を つかんで、光る すきまに はめよう。タップでも できるよ。',3);
   const scene=$('div','ow-scene');scene.innerHTML=bridge(q);dialog.append(scene);
   const tip=$('p','ow-key',q.step<3?'光る すきまと 同じ 長さを さがそう':'すきまが なくなったよ！');dialog.append(tip);
   const row=$('div','ow-choices');
   wood.forEach((val,j)=>{const b=$('button','ow-choice ow-plank');b.type='button';b.dataset.owChoice=j;b.setAttribute('aria-label',val.n+' 板');bindPlank(q,b,scene,j,correct);
    const sample=$('i');sample.style.setProperty('--plank-width', [28,47,66][j]+'%');b.append(sample,$('strong','',val.n));row.append(b);});
   dialog.append(row);
 }
 const result=$('p','ow-status',q.info||'');result.setAttribute('role','status');dialog.append(result);
 if(q.step===3){
   const row=dialog.querySelector('.ow-choices');const award=button(q.i===5?'ゴール！':'なおった！','ow-win',()=>close(true));row.replaceChildren(award);
   if(dialog.open)dialog.querySelector('.ow-win').focus({preventScroll:true});
 }
}
function choose(q,n,correct){
 if(active!==q||q.step>=3)return;
 if(n!==correct&&!(q.i===5&&n===eddy(correct))){
   sound(q.i===5?'splash':'pop');q.info=q.i===5?'岩の ところで くるり。べつの 流れを ためそう。':'その 板は ぴったりじゃないね。もういっかい！';
   dialog.querySelector('.ow-status').textContent=q.info;return;
 }
 q.step++;q.start=n;
 q.info=q.step===3?(q.i===5?'小さな ふねが 向こう岸まで とどいたよ！'+(q.petals?' 花びら '+q.petals+'まい！':''):'両岸を つなぐ はしが できたよ！'):(q.i===5?(n===correct?'すいっ。つぎの 流れを みてみよう。':'うずを くるり。回り道で すすめたよ。'):'ぴったり！ つぎの すきまを みよう。');
 sound(q.step===3?'happy':q.i===5?'boatGlide':'woodFit',q.i===5?'splash':'kick');render();
 if(q.step<3)dialog.querySelector('[data-ow-choice="'+n+'"]')?.focus({preventScroll:true});
}
let gameCount=0;
function open(i,{finish,cancel}={}){
 if(i!==5&&i!==10||active)return false;
 setup();
 const order=gapOrders[gameCount++%gapOrders.length];
 active={i,step:0,start:1,info:'',petals:0,picked:{},route:order,order,finish,cancel};
 render();dialog.showModal();return true;
}
g.OutingWater={open,close:()=>close(false),get active(){return !!active;}};
})(window);
