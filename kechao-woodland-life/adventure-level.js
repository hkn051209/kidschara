/* Separate from growth, equipment and home expansion. Raw XP is saved; derived combat values are not. */
(function(g){
 const target=[0,10,26,48,73,104,142,186,239,300,370,450];
 const last=target[target.length-1];
 const safe=n=>Math.max(0,Number.isFinite(+n)?Math.floor(+n):0);
 const owned=(o,k)=>Object.hasOwn(o,k);
 const ids=()=>g.ForestRoster?.ids||[];
 const firstWin=k=>['mokodon','kirikabu','kame','suiren','hanabira','kumofuwa','honoo'].includes(k)?12:7;
 const book=()=>({met:Object.create(null),win:Object.create(null),catch:Object.create(null),hunt:Object.create(null)});
 function ensure(s){
   if(s.adventureLevel?.version===1&&s.adventureLevel.flags)return s.adventureLevel;
   const a={version:1,xp:0,flags:book()}, old=s.adv||{};
   const allowed=new Set(ids().concat(['tobariwani','yorunui']));
   for(const k of allowed){
     const wins=safe(old.wins?.[k]);
     if(old.met?.[k]||wins){a.flags.met[k]=true;a.xp+=2;}
     if(wins){a.flags.win[k]=true;a.xp+=firstWin(k)+Math.min(99,wins-1)*2;}
   }
   for(const [k,r] of Object.entries(s.nature?.records||{}))if(/^\d+$/.test(k)&&+k<40&&(safe(r?.n)||r===true)){a.flags.catch[k]=true;a.xp+=3;}
   for(const h of (g.Care?.HUNTS||[]).slice(0,safe(s.hunt?.i))){a.flags.hunt[h.id]=true;a.xp+=5;}
   a.xp=Math.min(last,a.xp);
   s.adventureLevel=a;return a;
 }
 function info(s){
   const xp=Math.min(last,safe(ensure(s).xp));
   let i=0;while(i+1<target.length&&target[i+1]<=xp)i++;
   const lv=i+1,cap=lv===target.length;
   const max=cap?1:target[i+1]-target[i],progress=cap?1:xp-target[i];
   return {xp,lv,progress,max,cap,attack:Number((1+i*.05).toFixed(2)),hp:Number(lv>=3)+Number(lv>=6),counter:lv>=3};
 }
 function award(s,type,key){
   const before=info(s), a=ensure(s);
   if(!['met','win','catch','hunt'].includes(type))return null;
   if(['met','win'].includes(type)&&!ids().includes(key))return null;
   if(type==='catch'&&(!/^\d+$/.test(String(key))||+key>=40))return null;
   if(type==='hunt'&&!(g.Care?.HUNTS||[]).some(h=>h.id===key))return null;
   const seen=owned(a.flags[type],key);
   if(seen&&type!=='win')return null;
   a.flags[type][key]=true;
   const add=type==='met'?2:type==='win'?seen?2:firstWin(key):type==='catch'?3:5;
   a.xp=Math.min(last,before.xp+add);
   const after=info(s);
   return {delta:after.xp-before.xp,before,after,up:after.lv>before.lv};
 }
 g.AdventureLevel={target:target.slice(),ensure,info,award};
})(window);
