/* 星あかりの森 — the paths are genuinely walkable, including the bridge.
   Each lamp is optional. A stamp records two independent events, in either order.
   The record is deliberately additive: no change to the dex, gear, hunts or companions. */
(function(g){
'use strict';
const paths=[
  [[0,32],[0,27.6],[0,23.5],[0,18],[0,12],[0,5.6],[0,0],[0,-9],[0,-16.5],[0,-27],[0,-36.5],[0,-44],[0,-56]],
  [[0,12],[-8.8,8.2],[-13,4],[-17,1.4],[-20,-2],[-28,-7],[-33,-10.5],[-38,-13],[-40,-19.4],[-42.1,-26],[-46,-38]],
  [[0,12],[8.8,8.3],[13,2],[18.4,0],[19,-3],[24.7,-2.88],[27.81,-3.75],[31.1,-4.67],[38,-5],[41,-6],[47,-.5],[55.5,6.5],[64,14]],
  [[0,32],[5,31],[10,28],[16.8,22.2],[22,26],[28,30.8],[32,33.8],[40,40]],
  [[0,27.6],[6,27],[10,28],[12,24],[16.8,22.2]],
  [[0,18],[6,16],[8.5,20],[12,24]],
  [[22,26],[20.5,18],[19.6,6.5],[18.4,0]],
  [[22,26],[28,22],[35,15],[39,1],[41,-6]],
  [[0,32],[-5.4,30.5],[-15.7,28],[-22,27],[-28,30.8],[-36.5,36],[-46,42]],
  [[-22,27],[-21.5,21.5],[-20,6.2],[-20,-2]],
  [[0,27.6],[-5.2,28.1],[-9.4,23.4],[-11,18],[-15.5,14],[-17,10],[-20,6.2]],
  [[0,18],[-11,18],[-16.3,22.3],[-22,27]]
];
const chapters=[
  ['field','mugitsuno','麦のあかり',[0,23.5],null,'goldleaf','#eea34b','まっすぐ。ツノを 下げたら よこへ！'],
  ['lake','kiradora','水鏡のあかり',[18.4,0],null,'uroko','#68bed5','かわべりで 灯して、橋のむこうの 湖へ。'],
  ['shroom','mokodon','木の実のあかり',[-13,4],null,'kiwood','#df7d57','きのこの道へ。勝つと おくの森が ひらくよ。'],
  ['deep','kirikabu','糸のあかり',[0,-16.5],'mokodon','rainbow','#ad8fde','とびらの 奥へ。背中が じゃくてん。'],
  ['kamearena','kame','こけのあかり',[0,-44],'kirikabu','moss','#94be64','北へ。地面の もようを 見て よけよう。'],
  ['suirenarena','suiren','水蓮のあかり',[55.5,6.5],'kame','lotus','#74cab0','湖から 東へ。水が きらめいたら よけよう。'],
  ['hanabiraarena','hanabira','花のあかり',[32,33.8],'suiren','petal','#ed91ae','花ばたけの 先へ。しっぽに 気をつけて。'],
  ['kumofuwaarena','kumofuwa','雲のあかり',[-36.5,36],'hanabira','cloud','#91bdee','おかの西へ。足もとの 光を 見よう。'],
  ['honooarena','honoo','夜のあかり',[-42.1,-26],'kumofuwa','rainbow','#db7987','いずみの北へ。最後の ぬしに 会いに行こう。']
].map(([id,kind,title,lamp,after,reward,col,hint],i)=>({id,kind,title,lamp,after,reward,col,hint,i}));
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function graph(ctx){
  const nodes=[],edges=[];
  function ensure(xz){
    let i=nodes.findIndex(v=>gap(v,xz)<.01);
    if(i<0){i=nodes.push(xz)-1;edges.push([]);}
    return i;
  }
  // Respect locked groves. The only allowed water crossing on the east fork is the bridge.
  function clear(a,b,r=.36){
    const d=gap(a,b),n=Math.max(1,Math.ceil(d/.64));
    for(let i=1;i<n;i++){
      const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;
      if(ctx.inside(x,z,r).out>.01||z< -10.5&&z> -12.3&&Math.abs(x)<3&&!ctx.gateOpen())return false;
      if(x>23&&x<36&&z>= -18&&z<13&&ctx.constrainBridge({x,z},r))return false;
    }
    return true;
  }
  for(const path of paths){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      if(!clear(a,b,.29))continue;
      const x=ensure(a),z=ensure(b),d=gap(a,b);edges[x].push([z,d]);edges[z].push([x,d]);
    }
  }
  const candidates=(a)=>nodes.map((v,j)=>[j,gap(a,v)]).sort((u,v)=>u[1]-v[1]);
  const nearest=(a)=>{
    const c=candidates(a),out=[];
    for(const [i,d] of c){
      if(out.length>=3||d>12&&out.length)break;
      if(clear(a,nodes[i],.28))out.push([i,d]);
    }
    return out.length?out:c.slice(0,1);
  };
  function route(a,b){
    const d=gap(a,b);
    if(d<20&&clear(a,b,.5))return [b];
    const dist=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),unseen=new Set(dist.keys());
    for(const [i,cost] of nearest(a))dist[i]=cost;
    while(unseen.size){
      let n=-1,c=Infinity;
      for(const i of unseen)if(dist[i]<c){c=dist[i];n=i;}
      if(n===-1)break;
      unseen.delete(n);
      for(const [j,w] of edges[n])if(dist[j]>c+w){dist[j]=c+w;prev[j]=n;}
    }
    let m=-1,best=Infinity;
    for(const [i,cost] of nearest(b))if(dist[i]+cost<best){best=dist[i]+cost;m=i;}
    const path=[b];
    for(;m!==-1;m=prev[m])if(gap(nodes[m],path[0])>.5)path.unshift(nodes[m]);
    while(path.length>1&&(gap(a,path[0])<.95||gap(a,path[1])<17&&clear(a,path[1],.52)))path.shift();
    return path;
  }
  return {route,clear};
}
function create(ctx){
  const {A,X,R,$,Sound,Care}=ctx;
  const skin=c=>R.entries[c.kind]?.asset;
  const label=c=>A.MONS[c.kind].name;
  let steps=0,turnT=0,onward=false,selected=null, nav=null, guides=[], notes=[], current=null, wait=0, toastT=0, toast='', lastItem='', campAim=0, goals=[];
  const record=()=>ctx.advData().starTrails||{};
  const allowed=c=>!c.after||ctx.advData().wins[c.after]>0;
  const ready=()=>chapters.filter(allowed);
  const award=c=>record()[c.id]?.stamp;
  const lit=c=>!!record()[c.id]?.lamp;
  const won=c=>!!record()[c.id]?.won;
  const make=()=>{
    const d=ctx.advData();if(!d.starTrails)d.starTrails={};
    return d.starTrails;
  };
  const mFor=c=>ctx.mons().find(m=>m.kind===c.kind&&!m.temp&&!m.owner);
  const hintFor=c=>!c?'気のむくままに。ちずで 行き先を えらべるよ。':
    award(c)?'✓ もりの印を もらったよ。もう一度 会いに行こう。':c.hint;
  function prepare(){
    const list=ready(), count=chapters.filter(award).length;
    onward=false;
    selected=list.find(c=>!award(c))||null;
    const card=$('starCards');
    card.replaceChildren();
    $('starCount').textContent=count+' / '+chapters.length;
    const ribbon=$('starCount').closest('header').querySelector('div:first-child > span');
    ribbon.textContent=count===9?'星の案内人　★30％で 出発':count>=3?'★'+Math.floor(count/3)*10+'％で 出発　印３つで＋10％':count?'印３つで ★10％ スタート':'けちゃおの ぼうけん';
    const choose=c=>{
      selected=c;
      for(const k of card.children)k.setAttribute('aria-pressed',String(k.dataset.area===c?.id));
      $('trailFree').setAttribute('aria-pressed',String(!c));
      $('starHint').textContent=hintFor(c);
      $('starMission').textContent=c?(award(c)?'もういちど　':(lit(c)?'灯したよ　':'あかりを灯す　→　'))+(won(c)&&!lit(c)?'出会いずみ':label(c)):'自由に おさんぽ';
      $('starHint').style.setProperty('--hue',c?.col||'#94b78a');
    };
    for(const c of list){
      const b=document.createElement('button');b.type='button';b.dataset.area=c.id;
      b.style.setProperty('--hue',c.col);
      const area=A.AREAS.find(z=>z.id===c.id).name;
      b.setAttribute('aria-label',area+'　'+label(c)+(award(c)?'　達成':''));
      b.innerHTML='<img src="portraits/'+skin(c)+'-new.webp" alt=""><i>'+(award(c)?'★':lit(c)?'✦':(c.i+1))+'</i><strong>'+area.replace('みずうみのほとり','みずうみ')+'</strong>';
      b.onclick=()=>{Sound.pop();choose(c);};card.append(b);
    }
    $('starNext').onclick=()=>{
      if(!A.active||A.paused||!onward||selected||ctx.routeMark())return;
      const c=ready().find(v=>!award(v));
      if(!c)return;
      selected=c;nav=graph(ctx);wait=0;onward=false;turnT=1.25;
      $('starNext').hidden=true;
      ctx.sfx('lamp');say('つぎは '+c.title,1.55);
    };
    $('trailFree').onclick=()=>{Sound.pop();choose(null);};
    choose(selected);
    requestAnimationFrame(()=>{card.scrollLeft=selected?Math.max(0,(selected.i-1)*card.children[0].offsetWidth):0;});
  }
  function say(text,t=2.45){toast=text;toastT=t;}
  function progress(c,key){
    if(!allowed(c)||ctx.trip()==null)return;
    const db=make(),d=db[c.id]||(db[c.id]={}),trip=ctx.trip();
    if(d[key])return;
    d[key]=1;
    const who=label(c),name=c.title;
    if(d.lamp&&d.won&&!d.stamp){
      d.stamp=1;
      const item=c.reward;
      Care.take(X.s(),item);
      trip.items[item]=(trip.items[item]||0)+1;
      const reward=X.itemName(item);
      const stamps=chapters.filter(award).length;
      steps=Math.floor(stamps/3);
      const line=name+'　★ '+reward+' ＋1';
      const earned=stamps%3===0?(stamps===chapters.length?'星の案内人！　':'')+'次から ★'+steps*10+'％で 出発':'';
      notes.push({id:c.id,stamp:1,title:name,text:line,earned,image:skin(c),count:stamps});
      say(stamps===chapters.length?'９つの あかりが 灯った！':line,4.5);
      ctx.sfx('stamp');ctx.shower();
      if(c===selected){selected=null;onward=true;}
    }else if(key==='lamp'){
      notes.push({id:c.id,title:name,text:name+'を 灯した！　つぎは '+who,image:skin(c)});
      say('あかりが 灯った！　つぎは '+who,1.8);
    }else if(key==='won'){
      notes.push({id:c.id,title:name,text:who+'に 勝った！　つぎは '+name,image:skin(c)});
      if(c===selected)say('あとは '+name+'を 灯そう',3.2);
    }
    X.save();wait=0;
  }
  function defeated(m){
    if(m.temp||m.owner)return;
    const c=chapters.find(z=>z.kind===m.kind);
    if(c&&allowed(c)){
      progress(c,'won');
      if(award(c)&&selected===c){selected=null;onward=true;say(c.title+'　もういちど 勝った！',2.9);}
      nav=graph(ctx); refresh();
    }
  }
  function refresh(){
    const lights=ready();
    lights.forEach(c=>{if(!goals.some(l=>l.id===c.id))goals.push({...c,lit:lit(c)});});
  }
  function enter(){
    if(selected&&!allowed(selected))selected=null;
    if(selected&&award(selected)){
      const was=mFor(selected);if(was?.gone||was?.st==='friend')selected=ready().find(c=>!award(c))||null;
    }
    steps=Math.floor(chapters.filter(award).length/3);
    if(steps)ctx.gain(steps*10);
    current=null;guides=[];wait=0;toastT=0;toast='';notes=[];goals=[];lastItem='';
    nav=graph(ctx);refresh();campAim=0;turnT=.90;
    $('starGuide').hidden=false;
  }
  function survey(p){
    const c=selected;
    if(ctx.routeMark())return {id:'pin',xz:[ctx.routeMark().x,ctx.routeMark().z],label:ctx.routeMark().name};
    if(!c)return null;
    if(!lit(c))return {id:'lamp',xz:c.lamp,label:c.title+'を 灯す'};
    const m=mFor(c);
    if(m?.gone||m?.st==='friend')return {id:'rest',xz:c.lamp,label:label(c)+'は おやすみ中'};
    const dest=m?[m.pos.x,m.pos.z]:R.entries[c.kind].positions[0].slice(1);
    return {id:'hunt',xz:dest,label:label(c)+'を さがす'};
  }
  function step(dt,p,focus){
    toastT=Math.max(0,toastT-dt);wait-=dt;
    for(const c of goals){
      c.distance=Math.hypot(c.lamp[0]-p.x,c.lamp[1]-p.z);
      if(c.distance>1.82||c.used||ctx.P().hp<=0)continue;
      c.used=true;ctx.P().hp=Math.min(ctx.P().max,ctx.P().hp+1);ctx.gain(20);
      if(!c.lit){c.lit=true;progress(chapters[c.i],'lamp');}
      else say('ひとやすみ　★ ゲージ ＋20',1.5);
      ctx.sfx('lamp');ctx.light(c);ctx.ui();
    }
    const a=[p.x,p.z],goal=survey(p);
    if(!goal){guides=[];current=null;}
    else {
      if(wait<=0||current?.id!==goal.id){guides=nav.route(a,goal.xz);wait=.32;}
      current=goal;
    }
    let target=guides[0],d=0;
    if(target){
      if(gap(a,target)<.85&&guides.length>1){guides.shift();target=guides[0];}
      d=gap(a,target);
      for(let i=1;i<guides.length;i++)d+=gap(guides[i-1],guides[i]);
      campAim=Math.atan2(target[0]-p.x,p.z-target[1]);
      // Face the first branch, or the path explicitly requested via つぎへ.
      // Moving the stick or swiping the camera always has priority.
      if(turnT>0){
        if(focus||!A.lock||Math.hypot(A.input.x,A.input.y)>.10||A.input.cam||A.input.camY)turnT=0;
        else {
          const a=-campAim-A.yaw;
          A.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*4.25);
          turnT=Math.max(0,turnT-dt);
        }
      }
      $('starCompass').style.transform='rotate('+(campAim+A.yaw)+'rad)';
    }
    const offer=onward&&!goal&&toastT<=0&&ready().some(c=>!award(c));
    $('starNext').hidden=!offer;
    const txt=toastT>0?toast:goal?goal.label:offer?'次の あかりを さがす？':notes.some(n=>n.stamp)?'もりの印を もって 帰ろう':'ちずで 行き先を えらぼう';
    if(lastItem!==txt){$('starWhere').textContent=txt;lastItem=txt;}
    $('starCompass').hidden=!goal||toastT>0;
    $('starMeters').textContent=!goal||toastT>0||goal.id==='rest'?'':Math.ceil(d)+'m';
    $('starGuide').classList.toggle('glow',toastT>0);
    $('starGuide').hidden=!!focus;
    return {guides:goal?.id==='rest'||focus?[]:guides,goals,selected:selected?.id,tier:steps};
  }
  function map(c,x,y){
    if(!selected&&!ctx.routeMark())return;
    const p=X.me.root.position;
    const dest=survey(p);if(!dest)return;
    const a=[p.x,p.z],list=[a,...nav.route(a,dest.xz)];
    c.save();c.lineCap='round';c.lineJoin='round';
    c.beginPath();list.forEach(([u,v],i)=>i?c.lineTo(x(u),y(v)):c.moveTo(x(u),y(v)));
    c.strokeStyle='#183c37';c.lineWidth=5;c.stroke();c.lineWidth=3;c.setLineDash([5,4]);c.strokeStyle='#ffe28b';c.stroke();c.setLineDash([]);
    const dx=x(dest.xz[0])-x(a[0]),dz=y(dest.xz[1])-y(a[1]),d=Math.hypot(dx,dz);
    // A nearby star must not disappear under the larger player icon.
    const fx=x(a[0])+(d<28&&d>.5?dx*28/d:dx),fy=y(a[1])+(d<28&&d>.5?dz*28/d:dz);
    if(d<28&&d>.5){c.beginPath();c.moveTo(x(dest.xz[0]),y(dest.xz[1]));c.lineTo(fx,fy);c.lineWidth=2;c.strokeStyle='#855727';c.stroke();}
    c.beginPath();c.arc(fx,fy,10.5,0,Math.PI*2);c.fillStyle='#ffd56f';c.fill();
    c.strokeStyle='#885b30';c.lineWidth=1.4;c.stroke();
    c.fillStyle='#614024';c.textAlign='center';c.textBaseline='middle';c.font='bold 14px sans-serif';c.fillText(dest.id==='pin'?'⚑':'★',fx,fy+1);c.restore();
    $('advMapBig').dataset.guide=dest.label;
  }
  return {prepare,enter,step,defeated,map,say,
    get target(){return ctx.routeMark()?null:selected?.kind||null;}, get notes(){return notes;},
    status:()=>({selected:selected?.id||null,goal:current?.label,aim:campAim,next:guides[0]||null,points:guides.length,
      tips:goals.map(c=>[c.id,c.lit?1:0,!!c.used]),stamps:chapters.filter(award).length,notes:notes.slice()})};
}
g.StarCourse={create};
})(window);
