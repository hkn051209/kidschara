/* おでかけ手帳・水辺と草むら。保存するのは固定番号と記録だけ。 */
window.Nature=(()=>{
'use strict';
// 資料の順番で固定。名前、基準cm、場所、見つけるヒント、観察メモ。
const sites=['かわ','いけ','くさむら','きのした','がいとう','はっぱ','おくの きりかぶ'];
const list=[
['まめぷく',4,'01','','まあるく ふくらんで おまめの ふり。きみどりの ほしが めじるし。'],
['しましっぽ',10,'01','','しろと くろの しっぽを ふって、なかまに あいずを おくるよ。'],
['ももびれ',13,'1','はる・なつ','ももの はなみたいな ひれを ひらいて、ふわりと うかぶよ。'],
['どんぐりウオ',8,'0','あき・ふゆ','どんぐりの ぼうしを かぶって、きのしたで ひとやすみ。'],
['あわほっぺ',7,'01','','ほっぺの あわに そらを とじこめるよ。わらうと ぷくぷく！'],
['はっぱナマズ',41,'0','','せなかは はっぱ。ながい ひげで かわぞこを さぐるよ。'],
['みずたまフグ',17,'1','','しろい みずたまは ひとりずつ もようが ちがうよ。'],
['くるりんウナギ',56,'0','よる','ながい しっぽを くるくる まいて ねむるよ。'],
['すずらんギョ',14,'1','はる・なつ','しろい はなの ひれが ゆれると、ちいさな すずの おと。'],
['にんじんゴイ',37,'01','','みどりの しっぽを うえにして、すなに かくれるよ。'],
['こおりキンギョ',16,'01','ふゆ','すきとおる ひれは こおりの はな。つめたい みずが だいすき。'],
['ほたるイワシ',18,'0','よるの かわ','おなかに ならんだ きいろい ひかりで、みちを おしえるよ。'],
['かさクラゲ',23,'1','あめの ひの いけ','あまおとに あわせて、かさを ひらいたり とじたり。'],
['わたぐもフグ',21,'1','','くもに そっくり。みずに うつる くもに まぎれて あそぶよ。'],
['リボンタツ',15,'01','ひる','ながい リボンを なびかせて、たてに およぐのが とくい。'],
['つきみエイ',66,'1','まんげつの よる','みかづきの きんの ふちが、まんげつの ひかりを あつめるよ。'],
['さくらリュウ',51,'0','はるの さくらが ちる ひ','はなびらを まとって、さくらの かわを のぼるよ。'],
['にじうろこ',29,'01','はれ','およぐ むきが かわると、うろこが なないろに きらり。'],
['ほしくずクジラ',93,'01','りゅうせいぐんの よる','せなかの せいざが ひかると、しっぽから ほしが こぼれるよ。'],
['ときわたり',47,'01','23:55〜0:05','すきとおる とけいが ひづけを またぐ、ほんの すこしの あいだ。'],
['まめテントウ',1,'23456','','そらまめに にているけれど、ちいさな あしで とことこ。'],
['もこケムシ',4,'235','','やわらかい けいとだまが いくつも つながっているよ。'],
['きのみムシ',3,'36','','きのみに まざるのが じょうず。あたまの はっぱが ゆれるよ。'],
['ぺたヤモリ',10,'3456','','おおきな きゅうばんで つるつるの かべも ぺたぺた。'],
['くさもちガエル',6,'25','','おもちみたいな おなかを ふくらませて うたうよ。'],
['えんぴつバッタ',8,'2','ひる','とがった あたまと おしりの けしゴムが じまん。'],
['いちごダンゴ',3,'235','','ころんと まるまると、いちご そっくり！'],
['はなみつバチ',3,'25','はる・なつの ひる','あまい みつが あつまると、えりの はなが ひらくよ。'],
['うずまきトカゲ',13,'36','','しっぽを ぐるぐる まいて、かぜの おとを きくよ。'],
['きのこカタツムリ',5,'356','あめ','あかい きのこの かさが あめを よけてくれるよ。'],
['すいしょうゼミ',7,'3','なつの ひる','はねに ひかりが あたると、きらきらと にじが できるよ。'],
['ちょうちんヤモリ',12,'4','よるの がいとう','しっぽの あかりで まいごを てらす、よるの あんないやさん。'],
['わすれなチョウ',9,'25','はる・なつ','あおい こばなが あつまった はね。はなばたけを はこぶよ。'],
['こもれびカマキリ',8,'35','ひる','きんいろの はっぱに へんしん。こもれびの なかを あるくよ。'],
['まくらガエル',11,'256','','ふかふかの せなか。ねごとを いうたび、あわが ぷかり。'],
['つのはなカブト',10,'36','なつ・あき','おおきな つのに さいた はなが、おじぎの たびに ゆれるよ。'],
['オーロラトンボ',12,'25','ふゆの ゆうぐれ 16〜17じだい','にじいろの ひかりを のこして、ゆうぞらを とぶよ。'],
['しずくヤモリ',9,'5','あめあがりの はっぱ','すきとおる からだに あおい ゆびさき。しずくと かくれんぼ。'],
['ほしよみガ',15,'34','よる','こんいろの はねの みかづきと ほしを ならべて、そらを よむよ。'],
['こはくリュウ',14,'6','もりの おくの ふるい きりかぶ','てのひらに のる ちいさな りゅう。こはくの はねと つのが ひかるよ。']
].map(([name,size,spots,hint,fact],id)=>{const rank=1+[5,10,15,18].filter(v=>id%20>=v).length;return {name,size,spots,hint,fact,id,fish:id<20,rank,rare:rank>=4}});
function climate(d=new Date()){
  const h=d.getHours(),m=h*60+d.getMinutes(),night=h<6||h>=18;
  const season=Math.floor((d.getMonth()+10)%12/3),slot=Math.floor(+d/1800000),rain=slot%3===0,after=slot%3===1;
  const day=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()-(h<6?1:0))/86400000);
  // 満月の目安は既知の満月と平均朔望月。流星群と桜吹雪は絵本の中の暦。
  const age=(day-Date.UTC(2000,0,21)/86400000)/29.53059;
  const moon=night&&Math.abs(age-Math.round(age))*29.53059<.5;
  const stars=night&&day%7===0,petals=season===0&&d.getDate()%3===0;
  const events=[moon?'まんげつ':'',stars?'りゅうせいぐん':'',petals?'さくらふぶき':''].filter(Boolean);
  const period=night?'よる':h>=16?'ゆうぐれ':'ひる';
  return {season,night,moon,stars,petals,h,m,rain,after,time:night?'夜':'昼',sky:rain?'雨':'晴',
    title:['はる','なつ','あき','ふゆ'][season]+'の '+period+' ・ '+(rain?'あめ':after?'あめあがり':'はれ')+(events.length?' ・ '+events.join(' '):'')};
}
function available(a,w,site){
  if(site!=null&&!a.spots.includes(String(site)))return false;
  const {season:s,night:n,rain:r}=w;
  switch(a.id){
    case 2:case 8:case 32:return s<2;
    case 3:return s>=2;
    case 7:case 11:case 31:case 38:return n;
    case 10:return s===3;
    case 12:case 29:return r;
    case 14:case 25:case 33:return !n;
    case 15:return w.moon;
    case 16:return w.petals;
    case 17:return !r&&!w.after;
    case 18:return w.stars;
    case 19:return w.m>=1435||w.m<=5;
    case 27:return s<2&&!n;
    case 30:return s===1&&!n;
    case 35:return s===1||s===2;
    case 36:return s===3&&w.h>=16&&w.h<18;
    case 37:return w.after;
    default:return true
  }
}

function select(fish,w,records,site){
  const pool=list.filter(a=>a.fish===fish&&available(a,w,site));
  const weights=pool.map(a=>[0,12,8,5,3,1.6][a.rank]*(records[a.id]?1:2.6)*([15,16,18,19,36].includes(a.id)?5:1));
  let n=Math.random()*weights.reduce((a,b)=>a+b,0);
  return pool.find((a,i)=>(n-=weights[i])<0)||pool[0];
}
const ink='#493529',tau=Math.PI*2;
function oval(c,x,y,r,h,color,edge='',angle=0){
  c.beginPath();c.ellipse(x,y,r,h,angle,0,tau);c.fillStyle=color;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=1.8;c.stroke()}
}
function path(c,d,color,stroke=ink,width=2){
  const p=new Path2D(d);if(color){c.fillStyle=color;c.fill(p)}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
}
function line(c,x,y,a,b,color=ink,width=2){
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function shine(c,x,y,r,col='#fff7b9'){
  c.save();c.translate(x,y);c.scale(r,r);path(c,'M0 -1 Q.12 -.1 .8 0 Q.12 .1 0 1 Q-.12 .1 -.8 0 Q-.12 -.1 0 -1',col,null);c.restore()
}
const bounds=[[52, 78, 356, 238], [457, 83, 399, 239], [44, 389, 390, 270], [469, 389, 374, 267], [31, 725, 353, 246], [390, 727, 473, 252], [23, 1047, 379, 270], [458, 1048, 370, 280], [33, 1401, 376, 238], [418, 1393, 452, 251], [65, 67, 350, 262], [469, 124, 383, 180], [49, 379, 355, 286], [460, 402, 387, 259], [59, 708, 346, 299], [462, 720, 386, 286], [15, 1057, 411, 268], [461, 1064, 391, 260], [22, 1380, 415, 295], [435, 1387, 442, 307], [64, 96, 335, 235], [472, 79, 375, 250], [74, 401, 319, 259], [450, 402, 386, 265], [56, 745, 338, 233], [435, 723, 414, 253], [40, 1058, 358, 261], [468, 1042, 372, 279], [44, 1412, 374, 265], [473, 1413, 367, 254], [33, 74, 373, 243], [483, 69, 369, 253], [33, 400, 378, 254], [468, 393, 388, 266], [20, 710, 400, 305], [461, 727, 393, 266], [20, 1068, 403, 255], [460, 1065, 388, 249], [26, 1386, 399, 271], [472, 1394, 389, 277], [53, 93, 346, 222], [459, 86, 392, 227], [43, 391, 379, 264], [474, 393, 367, 251], [33, 729, 346, 230], [380, 727, 489, 248], [19, 1051, 372, 274], [464, 1049, 364, 280], [32, 1407, 375, 240], [423, 1401, 443, 239], [62, 57, 357, 276], [462, 118, 393, 188], [47, 373, 361, 296], [457, 401, 393, 257], [55, 701, 354, 310], [459, 721, 391, 287], [15, 1056, 417, 269], [459, 1059, 397, 265], [19, 1375, 423, 302], [435, 1385, 440, 308], [67, 99, 331, 235], [469, 81, 383, 250], [78, 399, 315, 259], [454, 403, 387, 262], [52, 743, 343, 232], [437, 730, 415, 246], [47, 1051, 352, 269], [466, 1040, 380, 279], [47, 1405, 374, 270], [471, 1407, 372, 257], [31, 81, 388, 242], [485, 75, 370, 255], [24, 395, 382, 264], [450, 391, 406, 276], [20, 710, 400, 305], [450, 719, 411, 285], [19, 1064, 412, 250], [456, 1065, 398, 250], [18, 1381, 417, 283], [468, 1391, 401, 291]];
// 原画をまとめて読み、必要な絵だけ描く。軽量モードでも図鑑の細部を残す。
const sheets=new Map();
function sheet(n){
  if(!sheets.has(n)){
    const im=new Image();im.src='creatures/'+n+'.png';
    if(sheets.size>=5)sheets.delete(sheets.keys().next().value);
    sheets.set(n,im)
  }
  return sheets.get(n)
}
function draw(c,a,x,y,k,t,flip=-1,book=false){
  const idx=a.id+(book?40:0),img=sheet(Math.floor(idx/10)),id=a.id;
  const [sx,sy,sw,sh]=bounds[idx],scale=Math.min(83/sw,59/sh)*k;
  const w=sw*scale,h=sh*scale;
  c.save();c.translate(x,y);
  if(!img.naturalWidth){
    oval(c,0,0,11,11,'#fff9df');c.fillStyle=ink;c.font='bold 13px sans-serif';c.textAlign='center';c.fillText('…',0,3);c.restore();return
  }
  c.scale(([30,36].includes(id)?1:-1)*flip,1);
  if(t){
    if([4,12,13,34].includes(id)){
      for(let j=0;j<3;j++){
        const v=(t*.52+j*.33)%1;
        oval(c,-w*.29,-v*h*.86,2+v*k*3,2+v*k*3,'#b9faff42','#edffffc7')
      }
    }
    if([31,11,18,39,38,19].includes(id)){
      const r=w*.5,dx=id===31?w*.28:0;
      const glow=c.createRadialGradient(dx,0,1,dx,0,r);
      glow.addColorStop(0,'#fff49aca');glow.addColorStop(1,'#ffe27100');oval(c,dx,0,r,r,glow)
    }
    if(id===36||id===17)for(let i=0;i<6;i++)line(c,w*.27,h*.04,w*(.5+.13*i),h*.1+5*Math.sin(t*4+i*.55),'hsla('+(i*55+t*80)+',90%,80%,.45)',3);
    if(id===16)for(let j=0;j<5;j++)oval(c,w*(j*.23-.49),h*((t*.5+j*.21)%1-.61),3*k,1.8*k,'#ffbfdd','',t+j);
  }
  // クジラの尾と時計の鼻先が隣り合う箇所を行ごとに分ける。
  c.save();
  if(id===18||id===19){
    const split=(1490-sy+3)*h/(sh+6)-h/2;
    c.beginPath();
    if(id===18){
      c.rect(-w/2,-h/2,w,split+h/2);
      c.rect(-w/2,split,w*.94,h/2-split);
    }else{
      c.rect(-w*.45,-h/2,w*.95,split+h/2);
      c.rect(-w/2,split,w,h/2-split);
    }
    c.clip()
  }
  c.drawImage(img,sx-3,sy-3,sw+6,sh+6,-w/2,-h/2,w,h);c.restore();
  if(t&&a.rare)for(let i=0;i<4;i++)shine(c,w*(i*.26-.4),h*(i%2?.29:-.38),k*(2.3+2*Math.sin(t*3+i)));
  if(t&&id===19){
    const phase=t*.8;
    shine(c,w*(-.15+.124*Math.cos(phase)),h*(.02+.184*Math.sin(phase)),k*1.8,'#fffde8')
  }
  c.restore()
}
const views={};
function backdrop(water){
  const key=water?'river':'meadow';
  if(!views[key]){const im=views[key]=new Image();im.src='creatures/'+key+'.png'}
  return views[key]
}
function scenery(c,w,h,water,env,t,tank=false){
  const night=env.time==='夜',winter=env.season===3,rain=env.sky!=='晴';
  const bg=c.createLinearGradient(0,0,0,h);
  const palette=water?(night?['#14445c','#24578a']:['#399aaa','#99e7d9']):night?['#152844','#33625e']:winter?['#9fc8d4','#eafaf7']:['#7cb979','#eaf59e'];
  palette.forEach((v,i)=>bg.addColorStop(i,v));c.fillStyle=bg;c.fillRect(0,0,w,h);c.lineCap='round';c.lineJoin='round';
  const im=backdrop(water);
  if(im.naturalWidth){
    const sx=Math.min(im.width,im.height*w/h*1.24);
    c.drawImage(im,(im.width-sx)/2,0,sx,im.height,0,0,w,h);
    c.fillStyle=night?'#10244899':rain?'#34557544':winter?'#e2f5ff2e':env.season===2?'#ff9f4a26':'#ffdfb008';
    c.fillRect(0,0,w,h)
  }
  if(water){
    for(let j=1;j<=28;j++){
      const x=(j*83.7)%w+Math.sin(t+j)*8,y=(j*43.8)%h;
      if(tank)oval(c,x,h-(y+t*19)%h,2+j%4,2+j%4,'#ffffff44','#ffffff80');
      else line(c,x,y,x+8+j%21,y,'#ebffff56',2)
    }
  }
  for(let i=0;i<22;i++){
    const x=i*93.7%w,y=(i*41+t*(rain?env.sky==='雪'?24:140:3))%h;
    if(rain&&!tank&&env.sky==='雨')line(c,x,y,x-4,y+10,'#e6ffff9e',1.6);
    else oval(c,x,y,2,2,night?'#fff39d':'#ffffffe0')
  }
}
function flower(c,x,y,h,k){
  for(let i=0;i<6;i++)oval(c,x+10*k*Math.cos(i*tau/6),y+10*k*Math.sin(i*tau/6),8*k,8*k,h);
  oval(c,x,y,7*k,7*k,'#ffc443','#b9792e')
}
// つり専用。風景は同梱の原画から。縦長でも両岸を見せ、端末回転時だけ描き直す。
// 乱数やセーブを使わず、現在のシーンとゲーム時計だけで描く。
function fishingScene(site,env,models=null){
  const pond=site===1,night=env.night,weather=env.rain,dusk=!night&&env.h>=16;
  const water=backdrop(true),base=document.createElement('canvas');
  let key='';
  const clip01=f=>Math.max(0,Math.min(f,1));
  const ease=f=>1-(1-clip01(f))**3;
  function colors(g,...v){v.forEach((r,i)=>g.addColorStop(i/(v.length-1),r));return g}
  function beam(c,x,y,r,light){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,light);g.addColorStop(1,'#fffad700');
    oval(c,x,y,r,r,g);
  }
  function pad(c,x,y,k,angle,bloom=false){
    c.save();c.translate(x,y);c.scale(k,k*.68);c.rotate(angle);
    oval(c,0,9,32,27,'#05394072');
    const l='M-3 1 L-28 -9 C-12 -43 37 -26 30 5 C24 41 -39 32 -29 0Z';
    path(c,l,colors(c.createLinearGradient(-15,-24,9,28),'#c7e879','#75b04e','#47834d'),'#376d47',1.7);
    for(let i=-2;i<3;i++)line(c,-3,1,22*Math.cos(i),19*Math.sin(i),'#e6ffaf80',1);
    path(c,'M-20 -16Q-5 -30 15 -20',null,'#e5f792',2.3);
    oval(c,12,5,3,3,'#efffedaa');oval(c,11,4,1.5,1.5,'#fff');
    if(bloom){
      c.rotate(-angle);c.scale(.83,1.02);oval(c,0,-2,23,8,'#30573f5c');
      for(let i=-2;i<3;i++){
        c.save();c.rotate(i*.62);
        path(c,'M0 1Q-17 -12 0 -33Q16 -12 0 1',colors(c.createLinearGradient(0,-33,0,1),'#fffded','#ffb2bc','#e0678b'),'#c45976',1);c.restore();
      }
      oval(c,0,-6,9,6,'#ffa833');oval(c,0,-8,7,5,'#ffec82');
      for(let i=-1;i<=1;i++)oval(c,i*10,-1,9,4,'#ffd7dc','#de828b',i*-.26)
    }
    c.restore()
  }
  function paintBase(c,w,h){
    const dpr=Math.min(1.5,c.canvas.width/w),id=[w,h,dpr,water.naturalWidth].join(':');
    if(key!==id){
      key=id;base.width=Math.ceil(w*dpr);base.height=Math.ceil(h*dpr);
      const g=base.getContext('2d');g.scale(dpr,dpr);
      g.fillStyle=colors(g.createLinearGradient(0,0,0,h),'#398d88','#67dfd0','#23a698');g.fillRect(0,0,w,h);
      if(water.naturalWidth){
        // Keep the illustrated banks in frame. Tall windows sample the central pool
        // between two softly faded strips of the leafy shore; no stretched leaves.
        const iw=water.width,ih=water.height,r=Math.min(1,w/(1.55*h));
        g.save();
        if(pond){g.translate(w,0);g.scale(-1,1)}
        g.drawImage(water,iw*(1-r)/2,0,iw*r,ih,0,0,w,h);
        if(r<.94){
          const edge=document.createElement('canvas');edge.width=base.width;edge.height=base.height;
          const e=edge.getContext('2d');e.scale(dpr,dpr);
          const height=Math.min(h*.34,w*.58);
          for(let j=0;j<2;j++){
            const top=j?h-height:0;
            e.globalCompositeOperation='source-over';
            const sw=iw*Math.min(1,w/height*.75),sx=(j?1:0)*(iw-sw);
            e.drawImage(water,sx,j?ih*.44:0,sw,ih*.56,0,top,w,height);
            e.globalCompositeOperation='destination-in';
            const blend=e.createLinearGradient(0,top,0,top+height);
            blend.addColorStop(0,j?'transparent':'#fff');blend.addColorStop(.28,j?'#fff6':'#ffff');
            blend.addColorStop(.75,j?'#fff':'#fff5');blend.addColorStop(1,j?'#fff':'transparent');
            e.fillStyle=blend;e.fillRect(0,top,w,height)
          }
          g.drawImage(edge,0,0,w,h)
        }
        g.restore()
      }
      g.fillStyle=colors(g.createLinearGradient(0,0,0,h),...(pond?
        ['#264c567d','#3773b363','#2987ae47','#254b4385']:['#194a4038','#0a8c9928','#33b9a024','#135b5347']));
      g.fillRect(0,0,w,h);
      const scale=Math.min(w/330,h/420,1.6);
      if(pond){
        for(const [x,y,s,a,b] of [[.94,.11,1,.3],[.8,.14,.72,1.8,1],[.92,.21,.9,2.6],[.15,.77,.66,1],[.035,.835,1.4,2.8],[.185,.884,1.06,.1,1],[-.01,.66,.86,.3]]){
          pad(g,w*x,h*y,s*scale,a,b)
        }
      }
      if(night||weather||dusk||env.season!==1){
        g.fillStyle=night?'#0712439f':weather?'#45639053':dusk?'#805e775e':env.season===3?'#ebf6ff22':env.season===2?'#ff9d2630':'#ffe4d31c';
        g.fillRect(0,0,w,h)
      }
      if(!pond){
        // A carved bank reaches into just the outer edge, leaving taps clear.
        const edge=g.createLinearGradient(0,0,w*.23,0);
        edge.addColorStop(0,'#425f31db');edge.addColorStop(1,'#436c3f00');
        path(g,`M0 0H${w*.17}Q${w*.07} ${h*.27} ${w*.13} ${h*.51}T${w*.075} ${h}H0Z`,edge,null);
        for(let j=0;j<10;j++){
          const x=w*((j*13%45)/340),y=h*(.83+j*.019);
          oval(g,x,y,5*scale+(j%4)*2,2.7*scale+(j%3),'#b4c09d88','#466c6270',-.13)
        }
      }
      if(night&&env.moon&&pond){
        beam(g,w*.3,h*.18,78*scale,'#fff6c8de');oval(g,w*.3,h*.18,18*scale,18*scale,'#fffbdc')
      }
    }
    c.drawImage(base,0,0,w,h)
  }
  function ripple(c,x,y,r,alpha){
    c.save();c.translate(x,y);c.scale(1,.38);c.globalAlpha*=clip01(alpha);
    for(const [shift,col] of [[3,'#145e796b'],[0,'#effffc']]){
      c.beginPath();c.arc(0,shift,r,.18,2.85);c.moveTo(-r,shift);c.arc(0,shift,r,Math.PI,5.97);
      c.strokeStyle=col;c.lineWidth=2.3;c.stroke()
    }
    c.restore()
  }
  function pool(c,w,h,t){
    c.lineJoin=c.lineCap='round';paintBase(c,w,h);
    // narrow, drifting caustics, stars and reflected points of light
    for(let j=0;j<31;j++){
      const p=t*1.1+j*2.4,x=(j*113.7+(pond?8*Math.sin(p):t*12))%(w+40)-20,y=(j*71.9)%h+3*Math.sin(p*.65);
      c.globalAlpha=.16+.42*(1+Math.sin(p))*.5;
      if(j%4===0){beam(c,x,y,17,night?'#ffe870c9':'#fffdeac2');shine(c,x,y,4.7+Math.sin(p)*2)}
      else{
        c.beginPath();c.moveTo(x-11,y);c.quadraticCurveTo(x,y+4*Math.cos(p),x+14,y);
        c.strokeStyle='#e1ffff';c.lineWidth=1.5;c.stroke()
      }
    }
    c.globalAlpha=1;
    // Layered river reeds and feathered water reflections frame the playable
    // center. They stay outside the selectable cast zone on phone screens.
    const blade=(baseX,baseY,dx,dy,bend,col)=>{
      c.beginPath();c.moveTo(baseX,baseY);
      c.quadraticCurveTo(baseX+dx*.46+bend,baseY+dy*.52,baseX+dx,baseY+dy);
      c.quadraticCurveTo(baseX+dx*.29+bend,baseY+dy*.45,baseX+4,baseY);
      c.closePath();c.fillStyle=col;c.fill()
    };
    for(let i=0;i<16;i++){
      const x=(i>7?1:0)*w+(i%8)*2.6-9,y=h-(i%4)*2.8;
      const dx=(i>7?-1:1)*(4+i%5*4)+Math.sin(t*1.44+i)*3;
      const dy=-(h*(.045+i%7*.016)),bend=4+Math.sin(t+i)*4;
      const pal=night?['#527b57','#48644c','#314d38']:['#9fa958','#678d58','#436f56'];
      blade(x,y,dx,dy,bend,pal[i%3]);
      if(i%5===0)oval(c,x+dx,y+dy-4,3.6,7.5,night?'#7b6644':'#b29151','',.21)
    }
    if(pond){
      for(let j=0;j<4;j++){const f=(t*.23+j*.27)%1;ripple(c,w*(.22+.22*j),h*(.22+.17*j),7+f*39,.48*(1-f))}
    }else{
      for(let j=0;j<10;j++){
        const u=(t*.21+j*.127)%1,x=w*(.22+u*.66),y=h*(.05+u*.93)+(j%4)*8;
        c.beginPath();c.moveTo(x-12,y-5);c.quadraticCurveTo(x,y,x+8,y+9);
        c.strokeStyle='rgba(218,252,244,'+(.07+.25*Math.sin(Math.PI*u))+')';c.lineWidth=2;c.stroke()
      }
    }
    if(weather)for(let j=0;j<15;j++){
      const u=(t*.92+j*.331)%1,x=(((j*137+Math.floor(t*.92+j*.331)*57)%w)+w)%w,y=j*71%h;
      if(u<.48){const f=y-(.48-u)*1.8*h;line(c,x+5,f-16,x,f,'#effdff8f',1.3)}
      else ripple(c,x,y,2+25*(u-.48),(1-u)*1.6)
    }
    if(env.petals&&!pond)for(let j=0;j<9;j++)oval(c,(j*107+t*15)%w,(j*71+t*21)%h,5,2.8,'#ffd7e3','',j+t);
    if(env.stars)for(let j=0;j<3;j++){const x=w*((t*.19+.33*j)%1),y=h*(j*.07+.05)+x*.07;line(c,x-32,y-8,x,y,'#fff5bb7a',2);shine(c,x,y,6)}
  }
  // Draw the real outline of this species, not a shared fish icon. The atlas
  // already has an alpha channel, so the shadow contains only its silhouette.
  const mask=document.createElement('canvas');mask.width=128;mask.height=96;
  const outline=document.createElement('canvas');outline.width=128;outline.height=96;
  let maskId=-1;
  function silhouette(c,a,x,y,dir,k,t,nearSurface){
    const bodyColor='#0a3345';
    c.save();c.translate(x,y);c.scale(k*dir,k);
    const size=Math.max(.63,Math.min(1.48,.67+Math.sqrt(a.size)*.085));
    const undulate=[5,7,16].includes(a.id)?.17:.063;
    c.rotate(undulate*Math.sin(t*4));
    if(maskId!==a.id&&sheet(Math.floor(a.id/10)).naturalWidth){
      const m=mask.getContext('2d');m.globalCompositeOperation='source-over';m.clearRect(0,0,128,96);
      draw(m,a,64,48,1.37,0);
      m.globalCompositeOperation='source-in';m.fillStyle=bodyColor;m.fillRect(0,0,128,96);
      m.globalCompositeOperation='source-over';
      const rim=outline.getContext('2d');rim.clearRect(0,0,128,96);
      rim.drawImage(mask,0,0);rim.globalCompositeOperation='source-in';
      rim.fillStyle='#bcebe5';rim.fillRect(0,0,128,96);rim.globalCompositeOperation='source-over';
      maskId=a.id
    }
    if(nearSurface){ripple(c,0,1,35*size,.63);ripple(c,0,1,44*size,.36)}
    c.scale(size,size*(.89+.105*Math.sin(t*7)));
    if(maskId===a.id){
      // A narrow reflected rim keeps the actual animal-shaped shadow
      // visible in dark, rainy river scenes, not a separate fish icon.
      c.globalAlpha=nearSurface?.44:.30;
      c.drawImage(outline,-48,-36,96,72);
      c.globalAlpha=nearSurface?.97:.83;
      c.drawImage(mask,-46,-34,92,68)
    }else {c.globalAlpha=.83;oval(c,0,0,19,10,bodyColor,'#bcebe583')}
    c.globalAlpha=1;
    c.restore()
  }
  function rod(c,w,h,k,bend,t,fx,fy,taut=false){
    const x=w-33*k,y=h+37*k,tx=w*.7-14*k*bend,ty=h*.22+36*k*bend+Math.sin(t*1.8)*3*k;
    const cx=w*.95,cy=h*(.28-.22*bend);
    const point=u=>[(1-u)**2*x+2*(1-u)*u*cx+u*u*tx,(1-u)**2*y+2*(1-u)*u*cy+u*u*ty];
    function seg(u,v,color,width,off=0){
      const a=point(u),b=point(v);
      line(c,a[0]+off*k,a[1],b[0]+off*k,b[1],color,k*width)
    }
    const slop=taut||bend>.66?0:Math.min(32,h*.04);
    c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo((tx+fx)*.5-slop*.56,(ty+fy)*.5+slop,fx,fy);
    c.strokeStyle='#28556899';c.lineWidth=3.2*k;c.stroke();c.strokeStyle='#fffef4';c.lineWidth=1.65*k;c.stroke();
    // tapered bamboo, thread binding and line guides
    for(const [tone,width,off] of [['#65402b',5,0],['#cf823c',2,0],['#ffda80',-1,-.8]]){
      for(let j=0;j<30;j++){
        const u=j/30;seg(u,u+1/30,tone,width+2.3+7.8*(1-u),off)
      }
    }
    for(const u of [.28,.51,.72,.91,.985]){
      const [a,b]=point(u);
      oval(c,a-5*k,b,4*k,4*k,'#faf4c0','#61452d');
      seg(u-.009,u+.009,'#643f2a',12-5*u);seg(u-.006,u+.006,'#348a80',9-5*u);
      seg(u-.012,u-.009,'#ffdf8d',9-5*u)
    }
    // Cork grip and enamel reel.
    const hold=clip01((h>340?120:69)*k/(h*1.27));
    seg(0,hold,'#643c2b',24);seg(0,hold,'#d98c49',19);seg(0,hold,'#fbb96f',7,-3);
    seg(hold-.009,hold,'#654131',24);seg(hold-.006,hold,'#f7cd71',20);
    const [rx,ry]=point(hold*.76);
    c.save();c.translate(rx-15*k,ry);c.scale(k,k);
    oval(c,2,3,21,21,'#204e57','#51392c');
    oval(c,0,0,20,20,colors(c.createLinearGradient(-5,-12,12,18),'#fff1b2','#ce8931'),'#6b452f');
    oval(c,0,0,15,15,colors(c.createLinearGradient(-6,-14,3,14),'#61c9b7','#25716e'),'#613a2a');
    c.rotate(t*(bend>.4?5:0));
    for(let j=0;j<6;j++)oval(c,10*Math.cos(j*tau/6),10*Math.sin(j*tau/6),2,2,'#1b5757');
    oval(c,0,0,5,5,'#ffeb95','#603d2c');
    line(c,0,0,-16,12,'#573b2c',7);line(c,0,0,-16,12,'#fcdd93',3.4);
    oval(c,-17,13,6,6,'#bd653b','#643e2b');oval(c,-19,11,2,2,'#ffe3af');c.restore();
  }
  function float(c,x,y,k,t,dip){
    c.save();c.translate(x,y);c.scale(k,k);c.rotate(.11*Math.sin(t*3));
    oval(c,2,3,17,5,'#02587070');c.save();c.beginPath();c.rect(-20,-55,40,58);c.clip();
    c.translate(0,dip);
    line(c,0,-18,0,-33,'#59372d',5);line(c,0,-18,0,-33,'#f1d55c',2);
    oval(c,0,-33,4,4,'#ff713e','#743c32');
    oval(c,0,-9,12,15,colors(c.createLinearGradient(-13,-8,10,-1),'#fffefa','#fff9db','#eeae64'),'#73473b');
    path(c,'M-12 -10C-10 -31 10 -31 12 -10Q1 -4 -12 -10Z',colors(c.createLinearGradient(-10,-23,8,-7),'#ffb65e','#ff624b','#cc3241'),'#8c4639',1.6);
    oval(c,-4,-18,4,2.5,'#ffffe8','',-.64);c.restore();
    path(c,'M-18 -1Q-3 4 16 -1',null,'#f7ffff',2.7);c.restore()
  }
  function spray(c,x,y,k,u){
    if(u>=1||u<0)return;
    c.save();c.translate(x,y);c.scale(k,k);c.globalAlpha=clip01(1.6-1.6*u);
    for(let j=-4;j<5;j++){
      const h=38+21*Math.sin(3*j+.5),dx=j*17*u,dy=-4*h*u*(1-u);
      oval(c,dx,dy,2.2,4.8,'#89deee','#fffef0',j*.2)
    }
    c.restore()
  }
  function catchArt(c,w,h,a,x,y,k,t,age){
    const f=ease(age/.49),X=x+(w*.5-x)*f,Y=y+(h*.5-y)*f-45*k*Math.sin(f*Math.PI);
    spray(c,x,y,1.6*k,age/.69);
    c.fillStyle='rgba(6,48,61,'+(.33*f)+')';c.fillRect(0,0,w,h);
    c.save();c.translate(X,Y);c.rotate((f-1)*.38);
    const r=Math.min(w*.39,h*.36,177)*(.33+.67*f);
    beam(c,0,0,r*1.15,'#ffec87fc');
    for(let j=0;j<16;j++){
      c.save();c.rotate(j*tau/16+t*.2);
      path(c,'M0 0L'+(-.08*r)+' '+(-r)+'L'+(.08*r)+' '+(-r)+'Z','#fff0ae36',null);c.restore()
    }
    for(let j=0;j<11;j++)shine(c,r*Math.cos(j*tau/11)*.96,r*Math.sin(j*tau/11)*.8,8+5*Math.sin(j+age*8));
    const hero=models?.paint(c,a.id,0,0,r*1.45,{time:t,speed:.59,stress:.19,win:1,yaw:-.92+.16*Math.sin(t*2)});
    if(!hero)draw(c,a,0,0,r/53*(1+.09*Math.sin(f*Math.PI)),t);
    c.restore()
  }
  function render(c,w,h,q,t){
    pool(c,w,h,t);
    const p=q.phase,age=q.age,k=Math.min(w/345,h/295,1.33),bite=p==='bite',tug=p==='tug';
    const x=q.x*w+(p==='miss'?age*w:0),y=q.y*h;
    if(p==='win'){catchArt(c,w,h,q.a,x,y,k,t,age);return}
    const cast=bite||tug||p==='wait',f=bite||tug?1:cast?ease(age/.36):0;
    const markX=(bite||tug)?q.lineX:q.fx,markY=(bite||tug)?q.lineY:q.fy;
    const X=w*.63+(cast?markX*w-w*.63:0)*f,Y=h*.83+(cast?markY*h-h*.83:0)*f;
    const nib=!bite&&!tug&&cast?q.nibbles.reduce((sum,at)=>sum+Math.max(0,1-Math.abs(age-at)/.16),0):0;
    const shake=tug?q.shake:0;
    const dip=bite?33+4*Math.cos(age*16):tug?7+23*shake+3*Math.sin(t*17):nib*9;
    const bob=Y+((bite||tug)?.28:1)*Math.sin(t*4.2)*2*k-65*k*Math.sin(Math.PI*f);
    const bend=bite?.89+.14*Math.cos(age*14):tug?.25+.55*q.tension+.12*Math.sin(t*11)*shake:cast?-.31*Math.sin(Math.PI*f)+nib*.09:0;
    const lively=bite||tug;
    const fs=k*(q.a.id===0?118:96);
    const tailX=x-q.ux*fs*.204,tailY=y-q.uy*fs*.14;
    const model=models?.paint(c,q.a.id,x,lively?bob+Math.min(4,-29+dip)*k:y,fs,{pin:'mouth',time:t,speed:tug?.65+shake*.35:bite?.72:cast?.42:.49,
      stress:shake,alpha:lively?.99:.85,
      wet:lively?(tug&&shake>.52?'brightness(.94) saturate(.92)':'brightness(.80) saturate(.85)'):'brightness(.57) saturate(.82)',
      yaw:q.fishView??q.dir*.87,roll:-q.uy*.49+(tug?.12*Math.sin(t*15)*shake:0)});
    if(!model)silhouette(c,q.a,x-q.ux*18*k,y-q.uy*11*k,q.dir,k,t,bite||nib>.07);
    else if(!lively){c.save();c.globalAlpha=.58;ripple(c,tailX,tailY+4*k,fs*.24,.45);c.restore()}
    // The mouth, floating tackle and end of the fishing line all follow X/Y
    // once the hook is set. The line is visibly slack only when released.
    rod(c,w,h,k,bend,t,X,bob+Math.min(2,-33+dip)*k,lively&&q.pipeTaut);
    if(!bite&&!tug&&cast)spray(c,X,Y,k,(age-.3)/.54);
    if(!cast||f>.97)for(let n=0;n<2;n++){
      const a=((bite?age*2.2:t*.74)+n*.5)%1;
      ripple(c,X,Y,k*(13+a*(bite?65:36)),1-a)
    }
    if(nib>.08)ripple(c,X,Y,18+19*(1-nib),.9*nib);
    if(tug&&shake>.53){
      spray(c,X,Y,k*(.66+shake*.6),(q.fightAge*1.32)%1);
      ripple(c,X,Y,(21+18*shake)*k,.82);
    }
    float(c,X,bob,k,t,dip);
    if(bite){
      spray(c,X,Y,k,age/.58);
      // The ring, submerged float, footer and touch all use this same window.
      const bx=Math.min(w-28,Math.max(28,X)),by=Y<72?Y+52:Y-52;
      c.save();c.translate(bx,by);c.scale(k,k);
      oval(c,0,0,23,23,'#74452c','#fff9d8');
      c.beginPath();c.arc(0,0,19,-Math.PI/2,-Math.PI/2+tau*clip01(1-age/q.window));
      c.strokeStyle='#ffdb60';c.lineWidth=4;c.stroke();
      oval(c,0,0,15,15,'#df5436');
      line(c,0,-8,0,1,'#fffdea',4.6);oval(c,0,8,2.5,2.5,'#fff');
      c.restore()
    }
  }
  return {pool,render}
}
const BITE_WINDOW=3.2;
const clip=(v,a=0,b=1)=>Math.max(a,Math.min(v,b));
const smooth=t=>t*t*(3-2*t);
const lerp=(a,b,k)=>a+(b-a)*k;

// Each habitat offers a different object to interact with. Only the existing
// catch result updates records; looking around never writes to the save.
const bugPlaces={
  2:{x:.45,y:.67,first:'草を 分ける',clue:'ゆれる草を 横になぞって 分ける',tip:'ゆれる草を さがす',wait:'草が ゆれてるよ…',after:'草から 出た！',time:1.10},
  3:{x:.30,y:.55,first:'木を たたく',clue:'木のみきを ２回 トントン',tip:'２回 トントン',wait:'葉っぱが さわさわ…',after:'木から 出た！',time:.83},
  4:{x:.39,y:.39,first:'あかりを つける',clue:'がいとうを タップ',tip:'あかりに あつまる',wait:'あかりを 見て…',after:'あかりに 来た！',time:1.45},
  5:{x:.48,y:.64,first:'はっぱを めくる',clue:'大きな 葉を 上に めくろう',tip:'はっぱの 裏を のぞく',wait:'はっぱの うらに…',after:'かくれてた！',time:.70},
  6:{x:.52,y:.59,first:'じっと のぞく',clue:'切り株の 穴を 長押しで のぞく',tip:'すきまを のぞく',wait:'中で なにか うごいた…',after:'すきまから 出た！',time:1.23}
};
// The same ellipse grounds the plant and defines the generous touch area.
function grassLayout(w,h){
  const wide=Math.min(w*.79,h*1.45);
  return {x:w*.45,y:h*.67,wide,tall:wide*.386};
}
function grassTouch(x,y,w,h){
  if(!(w>0&&h>0))return false;
  const a=grassLayout(w,h);
  const rx=a.wide*.54,ry=Math.max(a.tall*.64,42);
  return ((x*w-a.x)/rx)**2+((y*h-a.y+a.tall*.08)/ry)**2<=1;
}
const grassSprites={};
function paintedGrass(env){
  const k=env.night?'night':env.rain?'rain':env.h>=16?'dusk':env.season===3?'winter':'day';
  if(!grassSprites[k]){
    const image=new Image();
    image.src='creatures/meadow-grass-painted.png';
    const state={image,tone:k,loaded:false};
    // naturalWidth is available before decoding finishes; don't cache a blank canvas.
    image.decode().then(()=>{state.loaded=true;},()=>{image.onload=()=>{state.loaded=true;}});
    grassSprites[k]=state;
  }
  return grassSprites[k];
}
function woodlandScene(site,env){
  const g=bugPlaces[site],im=backdrop(false),base=document.createElement('canvas');
  const grass=site===2?paintedGrass(env):null;
  const shaded=document.createElement('canvas');
  let grassReady=false,backgroundReady=false;
  im.decode().then(()=>{backgroundReady=true;},()=>{if(im.complete&&im.naturalWidth)backgroundReady=true;});
  let key='';
  const colors=(gradient,...v)=>{v.forEach((s,i)=>gradient.addColorStop(i/(v.length-1),s));return gradient};
  function glow(c,x,y,r,color,edge='#ffed9200'){
    if(!(r>0))return;
    oval(c,x,y,r,r,colors(c.createRadialGradient(x,y,0,x,y,r),color,edge))
  }
  function leaf(c,x,y,k,theta,tone,back=false,flip=1){
    c.save();c.translate(x,y);c.rotate(theta);c.scale(k,k*flip);
    const outline='M-50 25C-62 2 -46 -42 -18 -44Q9 -54 54 -37Q48 -14 35 7Q3 53 -50 25Z';
    path(c,outline,colors(c.createLinearGradient(-27,-39,24,30),...(back?['#e2da8f','#98b86a','#5e8b4a']:tone)),'#31594e',1.8);
    path(c,'M-57 38Q-19 3 43 -28',null,'#d7e7afcf',2);
    for(let i=0;i<5;i++){
      const x=-39+i*16,y=22-i*10;
      c.beginPath();c.moveTo(x-3,y);c.quadraticCurveTo(x-19,y-18,x-15,y-27);
      c.moveTo(x+3,y-2);c.quadraticCurveTo(x+8,y+13,x+18,y+11);
      c.strokeStyle='#e7edab76';c.lineWidth=1;c.stroke()
    }
    if(env.after||env.rain){oval(c,6,-15,5,3.2,'#daffffc3','#f7fffa',-.24);oval(c,28,-22,3,2,'#ecffffc7')}
    c.restore()
  }
  function shrubs(c,w,h,t,k,shake=0){
    const X=g.x*w,Y=g.y*h;
    if(grass?.loaded&&grass.image.naturalWidth){
      if(!grassReady){
        const source=grass.image;
        shaded.width=768;shaded.height=Math.round(768*source.naturalHeight/source.naturalWidth);
        const b=shaded.getContext('2d');
        b.drawImage(source,0,0,shaded.width,shaded.height);
        // Tint only the blades, never their transparent edge. Match the scene light.
        const cast={night:'#1633549e',rain:'#244c5b60',dusk:'#74577444',winter:'#b2c4cf32',day:''}[grass.tone];
        if(cast){b.globalCompositeOperation='source-atop';b.fillStyle=cast;b.fillRect(0,0,shaded.width,shaded.height);}
        b.globalCompositeOperation='source-over';grassReady=true;
      }
      const {x,y,wide,tall}=grassLayout(w,h),foot=y+tall*.40,rot=.017*Math.sin(t*2.9)+shake*.075*Math.sin(t*16);
      const tint=env.night?'#0b244c86':env.rain?'#213e3d6d':'#47513455';
      c.save();c.translate(x,foot);c.scale(1,.16);
      oval(c,0,0,wide*.55,wide*.55,colors(c.createRadialGradient(0,0,0,0,0,wide*.55),tint,'#33473100'));c.restore();
      c.save();c.translate(x,foot);c.rotate(rot);c.transform(1,0,shake*.075*Math.sin(t*15),1,0,0);
      const squish=1-Math.sin(shake*Math.PI*.5)*.09;
      c.drawImage(shaded,-wide/2,-tall*squish,wide,tall*squish);c.restore();
      return;
    }
    // If the download of the new sprite fails, the original cue remains playable.
    for(let i=-3;i<=3;i++){
      const x=X+i*14*k,y=Y+Math.abs(i)*3*k;
      c.save();c.translate(x,y);c.scale(k,k);c.rotate(i*.14+.17*Math.sin(t*2+i)+shake*Math.sin(t*13)*.30);
      path(c,'M0 23Q-7 3 1 -30Q12 -13 6 25Z',['#668746','#8bb355','#aec673'][(i+3)%3],'#466a43',1.1);
      c.restore()
    }
    for(let i=-2;i<=2;i++)if(i!==0){
      const y=Y+11*k+Math.abs(i)*7*k;
      line(c,X+i*19*k,y,X+i*19*k,y+16*k,'#628357',2*k);
      flower(c,X+i*19*k,y,['#f9cfd4','#ffdf85','#faf3e0'][(i+2)%3],.39*k)
    }
  }
  function lamp(c,x,y,k,t,lit){
    c.save();c.translate(x,y);c.scale(k,k);
    const post=colors(c.createLinearGradient(-13,0,13,0),'#3e3430','#846c55','#41302d');
    path(c,'M-10 29H10L13 315H-12Z',post,'#423530',2);
    if(lit){
      c.save();c.globalAlpha=.83+.11*Math.sin(t*2.1);glow(c,0,-5,105,'#ffd075ad');c.restore()
    }
    const metal=colors(c.createLinearGradient(-35,-39,23,26),'#8c6751','#554139','#393031');
    path(c,'M-32 -32H32L36 28H-35Z',metal,'#39312c',2.4);
    const glass=colors(c.createLinearGradient(0,-25,0,22),...(lit?['#ffffdc','#ffd681','#ee914c']:['#92ad97','#c3cb9c','#7d9d9d']));
    path(c,'M-24 -26H24L27 20H-27Z',glass,'#704a31',1);
    for(const j of [-1,1])line(c,j*7,-26,j*15,20,'#715138',3);
    path(c,'M-43 -29Q-19 -39 -7 -53Q0 -62 7 -53Q19 -39 43 -29L33 -24H-33Z',metal,'#493632',2);
    path(c,'M-37 27H37L25 38H-25Z',metal,'#493632',2);
    oval(c,0,-58,6,6,'#b98a4b','#5e4331');c.restore()
  }
  function prop(c,w,h,t,k,reveal,learning){
    const x=g.x*w,y=g.y*h;
    if(site===2){shrubs(c,w,h,t,k,reveal);return}
    if(site===4){
      const on=learning>0;
      if(on){
        const ray=c.createRadialGradient(x,y,0,x,y,Math.min(w,h)*.65);
        ray.addColorStop(0,'#ffe8b763');ray.addColorStop(1,'#ffdf8700');
        c.fillStyle=ray;c.fillRect(0,0,w,h)
      }
      lamp(c,x,y,k,t,on);return
    }
    if(site===5){
      leaf(c,x-56*k,y+25*k,.82*k,.62,['#9dba69','#729d53','#477950']);
      leaf(c,x+57*k,y+34*k,.88*k,-.37,['#b3cd76','#7cab61','#497450']);
      leaf(c,x,y,1.42*k,-.20+reveal*.35+Math.sin(t*1.7)*.024,['#afd074','#77ad55','#4c824a'],reveal>.50,1-reveal*.40);
      return
    }
    if(site===3){
      c.save();c.translate(x,y);c.scale(k,k);
      path(c,'M-48 182Q-65 115 -55 51C-51 -8 -55 -59 -76 -210H49Q22 -88 48 -32Q52 -14 78 -16L88 -3Q68 23 44 9Q21 85 68 162L102 187Q72 189 39 177Q6 191 -50 182L-84 195Z',
        colors(c.createLinearGradient(-65,-40,58,34),'#46362c','#825b45','#b38959','#634c3a'),'#493a30',2.7);
      for(let j=0;j<12;j++){
        const a=-41+7.6*j;
        c.beginPath();c.moveTo(a-10,-210);c.bezierCurveTo(a+19,-76,a-13,-45,a,35);c.quadraticCurveTo(a-7,102,a+5,171);
        c.strokeStyle=j%2?'#b89969a6':'#47392b8c';c.lineWidth=j%3+1;c.stroke()
      }
      for(let j=0;j<18;j++){const a=(j*29%79)-43,b=8+(j*51%149);
        oval(c,a,b,3+j%7,2+j%4,j%3?'#779454':'#adad68','',-.6)
      }
      oval(c,3,3,11,22,'#332e26','#897453',-.21);
      for(let j=0;j<4;j++)leaf(c,48+j*9,-12-j*9, .28,.21+j*.32+reveal*.19*Math.sin(t*13+j),['#a5b26b','#799355','#4b7848']);
      c.restore();return
    }
    c.save();c.translate(x,y);c.scale(k,k);
    oval(c,0,58,96,24,'#163a3245');
    path(c,'M-78 -17Q-84 28 -101 62Q-78 69 -58 53Q-34 72 6 64Q30 72 72 58L98 63Q75 43 73 -15Z',
      colors(c.createLinearGradient(-60,0,68,47),'#6a4a3b','#a67f54','#624a36'),'#483b30',2.2);
    const r=26;
    oval(c,-2,-18,77,r,colors(c.createLinearGradient(0,-44,5,7),'#ffe3a9','#b78a50'),'#594636');
    for(let j=1;j<=6;j++)oval(c,4,-20,10*j,3.4*j,'transparent',j%2?'#98694088':'#f9e3adaf');
    for(let j=0;j<9;j++){
      const a=-67+j*15;
      path(c,`M${a} ${5+Math.abs(4-j)*-2}Q${a-4} 26 ${a+4} ${53-Math.abs(j-4)*3}`,null,'#5841329e',1+j%3)
    }
    oval(c,12,22,24,15,'#372f2a','#947250',-.13);
    for(let j=0;j<16;j++){
      const d=(j*37%142)-72,f=46+j*13%14;oval(c,d,f,4+j%8,2+j%6,j%3===0?'#759456':'#648150','',-.22)
    }
    c.restore()
  }
  function paint(c,w,h,t,reveal=0,learning=0){
    const scale=Math.min(w/345,h/290,1.45),dpr=Math.min(1.5,c.canvas.width/w),id=[w,h,dpr,backgroundReady&&im.naturalWidth].join(':');
    if(key!==id){
      key=id;base.width=Math.ceil(w*dpr);base.height=Math.ceil(h*dpr);
      const b=base.getContext('2d');b.scale(dpr,dpr);
      scenery(b,w,h,false,env,0);
      if(backgroundReady&&im.naturalWidth){
        const h0=im.height*(site===6?.84:1),w0=Math.min(im.width,w*h0/h*1.11);
        const anchor=[0,0,.49,.19,.66,.58,.80][site],y0=(im.height-h0)/2;
        b.drawImage(im,(im.width-w0)*anchor,y0,w0,h0,0,0,w,h)
      }
      const [top,bottom]=env.night?['#101f54d6','#10294a80']:env.rain?['#4356669a','#153a4380']:env.h>=16?['#91637c80','#4d485c63']:env.season===3?['#b3c7df75','#62859e45']:env.season===2?['#b2784865','#88623741']:['#f2e28929','#38543b15'];
      b.fillStyle=colors(b.createLinearGradient(0,0,0,h),top,bottom);b.fillRect(0,0,w,h);
      if(env.season===3){
        for(let j=0;j<14;j++){const x=(j*117%907)/907*w,y=h*(.55+(j*91%328)*.0013);
          oval(b,x,y,6+j%11,1+j%3,'#f1f8ff40','',-.16)
        }
      }
    }
    c.drawImage(base,0,0,w,h);
    if(env.h>=16&&!env.night&&!env.rain){
      c.save();c.globalAlpha=.67;glow(c,w*.78,h*.11,w*.78,'#ffcca285');c.restore()
    }
    if(env.night||env.rain||env.after)for(let j=0;j<17;j++){
      const x=w*((j*.37122+(env.rain?t*.003:Math.sin(t*.3+j)*.022))%1),y=h*((j*.6124+t*(env.rain?.48:.017))%1);
      if(env.rain)line(c,x,y,x-4,y+11,'#e9f5ff7d',1.3);
      else oval(c,x,y,j%3===0?2.1:1.4,1.4,env.after?'#e7ffffba':'#ffe591ac')
    }
    prop(c,w,h,t,scale,reveal,learning);
    if(grassReady&&backgroundReady)c.canvas.dataset.grassPainted='1';
  }
  function ring(c,x,y,k,t,active){
    const f=(t*.7)%1,r=k*(30+f*12);
    c.save();c.globalAlpha=(1-f*.6)*(active?.8:.6);
    oval(c,x,y,r,r,'#fff3af27','#fff5c8');
    shine(c,x-r*.65,y-r*.64,6*k);c.restore()
  }
  function net(c,x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);c.rotate(-.28);
    line(c,33,30,99,125,'#624535',13);line(c,33,30,99,125,'#ffc176',7);
    oval(c,0,0,44,36,'#effff326','#725131');
    c.save();c.beginPath();c.ellipse(0,0,43,35,0,0,tau);c.clip();
    for(let j=-5;j<=5;j++){
      line(c,-55,j*10-20,55,j*10+31,'#fffcdf66',.9);
      line(c,-55,j*10+28,55,j*10-24,'#fffcdf66',.9)
    }
    c.restore();oval(c,0,0,42,34,'transparent','#fff2ca');c.restore()
  }
  return {paint,ring,net}
}

function create({T,renderer,state,save,won,leave,lite,inRoom,editRoom,placedAnywhere,levelUp}){
  const data=()=>state().nature||(state().nature={records:{},fish:[],bugs:[]});
  const root=document.createElement('div');root.id='nature';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','いきもの てちょう');document.body.append(root);
  const find=q=>root.querySelector(q);
  let clock=0,lastPaint=-10,scene=null,activeTab=0,env,paint=null;
  const models=window.WildModels?.build(T)??null,fishing=window.ShoreFishing;
  function button(label,act,cls=''){
    const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=()=>{Sound.unlock();Sound.pop();act()};return b
  }
  function close(){
    if(scene?.phase==='win')catchOne();
    focus=null;root.classList.remove('watching');root.hidden=true;root.replaceChildren();scene=paint=null;leave()
  }
  function page(title,sub,type){
    focus=null;root.classList.remove('watching');root.hidden=false;scene=null;paint=null;lastPaint=-10;
    root.innerHTML='<section class="'+type+'"><header><div><strong>'+title+'</strong><small>'+sub+'</small></div></header><main></main><footer></footer></section>';
    find('header').append(button('とじる',close));return find('main')
  }
  const footer=(...buttons)=>find('footer').append(...buttons);
  function art(a,locked=false,illustration=false,small=false){
    const el=document.createElement('canvas'),n=small?1:3;el.width=200*n;el.height=140*n;
    const c=el.getContext('2d');c.scale(n,n);
    function render(){
      c.globalCompositeOperation='source-over';c.clearRect(0,0,200,140);
      draw(c,a,100,70,2.31,0,-1,illustration);
      if(locked){c.globalCompositeOperation='source-in';c.fillStyle='#9fae98';c.fillRect(0,0,200,140)}
    }
    const img=sheet(Math.floor(a.id/10)+(illustration?4:0));
    if(img.naturalWidth)render();else img.addEventListener('load',render,{once:true});
    return el
  }
  const aqua=Aquarium({T,renderer,sheet,backdrop,bounds,lite});
  let previous=null,focus=null;
  const label=d=>(d.fish?'すいそう ':'しいくケース ')+d.no;
  function cases(){
    const n=data();
    if(n!==previous){
      aqua.clear();previous=n;
      // 旧セーブで未処理の設置予約は解除。既存の配置・ケース・生き物は保持する。
      for(const d of n.cases||[])delete d.pending;
    }
    if(!n.cases){
      n.cases=[];
      for(const fish of [true,false]){
        const ids=n[fish?'fish':'bugs'];
        if(ids?.length)n.cases.push({key:fish?'aqua1':'terra1',fish,no:1,ids:ids.slice()})
      }
    }
    return n.cases
  }
  const lookup=k=>cases().find(d=>d.key===k);
  const matching=fish=>cases().filter(d=>d.fish===fish);
  const placed=d=>placedAnywhere?placedAnywhere(d.key):!!state().furn?.[d.key];
  const owner=id=>cases().find(d=>d.ids.includes(id));
  const atHome=a=>!!owner(a.id);
  function add(fish){
    const no=matching(fish).length+1;
    const d={key:(fish?'aqua':'terra')+no,fish,ids:[],no};
    cases().push(d);return d
  }
  function autoCatch(a){
    const group=matching(a.fish);
    let d=group.find(d=>!placed(d)&&d.ids.length<3); // すでに飾ったケースの中身も勝手に変えない
    if(!group.length)d=add(a.fish); // 入れ物は作るが、おへやには出さない
    if(d){d.ids.push(a.id);if(placed(d))aqua.build(d).set(d.ids)}
  }
  function transfer(id,d){
    const old=owner(id);
    if(d&&old!==d&&d.ids.length>=3)return;
    if(old){old.ids.splice(old.ids.indexOf(id),1);aqua.build(old).set(old.ids)}
    if(d&&d!==old){d.ids.push(id);aqua.build(d).set(d.ids)}
    save()
  }
  function manager(fish,pick=null){
    const main=page(fish?'すいそう':'しいくケース',pick?pick.name+' を どこに いれる？':'ひとつに 3びきまで ・ おへやで ならべよう','keeper');
    function row(d){
      const card=document.createElement('div');card.className='tankCard';main.append(card);
      const title=document.createElement('strong');title.textContent=label(d)+'　'+(placed(d)?'おへや':'しまっている');card.append(title);
      const thumbs=document.createElement('div');thumbs.className='residents';card.append(thumbs);
      for(const id of d.ids)thumbs.append(art(list[id],false,false,true));
      if(!d.ids.length)thumbs.textContent='まだ からっぽ';
      if(pick){
        const here=d.ids.includes(pick.id);
        const b=button(here?'ここから はずす':d.ids.length===3?'いっぱい':atHome(pick)?'ここに うつす':'ここに いれる',()=>{transfer(pick.id,d);manager(fish)},'yes');
        b.disabled=!here&&d.ids.length===3;card.append(b)
      }else{
        card.append(button('みる',()=>observe(d),'yes'),button('いれかえ',()=>stock(d)));
        if(inRoom())card.append(button(placed(d)?'うごかす':'へやに おく',()=>{
          close();editRoom(d.key)
        }))
      }
    }
    matching(fish).forEach(row);
    if(!main.children.length)main.textContent='「＋ ふやす」で あたらしい おうちを つくろう！';
    footer(button('＋ ふやす',()=>{
      const d=add(fish);if(pick)transfer(pick.id,d);save();
      if(pick){manager(fish);find('main').lastChild.scrollIntoView({block:'nearest'})}else stock(d)
    },'yes'),button(fish?'しいくケース':'すいそう',()=>manager(!fish)),button('ずかん',()=>book(fish?0:1)))
  }
  function stock(d){
    const main=page(label(d)+'　'+d.ids.length+' / 3',d.ids.length===3?'はずす こを えらんでね':'タップで いれる・はずす','journal');
    for(const a of list.filter(a=>a.fish===d.fish&&data().records[a.id])){
      const prev=owner(a.id),here=prev===d;
      const b=button((here?'✓ ':'')+a.name,()=>{transfer(a.id,d);stock(d)},'tile'+(here?' active':''));
      b.disabled=!here&&d.ids.length>=3;
      b.prepend(art(a,false,false,true));
      if(prev&&!here){const note=document.createElement('small');note.textContent=label(prev)+'から うつす';b.append(note)}
      main.append(b)
    }
    if(!main.children.length)main.textContent='おでかけで なかまを みつけよう！';
    footer(button('みる',()=>observe(d),'yes'),button('いちらん',()=>manager(d.fish)));
    if(inRoom())footer(button(placed(d)?'うごかす':'へやに おく',()=>{
      close();editRoom(d.key)
    }))
  }
  function book(tab=activeTab){
    activeTab=tab;const records=data().records;
    const main=page('いきものずかん　'+Object.keys(records).length+' / 40',climate().title+'　シルエットを おすと ヒント','journal');
    const nav=document.createElement('nav');main.before(nav);
    ['みずべ','ちいさなこ','おきにいり'].forEach((name,i)=>nav.append(button(name,()=>book(i),i===tab?'yes':'')));
    for(const a of list){
      const rec=records[a.id];if(tab===2?!rec?.fav:(a.fish?0:1)!==tab)continue;
      const b=button(rec?a.name:'？？？',()=>detail(a),'tile');b.prepend(art(a,!rec,true,true));
      if(rec?.fav||atHome(a)){const tag=document.createElement('b');tag.textContent=(rec.fav?'♥':'')+(atHome(a)?'⌂':'');b.append(tag)}
      main.append(b)
    }
    if(!main.children.length)main.textContent='すきな こに ♥ を つけよう';
    footer(button('すいそう',()=>manager(true),'yes'),button('しいくケース',()=>manager(false),'yes'))
  }
  function detail(a,result=''){
    const rec=data().records[a.id],hint=a.hint||'いつでも';
    const main=page(result||'かんさつノート',hint,result&&a.fish?'detail landed':'detail');
    const info=document.createElement('article');let picture=art(a,!rec,!result);main.append(picture,info);
    if(rec){
      let illustrated=!result;main.dataset.view=illustrated?'book':'life';
      const change=()=>{illustrated=!illustrated;main.dataset.view=illustrated?"book":"life";const next=art(a,false,illustrated);picture.replaceWith(next);picture=next;bind()};
      function bind(){picture.tabIndex=0;picture.setAttribute('role','button');picture.setAttribute('aria-label','えを きりかえる');picture.onclick=change;picture.onkeydown=e=>{if(e.key==='Enter')change()}}
      bind();
    }
    info.innerHTML='<strong>'+(rec?a.name:'？？？')+'</strong><small>'+(rec?rec.place:[...a.spots].map(v=>sites[v]).join('・'))+'　'+'★'.repeat(a.rank)+'</small>';
    if(rec){
      info.innerHTML+='<small>えを おすと すがたが かわるよ</small><p>'+a.fact+'</p><div>はじめて　'+rec.date+'<br>みつけた かず　'+rec.n+' ひき<br>さいだい　'+rec.max+' cm</div>';
      const fav=button(rec.fav?'♥ すき':'♡ すき',()=>{rec.fav=!rec.fav;save();detail(a,result)},'fav');info.append(fav,button('おおきく',()=>magnify(a,result,illustratedMode()),'zoom'));
      function illustratedMode(){return main.dataset.view==='book'}
      const d=owner(a.id),status=document.createElement('small');
      status.textContent=d?label(d)+' に いるよ':'ずかんに きろくしたよ';info.append(status);
      footer(button(d?'おひっこし':a.fish?'すいそうへ':'ケースへ',()=>manager(a.fish,a),'yes'));
    }else info.innerHTML+='<p>'+(available(a,climate())?'いま あえるかも！':'きせつや てんきを みてみよう')+'</p>';
    if(result)footer(button('もういちど',()=>play(a.fish,lastSite)));
    footer(button('ずかん',()=>book(a.fish?0:1)))
  }
  function magnify(a,result,illustration){
    const main=page(a.name,'★'.repeat(a.rank)+'　'+data().records[a.id].place,'activity');
    screen(main,(c,w,h)=>{
      if(!illustration)scenery(c,w,h,a.fish,climate(),clock,true);
      else {const bg=c.createRadialGradient(w/2,h/2,10,w/2,h/2,Math.max(w,h)*.66);
        bg.addColorStop(0,'#fffefa');bg.addColorStop(1,'#ffeac0');c.fillStyle=bg;c.fillRect(0,0,w,h)}
      if(!illustration)oval(c,w*.5,h*.84,w*.19,h*.031,'#1a493e30');
      draw(c,a,w*.5,h*.5+(illustration?0:Math.sin(clock*2)*h*.028),Math.min(w/96,h/73,6.3),illustration?0:clock,-1,illustration)
    });
    footer(button(illustration?'うごく すがた':'えほんの え',()=>magnify(a,result,!illustration),'yes'),button('もどる',()=>detail(a,result)))
  }
  function screen(main,fn){
    const cv=document.createElement('canvas');main.append(cv);
    const c=cv.getContext('2d');paint=()=>{
      const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
      const scale=lite()?1:Math.min(1.5,devicePixelRatio||1);
      if(cv.width!==Math.round(w*scale)||cv.height!==Math.round(h*scale)){cv.width=Math.round(w*scale);cv.height=Math.round(h*scale)}
      c.setTransform(scale,0,0,scale,0,0);fn(c,w,h)
    };paint();return cv
  }
  function catchOne(){
    const a=scene.a;
    if(scene.practice){
      const site=scene.site,main=page(a.name,'3Dのおためし ・ ずかんには のこらない','activity');
      screen(main,(c,w,h)=>{
        scenery(c,w,h,a.fish,climate(),clock,true);
        const size=Math.min(w*.81,h*.73,260),x=w*.5,y=h*.48+(a.fish?0:size*.21);
        if(!models?.paint(c,a.id,x,y,size,{time:clock,win:1,speed:.55,yaw:-.72+.56*Math.sin(clock*.72)}))
          draw(c,a,x,h*.5,size/87,clock);
      });
      footer(button('もういちど',()=>play(a.fish,site,a.id),'yes'),button('ばしょ',()=>play(a.fish)));
      return
    }
    const records=data().records,first=!records[a.id],date=new Date();
    const cm=Math.max(.1,Math.round(a.size*(.74+Math.random()*.58)*10)/10);
    const rec=records[a.id]||(records[a.id]={n:0,max:0,date:[date.getFullYear(),date.getMonth()+1,date.getDate()].join('/'),fav:false,place:sites[scene.site]});
    rec.n++;rec.max=Math.max(rec.max,cm);
    const xp=first?window.AdventureLevel?.award(state(),'catch',String(a.id)):null;
    if(first){autoCatch(a);levelUp?.(xp);}
    save();won(a);Sound.happy();
    detail(a,(first?'はじめて！':a.fish?'つれた！':'つかまえた！')+'　'+cm+' cm'+(xp?.delta?'　XP ＋'+xp.delta:''))
  }
  let lastSite;
  function play(fish,site,practiceId=null){
    env=climate();
    if(site==null||!(fish?[0,1]:[2,3,4,5,6]).includes(site)){
      const main=page(fish?'どこで つる？':'どこで さがす？',env.title,fish?'places shores':'places glades');
      for(const j of fish?[0,1]:[2,3,4,5,6]){
        const b=button(sites[j],()=>play(fish,j),'spot');
        b.setAttribute('aria-label',sites[j]+'。'+(fish?(j===0?'水の ながれを みよう':'すいれんの そばを みよう'):bugPlaces[j].tip));
        const note=document.createElement('small');note.textContent=fish?(j===0?'水の ながれを みよう':'すいれんの そばを みよう'):bugPlaces[j].tip;b.append(note);
        const v=document.createElement('canvas');v.width=fish?608:270;v.height=fish?334:154;
        const c=v.getContext('2d'),shore=fish?fishingScene(j,env):woodlandScene(j,env);
        const render=()=>{
          if(fish){c.setTransform(1.67,0,0,1.67,0,0);shore.pool(c,365,201,1);return}
          shore.paint(c,270,154,1,0,0)
        };
        const bg=backdrop(fish);if(!bg.naturalWidth)bg.addEventListener('load',render,{once:true});render();b.prepend(v);main.append(b)
      }
      footer(button('いきものずかん',()=>book(fish?0:1)));
      const pool=fish?[[0,1]]:[[24,2],[20,2]];
      const demos=pool.filter(([i])=>models?.has(i));
      if(demos.length){
        const rail=document.createElement('aside');rail.className='wildDemos';
        const intro=document.createElement('div');intro.innerHTML='<strong>3Dの あそび見本</strong><small>記録や ごほうびは つかないよ</small>';rail.append(intro);
        for(const [i,j] of demos)rail.append(button(list[i].name,()=>play(fish,j,i),'wildDemo'));
        main.append(rail);
      }
      return
    }
    lastSite=site;
    const practice=practiceId!=null&&models?.has(practiceId)&&list[practiceId]?.fish===fish&&list[practiceId]?.spots.includes(String(site));
    const a=practice?list[practiceId]:select(fish,env,data().records,site);
    const workshop=fish?fishingScene(site,env,models):woodlandScene(site,env),g=fish?null:bugPlaces[site];
    const main=fish?page('さかなつり・'+sites[site],env.title,'activity angling'):page('むしとり',env.title,'activity woodland');
    const section=main.parentElement,steps=document.createElement('div');
    const conditions=find('header small');
    conditions.className='natureConditions';conditions.replaceChildren(...env.title.split(' ・ ').map(v=>{
      const piece=document.createElement('span');piece.textContent=v;return piece
    }));
    section.dataset.habitat=site;section.dataset.light=env.night?'night':env.h>=16?'dusk':'day';
    if(practice)section.dataset.practice='1';
    section.dataset.model=models?.has(a.id)?String(a.id):'';
    steps.className='fishingSteps';steps.setAttribute('aria-hidden','true');
    steps.innerHTML=fish?'<b>なげる</b><b>あわせる</b><b>まく</b>':'<b>さがす</b><b>ちかづく</b><b>つかまえる</b>';main.before(steps);
    if(practice){const p=document.createElement('span');p.className='wildSample';p.textContent='3Dおためし';main.append(p)}
    if(!fish){
      const tag=document.createElement('span');tag.className='habitatTag';tag.textContent=sites[site];main.append(tag)
    }
    const move=button('ばしょ',()=>{if(scene?.phase==='win')catchOne();else play(fish)});find('header button').before(move);
    sheet(Math.floor(a.id/10));
    const q=scene={a,site,practice,phase:'ready',age:0,x:.5,y:.5,ux:1,uy:0,goal:a.size>=40?3:a.size>=24?2:1,dir:1,nibbles:[],window:BITE_WINDOW};
    const frog=a.id===24,modelBug=!fish&&models?.has(a.id);
    const action=button('',()=>use(q.x,q.y,true),'yes'),hint=document.createElement('span');
    hint.setAttribute('role','status');footer(hint,action);
    const flying=[27,30,32,36,38,39].includes(a.id);
    const cues={
      cast(){Sound.noise(.18,.045,2100);Sound.tone(510,.10,'sine',.054,260,.03)},
      nibble(){Sound.tone(570,.06,'sine',.042,740)},
      bite(){Sound.noise(.27,.089,1100);Sound.tone(260,.16,'sine',.073,135)},
      pull(){Sound.noise(.16,.043,720);Sound.tone(420,.15,'triangle',.062,720)},
      rustle(){Sound.noise(.19,.057,2450);Sound.noise(.12,.034,1780,.10)},
      emerge(){Sound.tone(710,.08,'sine',.040,930)},
      net(){Sound.noise(.17,.070,1450);Sound.tone(220,.10,'sine',.046,160,.07)},
      miss(){Sound.tone(300,.16,'sine',.034,170)},
      warning(){Sound.tone(330,.12,'triangle',.05,270)},
    };
    const playCue=k=>{if(!Sound.muted)cues[k]?.()};
    function phase(key,msg,label){
      q.phase=key;q.age=0;section.dataset.cast=key;
      hint.textContent=msg;action.textContent=label;
      action.disabled=['miss','win','wait','lure'].includes(key);
      if(key!=='tug'){delete section.dataset.line;action.setAttribute('aria-label',label)}
      else action.setAttribute('aria-label','魚が止まったら 長押しで まく。走るときに はなす。キーボードは押すごとに短く巻く');
    }
    function reset(){
      q.warned=false;q.tension=0;q.approach=0;q.held=false;q.aiming=false;q.knocks=0;q.side=0;q.lineAge=0;
      q.frogT=0;q.frogShift=0;q.frogJump=false;q.hitY=null;q.walkPos=0;q.lastPace=0;
      if(fish){fishing.start(q);fishing.patrol(q,0);phase('ready','魚の すすむ先を ねらおう','なげる')}
      else phase('ready',g.clue,g.first)
    }
    function miss(msg){q.reelInput=false;playCue('miss');phase('miss',msg,'もういちど')}
    function win(){q.reelInput=false;phase('win',fish?'つれた！':'つかまえた！','やった！');Sound.pick()}
    function bite(){
      fishing.follow(q);
      q.window=2.62+(a.id%3)*.14;
      playCue('bite');
      phase('bite','ウキが しずんだ！「！」を おそう','あわせる！')
    }
    function fightHint(){
      const running=q.lineMode==='run';
      const msg=running?'魚が あばれる！ 指を はなそう':'いまだ！ 長押しで まこう';
      section.dataset.line=q.lineMode;
      hint.textContent=msg;
      action.textContent=running?'はなして待つ':'長押しで まく';
    }
    function fight(){
      fishing.strike(q);phase('tug','魚が あばれる！ 指を はなそう','はなして待つ');fightHint();
    }
    function use(x,y,assist=false){
      if(scene!==q)return;
      const distance=(X,Y)=>Math.hypot((x-X)*q.w,(y-Y)*q.h);
      if(fish){
        if(q.phase==='ready'){
          if(assist){x=q.leadX??q.x;y=q.leadY??q.y}
          if(!assist&&(x<.10||x>.91||y<.09||y>.9))return miss('池や川の まんなかに なげよう');
          fishing.cast(q,x,y);q.lineAge=0;playCue('cast');
          phase('wait','ウキまで 来るか、よく見よう','まってね');
          return;
        }
        if(q.phase==='bite'){
          const bx=clip(q.lineX,28/q.w,1-28/q.w),by=q.lineY+(q.lineY*q.h<72?52:-52)/q.h;
          if(!assist&&distance(q.lineX,q.lineY)>Math.max(38,q.w*.112)&&distance(bx,by)>30){
            hint.textContent='水しぶきか「！」を タップ！';return
          }
          playCue('pull');fight();return;
        }
        if(q.phase==='tug'){
          if(assist&&q.lineMode==='reel')q.accessUntil=q.fightAge+.48;
          else if(assist)fightHint();
          return;
        }
        if(q.phase==='wait'&&!q.warned){q.warned=true;hint.textContent='しずむまでは まとう';}
      }else if(q.phase==='ready'){
        if(!assist&&(site===2?!grassTouch(x,y,q.w,q.h):distance(g.x,g.y)>Math.max(54,q.w*.15))){
          hint.textContent=g.clue;return
        }
        if(!assist&&site===3&&++q.knocks<2){playCue('rustle');hint.textContent='コツ… もう１回 トントン';return}
        q.hideX=g.x;q.hideY=g.y;q.approach=site===6?.29:site===5?.21:0;playCue('rustle');
        phase('lure',g.wait,'まってね');
      }else if(q.phase==='approach'){
        if(!assist&&distance(q.x,q.hitY??q.y)>Math.max(70,q.w*.21)){hint.textContent='虫の そばを 押して そっと ちかづこう';return}
        if(assist){
          if(q.alert){hint.textContent='虫が 見てるよ。目を そらすまで まとう';return}
          q.approach=Math.min(1,q.approach+.42);playCue('rustle')
        }
        else q.held=true;
        hint.textContent='そっと… 虫が こちらを みたら はなそう';
      }else if(q.phase==='net'){
        if(!assist&&distance(q.x,q.hitY??q.y)>Math.max(34,q.w*.096)){
          playCue('net');q.side=(x>q.x?-1:1)*.066;
          q.window=Math.min(q.window,Math.max(q.age+.24,q.window-.62));
          hint.textContent='からぶり！ 虫が よけた。もう一度 ねらおう';return
        }
        playCue('net');win()
      }
    }
    q.step=dt=>{
      if(scene!==q)return;
      q.age+=dt;q.lineAge+=dt;
      if(q.phase==='miss'&&q.age>1.25)reset();
      if(q.phase==='win'&&q.age>1.05)return catchOne();
      if(fish){
        if(q.phase==='ready')fishing.patrol(q,dt);
        if(q.phase==='wait'){
          fishing.swimTo(q,dt);
          if(q.age>=q.nibbles[0]&&q.lastNib!==0){q.lastNib=0;playCue('nibble')}
          if(q.age>=q.wait){
            if(!q.interest)return miss(Math.hypot(q.startX-q.fx,q.startY-q.fy)<.046?'びっくりして にげた！ 少し先へ':'ウキに 気づかなかった。魚の 少し先に なげよう');
            bite();
          }
        }
        if(q.phase==='tug'){
          const next=fishing.step(q,dt);
          if(next==='win')return win();
          if(next==='break')return miss('糸が 切れた。魚が はねたら はなそう');
          if(next==='free')return miss('魚が するりと 外れた。すきに まこう');
          if(next){fightHint();playCue(next==='run'?'warning':'pull')}
        }
        if(q.phase==='bite'&&q.age>q.window)return miss('あわせるのが おそかった。ウキが しずんだら すぐ！');
        const look=Math.max(-.98,Math.min(.98,q.ux??q.dir))*.94+q.dir*.18;
        q.fishView=lerp(q.fishView??look,look,Math.min(1,dt*8.3));
        return;
      }
      q.frogT+=dt;
      if(q.phase==='lure'&&q.age>=g.time){
        playCue('emerge');q.frogT=0;
        phase('approach',site===4?'あかりを 消さずに そっと ちかづこう':g.after+' 虫の そばを 長く押して ちかづこう','そっと すすむ');
      }
      if(q.phase==='approach'){
        // A leaf-hidden insect waits longer; airborne ones turn to look sooner.
        const cycle=site===4?2.12:site===5?3.15:flying?2.24:2.79,alert=q.age%cycle>cycle-.62;
        if(alert!==q.alert){
          q.alert=alert;
          if(alert){playCue('emerge');hint.textContent='こっちを みてる。いったん はなそう'}
          else hint.textContent='いまだ！ 長く押して そっと ちかづこう';
        }
        if(q.held)q.approach=clip(q.approach+dt*(alert?-.68:.96));
        if(q.approach>=1){
          q.window=site===4?4.6:site===5?5:4.4;
          phase('net','とどくよ！ 虫の そばを タップ','あみ！');
        }
      }
      if(q.phase==='net'&&q.age>q.window)miss('にげちゃった。もういちど！');
    };
    reset();
    const cv=screen(main,(c,w,h)=>{
      q.w=w;q.h=h;const t=clock,p=q.phase,age=q.age;
      if(fish){
        workshop.render(c,w,h,q,t);
        if(p==='ready'&&!q.aiming){
          const x=q.leadX*w,y=q.leadY*h,r=12+3*Math.sin(t*5);
          c.save();c.setLineDash([3,5]);oval(c,x,y,r+6,r*.65,'#fff6c213','#fff6d2b4');c.restore()
        }
        if(p==='ready'&&q.aiming){
          const x=q.aimX*w,y=q.aimY*h;
          const ahead=Math.hypot(x-q.leadX*w,y-q.leadY*h)<=Math.max(40,w*.15);
          oval(c,x,y,20,13,'#fff7db24',ahead?'#fff4ac':'#fff4df80');
          line(c,x-5,y,x+5,y,ahead?'#fff4ac':'#fff4df',2);line(c,x,y-5,x,y+5,ahead?'#fff4ac':'#fff4df',2);
        }
        if(p==='tug'){
          const running=q.lineMode==='run',wide=Math.min(w*.78,275),x=(w-wide)/2,y=10;
          const font=w<280?12:13;
          c.save();c.fillStyle=running?'#703c2d':'#194e43';
          c.beginPath();c.roundRect(x,y,wide,65,11);c.fill();
          c.fillStyle='#fffce7';c.font='bold '+font+'px system-ui';c.textAlign='center';
          c.fillText(running?'はねてる！　ゆびを はなす':'いまだ！　長く押して まく',w*.5,y+17);
          c.textAlign='left';c.font='bold 10px system-ui';
          const lineX=x+61,lineW=wide-74;
          for(const [i,name,v,col] of [[0,'まきとり',q.reelProgress,'#91e8be'],[1,'糸の はり',q.tension,q.tension>.72?'#ff7755':'#ffdb88']]){
            const py=y+28+i*17;
            c.fillStyle='#fffbdf';c.fillText(name,x+9,py+8);
            c.fillStyle='#fff8df45';c.beginPath();c.roundRect(lineX,py,lineW,8,4);c.fill();
            if(v>0){c.fillStyle=col;c.beginPath();c.roundRect(lineX,py,Math.min(lineW,Math.max(4,lineW*v)),8,4);c.fill()}
          }
          c.restore();
        }
        return
      }
      const k=Math.min(w/345,h/290,1.45);
      const open=p==='lure'?clip(age/g.time):p==='ready'?0:1;
      workshop.paint(c,w,h,t,open,p==='ready'?0:1);
      const targetX=g.x*w,targetY=g.y*h;
      if(p==='ready'||p==='lure'&&open<.58){
        q.x=g.x;q.y=g.y;
        // Keep the new grass visible; a smaller ripple points to the rustling leaves.
        workshop.ring(c,targetX,targetY,k*(site===2?.58:1),t,false);
        if(site===4&&p==='lure')for(let j=0;j<4;j++)shine(c,targetX+k*Math.sin(t*2+j)*37,targetY+k*Math.cos(t*2+j)*48,4*k);
        if(p==='ready'){
          const px=targetX,py=targetY;
          if(site===2||site===5){
            const dx=site===2?23*k:0,dy=site===5?-26*k:0,a=.38+.62*smooth((t*.72)%1);
            c.save();c.globalAlpha=.64;c.strokeStyle='#fff5c6';c.lineWidth=3*k;c.lineCap='round';
            c.beginPath();c.moveTo(px-dx*a,py-dy*a);c.lineTo(px+dx*a,py+dy*a);
            const z=Math.atan2(dy,dx);for(const h of [-.67,.67]){c.moveTo(px+dx*a,py+dy*a);c.lineTo(px+dx*a-9*k*Math.cos(z+h),py+dy*a-9*k*Math.sin(z+h))}c.stroke();c.restore()
          }
          if(q.peek!=null&&site===6){
            c.beginPath();c.arc(px,py,27*k,-Math.PI/2,-Math.PI/2+tau*clip((age-q.peek)/.49));
            c.strokeStyle='#ffe09a';c.lineWidth=4*k;c.stroke()
          }
          if(site===3&&q.knocks)shine(c,px+16*k,py-12*k,6*k);
          return
        }
      }
      const look=p==='lure'?clip((open-.50)*2):1,wait=p==='net'||p==='approach'?age:0;
      if(p!=='win'&&p!=='miss'){
        const dx=site===3?.12:site===4?.13:site===6?.11:.03;
        // Walkers cling to bark or step out onto the near edge of the
        // cutaway. Only flying creatures hang above the surrounding leaves.
        const dy=site===4?.14:site===3?-.12:site===6?-.028:site===5?-.043:flying?-.116:-.002;
        const u=wait*(site===3?1.66:site===5?.92:site===4?3.64:flying?2.85:1.42);
        const span=site===4?.104:site===6?.029:flying?.073:.044;
        if(frog&&modelBug){
          const beat=(q.frogT+.14)%3.24;
          q.frogAnt=beat>1.79&&beat<2.10?Math.sin(Math.PI*(beat-1.79)/.31/2):0;
          q.frogHop=beat>=2.10&&beat<2.69?(beat-2.10)/.59:0;
          q.frogLand=beat>=2.69&&beat<2.98?1-(beat-2.69)/.29:0;
          const glide=smooth(clip((beat-2.10)/.59)),scurry=Math.cos(Math.floor((q.frogT+.14)/3.24)*Math.PI);
          q.x=clip(g.x+(.030+(.080*glide-.040)*scurry+q.side)*look,.19,.82);
          q.y=clip(g.y+((site===5?-.043:0)+.018*(glide*2-1)*scurry+.006*Math.sin(q.frogT*3))*look,.14,.86);
        }else{
          q.x=clip(g.x+(dx+Math.sin(u)*span+q.side)*look,.19,.82);
          q.y=clip(g.y+(dy+(site===3?-Math.abs(Math.sin(u))*.077:Math.sin(u*(site===4?1:1.71))*(flying?.071:site===2?.019:.029)))*look,.14,.85);
        }
      }
      const x=q.x*w+(p==='miss'?age*w:0),y=q.y*h;
      const groundOffset=modelBug?(frog?21:16)*k:0;
      const modelLift=frog&&modelBug?Math.sin((q.frogHop||0)*Math.PI)*24*k:0;
      q.hitY=clip((y-groundOffset-modelLift)/h);
      if(p==='win'){
        c.fillStyle='rgba(42,62,38,'+Math.min(.32,age*.9)+')';c.fillRect(0,0,w,h);
        const v=clip(age*3),dx=lerp(x,w/2,v),dy=lerp(y,h*.43,v)-22*Math.sin(Math.PI*v);
        for(let j=0;j<8;j++)shine(c,dx+Math.cos(j*tau/8)*87*k,dy+Math.sin(j*tau/8)*60*k,8*k);
        const big=k*(138+v*94);
        if(!models?.paint(c,a.id,dx,dy+big*.226,big,{time:t,win:1,alert:0,hop:0,yaw:.36+.12*Math.sin(t*2)}))
          draw(c,a,dx,dy,k*(1.47+1.17*v),t);
        return
      }
      if(p==='miss'&&age>.44)return;
      if(!flying&&open>.95)oval(c,x,y+(modelBug?0:22*k),modelBug?(frog?28:22)*k:26*k,5*k,modelLift>7?'#27392826':'#27392840');
      c.save();c.globalAlpha=p==='lure'?look:1;
      const yaw=frog?(q.alert?.08:.44+Math.sin(t*.75)*.36):.82+Math.sin(t*.93)*.56;
      const shown=models?.paint(c,a.id,x,y,(frog?109:91)*k,{time:t,hop:q.frogHop||0,anticipation:q.frogAnt||0,
        land:q.frogLand||0,alert:q.alert?1:0,blink:Math.max(0,1-Math.abs((t+.7)%4.7-2.4)/.13),pace:q.alert?0:clip(.48+.42*Math.cos(wait*2.32)),yaw});
      if(!shown){
        draw(c,a,x,y,k*(.96+Math.sqrt(a.size)*.073),t,Math.cos(t*.64)>0?-1:1);
        q.hitY=q.y;
      }c.restore();
      if(p==='approach'||p==='net'){
        const startX=w*.81,startY=h*.85;
        const targetHit=q.hitY*h;
        const reach=p==='net'?1:q.approach;
        const nx=lerp(startX,x+29*k,reach*.9),ny=lerp(startY,targetHit+32*k,reach*.9);
        if(p==='approach'){
          // Footsteps are shown on the ground between our starting point and
          // the animal. Lit pairs are actual ground already covered.
          for(let j=1;j<=5;j++){
            const s=j/6,px=lerp(startX,x+14*k,s),py=lerp(startY,y+7*k,s);
            c.save();c.globalAlpha=reach+.025>=s?.94:.29;
            oval(c,px-4*k,py-3*k,3.9*k,5.0*k,reach+.025>=s?'#ffec9a':'#fff9da','',-.34);
            oval(c,px+3*k,py+2*k,3.9*k,5.0*k,reach+.025>=s?'#ffec9a':'#fff9da','',-.34);
            c.restore();
          }
        }
        workshop.net(c,nx,ny,k*.73);
        if(p==='net'){workshop.ring(c,x,targetHit,k,t,true)}
        else {
          const rem=Math.max(1,Math.ceil((1-q.approach)*5));
          const msg=q.alert?(frog?'カエルが こちらを見た！':'きょろっ · ゆびを はなす'):'そっと ちかづく · あと'+rem+'歩';
          c.save();c.fillStyle=q.alert?'#793f2e':'#2c624e';
          const box=Math.min(w*.82,244),bx=(w-box)*.5;
          c.beginPath();c.roundRect(bx,12,box,41,10);c.fill();
          c.fillStyle='#fff4dd';c.font='bold 13px system-ui';c.textAlign='center';c.fillText(msg,w*.5,29);
          c.fillStyle='#fff5d05d';c.fillRect(bx+14,39,box-28,4);c.fillStyle='#ffde8b';c.fillRect(bx+14,39,(box-28)*q.approach,4);c.restore();
        }
      }
    });
    cv.setAttribute('aria-label',fish?'魚の 少し先へ なげる。ウキが しずんだら おす。魚が はねたら はなす。落ち着いたら 長押しで まく。':g.clue+'。虫の そばを 長く押して そっと 近づく。');
    const pt=e=>{const r=cv.getBoundingClientRect();return [clip((e.clientX-r.left)/r.width),clip((e.clientY-r.top)/r.height)]};
    if(fish){
      let finger=null,lastFinger=-Infinity;
      action.addEventListener('pointerdown',e=>{
        if(q.phase!=='tug'||e.button>0||!e.isPrimary)return;
        finger=e.pointerId;action.setPointerCapture?.(finger);q.reelInput=true;Sound.unlock();
      });
      const endReel=e=>{
        if(finger!==e.pointerId)return;
        lastFinger=performance.now();finger=null;q.reelInput=false;
      };
      action.addEventListener('pointerup',endReel);action.addEventListener('pointercancel',endReel);
      action.addEventListener('lostpointercapture',endReel);
      action.onclick=e=>{
        Sound.unlock();
        if(q.phase==='tug'&&e.detail!==0)return;
        if(pInstanceEnded(lastFinger))return;
        use(q.x,q.y,true)
      };
      function pInstanceEnded(t){return q.phase==='tug'&&performance.now()-t<170}
    }
    let touch=null;
    cv.onpointerdown=e=>{
      if(touch||e.button>0||!e.isPrimary)return;
      e.preventDefault();cv.setPointerCapture?.(e.pointerId);
      const [x,y]=pt(e);
      touch={id:e.pointerId,at:q.phase,x,y};
      if(fish&&q.phase==='ready'){q.aiming=true;q.aimX=x;q.aimY=y}
      if(!fish&&q.phase==='approach')use(x,y);
      if(fish&&q.phase==='tug'&&Math.hypot((x-q.lineX)*q.w,(y-q.lineY)*q.h)<Math.max(55,q.w*.175))q.reelInput=true;
      touch.start=q.age;
      if(!fish&&site===6&&q.phase==='ready'&&Math.hypot((x-g.x)*q.w,(y-g.y)*q.h)<Math.max(54,q.w*.15)){
        q.peek=q.age;hint.textContent='じっと… はなさないで'
      }
    };
    cv.onpointermove=e=>{
      if(touch?.id!==e.pointerId||!q.aiming)return;
      [q.aimX,q.aimY]=pt(e);
    };
    cv.onpointerup=e=>{
      if(touch?.id!==e.pointerId)return;
      const {at,x,y,start}=touch;touch=null;q.held=false;q.reelInput=false;q.aiming=false;q.peek=null;
      // Don’t turn a press that began while waiting into a catch after a phase change.
      if(at!==q.phase||at==='approach')return;
      const [endX,endY]=pt(e);
      if(!fish&&at==='ready'){
        // Use the start of the gesture as the touched object, not the end of the swipe.
        if(site===2&&(Math.abs(endX-x)<.103||Math.abs(endY-y)>Math.abs(endX-x)*1.2)){hint.textContent='草を ゆびで よこへ 分けよう';return}
        if(site===3&&Math.hypot(endX-x,endY-y)>.12)return;
        if(site===5&&endY-y>-.095){hint.textContent='大きな 葉っぱを 上へ めくろう';return}
        if(site===6&&q.age-start<.49){hint.textContent='穴の ところを もう少し 長く 押そう';return}
        use(x,y);return;
      }
      if(at==='tug')return;
      use(endX,endY);
    };
    cv.onpointercancel=cv.onlostpointercapture=()=>{touch=null;q.peek=null;q.held=false;q.reelInput=false;q.aiming=false};
  }
  // おうちの壁ぎわ。台とガラスの中だけを低頻度で描き直す。
  let clockSinceLook=0,turn=0;
  function observe(d){
    const main=page(label(d),d.ids.map(id=>list[id].name).join('・')||'いれかえ から えらぼう','aquaview');
    root.classList.add('watching');
    const tank=aqua.build(d),cv=document.createElement('canvas');main.append(cv);
    let yaw=0,tilt=.035,zoom=1,drag;
    cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,tilt]};
    cv.onpointermove=e=>{
      if(!drag)return;
      yaw=T.MathUtils.clamp(drag[2]+(drag[0]-e.clientX)*.004,-.62,.62);
      tilt=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.003,-.17,.31)
    };
    cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=()=>drag=null;
    focus=d.key;
    paint=()=>aqua.view(tank,cv,yaw,tilt,zoom);
    if(d.fish&&d.ids.length)footer(button('えさ',()=>{tank.food=3;Sound.splash()}));
    const enlarge=button('＋',()=>{zoom=zoom===1?1.52:1;enlarge.textContent=zoom===1?'＋':'−'});
    enlarge.setAttribute('aria-label','おおきさを かえる');
    footer(enlarge,button('いれかえ',()=>stock(d),'yes'),button('いちらん',()=>manager(d.fish)));
    if(d.ids.length)footer(button('ずかん',()=>detail(list[d.ids[turn++%d.ids.length]])))
  }
  function tick(dt,inHome){
    clock+=dt;
    if(inHome||!root.hidden)aqua.tick(dt,focus);
    if(!root.hidden){
      scene?.step(dt);
      if(paint&&clock-lastPaint>=(lite()?1/24:1/45)){lastPaint=clock;paint()}
      return true
    }
    return false
  }
  return {art,book,play,manager,cases,lookup,tick,open:()=>!root.hidden,
    name:k=>label(lookup(k)),build:k=>aqua.build(lookup(k)),show:k=>observe(lookup(k)),
    look(){
      const v=cases().filter(d=>placed(d)&&d.ids.length);
      if(!v.length)return null;
      return aqua.build(v[clockSinceLook++%v.length])
    }
  }
}
return {create,list,climate,available,select,sites}
})();
