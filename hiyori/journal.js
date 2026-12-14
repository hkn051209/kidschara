/* ぼうけんアルバム。日付とひとことはセーブ、小さい写真はこの端末だけ。 */
(function(g){
  const cards={
    walk:['森への だいいっぽ','キャンプから はらっぱへ',0],
    friend:['はじめての おとも','森の子に すきなものを あげよう',2],
    boss:['森の ぬし','モコドンか ボスに かとう',4],
    rare:['きんいろの 出会い','キラもこを さがそう',3],
    rainbow:['あめあがりの にじ','雨の日の 森を すこし あるこう',6],
    glow:['ほのかな あかり','夜の きのこのもりへ',1],
    gold:['きんいろの ちょう','森で ときどき とんでくるよ',0],
    stars:['ながれぼし','晴れた夜の 森を のぞこう',6],
    seat:['ふたりで ひとやすみ','おともと ベンチで すわろう',3],
    path:['ひみつの こみち','おでかけで 花のアーチを さがそう',2],
    souvenir:['森の おみやげ','森の かぐを つくろう',5],
    gift:['だいすきの しるし','おともを なでて いっしょに ぼうけん',5]
  };
  const keys=Object.keys(cards);
  const labels={
    risu:'くいしんぼう ｜ きのみを みつける',
    usagi:'はなずき ｜ おはなと 花びらを みつける',
    ookami:'しっかりもの ｜ ちかくの あいてを おしえる',
    kinoko:'おっとり ｜ ピンチで ハートを もどす',
    sheep:'やさしい ｜ ピンチを 一度 まもる',
    chibimoko:'げんき ｜ いっしょに おうえん',
    drop:'すずしげ ｜ きらきらいしを みつける',
    mokodon:'ちからもち ｜ どんぐりを はこぶ'
  };
  const special=['caplamp','meadowmat','gemclock','pocketboss','otomobed'];
  function state(s){
    if(!s.story){
      const pages={},ad=s.adv||{};
      if(ad.seen&&ad.seen.field)pages.walk={};
      if(g.Otomo.friends(s).length)pages.friend={};
      if(ad.wins&&Object.keys(ad.wins).some(k=>ad.wins[k]&&(k==='mokodon'||g.Adventure.MONS[k]?.boss)))pages.boss={};
      if(ad.met?.kiramoko)pages.rare={};
      if(special.some(k=>s.bag[k]))pages.souvenir={};
      s.story={pages,hearts:{},trips:0};
    }
    return s.story;
  }
  function create(C,get,save,mode,canvas) {
    const prefix='photo/'+C.id+'/', $=id=>document.getElementById(id);
    let queue=[],noteTimer=0;
    const mark=()=>{const s=state(get());$('storyBtn').classList.toggle('unread',!!s.unread);};
    function record(k,caption){
      const data=state(get());
      if(!cards[k]||data.pages[k])return false;
      const dt=new Date(),date=dt.getFullYear()+'/'+(dt.getMonth()+1)+'/'+dt.getDate();
      data.pages[k]={date,caption:caption||cards[k][0]};
      data.unread=true;mark();save();
      queue.push({k,mode:mode(),delay:k==='walk'?.83:k==='seat'?.68:.12});
      const tag=$('storyNews');tag.textContent='✦ '+cards[k][0];tag.hidden=false;
      clearTimeout(noteTimer);noteTimer=setTimeout(()=>tag.hidden=true,2350);
      return true;
    }
    function capture(dt){
      if(!queue.length)return;
      const q=queue[0];
      if(q.mode!==mode()){queue.shift();return;}
      if((q.delay-=dt)>0)return;
      queue.shift();
      try{
        const w=canvas.width,h=canvas.height,c=document.createElement('canvas'),k=360/Math.max(w,h);
        c.width=Math.round(w*k);c.height=Math.round(h*k);
        c.getContext('2d').drawImage(canvas,0,0,c.width,c.height);
        const url=c.toDataURL('image/jpeg',.8);
        if(url.startsWith('data:image/jpeg'))g.Store.card(prefix+q.k,url);
      }catch(_){/* 写真を作れない端末も挿絵で遊べる */}
    }
    function draw(el){
      const data=state(get()), n=Object.keys(data.pages).length;
      data.unread=false;mark();save();
      $('bookTitle').textContent='ぼうけんアルバム';
      $('bookSub').textContent='あつめた おもいで　'+n+' / '+keys.length+'　・　タップで みる';
      const box=el('div','storyCards');
      for(const id of keys){
        const [title,hint,index]=cards[id],v=data.pages[id];
        const b=el('button','storyCard'+(v?' got':''),null,box);
        const thumb=el('span','art',null,b);
        thumb.style.backgroundPosition=(index%4*100/3)+'% '+(index>=4?100:0)+'%';
        el('b','',v?title:'？ '+title,b);
        el('small','',v?v.date||'まえの おもいで':hint,b);
        let pic='';
        if(v&&v.date)g.Store.card(prefix+id).then(src=>{
          if(typeof src==='string'&&src.startsWith('data:image/jpeg;base64,')){
            pic=src;const im=el('img','',null,thumb);im.src=src;im.alt='';
          }
        });
        b.onclick=()=>{
          Sound.pop();const list=$('bookList'),top=$('book').scrollTop;
          list.innerHTML='';$('bookTitle').textContent=title;
          $('bookSub').textContent=v?v.date||'まえの おもいで':'みつける ヒント';
          const big=el('div','storyZoom');
          if(pic){const im=el('img','',null,big);im.src=pic;im.alt=title;}
          else{const art=el('div','art',null,big);art.style.backgroundPosition=thumb.style.backgroundPosition;}
          el('p','',v?v.caption||title:hint,big);
          const back=el('button','wide ok','アルバムに もどる');back.onclick=()=>{list.innerHTML='';draw(el);$('book').scrollTop=top;};
          $('book').scrollTop=0;
        };
      }
    }
    function reset(){
      queue=[];keys.forEach(k=>g.Store.card(prefix+k,null));$('storyNews').hidden=true;mark();
    }
    mark();
    return {draw,record,reset,capture};
  }
  function love(s,k){return state(s).hearts[k]||0;}
  function bond(s,k){const d=state(s);return d.hearts[k]=Math.min(5,love(s,k)+1);}
  g.Journal={state,love,bond,labels,special,create};
})(window);
