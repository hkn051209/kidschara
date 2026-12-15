/* Small field activities, shown only when the player chooses to play. */
(function(g){
'use strict';
const icons={2:'trail2',3:'trail3',4:'trail4',6:'trail6',7:'camera',8:'trail8',11:'trail11'};
const flowers=[['peach','ももいろ','#dd9a9e'],['cream','クリーム','#f6d483'],['lavender','ふじいろ','#b099d7']];
const trees=[['apple','りんごの木','赤い 実が なる'],['berry','きのみの木','むらさきの 実が なる']];
const safeText=(s,n=84)=>String(s??'').slice(0,n);
function node(tag,cls,str){
  const q=document.createElement(tag);if(cls)q.className=cls;if(str!=null)q.textContent=str;return q;
}
function picture(name,cls){
  const a=node('img',cls);a.src='icons/'+name+'.svg';a.alt='';a.draggable=false;return a;
}
function open(i,u,s,finish){
  if(!Object.hasOwn(icons,i))return false;
  if(document.getElementById('outingCraftDialog'))return true;
  const life=s.life||{}, craft=life.outingCraft||{};
  const dlg=node('dialog','outing-craft');dlg.id='outingCraftDialog';dlg.setAttribute('aria-labelledby','ocTitle');
  const head=node('header'), title=node('h2');title.id='ocTitle';
  const close=node('button','oc-close','とじる');close.type='button';head.append(picture(icons[i],'oc-icon'),title,close);
  const view=node('div','oc-view'), label=node('p','oc-caption'), body=node('div','oc-body'), status=node('p','oc-status');
  status.setAttribute('role','status');dlg.append(head,view,label,body,status);
  let active=true;
  function remove(){
    if(!active)return false;active=false;dlg.close();dlg.remove();return true;
  }
  function pick(payload){if(remove())finish(payload);}
  close.onclick=remove;dlg.addEventListener('cancel',e=>{e.preventDefault();remove();});
  function setup(t,what,note){
    title.textContent=t;view.dataset.activity=what;label.textContent=note;
  }
  function art(mark){const m=node('div','oc-mark',mark);m.setAttribute('aria-hidden','true');view.append(m);}
  function option(icon,title,sub,act,color){
    const b=node('button','oc-choice');b.type='button';
    const m=node('span','oc-choice-mark',icon);m.setAttribute('aria-hidden','true');if(color)m.style.setProperty('--oc-pick',color);
    const words=node('span','oc-label');words.append(node('b',null,title));if(sub)words.append(node('small',null,sub));
    b.append(m,words);b.onclick=act;body.append(b);return b;
  }
  function quiz(opts,correct,key,hint){
    for(const [j,[mark,name,sub]] of opts.entries()){
      const b=option(mark,name,sub,()=>{
        if(j===correct)pick({[key]:j});
        else{status.textContent=hint;b.classList.add('oc-missed');}
      });
    }
  }
  switch(i){
  case 2:
    setup('おはなばたけ','flower','どんな色を さかせよう？ 次に 来たときに 咲くよ。');
    art('✿　❁　✿');
    flowers.forEach(([k,n,c])=>option('✿',n,null,()=>pick({flower:k}),c));
    break;
  case 3:{
    const clue=(Number(s.outings||0)+u.j+(u.clue||0))%3;
    const marks=['🐾','🍃','✦'], names=['まるい あしあと','葉っぱの しるし','星の しるし'];
    if(u.j<2){
      setup('たからさがし','treasure','地面に 『'+names[clue]+'』。同じ しるしを たどろう。');
      art(marks[clue]);
      quiz(names.map((name,j)=>[marks[j],name,null]),clue,'clue','地面の しるしと 同じものを さがそう。');
    }else{
      setup('たからさがし','treasure','さいごは 『'+names[clue]+'』の そばを ほろう。');
      art(marks[clue]);
      quiz(names.map((name,j)=>[marks[j],name+'の そば',null]),clue,'clue','よく 見て。手がかりと 同じ しるしは どれ？');
    }
    break;
  }
  case 4:{
    setup('おやつの じかん','picnic','しきものを 広げて、おともと おやつを 分けよう。');
    art('🍎　🧺　🍪');
    const foods=[['berry','🫐','きのみ'],['apple','🍎','りんご']];
    option('🍪','おでかけクッキー','いつでも えらべる',()=>pick({food:'cookie'}));
    for(const [key,mark,n] of foods){const b=option(mark,n,s.bag[key]?'もちもの '+s.bag[key]+'こ':'もちものに ないよ',()=>pick({food:key}));b.disabled=!(s.bag[key]>0);}
    break;
  }
  case 6:
    setup('まいごさがし','lost',u.j?'いっしょに 風車まで 来られたね。':'草の あいだから、小さな おとが きこえるよ。');
    art(u.j?'🐇　🏡':'🍃　🐇　🍃');
    if(u.j){option('🏡','ただいまを いう','おうちまで おくる',()=>pick({escort:true}));}
    else{
      option('🍃','ゆれる 草を そっと のぞく','おどかさないように',()=>pick({escort:true}));
      option('🪨','いしの うらを みる',null,()=>{status.textContent='ここには いないみたい。草が かさかさ してるよ。';});
    }
    break;
  case 7:
    setup('おでかけ写真','photo','花のアーチの 前で、どんな 写真を とる？');
    art('✿　📷　✿');
    option('☀','にっこり','いつもの 記念写真',()=>pick({pose:'happy'}));
    option('✧','ぴょん！','少し はねて 写る',()=>pick({pose:'jump'}));
    option('🍃','森を ながめる','こっちを 向かない 写真',()=>pick({pose:'look'}));
    break;
  case 8:{
    const incoming=craft.letter?.trip!=null&&s.outings>craft.letter.trip&&!craft.letter.read;
    if(u.j){
      setup('風車の ポスト','mail','選んだ 印の 手紙を とどけよう。別の日のお出かけに、返事が 届くよ。');
      art('✉　🏡');
      option('✉','ポストへ いれる',null,()=>pick({send:true}));
    }else{
      setup('風車への おてがみ','mail','すきな 印の 手紙を 選んで、風車へ とどけよう。');
      art('✉　✦　✉');
      if(incoming)option('✦','おへんじを よむ',null,()=>{
        status.textContent='ありがとう！ たからは、あしあとや 葉っぱの しるしを 目印に さがしてね。';
        option('✉','つぎの 手紙を えらぶ',null,()=>pick({stamp:'star',read:true}));
      }).addEventListener('click',e=>{const b=e.currentTarget;b.disabled=true;},{once:true});
      for(const [stamp,mark,name] of [['star','✦','星の 手紙'],['leaf','🍃','葉っぱの 手紙']]){
        option(mark,name,null,()=>pick({stamp,read:incoming}));
      }
    }
    break;
  }
  case 11:
    if(life.tree==null){
      setup('きのみの木','tree','どの木を そだてよう？');
      art('🍎　🌿　🫐');
      trees.forEach(([k,n,sub])=>option(k==='apple'?'🍎':'🫐',n,sub,()=>pick({tree:k})));
    }else{
      const age=Math.max(0,s.outings-life.tree);
      const ready=age>=2&&craft.lastFruit!==s.outings;
      setup('そだてた 木','tree',ready?'実が なったよ。おやつに 持っていけるよ。':'お水を あげて、次の おでかけで 見てみよう。');
      art(ready?'🍎　🌳　🍎':'🌿　💧　🌿');
      if(ready)option(craft.tree==='berry'?'🫐':'🍎','実を とる',null,()=>pick({fruit:true}));
      else option('💧','お水を あげる',null,()=>pick({water:true}));
    }
    break;
  }
  document.body.append(dlg);
  dlg.showModal();close.focus();
  return true;
}
g.OutingCraft={open,flowers};
})(window);
