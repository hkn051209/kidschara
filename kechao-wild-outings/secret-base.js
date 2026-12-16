/* Small permanent outing project. The old life.hut and life.done[9] stay authoritative. */
(function(g) {
'use strict';
const anchors=Object.freeze([[3.7,10.2],[1.5,6.5],[7.9,2.55]]), target=[6,6.25], front=[6,7.12];
const roofs=[['はっぱの屋根','#637f46','#89a45b','#b1c171'],['きのみの屋根','#925458','#b87066','#dd9b83'],['よぞらの屋根','#585678','#77759c','#a39ac1']];
const flags=[['ほし','#edb85b','★'],['はっぱ','#83a974','❧'],['リボン','#d98991','♥']];
const souvenirsArt={
 flower:['✿','#d38998'],stone:['◆','#76a8c2'],goldleaf:['❧','#e7bc68'],fluff:['☁','#e9dfca']
};
function create({T,stage,life,save,say,enter,leave,onComplete,photos,photo,fx,relax=()=>{},souvenirs=()=>[]}){
  const panel=document.createElement('section');
  panel.id='secretCamp';panel.hidden=true;panel.setAttribute('aria-label','ひみつきち');
  stage.append(panel);
  let inside=false,building=false,texture=null,textureId=0,textureReady=false,displayOpen=false, tab='visit';
  const H=()=>Math.max(0,Math.min(3,Number(life().hut)||0));
  const record=()=>life().hutDetails||{};
  const edit=()=>life().hutDetails||(life().hutDetails={});
  const idx=(x,a)=>Number.isInteger(x)&&x>=0&&x<a.length?x:0;
  const found=()=>Array.isArray(record().sticks)?record().sticks.filter((v,i,a)=>Number.isInteger(v)&&v>=H()&&v<anchors.length&&a.indexOf(v)===i):[];
  const count=()=>Math.min(3,H()+found().length);
  const active=k=>H()<3&&record().started&&k>=H()&&!found().includes(k);
  const title=(k)=>Number.isInteger(k)?'きのえだを ひろう':H()>=3?'きちに はいる':
    !record().started?'きちを つくろう':count()>=3?'きちを たてる':'きのえだ '+count()+'/3';
  const tip=()=>H()>=3?'きちに はいれるよ':record().started?'森の きのえだを '+count()+'/3':'森で きのえだを さがそう';
  const key=()=>[H(),record().started?1:0,found().join(','),idx(record().roof,roofs),idx(record().flag,flags),record().photo||0,record().souvenir||'',textureReady?1:0,Number(inside),Number(building)].join(':');
  const add=(parent,tag,cls,text)=>{ const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;parent.append(e);return e; };
  function button(parent,label,fn,cls){const b=add(parent,'button',cls,label);b.type='button';b.onclick=fn;return b;}
  function photoPin(){
    const chosen=photos().find(x=>x.at===record().photo);
    return typeof chosen?.url==='string'&&/^data:image\/(?:jpeg|png|webp);base64,/.test(chosen.url)&&chosen.url.length<=900000?chosen:null;
  }
  function albumTexture(){
    const image=photoPin();
    if(!image){if(texture)texture.dispose();texture=null;textureId=0;textureReady=false;return null;}
    if(textureId===image.at)return texture;
    textureId=image.at;textureReady=false;
    if(texture)texture.dispose();
    texture=null;
    const img=new Image();
    img.onload=()=>{
      if(textureId!==image.at)return;
      const view=document.createElement('canvas');view.width=160;view.height=110;
      const cx=view.getContext('2d'), ratio=view.width/view.height, source=img.naturalWidth/img.naturalHeight;
      const sw=source>ratio?img.naturalHeight*ratio:img.naturalWidth,sh=source>ratio?img.naturalHeight:img.naturalWidth/ratio;
      cx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,0,0,view.width,view.height);
      texture=new T.CanvasTexture(view);texture.encoding=T.sRGBEncoding;textureReady=true;
    };
    img.src=image.url;return null;
  }
  function paintPanel(){
    panel.hidden=!inside&&!building;
    if(panel.hidden)return;
    panel.replaceChildren();
    const heading=add(panel,'header','secretHeading');
    const label=add(heading,'div');
    add(label,'small',null,building?'はじめての もようがえ':'森の なかの じぶんの ばしょ');
    add(label,'h2',null,'ひみつきち');
    button(heading,building?'もどる':'そとへ',close,'secretExit');
    if(!building){
      const tabs=add(panel,'nav','secretTabs');tabs.setAttribute('aria-label','きちで できること');
      for(const [id,label] of [['visit','すごす'],['memory','かざる'],['style','もようがえ']]){
        const b=button(tabs,label,()=>{tab=id;paintPanel();},'secretTab');
        b.setAttribute('aria-pressed',String(tab===id));
      }
      if(tab==='visit'){
        add(panel,'p','secretMessage','森で みつけたものを ならべて、けちゃおや おともと ひと休み。');
        const actions=add(panel,'div','secretActions');
        button(actions,'ひとやすみ',()=>{relax();say('ここ、ほっと するね。',1.8);},'secretSecondary');
        button(actions,'しゃしんを とる',()=>photo(),'secretPrimary');
        return;
      }
    }
    const choices=add(panel,'div','secretChoices');
    choices.hidden=!building&&tab!=='style';
    function pick(parent,palette,k,name){
      const line=add(parent,'div','secretPicker');line.setAttribute('role','group');line.setAttribute('aria-label',name);
      add(line,'span','secretLabel',name);
      const buttons=add(line,'div','secretSwatches');
      palette.forEach(([title,color,icon],i)=>{
        const b=button(buttons,'',()=>{
          const value=edit();value[k]=i;save();
          [...buttons.children].forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)));
          b.focus({preventScroll:true});fx('design');
        },'secretSwatch');
        b.style.setProperty('--camp-swatch',color);b.setAttribute('aria-label',title);b.title=title;
        b.setAttribute('aria-pressed',String(idx(record()[k],palette)===i));
        add(b,'span',k==='roof'?'secretRoof':'secretFlag',(k==='roof'?'':icon||'')).setAttribute('aria-hidden','true');
      });
    }
    pick(choices,roofs,'roof','やね');pick(choices,flags,'flag','はた');
    if(building){
      add(panel,'p','secretMessage','すきな やねと はたを えらぼう。あとでも かえられるよ。');
      button(panel,'きちを かんせい！',()=>{
        if(count()<3||H()>=3)return;
        life().hut=3;building=false;tab='visit';inside=true;save();enter(front,target);paintPanel();
        onComplete();say('ぼくらの きち！',2.4);fx('complete');
      },'secretPrimary');
      return;
    }
    if(tab==='style')return;
    const pinned=photoPin();
    const memory=add(panel,'div','secretMemory');
    const frame=add(memory,'div','secretFrame');
    if(pinned){const im=add(frame,'img');im.src=pinned.url;im.alt='かざった おもいでの しゃしん';}
    else {add(frame,'span',null,'✧').setAttribute('aria-hidden','true');}
    const mem=add(memory,'div','secretMemText');
    add(mem,'b',null,'おもいでの しゃしん');
    add(mem,'small',null,pinned?'きちに かざっているよ':'アルバムの しゃしんを かざろう');
    const actions=add(panel,'div','secretActions');
    button(actions,'しゃしんを とる',()=>photo(),'secretSecondary');
    const pin=button(actions,'アルバムから えらぶ',()=>{
      const picker=panel.querySelector('.secretAlbum');
      picker.hidden=!picker.hidden;pin.setAttribute('aria-expanded',String(!picker.hidden));
    },'secretSecondary');
    pin.disabled=!photos().length;
    const picker=add(panel,'div','secretAlbum');picker.hidden=true;
    for(const [i,p] of photos().entries()){
      const b=button(picker,'',()=>{
        edit().photo=p.at;save();paintPanel();say('きちに しゃしんを かざったよ！',1.8);fx('design');
      },'secretPhotoChoice');
      const im=add(b,'img');im.src=p.url;im.alt='';
      b.setAttribute('aria-label',(i+1)+'まいめを かざる');b.setAttribute('aria-pressed',String(pinned?.at===p.at));
    }
    if(pinned)button(picker,'しゃしんを しまう',()=>{delete edit().photo;save();paintPanel();});
    const rail=add(panel,'div','secretSouvenir');
    const b=button(rail,displayOpen?'かざりを とじる':'ひろったものを かざる',()=>{
      displayOpen=!displayOpen;paintPanel();
    },'secretSecondary');b.setAttribute('aria-expanded',String(displayOpen));
    const current=record().souvenir, active=souvenirsArt[current];
    if(active)add(rail,'strong','secretDisplayed',active[0]+' かざったよ');
    if(displayOpen){
      const options=add(panel,'div','secretActions secretThings');
      for(const {key,name} of souvenirs()){
        if(!souvenirsArt[key])continue;
        const pick=button(options,souvenirsArt[key][0]+' '+name,()=>{
          edit().souvenir=key;displayOpen=false;save();paintPanel();say('おみやげを かざったよ！',2);fx('design');
        });pick.setAttribute('aria-pressed',String(key===current));
      }
      if(active)button(options,'かざりを しまう',()=>{
        delete edit().souvenir;displayOpen=false;save();paintPanel();
      });
      if(!options.children.length)add(options,'small',null,'森で ひろったものを 持ってこよう。');
    }
  }
  function close(){
    if(!inside&&!building)return false;
    const was=inside;inside=false;building=false;displayOpen=false;panel.hidden=true;leave(was,front);return true;
  }
  function act(k){
    if(Number.isInteger(k)){
      if(!active(k))return;
      const n=edit();n.sticks=[...found(),k];save();
      say(count()===3?'３つ そろった！ きちに もどろう':'きのえだを みつけた！ '+count()+'/3',2.2);
      fx('find',anchors[k]);return;
    }
    if(H()>=3){tab='visit';inside=true;enter(front,target);paintPanel();return;}
    if(!record().started){
      edit().started=true;save();say('きのえだを あと '+(3-H())+'つ。目印を さがそう！',3.5);fx('start');return;
    }
    if(count()>=3){building=true;enter(front,target);paintPanel();return;}
    say('あと '+(3-count())+'つ。きのえだの 目印へ あるこう！',2.6);
  }
  const plaqueCache=new Map();
  function plaque(T,label){
    if(plaqueCache.has(label))return plaqueCache.get(label);
    const c=document.createElement('canvas');c.width=256;c.height=80;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#fbe5ad';ctx.fillRect(0,0,256,80);
    ctx.strokeStyle='#926a43';ctx.lineWidth=7;ctx.strokeRect(4,4,248,72);
    ctx.fillStyle='#345650';ctx.font='bold 32px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,128,40);
    const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;plaqueCache.set(label,tex);return tex;
  }
  function paint(parent,K){
    const {orb,box,mesh,groupAt}=K,V=target;
    const progress=H(),chosen=idx(record().roof,roofs),f=idx(record().flag,flags);
    const root=groupAt(V[0],0,V[1],parent);
    const log=(color,x,y,z,rx=0,rz=0,length=1)=>{const b=mesh(new T.CylinderGeometry(.084,.108,length,7),color,x,y,z,root);b.rotation.x=rx;b.rotation.z=rz;return b;};
    // Light ground contact, stone footings and a broad stitched mat define a recognizable destination.
    for(let i=0;i<4;i++){
      const x=Math.sin(i*.8)*.19,z=1.31+i*.35;
      const p=orb(i%2?'#b1a282':'#d1bb93',x,.052,z,.32,.055,.19,root);p.rotation.y=-i*.19;
    }
    const pad=orb('#9a7452',0,.028,0,1.58,.034,1.24,root);pad.userData.flat=true;
    const rug=orb('#baa47b',0,.057,.15,1.32,.035,.92,root);rug.userData.flat=true;
    for(let i=0;i<9;i++){
      const a=(i/9)*Math.PI*2;
      orb(i%3?'#b9a791':'#cfbf9d',Math.sin(a)*1.49,.05,Math.cos(a)*1.12,.087+(i%2)*.04,.057,.084,root);
    }
    if(!inside){
      const sign=groupAt(-1.5,0,1.32,root);
      box('#855d43',0,.40,0,.085,.8,.09,sign);
      box('#835a3e',0,.81,.01,.89,.30,.065,sign);
      mesh(new T.PlaneGeometry(.84,.265),new T.MeshBasicMaterial({map:plaque(T,H()>=3?'ひみつきち':'きちづくり'),toneMapped:false}),0,.81,.047,sign);
    }
    if(!progress&&!building)for(let i=0;i<3;i++){
      log('#8c6748',-.64+i*.36,.15,.64,Math.PI/2,i===1?.29:-.15,.64);
    }
    if(progress>0||building){
      // The back and sides are built from timber bonds. The front remains open for the character.
      for(const x of [-1.32,1.32]){
        for(const z of [-.98,.88]){
          log('#76513b',x,.81,z,0,-x*.045,1.54);
          orb('#a39275',x,.103,z,.24,.14,.22,root);
        }
        for(const y of [.43,.79,1.15])box('#b08057',x,y,-.02,.108,.235,1.85,root);
        log('#845839',x,.79,-.04,Math.PI/2,.56,1.17);
      }
      for(let i=0;i<5;i++){
        const y=.245+i*.28;
        box(['#a97850','#bd8c62','#b5835a','#c49569','#a47450'][i],0,y,-.98,2.59,.274,.13,root);
        for(let j=0;j<3;j++){
          const l=.24+((i*7+j*3)%14)*.031, xx=-1.04+j*.81+(i%2)*.07;
          const grain=orb(j===0?'#a77856':'#cf9c69',xx,y+(j%2)*.065-.045,-.908,l,.011,.006,root);
          grain.rotation.z=.034*(j-i);
        }
      }
      const tree=[roofs[chosen][1],roofs[chosen][2],roofs[chosen][3]];
      const final=progress>=3||building;
      if(final&&!inside){
        // A low A-frame underlayer and rounded overlapping shingles, one color family per roof option.
        for(const side of [-1,1]){
          const width=1.53,cx=side*.76;
          const skin=box(tree[0],cx,1.94,-.06,1.76,.105,2.60,root);skin.rotation.z=-side*.49;
          for(let row=0;row<3;row++)for(let col=0;col<5;col++){
            const x=side*(.29+row*.48), y=2.37-Math.abs(x)*.53, z=-1.04+col*.49;
            const s=orb(tree[(row+col)%3],x,y,z,.39,.09,.34,root);s.rotation.z=-side*.48;
          }
        }
        log('#aa7857',0,2.42,-.05,Math.PI/2,0,2.51);
      }
      if(final){
        box('#675645',-.57,.65,-.84,.66,.50,.105,root);
        box('#f5d49b',-.57,.65,-.775,.525,.362,.021,root);
        const tex=albumTexture();
        if(tex)mesh(new T.PlaneGeometry(.47,.31),new T.MeshBasicMaterial({map:tex,toneMapped:false}),-.57,.65,-.759,root);
        else {const frame=box('#e8bb77',-.56,.65,-.768,.275,.18,.028,root);frame.rotation.z=-.08;}
        box('#997550',.69,.22,-.51,.71,.24,.64,root);
        const keepsake=record().souvenir;
        if(souvenirsArt[keepsake]){
          const col=souvenirsArt[keepsake][1];
          if(keepsake==='stone')mesh(new T.OctahedronGeometry(.16),col,.68,.44,-.47,root);
          else if(keepsake==='flower'){
            box('#648857',.68,.46,-.47,.025,.23,.025,root);
            for(let i=0;i<5;i++)orb(col,.68+.07*Math.cos(i*1.26),.61+.07*Math.sin(i*1.26),-.47,.053,.053,.041,root);
            orb('#ffe2a0',.68,.61,-.422,.046,.044,.015,root);
          }else if(keepsake==='goldleaf'){const leaf=orb(col,.68,.51,-.47,.184,.078,.032,root);leaf.rotation.z=.64;}
          else for(let i=0;i<3;i++)orb(col,.57+i*.1,.43+(i===1?.04:0),-.47,.108,.104,.086,root);
        }
        for(let i=0;i<8;i++)box(i%2?'#c99a70':'#b88764',0,.082,-.8+i*.245,2.51,.052,.233,root);
        orb('#7d9974',0,.12,.36,1.23,.034,.70,root);
        orb('#c7be88',0,.139,.36,1.14,.021,.64,root);
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6;orb('#e9d9a8',1.06*Math.cos(a),.16,.36+.57*Math.sin(a),.054,.012,.033,root);
        }
        const pillow=orb('#cb8675',-.83,.22,.52,.33,.125,.244,root);pillow.rotation.y=.28;
        orb('#edaf8f',-.83,.265,.52,.276,.084,.204,root);
        const lantern=log('#634438',-.96,1.32,-.77,0,0,.32);
        orb('#714e36',-.96,1.13,-.705,.143,.111,.104,root);
        orb('!#ffdd72',-.96,1.045,-.645,.10,.136,.085,root);
        orb('#824f38',-.96,.923,-.675,.14,.052,.096,root);
        for(let i=0;i<5;i++){
          const x=-1+i*.49,y=1.42+.12*Math.pow(x,2);
          const bunting=box(['#d9bd70','#8f9e6c','#d39082'][i%3],x,y,-.87,.25,.17,.035,root);
          bunting.rotation.z=x*.15;
        }
        orb('#e9bd6f',.66,.81,.91,.107,.138,.107,root);
        log('#82583f',1.42,1.34,1.18,0,0,1.94);
        const flag=box(flags[f][1],1.11,2.09,1.19,.61,.29,.026,root);flag.rotation.z=.06;
        if(f===0){const star=orb('!#fff1ac',1.09,2.09,1.214,.082,.075,.02,root);star.rotation.z=.4;}
        else if(f===1){const leaf=orb('!#efdba4',1.09,2.09,1.214,.103,.044,.02,root);leaf.rotation.z=.45;}
        else{box('!#ffe4ae',1.10,2.09,1.213,.154,.055,.019,root);orb('!#ffe4ae',1.10,2.09,1.22,.032,.057,.018,root);}
      }
    }
    anchors.forEach(([x,z],i)=>{
      if(!active(i))return;
      const spot=groupAt(x,0,z,parent);
      orb('#ad895a',0,.039,0,.36,.036,.25,spot);
      const b=mesh(new T.CylinderGeometry(.047,.063,.69,7),'#866144',0,.11,0,spot);b.rotation.z=Math.PI/2-.05;b.rotation.y=.57;
      const q=mesh(new T.CylinderGeometry(.018,.035,.37,6),'#957355',.11,.092,.15,spot);q.rotation.z=-1.1;q.rotation.y=-.42;
      for(let n=0;n<3;n++){const l=orb(n%2?'#8d9e62':'#9da768',-.15+n*.14,.10,-.18+n*.086,.101,.034,.051,spot);l.rotation.y=.4+n*.5;}
    });
  }
  const albumPanel=stage.querySelector('#photoDlg');
  if(albumPanel)new MutationObserver(()=>{
    if(inside&&albumPanel.hidden&&stage.dataset.scene==='field')paintPanel();
  }).observe(albumPanel,{attributes:true,attributeFilter:['hidden']});
  return {key,active,title,tip,act,paint,close,isOpen:()=>inside||building,isInside:()=>inside,front,target};
}
g.SecretBase={anchors,create};
})(window);
