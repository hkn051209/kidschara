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
function habitat(c,w,h,site,env,t){
  if(env.moon&&site===1){oval(c,w*.72,h*.2,24,24,'#fff9cc');for(let i=1;i<6;i++)line(c,w*.72-25/i,h*.2+26+i*7,w*.72+25/i,h*.2+26+i*7,'#ffedab96',3)}
  if(env.stars&&site<2)for(let j=0;j<4;j++){const x=w*((t*.34+.33*j)%1),y=h*(j*.18+.09)+x*.105;line(c,x-45,y-10,x,y,'#fff5bb7a',2);shine(c,x,y,8)}
  if(env.petals&&site===0)for(let j=0;j<30;j++)oval(c,(j*107+t*15)%w,(j*71+t*21)%h,6,3,'#ffcedf','',j+t);
  if(site===3){
    const g=c.createLinearGradient(0,0,w*.52,0);g.addColorStop(0,'#1738207a');g.addColorStop(1,'#17382000');
    c.fillStyle=g;c.fillRect(0,0,w*.55,h);
    for(let j=0;j<7;j++)oval(c,w*.05+j*w*.044,h*.07+Math.sin(j)*6,22,9,'#547d31','#8cb241',.57)
  }
  if(site===1)for(let j=0;j<3;j++){oval(c,w*.17+j*43,h*.2+Math.cos(j)*18,36,18,'#69b979','#28665b');flower(c,w*.17+j*43,h*.2+Math.cos(j)*18-5,'#fff1fc',1.1)}
  if(site===4){
    const x=w*.35,y=h*.28;
    line(c,x,y,x,h,'#473632',10);c.fillStyle='#6a4434';c.fillRect(x-28,y-30,56,62);
    c.fillStyle='#ffdfa4';c.fillRect(x-22,y-24,44,50);
    c.beginPath();c.moveTo(x-39,y-29);c.lineTo(x,y-54);c.lineTo(x+39,y-29);c.fillStyle=ink;c.fill();
    if(env.night){const g=c.createRadialGradient(x,y,0,x,y,110);g.addColorStop(0,'#fffadfff');g.addColorStop(1,'#ffba4e00');oval(c,x,y,110,110,g)}
  }
  if(site===5){
    for(let j=-1;j<2;j++){const x=w*(.5+j*.22),y=h*(.62+Math.abs(j)*.13);oval(c,x,y,w*.17,h*.11,'#70b74b','#45834a',-.22);line(c,x-w*.16,y+w*.033,x+w*.16,y-w*.033,'#c9e68b',2);if(env.after)oval(c,x+12,y-12,8,9,'#ddffff9e','#ffffff')}
  }
  if(site===6){
    const x=w*.5,y=h*.61,r=Math.min(w*.29,139);
    c.fillStyle='#825038';c.fillRect(x-r,y,r*2,h-y);
    for(let i=0;i<14;i++)line(c,x-r+2*r*i/14,y,x-r+2*r*i/14,h,'#593829',3);
    for(let j=5;j>0;j--)oval(c,x,y,r*j/5,h*.115*j/5,'#efc888','#b67e47')
  }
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
function fishingScene(site,env){
  const pond=site===1,night=env.night,weather=env.rain;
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
      if(night||weather||env.season!==1){
        g.fillStyle=night?'#0712439f':weather?'#45639053':env.season===3?'#ebf6ff22':env.season===2?'#ff9d2630':'#ffe4d31c';
        g.fillRect(0,0,w,h)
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
    if(weather)for(let j=0;j<15;j++){
      const u=(t*.92+j*.331)%1,x=(((j*137+Math.floor(t*.92+j*.331)*57)%w)+w)%w,y=j*71%h;
      if(u<.48){const f=y-(.48-u)*1.8*h;line(c,x+5,f-16,x,f,'#effdff8f',1.3)}
      else ripple(c,x,y,2+25*(u-.48),(1-u)*1.6)
    }
    if(env.petals&&!pond)for(let j=0;j<9;j++)oval(c,(j*107+t*15)%w,(j*71+t*21)%h,5,2.8,'#ffd7e3','',j+t);
    if(env.stars)for(let j=0;j<3;j++){const x=w*((t*.19+.33*j)%1),y=h*(j*.07+.05)+x*.07;line(c,x-32,y-8,x,y,'#fff5bb7a',2);shine(c,x,y,6)}
  }
  function silhouette(c,x,y,dir,k,t,active){
    c.save();c.translate(x,y);c.scale(k*dir,k);c.rotate(.09*Math.sin(t*4));
    if(active){
      const s=1+.07*Math.sin(t*4);ripple(c,0,0,46*s,.9);ripple(c,0,0,54*s,.48)
    }
    c.save();c.translate(-20,0);c.scale(1,.86+.23*Math.sin(t*9));c.rotate(.34*Math.sin(t*10));
    path(c,'M2 0 Q-5 -8 -19 -11 Q-17 -4 -13 0 Q-17 4 -19 11 Q-4 7 2 0','#114866','#72ddcf',1.5);
    c.restore();
    path(c,'M-25 0 Q-14 -8 -7 -10 Q-12 -14 -11 -17 Q-1 -16 4 -12 Q26 -13 31 -1 Q30 11 9 12 Q2 20 -5 18 L-3 11 Q-12 9 -25 0Z',colors(c.createLinearGradient(0,-13,0,16),'#297894','#0d435f','#073d56'),'#9bf8e6',1.5);
    path(c,'M-12 -5 Q4 -14 18 -8',null,'#b4fbf08f',2.1);oval(c,20,-3,2.6,2.6,'#effff2');
    for(let j=0;j<3;j++){const a=(t*.83+j*.33)%1;oval(c,31+10*a+4*Math.sin(a*8),-4-a*29,1+2*a,1+2*a,'#c2fdff40','#fcfffec9')}
    c.restore()
  }
  function rod(c,w,h,k,bend,t,fx,fy){
    const x=w-33*k,y=h+37*k,tx=w*.7-14*k*bend,ty=h*.22+36*k*bend+Math.sin(t*1.8)*3*k;
    const cx=w*.95,cy=h*(.28-.22*bend);
    const point=u=>[(1-u)**2*x+2*(1-u)*u*cx+u*u*tx,(1-u)**2*y+2*(1-u)*u*cy+u*u*ty];
    function seg(u,v,color,width,off=0){
      const a=point(u),b=point(v);
      line(c,a[0]+off*k,a[1],b[0]+off*k,b[1],color,k*width)
    }
    const slop=bend>.5?1:Math.min(32,h*.04);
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
    draw(c,a,0,0,r/53*(1+.09*Math.sin(f*Math.PI)),t);c.restore()
  }
  function render(c,w,h,q,t){
    pool(c,w,h,t);
    const p=q.phase,age=q.age,k=Math.min(w/345,h/295,1.33);
    const x=q.x*w+(p==='miss'?age*w:0),y=q.y*h;
    if(p==='win'){catchArt(c,w,h,q.a,x,y,k,t,age);return}
    const cast=p==='bite'||p==='wait',bite=p==='bite',f=bite?1:cast?ease(age/.36):0;
    const X=w*.63+(cast?q.fx*w-w*.63:0)*f,Y=h*.83+(cast?q.fy*h-h*.83:0)*f;
    const bob=Y+Math.sin(t*4.2)*2*k-65*k*Math.sin(Math.PI*f),dip=bite?22+4*Math.sin(age*19):0;
    const dir=p==='ready'?(Math.cos(t*.93)<0?-1:1):p==='wait'&&q.fx<q.startX?-1:1;
    const bend=bite?.83+.14*Math.cos(age*14):cast?-.31*Math.sin(Math.PI*f):0;
    silhouette(c,x,y,dir,k*(q.goal===3?1.23:1),t,p==='ready');
    rod(c,w,h,k,bend,t,X,bob+(-33+dip)*k);
    if(!bite&&cast)spray(c,X,Y,k,(age-.3)/.54);
    if(!cast||f>.97)for(let n=0;n<2;n++){
      const a=((bite?age*2.2:t*.74)+n*.5)%1;
      ripple(c,X,Y,k*(13+a*(bite?65:36)),1-a)
    }
    float(c,X,bob,k,t,dip);
    if(bite){
      spray(c,X,Y,k,age/.58);
      // The amber clock starts exactly when the input window opens.
      const bx=Math.min(w-28,Math.max(28,X)),by=Y<72?Y+52:Y-52;
      c.save();c.translate(bx,by);c.scale(k,k);
      oval(c,0,0,23,23,'#74452c','#fff9d8');
      c.beginPath();c.arc(0,0,19,-Math.PI/2,-Math.PI/2+tau*clip01(1-age/BITE_WINDOW));
      c.strokeStyle='#ffdb60';c.lineWidth=4;c.stroke();
      oval(c,0,0,15,15,'#df5436');
      line(c,0,-8,0,1,'#fffdea',4.6);oval(c,0,8,2.5,2.5,'#fff');
      c.restore()
    }
  }
  return {pool,render}
}
const BITE_WINDOW=3.2;

function create({T,renderer,state,save,won,leave,lite,inRoom,editRoom,placedAnywhere,levelUp}){
  const data=()=>state().nature||(state().nature={records:{},fish:[],bugs:[]});
  const root=document.createElement('div');root.id='nature';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','いきもの てちょう');document.body.append(root);
  const find=q=>root.querySelector(q);
  let clock=0,lastPaint=-10,scene=null,activeTab=0,env,paint=null;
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
    const a=scene.a,records=data().records,first=!records[a.id],date=new Date();
    const cm=Math.max(.1,Math.round(a.size*(.74+Math.random()*.58)*10)/10);
    const rec=records[a.id]||(records[a.id]={n:0,max:0,date:[date.getFullYear(),date.getMonth()+1,date.getDate()].join('/'),fav:false,place:sites[scene.site]});
    rec.n++;rec.max=Math.max(rec.max,cm);
    const xp=first?window.AdventureLevel?.award(state(),'catch',String(a.id)):null;
    if(first){autoCatch(a);levelUp?.(xp);}
    save();won(a);Sound.happy();
    detail(a,(first?'はじめて！':a.fish?'つれた！':'つかまえた！')+'　'+cm+' cm'+(xp?.delta?'　XP ＋'+xp.delta:''))
  }
  let lastSite;
  function play(fish,site){
    env=climate();
    if(site==null){
      const main=page(fish?'どこで つる？':'どこで さがす？',env.title,fish?'places shores':'places');
      for(const j of fish?[0,1]:[2,3,4,5,6]){
        const b=button(sites[j],()=>play(fish,j),'spot');
        const v=document.createElement('canvas');v.width=fish?608:270;v.height=fish?334:154;
        const c=v.getContext('2d'),shore=fish?fishingScene(j,env):null;
        const render=()=>{
          if(shore){c.setTransform(1.67,0,0,1.67,0,0);shore.pool(c,365,201,1);return}
          scenery(c,270,154,fish,env,1);habitat(c,270,154,j,env,1)
        };
        const bg=backdrop(fish);if(!bg.naturalWidth)bg.addEventListener('load',render,{once:true});render();b.prepend(v);main.append(b)
      }
      footer(button('いきものずかん',()=>book(fish?0:1)));return
    }
    lastSite=site;
    const a=select(fish,env,data().records,site);
    const shore=fish?fishingScene(site,env):null;
    const main=fish?page('さかなつり・'+sites[site],env.title,'activity angling'):page('むしとり',env.title+'　'+sites[site],'activity');
    const section=main.parentElement;
    if(fish){
      const steps=document.createElement('div');
      steps.className='fishingSteps';steps.setAttribute('aria-hidden','true');
      steps.innerHTML='<b>なげる</b><b>まつ</b><b>つる</b>';main.before(steps)
    }
    const move=button('ばしょ',()=>{if(scene?.phase==='win')catchOne();else play(fish)});find('header button').before(move);
    sheet(Math.floor(a.id/10));
    const q=scene={a,site,phase:'ready',age:0,x:.5,y:.5,pulls:0,goal:a.size>=40?3:1,progress:0};
    const action=button('',()=>use(q.x,q.y),'yes'),hint=document.createElement('span');hint.setAttribute('role','status');footer(hint,action);
    function phase(key,msg,label){
      q.phase=key;q.age=0;
      if(fish){
        section.dataset.cast=key;
        if(key==='ready')msg='さかなを タップ';
        if(key==='wait')msg='ウキが しずむよ';
        if(key==='bite')msg=q.goal===3?'おおもの！ あと '+(q.goal-q.pulls)+'かい':'いま！ タップ！';
        if(key==='win')msg='つれた！';
      }
      hint.textContent=msg;action.textContent=label;
      action.disabled=key==='miss'||key==='win'||key==='wait'||key==='move';
    }
    function reset(){
      if(fish)phase('ready','さかなの ちかくを タップ','なげる');
      else {q.progress=0;phase('ready','そっと ちかづこう','そろり')}
    }
    function miss(msg){Sound.whoosh();phase('miss',msg,'もういちど')}
    function win(){phase('win',fish?'つれた！':'つかまえた！','やった！');Sound.pick()}
    function use(x,y){
      if(scene!==q)return;
      if(fish){
        if(q.phase==='ready'){
          q.fx=x;q.fy=y;q.startX=q.x;q.startY=q.y;q.pulls=0;Sound.splash();
          if(Math.hypot((x-q.x)*q.w,(y-q.y)*q.h)>Math.max(85,q.w*.23))return miss('もうすこし ちかくへ！');
          phase('wait','ウキが しずむまで まってね','まってね');
        }else if(q.phase==='bite'){
          Sound.splash();if(++q.pulls>=q.goal)return win();
          phase('bite','おおもの！ あと '+(q.goal-q.pulls)+' かい','ひく！')
        }else if(q.phase==='wait'&&q.age>.35)miss('まだ はやいよ')
      }else if(q.phase==='ready'){
        q.progress++;phase('move','しずかに…','しーっ');Sound.pop()
      }else if(q.phase==='move'&&q.age>.1)miss('びっくり！ ゆっくりね');
      else if(q.phase==='net'){
        if(Math.hypot((x-q.x)*q.w,(y-q.y)*q.h)>66)return miss('おしい！');
        win()
      }
    }
    q.step=dt=>{
      q.age+=dt;
      if(q.phase==='miss'&&q.age>1.45)reset();
      if(q.phase==='win'&&q.age>1.05)return catchOne();
      if(q.phase==='wait'&&q.age>2.25){Sound.splash();phase('bite','いま！','つる！')}
      if(q.phase==='move'&&q.age>.78){
        if(q.progress===2)phase('net','むしを タップ！','あみ！');
        else phase('ready','もう いっぽ！','そろり')
      }
      if((q.phase==='bite'||q.phase==='net')&&q.age>BITE_WINDOW)miss('にげちゃった！')
    };
    reset();
    const cv=screen(main,(c,w,h)=>{
      q.w=w;q.h=h;const t=clock,p=q.phase,age=q.age;
      if(fish){
        if(p==='ready'){q.x=.5+.27*Math.sin(t*.93);q.y=.5+.17*Math.cos(t*1.51)}
        if(p==='wait'){const f=Math.min(1,age*.56);q.x=q.startX*(1-f)+q.fx*f;q.y=q.startY*(1-f)+q.fy*f}
        shore.render(c,w,h,q,t);return
      }
      scenery(c,w,h,fish,env,t);habitat(c,w,h,site,env,t);
      const progress=p==='move'?q.progress-1+age/.78:q.progress;
      const flying=[27,30,32,36,38,39].includes(a.id);
      q.x=site===3?.2:site===4?.45:.5+Math.sin(t*(flying?1.6:.72))*(.18-progress*.064);
      q.y=site===6?.46:site===5?.52:site===3?.41+.09*Math.sin(t):flying?.46+.105*Math.sin(t*2):.65-([24,25].includes(a.id)?.14*Math.abs(Math.sin(t*3)):0)
      const x=q.x*w+(p==='miss'?age*w:0),y=q.y*h;
      if(p==='win'){
        draw(c,a,x+(w/2-x)*Math.min(1,age*3),y+(h/2-y)*Math.min(1,age*3)-28*Math.sin(age*3),Math.min(1+Math.min(1,age*3),h/80),t);
        for(let j=0;j<8;j++)shine(c,w/2+Math.cos(j*tau/8)*94,h/2+Math.sin(j*tau/8)*68,8);return
      }
      if(![27,30,32,36,38,39].includes(a.id))oval(c,x,y+26,36,6,'#24320c35');
      draw(c,a,x,y,.94+.33*progress,t);
      const nx=p==='net'?x:w*.84,ny=p==='net'?y:h*.75;
      line(c,nx+44,ny+40,w*.91,h+8,ink,10);line(c,nx+44,ny+40,w*.91,h+8,'#ffc676',6);
      oval(c,nx,ny,71,54,'#ffffff12',ink);oval(c,nx,ny,68,51,'transparent','#fff6da')
    });
    if(fish)cv.setAttribute('aria-label','さかなを タップ。ウキが しずんだら つる！');
    cv.onpointerdown=e=>{const r=cv.getBoundingClientRect();use((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)}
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
