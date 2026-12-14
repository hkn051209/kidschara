/* 森の子の立体絵本。+Z が正面。関節ごとに形をまとめ、同じ種類の子は頂点を共有する。 */
(function(g){
'use strict';
const cache=new Map(), both=[-1,1], pi=Math.PI, tau=2*pi, {cos,sin}=Math;
const honey=0xffba30, vanilla=0xffe4ac, cream=0xfff2d7, white=0xfffefa, ink=0x3e211d, nose=0x351c20, pink=0xfa8b75;
function sculpt(T,k,lite){
  const V=(...p)=>new T.Vector3(...p), pieces=[], occluders=[], units=new Map();
  let part;
  function joint(name,x=0,y=0,z=0,parent=null,side=0){
    const p={name,x,y,z,parent,side,pos:[],nor:[],col:[],idx:[],uv:[],lips:[]};
    pieces.push(p);return part=p;
  }
  const trunk=joint('coat'),head=(x,y,z)=>joint('head',x,y,z);
  const a=V(),n=V(),color=new T.Color(), rot=new T.Quaternion(),ea=new T.Euler();
  // 柔らかな陰を頂点色に焼き込む。顔の目印や翼も1関節1メッシュ。
  function vertex(c,v,normal,occlusion=1){
    const f=occlusion*(.88+.276*normal.y+.062*normal.z);
    part.pos.push(v.x,v.y,v.z);part.nor.push(normal.x,normal.y,normal.z);
    part.col.push(c.r*f,c.g*f*(.96+.04*f),c.b*f*(.93+.07*f));
  }
  function shape(geo,c,x,y,z,w,h,d,rz=0,rx=0,ry=0,taper=0){
    if(!lite&&!part.parent&&Math.min(w,h,d)>.076){
      const r=Math.min(Math.cbrt(w*h*d)*.96,Math.min(w,h,d)*1.42);
      occluders.push([part.x+x,part.y+y,part.z+z,r]);
    }
    color.set(c);
    rot.setFromEuler(ea.set(rx,ry,rz,'ZXY'));
    const base=part.pos.length/3,attr=geo.attributes;
    for(let i=0;i<attr.position.count;i++){
      a.fromBufferAttribute(attr.position,i);n.fromBufferAttribute(attr.normal,i);
      const rad=1-a.y*taper;
      n.set(n.x/(w*rad),(n.y+taper*(a.x*n.x+a.z*n.z)/rad)/h,n.z/(d*rad)).normalize().applyQuaternion(rot);
      a.set(a.x*w*rad,a.y*h,a.z*d*rad).applyQuaternion(rot);
      a.x+=x;a.y+=y;a.z+=z;
      vertex(color,a,n);
    }
    if(geo.index){for(const i of geo.index.array)part.idx.push(base+i);}
    else for(let i=0;i<attr.position.count;i++)part.idx.push(base+i);
  }
  function orb(c,x,y,z,w,h=w,d=w,rz=0,rx=0,ry=0,taper=0){
    const size=Math.max(w,h,d),q=size>.36?lite?16:24:size>.148?lite?10:15:lite?6:9;
    if(!units.has(q))units.set(q,new T.SphereGeometry(1,q,Math.round(q*.7)));
    shape(units.get(q),c,x,y,z,w,h,d,rz,rx,ry,taper);
  }
  const point=(c,x,y,z,w,h,d,rz=0,rx=0,ry=0)=>orb(c,x,y,z,w,h,d,rz,rx,ry,.64);
  function crystal(c,x,y,z,w,h,rz=0,rx=0){
    if(!units.has(0))units.set(0,new T.OctahedronGeometry(1,0));
    shape(units.get(0),c,x,y,z,w,h,w,rz,rx,.31,.38);
  }
  // 半径の変わる曲線。角、らせん、しっぽ、口元に共用。
  function line(c,path,detail=1){
    const pts=path.map(p=>V(...p)), curve=new T.CatmullRomCurve3(pts,false,'catmullrom');
    const steps=(path.length-1)*(lite?Math.min(detail+1,2):detail+1),seg=lite?5:detail>1?16:9;
    const tube=new T.TubeGeometry(curve,steps,1,seg,false),P=tube.attributes.position;
    const off=part.pos.length/3; color.set(c);
    for(let j=0;j<=steps;j++){
      const p=curve.getPointAt(j/steps),s=curve.getUtoTmapping(j/steps)*(path.length-1),i=Math.min(path.length-2,Math.floor(s)),r=path[i][3]+(s-i)*(path[i+1][3]-path[i][3]);
      for(let l=0;l<=seg;l++){
        n.fromBufferAttribute(P,j*(seg+1)+l).sub(p).normalize();
        vertex(color,a.copy(p).addScaledVector(n,r),n);
      }
    }
    for(const i of tube.index.array)part.idx.push(off+i);
  }
  function curl(c,x,y,z,r,t,side=1){
    const p=[];for(let i=0;i<=16;i++){
      const a=i*.48,d=r*(.96-i*.055);
      p.push([x+d*cos(a)*side,y+d*sin(a),z+i*r*.005,t*(1-i/23)]);
    }line(c,p,0);
  }
  function blossom(x,y,z,r,c){
    for(let i=0;i<5;i++){
      const a=tau*i/5;
      orb(c,x+r*sin(a)*.56,y+r*cos(a)*.56,z,r*.36,r*.53,r*.28,-a);
    }orb(honey,x,y,z+r*.22,r*.43);
  }
  function star(x,y,z,r){
    for(let i=0;i<5;i++){const a=i*tau/5;point(honey,x+sin(a)*r*.43,y+cos(a)*r*.43,z,r*.25,r*.64,r*.22,-a);}
    orb(0xffdc47,x,y,z+.01,r*.52,r*.52,r*.27);
  }
  function sprout(x,y,z,r){
    for(const s of both){
      point(s===1?0x7eae35:0x548d35,x+s*.32*r,y+.3*r,z,.24*r,.49*r,.124*r,-s*.8);
      if(!lite)orb(0xc7d24d,x+s*.29*r,y+.273*r,z+.105*r,.023*r,.33*r,.022*r,-s*.8);
    }
  }
  // 目の幅・上下の丸み、目尻の傾き、眉の太さ、虹彩の色、目元の毛。
  // 正面の輪郭を先に決め、頭の接線に沿って浅い曲面にする。
  const expressions={
    usagi:[.88,1.14,.117,.09,0x895431,0x834524],
    chibimoko:[.949,1.02,.392,.29,0x774327,0x713a1d],
    kiramoko:[.965,1.02,.427,.32,0x8b5921,0x795322],
    mokodon:[.89,.95,.57,.46,0x70441f,0x4f3121],
    sheep:[.929,1.02,.201,.117,0x76502e,0x623f26],
    risu:[1.055,1.03,.4,.323,0x864c21,0x833b18],
    kinoko:[.919,1.05,.196,.12,0x65402a,0x63452e],
    drop:[.992,1.13,.48,.146,0x394359,0x1e547b],
    ookami:[1.146,.96,.46,.442,0xd69329,0xded9d1],
    shika:[1.259,.951,.248,.191,0x654a51,0x918a8d],
    hidora:[1.12,1,.55,.49,0x9c5523,0xde6224],
    yamidora:[1.22,.85,.41,.33,0xb87432,0x8d47a2],
    kiradora:[1.18,.97,.47,.33,0x14958f,0x86aece],
    moyadora:[1.10,.91,.49,.4,0x63752b,0x6b9046],
    honoo:[1.436,.935,.491,.362,0xff8723,0x342836],
    suiren:[1.10,1,.46,.48,0xffac21,0x186644],
    kame:[1.16,.78,.28,.33,0x98652a,0x838036],
    kirikabu:[1.22,.92,.59,.06,0x5d2c14,0x683617],
    hanabira:[.94,.94,.42,.13,0x874727,0xa97437],
    kumofuwa:[1.01,.93,.44,.34,0x6f3b23,0xf9ebd4]
  };
  function face(x,y,z,r,angle){
    const base=part, [w,h,slope,thick,iris,brow]=expressions[k];
    const tree=k==='kirikabu', water=k==='drop', frog=k==='suiren', soft=['chibimoko','kiramoko','mokodon','sheep','risu','kinoko','usagi'].includes(k);
    const rim=tree?0x542415:water?0x7cc8ef:frog?0xffb321:soft?0xe7bd87:0xffe7b0;
    const edge=water?0x17324a:tree?0x4e2115:0x402517;
    for(const s of both){
      const mount=joint('socket',s*x,y,z,base,s);mount.yaw=s*angle;
      // 眼球の断面。まぶたの開口部を曲面に沿わせる。虹彩と光点は視線に追従。
      const eye=joint('eye',0,0,0,mount,s);
      const nx=lite?12:18,ny=lite?5:8;
      eye.spec={w,h,slope,r,iris,edge,rim,tree,water,frog};
      for(let i=0;i<=nx;i++){
        const u=sin(pi*(i/nx-.5));
        for(let j=0;j<=ny;j++){
          const t=j/ny,off=i*(ny+1)+j;
          const xx=u*w*1.13,yy=h*(t*1.8-1);
          vertex(color.set(white),a.set(xx*r,yy*r,r*.45),n.set(xx*.45,yy*.43,1).normalize());
          eye.uv.push(u,t,s);
          if(i<nx&&j<ny)part.idx.push(off,off+ny+1,off+1,off+ny+1,off+ny+2,off+1);
        }
      }
      joint('dizzy',0,0,.3*r,mount,s);
      orb(cream,0,0,0,r*1.37,r*1.37,.22*r);curl(ink,0,0,.23*r,1.14*r,.162*r,s);
      joint('brow',0,h*.622*r,.31*r,mount,s);
      // 眉頭から目尻へ細くなり、こめかみで毛色に溶け込む。
      part.slant=Math.atan2(slope,1);
      const arch=[[-1.32,.03,-.28,.012],[-.99,.039,-.036,.87],[-.44,.106,.008,1],[.34,.14,-.025,.88],[1.05,.191,-.19,.66],[1.43,.26,-.36,.38],[1.75,.36,-.611,.004]];
      const extent=w*1.034;
      const temple={ookami:0x79788d,hidora:0xe46325,yamidora:0x9553b5,kiradora:0x78a4c6,moyadora:0x8cb971,honoo:0x54495b}[k];
      // 横顔で遠い側の眉だけが飛び出さないよう目尻をこめかみに沿わせる。
      if(temple){
        const bed=[[ -1.22,.04,-.481,.16],[-.74,.19,-.404,.587],[0,.312,-.542,.706],[.78,.386,-.762,.671],[1.27,.361,-1.31,.429],[1.56,.241,-1.86,.023]];
        line(temple,bed.map(([u,v,d,m])=>[s*u*r*w,v*r,d*r,m*r]),1);
      }
      line(brow,arch.map(([u,v,d,m])=>[s*u*r*extent,v*r*thick*3,(temple?d-.109-.32*Math.max(0,u)**2:d)*r,thick*m*r]),1);
      if(thick>.254 && soft){
        orb(brow,s*.11*r,r*.16,-.383*r,1.49*r*extent,.372*r,.53*r,0,0,s*.22);
      }
      joint('cheek',s*.812*r,-1.099*r,-.396*r,mount,s);
      orb(soft?0xffaf91:frog?0x218d6b:water?0x75c4df:0xd8a36e,0,0,0,.953*r,.552*r,.72*r);
    }
    part=base;
  }
  // 鼻先と短い口。角度のついた頬でも、口が奥に沈まないようにする。
  function mouth(c,path){
    const start=part.pos.length/3,span=Math.max(...path.map(p=>Math.abs(p[0])));
    line(c,path,2);
    for(let i=start;i<part.pos.length/3;i++){
      const a=Math.min(1,Math.abs(part.pos[3*i])/span);
      part.lips.push([i,span*(.37*a*a-.14)]);
    }
  }
  function button(y,z,r,hasNose,firm=0){
    if(hasNose){
      orb(0x533022,0,y,z,.025*r,.016*r,.016*r,0,0,0,-.39);
      if(!lite)orb(0xa87750,-.012*r,y+.007*r,z+.014*r,.009*r,.004*r,.003*r);
      line(ink,[[0,y-.006*r,z,.005*r],[.002*r,y-.022*r,z,.006*r]]);
    }
    const b=y-(hasNose?.028:0)*r;
    const path=[[-.076,.007,.002],[-.043,-.014,.008],[0,0,.009],[.036,-.013,.008],[.069,.008-firm,.002]];
    mouth(ink,path.map(([x,h,w])=>[r*x,b+r*h,z-.002-.012*(x/.076)**2*r,w*r]));
  }
  // 輪切りの断面を滑らかにつなぐ。頭、顎、手足にまたがる丸い部品の継ぎ目をなくす。
  function mantle(cols,rows,pointAt,paint) {
    const off=part.pos.length/3,grid=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++)grid.push(pointAt(i*tau/cols,j/rows));
    const at=(i,j)=>grid[Math.min(rows,Math.max(j,0))*cols+(i+cols)%cols];
    const u=V(),v=V();
    for(let j=0;j<=rows;j++)for(let i=0;i<cols;i++){
      const p=at(i,j),s=i*tau/cols;
      u.subVectors(at(i,j+1),at(i,j-1));v.subVectors(at(i+1,j),at(i-1,j));
      n.crossVectors(u,v).normalize();
      color.set(paint(s,j/rows,p));
      vertex(color,p,n);
      if(j<rows){
        const a=off+j*cols+i,b=off+j*cols+(i+1)%cols;
        part.idx.push(a,a+cols,b,b,a+cols,b+cols);
      }
    }
  }
  // 首の後ろから鼻先まで。断面は奥行、半幅、口の高さ、上あごと下あごの厚み。
  function profile(c,under,rings) {
    const N=rings.length-1,steps=lite?2:4;
    const cuts=[];
    for(let j=0;j<=N*steps;j++){
      const i=Math.min(N-1,Math.floor(j/steps)),t=j/steps-i;
      cuts.push(rings[i].map((b,l)=>{
        const a=rings[Math.max(i-1,0)][l],c=rings[i+1][l],d=rings[Math.min(i+2,N)][l];
        return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
      }));
    }
    const above=new T.Color(c),below=new T.Color(under),tone=new T.Color();
    mantle(lite?20:44,N*steps,(a,q)=>{
      const [z,w,y,t,b]=cuts[Math.round(q*N*steps)];
      return V(Math.max(.0001,w)*sin(a),y+cos(a)*Math.max(.0001,cos(a)>0?t:b),z);
    },(a,q,p)=>{
      const blend=Math.min(1,Math.max(0,(.026-cos(a))*10))*Math.min(1,Math.max(0,(p.z+.15)*3.3));
      return tone.copy(above).lerp(below,blend);
    });
  }
  // 毛のかたまりは一枚の曲面。外側だけをわずかにうねらせて、輪郭を柔らかく保つ。
  function fleece(c,x,y,z,w,h,d,amp=.037){
    mantle(lite?24:44,lite?14:26,(a,t)=>{
      const b=(.5-t)*(pi-.001),u=cos(b)*sin(a),v=sin(b),l=cos(b)*cos(a);
      const q=1+amp*(.61*sin(9*u+4*l)*cos(9*v-2*u)+.42*cos(8*l+v*3)*sin(8*v+u*2)+.25*cos(6*u+7*l));
      return V(x+u*w*q,y+v*h*q,z+l*d*q);
    },()=>c);
  }
  function collar(c,width,height,z,r,depth,level,waves){
    mantle(lite?30:60,lite?9:15,(a,t)=>{
      const b=t*tau,soft=1+.089*cos(a*waves+sin(a*3)*.38);
      return V((width+cos(b)*r*soft)*sin(a),level+(height+cos(b)*r*soft)*cos(a),z+sin(b)*depth*soft);
    },()=>c);
  }
  function legs(x,z,h,w,c,foot,claws=false,back=z){
    const base=part;
    for(const j of (back?[1,-1]:[1]))for(const s of (j>0?both:[1,-1])){
      joint('leg',s*x,h,j===1?z:-back,null,s*j);
      const wolf=k==='ookami',deer=k==='shika',lamb=k==='sheep',risu=k==='risu';
      const stride=wolf?(j>0?.474:-.294):deer?.151*s*j:risu?.19:k==='kinoko'?.117:back?j*(lamb?.034:.21):0;
      const spread=back?(wolf?.178:lamb?.064:deer?.033:.097):risu?.062:.015;
      const dx=s*spread,ankle=-h+w*.66;
      if(wolf||deer){
        const knee=j>0?.02:-.146;
        line(c,[[0,.017,0,w*.83],[.02*s,-h*.23,knee,w*1.06],[dx*.57,-h*.52,stride*.51,w*.77],[dx,ankle,stride,w*.61]],3);
        orb(wolf?0x676779:0xcddcf2,0,-h*.027,0,w*1.22,h*.57,w*1.21,0,-j*.42);
        if(wolf)for(let i=0;i<3;i++)point(i===0?0x88879a:0xbebac1,s*.114,-h*.17-i*.067,-.093,.069,.203,.085,pi,.89+i*.117);
      }else{
        // 太もも、ひざ、足首は丸みのある一本の形から削り出す。
        mantle(lite?12:20,lite?10:18,(a,t)=>{
          const tilt=t*.89+.11*t*t;
          const diameter=(.976+.151*sin(t*pi*1.7))*(1-Math.max(0,.197-t)**2*25.71);
          return V(dx*t+sin(a)*w*diameter,h*(.49-1.48*t)+w*.51*t*t,stride*tilt+cos(a)*w*diameter*1.08);
        },(a,t)=>!claws&&back&&!lamb&&t>.625?(k==='mokodon'?0xdba577:vanilla):c);
      }
      if(back&&!claws&&!deer){
        mantle(lite?12:20,9,(a,t)=>{
          const radius=Math.sin(.002+(pi-.004)*(.5+.5*Math.sign(t-.5)*Math.abs(2*t-1)**1.8));
          return V(dx+sin(a)*w*.96*radius,-h+w*1.32*(1-t),stride+w*(.097+cos(a)*1.032*radius));
        },()=>foot);
      }else orb(foot,dx,ankle,stride+w*.195,w,w*.67,w*1.23,s*.082,-.06);
      if(claws)for(let i=-1;i<=1;i++){
        const toe=stride+w*(1.24-.19*Math.abs(i));
        orb(foot,dx+i*w*.564,-h+w*.471,toe-w*.262,w*.393,w*.436,w*.596);
        point(wolf?0x594644:vanilla,dx+i*w*.564,-h+.297*w,toe+w*.157,.177*w,.437*w,.198*w,0,1.91);
      }
      
    } part=base;
  }
  // 葉、羽根、毛束。曲線の先を細くし、長い面には葉脈を入れる。
  function quill(c,from,to,w,vein){
    const [x,y,z]=from,[X,Y,Z]=to;
    const a=V(X-x,Y-y,Z-z),l=a.length();
    const mid=t=>[x+a.x*t,y+a.y*t,z+a.z*t];
    const rx=Math.atan2(a.z,Math.hypot(a.x,a.y)),rz=Math.atan2(-a.x,a.y);
    point(c,...mid(.5),w,l*.578,w*.68,rz,rx);
    if(!lite&&vein){
      const path=[.21,.46,.76].map((t,j)=>{const p=mid(t);p[2]+=[.664,.673,.348][j]*w;return [...p,w*[.052,.049,.009][j]];});
      line(vein,path);
    }
  }
  function ear(s,x,y,z,r,c,inside){
    point(c,s*x,y,z,.21*r,.39*r,.144*r,-s*.23);
    point(inside,s*(x-.009*r),y-.01*r,z+.086*r,.121*r,.254*r,.095*r,-s*.23);
  }
  function puff(c,x,y,z,r,loops=false){
    orb(c,x,y,z,r,r*.96,r);
    if(loops&&!lite)curl(0xd7b98e,x,y,z+r*.94,r*.6,.081*r);
  }
  if(['chibimoko','kiramoko','mokodon','sheep'].includes(k)){
    const gold=k==='kiramoko',boss=k==='mokodon',lamb=k==='sheep';
    const coat=boss?0x965030:gold?0xe8a038:lamb?cream:0xc57539,flax=boss?0xd19258:gold?0xffdf76:lamb?0xfffcf2:0xef933c;
    legs(boss?.416:.325,.396,lamb?.265:boss?.502:.405,lamb?.106:boss?.211:.168,lamb?0xddc1a3:coat,0x713c29,false,.452);
    if(lamb) fleece(0xfff2d7,0,.686,-.061,.802,.597,.919,.058);
    else fleece(coat,0,boss?.699:.63,-.083,boss?.759:.632,boss?.598:.527,boss?.89:.692,.055);
    puff(flax,0,.84,-.787,.187,true);
    head(0,lamb?.721:boss?.864:.705,lamb?.662:boss?.746:.615);
    if(lamb){
      fleece(0xfff6e3,0,.047,-.091,.683,.568,.524,.047);
      collar(0xfff4df,.507,.357,.202,.163,.201,-.022,12);
    }else{
      fleece(coat,0,.044,-.067,.561,.498,.513,.013);
      collar(coat,.434,.339,.197,.104,.128,-.019,11);
    }
    const biscuit=lamb?0xffebd4:0xffe8c4;
    orb(biscuit,0,-.069,.201,.456,lamb?.273:.306,.357,0,0,0,.081);
    // 頬の外側の毛束から、額を囲む前髪へ。
    for(const s of both){
      if(!lamb){
        orb(flax,s*.215,.188,.367,.228,.106,.116,-s*.285);
        quill(coat,[s*.4,.134,.298],[s*.359,-.165,.41],.079);
      }
      orb(lamb?0xffead7:vanilla,s*.58,.071,.123,lamb?.203:.273,lamb?.23:.137,.166,lamb?s*.56:-s*.369);
      orb(lamb?0xf8b496:0xe6a973,s*.611,.044,.236,lamb?.086:.166,lamb?.156:.052,.069,lamb?s*.56:-s*.34);
    }
    if(lamb){
      for(let j=0;j<11;j++){
        const a=tau*j/11;
        puff(j%2?0xfff1d9:0xfff8e7,.496*sin(a),.343*cos(a)-.029,.252,.142+.013*cos(3*a),j%3===0);
      }
      for(let j=-2;j<=2;j++)puff(0xfff2d9,.154*j,.256-.025*j*j,.377,.144+.021*cos(j),j===0);
      for(const s of both)orb(0xfff0d6,s*.358,.136,.263,.161,.124,.157,-s*.47);
    }else{
      fleece(flax,0,.334,.224,.468,.166,.235,.042);
      for(const s of both)quill(boss?0x184536:coat,[s*.151,.209,.452],[s*.014,.064,.536],.078);
      if(!boss)for(const s of both)for(let i=0;i<3;i++){
        const x=.067+i*.143,z=.528-.039*i*i;
        quill(i%2?0x70903a:0x396e32,[s*(x-.082),.312-i*.023,z-.028],[s*(x+.072),.216-i*.021,z+.034],.063);
        if(i===1)orb(honey,s*.237,.255,.545,.03);
      }
    }
    face(lamb?.197:.191,lamb?-.077:-.065,.522,boss?.092:lamb?.079:.086,.346);
    button(lamb?-.168:-.171,.546,boss?1.08:.971,true,.003);
    if(lamb){
      for(const s of both){
        line(0x624631,[[s*.066,.44,.21,.04],[s*.23,.52,.146,.052],[s*.4,.46,.17,.058],[s*.51,.336,.193,.04]],2);
        for(let j=0;j<2;j++)blossom(s*(.127+.238*j),.448-.079*j,.446,.132,j===0?0xffca33:0xffdc69);
        for(let j=0;j<5;j++)puff(j%2?0xffedd6:0xfff6e4,s*(.49+.17*sin(j*.71)),.14-.065*j,-.32-.231*j,.215);
        line(0xc28258,[[s*.317,.29,-.113,.11],[s*.542,.362,-.025,.104],[s*.687,.257,.027,.078],[s*.62,.136,.195,.041],[s*.563,.205,.27,.005]],2);
      }
    }else if(boss){
      for(const s of both){
        for(let j=0;j<6;j++){
          const a=j*.126;
          quill([0x245445,0x388157,0x5d9446][j%3],[s*.32,.451-a,.09],[s*(.844+.13*sin(j*.83)),.413-a*1.52,-.618],.185,0x638c53);
          quill(j%2?0x174943:0x316e43,[s*.281,.405-a,.209],[s*(.724+.126*sin(j)),.273-1.39*a,-.149],.145,0x709349);
        }
        // 牛の大きな月形の角、森のぬしの深い緑の襟。
        line(0xf5dda8,[[s*.337,.318,-.065,.17],[s*.576,.428,-.082,.197],[s*.83,.637,-.068,.142],[s*.86,.878,.026,.083],[s*.698,1.076,.147,.004]],3);
        for(let j=0;j<4;j++)quill(j%2?0x396638:0x72a03a,[s*.23,.264-j*.162,.188],[s*(.803-j*.066),.571-j*.319,.229],.172,0x9dbe6c);
        for(let j=0;j<3;j++)point(0xffe1a4,s*(.133*j+.034),-.405+.038*j,.25,.09,.176,.086,s*.22+pi);
        point(0x295644,s*.147,.375,.35,.135,.31,.115,-s*.4);
      }
    }else{
      fleece(flax,0,.402,.013,.441,.196,.435,.043);
      // 前髪に落ちる葉の影。実は葉の付け根だけに置く。
      for(const s of both){
        quill(0x5c882e,[s*.011,.407,.43],[s*.252,.344,.491],.067,0x9aaf47);
        quill(0x487532,[s*.14,.394,.413],[s*.395,.308,.359],.071);
        orb(0xf3a425,s*.151,.341,.459,.035);
      }
      // 葉っぱの下からのぞく小角。金色の子は、双葉ではなく星の冠。
      for(const s of both){
        line(0xffe3af,[[s*.383,.253,.164,.109],[s*.49,.386,.175,.098],[s*(gold?.586:.506),gold?.679:.548,.193,.009]],2);
        if(gold)quill(0xf3b12c,[s*.123,.409,.159],[s*.371,.733,.158],.094,cream);
        else for(let i=0;i<3;i++)puff(i%2?0xdb8843:0xe6984d,s*(.132+.145*i),.374-i*.051,.295,.119);
      }
      if(gold){star(0,.636,.175,.237);crystal(0xfff7c4,0,.63,.259,.041,.092);}
      else sprout(0,.494,.078,.535);
      for(let j=0;j<14;j++){
        const a=tau*j/14;
        point(j%2?0x377644:0x78a534,.496*sin(a),.327,.385*cos(a),.086,.179,.083,1.22,.12,-a);
        quill(j%2?0x396136:0x729440,[.351*sin(a),.338,.326*cos(a)],[.551*sin(a+.38),.273,.473*cos(a+.38)],.079);
        if(j%2===0)orb(honey,.498*sin(a),.32,.453*cos(a),.036);
      }
      if(gold)crystal(0x85debe,0,.309,.566,.085,.119);
      orb(0x69452b,0,-.44,.303,.121,.094,.076);
      orb(honey,0,-.433,.368,.114);
      orb(vanilla,-.04,-.392,.461,.028);
    }
  }
  if(k==='usagi'){
    const fleece0=0xffead3,tip=0xffbcab;
    legs(.171,.072,.283,.129,fleece0,0xffe1bb,false,0);
    orb(fleece0,0,.375,0,.331,.326,.278,0,0,0,.12);
    orb(0xfff8ec,0,.374,.174,.272,.249,.128);
    puff(white,.212,.277,-.24,.147);
    for(const s of both){
      orb(0xffedda,s*.248,.409,.183,.092,.199,.101,-s*.39);
      quill(0x538958,[0,.51,.323],[s*.19,.553,.34],.05);
    }
    blossom(0,.5,.329,.105,0xff916f);
    head(0,.81,.052);orb(fleece0,0,0,.041,.465,.386,.381,0,0,0,.178);
    orb(0xfff5e3,0,-.119,.24,.336,.201,.182);
    face(.173,-.009,.399,.067,.369);button(-.108,.429,.86,true);
    for(const s of both){
      const base=part;
      joint('ears',s*.18,.247,-.013,base,s);
      if(s>0){
        orb(fleece0,.063,.258,-.027,.139,.386,.099,-.244);
        orb(tip,.067,.291,.03,.082,.278,.062,-.244);
      }else{
        line(fleece0,[[0,0,0,.101],[-.14,.282,-.01,.115],[-.33,.33,.01,.114],[-.466,.157,.123,.096]],2);
        orb(fleece0,-.466,.148,.125,.101,.11,.104);
        line(tip,[[0,.043,.094,.018],[-.146,.259,.083,.056],[-.291,.325,.095,.059],[-.461,.17,.211,.024]]);
      }
      part=base;
    }
    blossom(.226,.271,.232,.16,0xee8568);
    quill(0x89b35c,[.24,.251,.193],[.48,.401,.193],.063);
  }
  if(k==='risu'){
    const coat=0xb65324, light=0xea8739;
    legs(.235,.079,.309,.159,coat,0x853d1e,false,0);
    for(const d of both)orb(coat,d*.263,.302,-.127,.214,.314,.234,d*.18,-.39);
    orb(light,0,.488,.02,.421,.426,.366);orb(vanilla,0,.485,.183,.318,.351,.24);
    joint('tail',0,.32,-.23);
    const wave=[[0,.027,.018,.16],[-.205,.003,-.218,.193]];
    const ridge=[];
    for(let j=0;j<=39;j++){
      const u=.195*j,r=.586-j*.0131,d=.192+.088*sin(u*.56);
      const x=-.5-.881*r*sin(u),y=.652-1.08*r*cos(u),z=-.393-.47*r*sin(u);
      wave.push([x,y,z,j===39?.022:d]);
      if(j>1&&j<35)ridge.push([x-.49*d,y,z+.879*d,.021]);
    }
    line(coat,wave,2);orb(coat,-.44,.604,-.402,.225,.459,.433,0,.02,.656);
    line(0x813219,ridge);
    for(let j=0;j<3;j++)quill(j%2?0xd9752c:0xe68138,[-.51,.874,-.348],[-.845+j*.166,1.423-j*.052,-.526],.111);
    part=trunk;
    orb(0xbb6b27,0,.489,.527,.216,.286,.185,.38);
    orb(0x663420,-.056,.623,.544,.237,.132,.214,.38);
    orb(ink,-.122,.758,.55,.036,.096,.038,.56);
    for(const s of both){
      orb(coat,s*.282,.597,.343,.123,.207,.129,-s*.43);
      orb(light,s*.21,.55,.574,.105,.093,.094);
    }
    for(let i=-3;i<=3;i++)orb(0x8c4c23,i*.052-.041,.626-i*.021,.742-.009*i*i,.028,.076,.019,-.57);
    head(0,1.044,.273);
    orb(light,0,0,0,.486,.404,.384);
    orb(0xffe3b5,0,-.114,.202,.469,.259,.25,0,0,0,.105);
    for(const s of both){
      quill(0xb7511f,[s*.112,.206,.284],[0,.072,.437],.065);
    }
    for(const s of both){
      ear(s,.285,.321,-.065,.623,coat,0xdf9864);
      for(let j=0;j<3;j++)point(vanilla,s*(.387-.033*j),-.052-.075*j,.135,.062,.164,.102,-s*1.23);
    }
    for(let j=-1;j<=1;j++)quill(j?0xba5924:0xffb356,[.071*j,.173,.308],[.127*j,.448-.055*Math.abs(j),-.312],.068);
    for(const s of both)for(let i=0;i<3;i++)orb(0x99501e,s*(.301+i*.023),-.089-.029*i,.38-.013*i,.012);

    face(.177,-.044,.426,.082,.293);
    button(-.14,.457,.939,true,.012);
  }
  if(k==='kinoko'){
    orb(0xd43b2a,0,.654,.063,.384,.086,.343);orb(honey,.147,.612,.366,.066);
    legs(.216,.053,.347,.162,vanilla,0xa36338,false,0);
    orb(cream,0,.477,0,.391,.442,.32,0,0,0,.17);
    for(const s of both){orb(vanilla,s*.357,.481,.132,.118,.212,.111,s*.32);orb(cream,s*.411,.367,.205,.113);}
    head(0,.844,.084);
    orb(cream,0,0,.087,.53,.359,.411);
    face(.195,-.035,.469,.08,.339);
    button(-.142,.472,1.122,false);
    orb(0xd13c22,0,.496,-.071,.848,.446,.773,0,0,0,.291);
    shape(new T.TorusGeometry(.752,.104,10,44),0xb52b16,0,.304,-.071,1,.932,.887,0,pi/2);
    orb(0xffd390,0,.2,-.035,.792,.126,.699);
    for(let j=0;j<22;j++){
      const a=j*tau/22;orb(0xe8bf85,.552*sin(a),.129,.493*cos(a)-.05,.035,.025,.181,0,-.19,a);
    }
    // 水玉は傘の表面に沿って焼き付ける。
    for(let j=0;j<12;j++){
      const a=tau*(j+.35)/(j<8?8:4),phi=j<8?.306+.055*sin(j*3.7):1.034+.076*sin(j*2.4);
      const rw=j<8?.219:.267,rh=j<8?.27:.199,off=part.pos.length/3,N=lite?12:26;
      for(let i=0;i<=4;i++)for(let f=0;f<N;f++){
        const ang=tau*f/N,u=a+cos(ang)*rw*i/4,b=phi+sin(ang)*rh*i/4;
        const rad=(1-.291*sin(b))*cos(b);
        n.set(sin(u),1.82*(Math.tan(b)+.291*cos(b)/(1-.291*sin(b))),cos(u)).normalize();
        vertex(color.set(0xffefc7),V(.85*rad*sin(u),.496+.447*sin(b),-.071+.775*rad*cos(u)).addScaledVector(n,.009),n);
        if(i<4){
          const a=off+i*N+f,b=off+i*N+(f+1)%N;
          part.idx.push(a,a+N,b,b,a+N,b+N);
        }
      }
    }
  }
  if(k==='drop'){
    head(0,.498,0);
    mantle(lite?24:44,lite?16:30,(a,q)=>{
      const h=Math.cos(q*(pi-.0001)),v=Math.sin(q*(pi-.0001))*(1-.73*h);
      return V(.49*v*sin(a)-.122*Math.max(0,h)**2,.161+.649*h,.48*v*cos(a));
    },(a,q)=>q>.644?0x549bd7:q>.51?0x5bb5eb:0x85dbf7);
    face(.215,-.098,.537,.102,.404);
    mouth(0x132444,[[-.062,-.261,.576,.003],[0,-.24,.578,.011],[.061,-.254,.577,.002]]);
    orb(white,-.293,.285,.337,.058,.169,.045,-.57,-.639,-.29);
    orb(0xb6ffff,-.378,.132,.326,.038);
    // 小さな睡蓮の葉。扇形の切れ込みを残す。
    line(0x3e8b64,[[-.109,.744,0,.036],[-.121,.848,.005,.028],[-.049,.889,.003,.023]]);
    for(let j=0;j<9;j++){
      const a=.51+j*.648;
      orb(j%2?0x70b95a:0x589f59,-.076+.177*sin(a),.868-.049*sin(a),.173*cos(a),.123,.033,.217,-.22,.044,a);
    }
    blossom(-.231,.961,.034,.103,0xff9cb8);
    orb(white,.329,.078,.36,.022);
    shape(new T.TorusGeometry(.492,.038,6,36),0x97e7f7,0,-.406,0,1,.928,.51,0,pi/2);
    for(const s of both){
      for(let j=0;j<3;j++){
        const r=.082-.021*j;orb(0x53daff,s*(.548+.072*j),-.355+.163*j,.162+j*.038,r,r*1.32,r,s*.52);
        orb(white,s*(.548+.072*j)-r*.34,-.355+.163*j+r*.42,.162+j*.038+r*.84,r*.252);
      }
    }
  }
  if(k==='ookami'||k==='shika'){
    const deer=k==='shika',fur=deer?0xc8dffe:0x76788c,flax=deer?0xfff5de:0xc9c5bd,tips=deer?0x887d78:0x49465b;
    legs(.263,.519,deer?.904:.569,deer?.09:.153,flax,deer?tips:flax,!deer,.494);
    const y=deer?1.039:.785;
    orb(fur,0,y,0,.424,.392,.898,0,deer?0:.21);
    if(!deer)for(const s of both){
      for(let i=0;i<6;i++){
        const X=.095+.138*(i%3),Z=.312-.336*(i%2),h=1.127-.057*(i%3);
        quill([0x6a667a,0x898798,0x747788][i%3],[s*X,h-.113,Z],[s*(X+.082),h+.214-.075*(i%3),Z-.68],.166,0xabaabc);
      }
    }
    orb(flax,0,y-.09,.05,.364,.31,.766);
    orb(flax,0,y+(deer?.281:.075),.546,.354,deer?.629:.415,.33,0,.306);
    for(const s of both){
      if(deer){
        for(let j=0;j<5;j++)orb(white,s*(.372-j*.012),y+.114+sin(j*2)*.064,.183-j*.144,.038,.046,.061);
        line(0xffebae,[[s*.31,y-.02,.45,.013],[s*.408,y,0,.019],[s*.371,y-.072,-.334,.024],[s*.254,y+.061,-.656,.009]]);
      }
      for(let j=0;j<5;j++)point(deer?cream:j%2?flax:fur,s*(.32-.045*j),y+.287-.098*j,.339+j*.093,.132,.332,.142,-s*(1.18+.425*j),-1);
    }
    if(deer){
      for(const s of both)quill(0xfff4db,[s*.087,1.485,.694],[s*.21,.834,.907],.089);
    }
    joint('tail',0,y+.076,-.683);
    if(deer){
      for(let j=-1;j<=1;j++)quill(j===0?0xffdb99:cream,[0,.112,0],[.153*j,-.189+j*.084,-.838],.133);
    }else{
      line(fur,[[0,.129,0,.19],[-.218,.265,-.367,.24],[-.566,.163,-.615,.231],[-.721,-.026,-.787,.085]],3);
      for(let j=-1;j<=1;j++)quill(j===0?0xf7e6cf:flax,[-.437+.081*j,.169,-.533],[-.761+j*.127,-.169-j*.124,-.995],.142);
    }
    head(0,y+(deer?.782:-.138),deer?.811:.941);
    profile(fur,0xffedcf,[
      [-.469,.001,0,.002,.002],[-.32,.332,.012,.32,.29],[-.06,.438,-.027,.449,.359],
      [.18,.411,-.087,.45,.266],[.353,.32,-.127,.371,.147],[.435,.207,-.143,.268,.091],
      [.547,.164,-.147,.182,.081],[.716,.119,-.144,.118,.062],[.774,.064,-.134,.073,.036],[.791,.003,-.12,.003,.003]
    ]);
    for(const s of both){
      if(deer){
        quill(flax,[s*.196,.081,.024],[s*.724,.246,-.115],.122);
        quill(0xe9b5ab,[s*.276,.109,.104],[s*.632,.206,-.035],.068);
      }else {
        ear(s,.317,.346,-.039,.962,tips,0xe79c80);
        quill(0xeee4d2,[s*.242,-.098,.309],[s*.577,-.036,-.251],.116);
        quill(0xdfd7ca,[s*.228,-.169,.282],[s*.541,-.207,-.123],.104);
        quill(0xabaabc,[s*.19,.123,.291],[s*.491,.171,-.161],.085);
        quill(0x79768a,[s*.063,.117,.438],[s*.37,.324,-.218],.128);
      }
      if(deer){
        const b=0xffebc8;
        line(b,[[s*.176,.276,-.086,.098],[s*.344,.562,-.126,.075],[s*.761,.748,-.202,.071],[s*1.186,.983,-.25,.065],[s*1.099,1.338,-.231,.002]],3);
        for(let j=0;j<3;j++){
          const x=.395+j*.208,h=.571+j*.107;
          line(white,[[s*x,h,-.143,.066],[s*(x-.104),h+.207,-.13,.042],[s*(x-.052),h+.449,-.092,.002]],2);
        }
      }else for(let j=0;j<5;j++){
        quill(j%2?fur:0xafaebc,[s*.242,.226-j*.094,.089],[s*(.542-j*.037),.433-j*.206,-.551],.139,0xd0cad1);
      }
    }
    if(deer){
      for(const s of both){
        line(0xffce75,[[s*.201,.288,-.024,.038],[s*.269,.612,.022,.046],[s*.113,.917,.006,.011]]);
        for(let i=0;i<3;i++)quill(i===1?0xf9d794:0xffedbd,[s*(.367+.257*i),.62+.154*i,-.214],[s*(.486+.277*i),.826+.143*i,-.275],.055);
        crystal(0xffc24f,s*.93,.805,-.16,.043,.111);
      }
      crystal(0xffc24f,0,.187,.455,.085,.132);
    }
    else{
      for(let j=-1;j<=1;j++)quill(j?0x8e88a1:0xddd5cb,[.092*j,.23,.35],[.243*j,.487,-.35],.104);
      for(const s of both){
        quill(0xfeeac9,[s*.13,.168,.331],[0,.062,.556],.047);
        quill(0x505069,[s*.346,.178,.188],[s*.673,.171,-.162],.149);
        quill(0xe0d9cc,[s*.35,-.095,.231],[s*.667,-.228,-.061],.127);
      }
    }
    face(.242,.023,.393,deer?.077:.093,.557);
    orb(nose,0,-.07,.764,deer?.058:.077,deer?.037:.048,.048,0,0,0,-.31);
    mouth(ink,[[-.195,-.141,.464,.002],[-.123,-.144,.715,.007],[0,-.139,.786,.009],[.123,-.144,.715,.007],[.195,-.141,.464,.002]]);
  }

  // 炎・ゆらめき・氷晶・雲。背びれ、翼としっぽのシルエットも変える。
  const dragons={
    hidora:[0xe46325,0xb4341b,0xffc52f,0xff8025,0xffe7a5],
    yamidora:[0x9553b5,0x562778,0xef8cff,0xb16afa,0xffd9be],
    kiradora:[0x78a4c6,0x324373,0x6ecaff,0xe6fcff,0xe1f2fa],
    moyadora:[0x8cb971,0x44604a,0xffffff,0xede0bc,0xfff1c8],
    honoo:[0x54495b,0x3a2732,0xff5e12,0xf34417,0xffbd5c]
  };
  if(dragons[k]){
    const [skin,dark,tip,wing,belly]=dragons[k],elder=k==='honoo',ice=k==='kiradora',cloud=k==='moyadora',plum=k==='yamidora';
    const H=elder?1.57:plum?1.1:cloud?1.045:ice?.94:1,neck=elder?.525:plum?.355:0;
    legs(elder?.436:ice?.382:.316,elder?.502:.352,(cloud?.468:.518)*H,plum?.148:elder?.225:ice?.19:.163,skin,elder?0x494154:skin,true,elder?.603:.447);
    orb(skin,0,.57*H,-.057,elder?.559:ice?.511:.474,(cloud?.456:.427)*H,plum?.824:.791);
    orb(belly,0,.475*H,.131,.389,.337*H,.724);
    if(plum){
      orb(skin,0,.98,.517,.242,.532,.246,0,.51);
      for(let i=0;i<4;i++)orb(belly,0,.652+.114*i,.69+i*.056,.196-i*.014,.112,.12);
    }
    if(elder){
      orb(skin,0,1.282,.437,.39,.776,.383,0,.33);
      mantle(lite?16:28,24,(a,q)=>{
        const r=cos((pi*.5-.001)*(2*q-1)*Math.abs(2*q-1));
        return V(r*(.219+.094*q)*sin(a),1.784-1.378*q,.886-.351*q+.227*r*cos(a));
      },(a,q)=>Math.round(q*24)%4===0?0xf0a54b:belly);
      for(const s of both)for(let i=0;i<5;i++){
        quill(i%2?0x7c3d37:0x513340,[s*.104,1.929-i*.184,.519-i*.067],[s*.331,1.77-i*.188,.195-i*.096],.102);
        quill(i%2?0xfbb33f:0xffd176,[s*.074,1.704-i*.181,.862-i*.048],[s*.245,1.459-i*.184,.952-i*.054],.131);
      }
    }
    function crest(x,y,z,r,rx,rz=0){
      if(ice){
        crystal(tip,x,y,z,r*.38,r,rz,rx);
        if(!lite)crystal(white,x-r*.076,y+r*.188,z+r*.166,r*.135,r*.65,rz,rx);
      }else if(cloud)puff(cream,x,y,z,r*.68,true);
      else{
        point(plum?0x9343bf:0xcb2b1b,x,y,z,r*.361,r,r*.43,rz,rx);
        point(tip,x,y+.089*r,z+.248*r,r*.259,r*.802,r*.28,rz,rx);
        if(!lite)point(plum?0xffc3ff:0xffde4f,x,y+r*.087,z+.43*r,r*.147,r*.498,r*.183,rz,rx);
      }
    }
    if(!lite){
      for(const s of both){
        const tint=ice?0xccf0fc:elder?0xff732d:cloud?0xd6e2aa:plum?0xea98ea:0xffb44b;
        const ribbon=[];
        for(let j=0;j<=15;j++){
          const th=j*.427,rad=.194-j*.01,x=.184+rad*cos(th),y=rad*sin(th);
          ribbon.push([s*(.467*Math.sqrt(Math.max(.03,1-x*x/.679-y*y/(.427*H)**2))+.006),.57*H+y,x-.057,.016-j*.0006]);
        }
        line(tint,ribbon,0);
      }
    }
    for(let j=0;j<5;j++)crest(0,H*(.999-.026*j*j),.086-j*.218,.329-.029*j,-.6-.178*j);
    for(const s of both){

      if(ice){
        for(let j=0;j<4;j++)crest(s*.337,.937-j*j*.012,.057-j*.179,.517-j*.031,-.625,-s*.609);
        for(let j=0;j<4;j++)crystal(j%2?0xc3f4f7:0xa7e0ff,s*.493,.68-.022*j,.127-.175*j,.111,.233,-s*.85,-.641);
        continue;
      }
      if(plum){
        for(let j=0;j<5;j++)quill(j%2?0xc66de6:0x9049ba,[s*.26,.814,.291-j*.128],[s*.47,1.098-j*.068,-.162-j*.148],.103);
        continue;
      }
      const size=elder?1.83:cloud?.823:.716;
      joint('wing',s*.297,.808*H,.057,null,s);
      // The clouds have quilted wing scallops instead of bat webbing.
      if(cloud){
        for(let j=0;j<4;j++){
          const a=.887-.297*j;
          orb(j%2?0xf4e2b2:0xfff1ce,s*.478*cos(a),.462*sin(a),-.11-j*.043,.134,.474-j*.033,.103,s*(a-pi/2),0,0,.238);
          puff(j%2?0xfff8e7:cream,s*.331*cos(a),.314*sin(a),.004-j*.029,.149,j%2===0);
        }continue;
      }
      const pt=(x,y,z)=>[s*size*x,size*y,size*z],arm=pt(.417,elder?.756:.643,-.227);
      const tips=[pt(.101,.046,-.238),pt(.456,.083,-.436),pt(.94,.139,-.59),pt(1.298,elder?.369:.39,-.632)];
      line(dark,[[0,0,0,.091],[...pt(.21,.446,-.096),.078*size],[...arm,.061*size],[...pt(.841,elder?.724:.628,-.426),.046*size],[...tips[3],.008]],3);
      if(elder){
        quill(0x8f3528,arm,pt(.978,.893,-.384),.098);
        quill(0xe96725,pt(.474,.759,-.189),pt(.951,.873,-.349),.042);
      }
      const arc=pt(.841,elder?.724:.628,-.426);
      const n0=part.pos.length/3;
      for(const p of [arm,arc,tips[3]])vertex(color.set(wing),V(...p),V(0,.41,.89));
      part.idx.push(n0,n0+1,n0+2,n0,n0+2,n0+1);
      for(let j=0;j<3;j++){
        const lo=tips[j],hi=tips[j+1];
        const border=[];
        for(let i=0;i<=6;i++){
          const u=i/6,b=lo.map((v,l)=>v+(hi[l]-v)*u);
          b[1]+=.139*sin(pi*u)*size;border.push(b);
        }
        for(let i=0;i<6;i++){
          const o=part.pos.length/3;
          for(const [p,col] of [[arm,elder?0xffb826:tip],[border[i],elder?0xb92d16:wing],[border[i+1],elder?0xd63c16:wing]])vertex(color.set(col),V(...p),V(0,.21,.96));
          part.idx.push(o,o+1,o+2,o,o+2,o+1);
        }
        line(dark,[[...arm,.039*size],[...lo,.003]],1);
        if(elder||!lite){
          const a=arm,b=border[3];
          const path=[.04,.33,.58,.74,.92].map((u,f)=>[a[0]+(b[0]-a[0])*u+s*.043*sin(f*2),a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u+.016,f===4?.003:.025]);
          line(elder?honey:cloud?0xfff1c7:0xfab03f,path);
        }
      }
      point(belly,arm[0],arm[1]+.069*size,arm[2],.059*size,.123*size,.062*size,-s*.272);
    }
    joint('tail',0,.607*H,-.514);
    const end=plum?.88:elder?.295:cloud?.149:.124,tx=elder?-1.033:plum?-.759:-.466;
    if(plum){
      line(skin,[[0,0,0,.25],[-.21,-.136,-.481,.184],[-.432,-.075,-.986,.147],[-.59,.243,-1.181,.12],[-.654,.65,-1.082,.098],[tx,end,-.787,.056]],5);
      for(let j=0;j<7;j++){
        const a=pi*(.065+j*.118),y=.386+.565*cos(a),z=-.789-.407*sin(a);
        quill(j%2?0xb16ae4:0x8d41bb,[-.594,y,z],[-.656,y+.324*cos(a),z-.28*sin(a)],.104);
      }
    }else{
      const tail=elder?[[0,.02,0,.271],[-.12,-.251,-.453,.209],[-.434,-.594,-1.059,.149],[-.923,-.603,-1.124,.113],[-1.186,-.333,-1.039,.091],[tx,end,-.787,.054]]
                      :[[0,.061,0,.221],[-.147,-.138,-.329,.179],[-.351,-.145,-.689,.13],[tx,end,-.787,.068]];
      line(skin,tail,5);
      if(elder)for(let j=0;j<4;j++){
        const [x,y,z]=tail[j+1];
        quill(0xf04a14,[x,y,z],[x-.077,y+.114,z-.297],.078,0xff9319);
      }
    }
    crest(tx,end,-.786,elder?.485:.296,.38,-.141);
    for(const s of both)crest(tx+s*.115,end-.072,-.828,elder?.352:.193,-.18,-s*.448);
    if(elder){
      quill(honey,[tx-.069,end-.23,-.703],[tx-.101,end+.183,-.383],.129);
      quill(0xff4513,[tx-.163,end-.226,-.877],[tx-.281,end+.258,-.702],.098);
    }
    head(0,(plum?.881:.873)*H+neck,.818+neck*.201);
    const long=elder||plum, snout=elder?.777:plum?.736:cloud?.572:ice?.619:.613;
    profile(skin,belly,[
      [-.477,.001,-.061,.001,.002],[-.337,.325,-.023,.298,.282],[-.072,.461,-.072,.479,.331],
      [.15,.451,-.109,.483,.289],[.306,.381,-.15,.453,.229],[.408,.295,-.179,.351,.175],
      [snout*.793,.274,-.183,.257,.149],[snout*.955,.184,-.175,.192,.099],
      [snout,.075,-.157,.112,.039],[snout+.012,.001,-.116,.003,.004]
    ]);
    mouth(ink,[[-.346,-.15,.356,.002],[-.277,-.177,snout*.79,.008],[-.178,-.176,snout*.963,.009],[0,-.165,snout+.007,.01],[.178,-.176,snout*.963,.009],[.277,-.177,snout*.79,.008],[.346,-.15,.356,.002]]);
    for(const s of both){
      if(elder)point(vanilla,s*.231,-.194,.732,.033,.075,.038,pi);
      orb(dark,s*.118,-.054,snout-.019,.026,.014,.026,-s*.386);
      for(let j=0;j<3;j++)point(j%2?dark:skin,s*.382,.119-.113*j,-.04,.119,.256,.167,-s*(1.22+j*.42),-1.3);
      line(elder?dark:belly,[[s*.29,.234,-.066,.115],[s*.41,.427,-.301,.089],[s*.43,.589,-.531,.003]],3);
      if(!cloud){
        for(let j=0;j<3;j++)quill(ice?0xb6d7eb:j%2?skin:dark,
          [s*.289,.311-.129*j,.153],[s*(.557+.034*j),.535-j*.172,-.482],.117);
        if(!ice)for(let j=0;j<2;j++)quill(j?tip:dark,[s*.241,.251-j*.126,.177],[s*.472,.741-j*.269,-.57],.144,belly);
      }
      for(let j=0;j<2;j++)crest(s*(.234+j*.094),.382-.08*j,-.035-j*.157,.419-j*.038,-1.07,-s*.39);

      quill(elder?0x4a3541:skin,[s*.15,.112,.419],[s*.434,.269,-.172],.084);

    }
    crest(0,.482,-.111,.526,-1.017);
    if(!cloud)quill(ice?0x8acbff:elder?honey:tip,[0,.201,.286],[0,.698,-.474],.13,cream);
    if(k==='hidora'){
      // Three curved flame locks sweep up from a broad forehead.
      for(let j=-1;j<=1;j++){
        const y=.887-.154*Math.abs(j);
        line(0xdc3c20,[[j*.126,.257,.21,.127],[j*.188,.487,.016,.141],[j*.185+.066,.693,-.146,.088],[j*.21-.055,y,-.228,.003]],2);
        quill(0xffb828,[j*.123,.296,.308],[j*.18+.061,y-.183,-.065],.093);
      }
      for(const s of both)orb(0xffbc62,s*.335,-.11,.362,.092,.034,.028,s*.17,0,s*.75);
    }else if(plum){
      // Long lantern-like ears and pendants are carried on the head joint.
      for(const s of both){
        quill(0x723090,[s*.211,.196,.114],[s*.885,.487,-.016],.15);
        quill(0xf2acff,[s*.321,.249,.211],[s*.799,.46,.071],.075);
        line(0xf8d885,[[s*.669,.356,.067,.019],[s*.655,.182,.065,.013]]);
        crystal(0xffd069,s*.657,.131,.07,.051,.107);
      }
      crystal(0xffcd8e,0,.247,.379,.071,.132,0,-.75);
    }else if(ice){
      // A fan of pale faceted ice plates frames the jaw.
      for(const s of both)for(let j=0;j<3;j++)crystal(j%2?0x8bd1ff:0xc9ebff,s*(.519-.041*j),.202-.159*j,.051-j*.051,.09,.282,-s*(.96+.393*j),-.312);
      crystal(white,0,.37,.297,.101,.356,0,-.728);
    }else if(cloud){
      for(let j=-2;j<=2;j++){
        const r=.239-.017*Math.abs(j),x=.204*j,y=.476-.037*j*j;
        puff(cream,x,y,.041,r);curl(0xd7b88b,x,y,.049+r,r*.693,r*.061);
      }
      for(const s of both)quill(0x609048,[s*.334,.138,.096],[s*.777,.478,-.023],.106,vanilla);
    }else{
      // A broad molten crown and hanging collar of ember plates.
      for(const s of both){
        line(0x452438,[[s*.212,.263,-.055,.134],[s*.453,.538,-.354,.124],[s*.647,.608,-.66,.074],[s*.689,.976,-.866,.003]],3);
        for(let j=0;j<3;j++)quill(j===0?0xf8c341:j===1?0xff6418:0xbf3121,[s*.266,.131-.111*j,.197],[s*(.823-.029*j),.368-j*.297,-.33],.13);
      }
    }
    if(elder){
      for(const s of both){
        quill(0xff9d18,[s*.132,.336,.199],[s*.142,.714,-.708],.12,0xffdc75);
        quill(0xab3e22,[s*.222,.297,.097],[s*.393,.696,-.85],.116);
      }
    }
    if(elder)for(let j=0;j<3;j++)crystal(tip,0,.386-j*.084,.261+j*.065,.057,.115,0,-.671);
    face(.28,.039,.379,elder?.097:plum?.101:.119,.627);
  }
  if(k==='kirikabu'){
    const bark=0x89432b,oak=0xb36c36;
    legs(.444,.358,.433,.266,bark,oak,false,.373);
    for(const s of both){
      for(let j=0;j<3;j++){
        const a=j*1.31;
        line(j%2?0x754126:0x99572d,[[s*.451,.778,.34*cos(a),.138],[s*.61,.466,.46*cos(a),.128],[s*.919,.154,.597*cos(a),.124],[s*1.048,.056,.661*cos(a),.018]],3);
      }
    }
    head(0,1,0);
    // Uneven tree rings flare into spreading roots; the bark and grooves share the same winding.
    mantle(lite?65:104,lite?9:18,(a,q)=>{
      const t=a+.024*sin(2*a+q*4);
      const radius=.648+.124*q+.189*q**4+.034*Math.cos(13*a);
      return V(radius*sin(t),.654-1.31*q+.047*Math.cos(4*a)*Math.pow(1-q,3),radius*cos(t));
    },(a,q)=>Math.cos(13*a)<-.72?0x70361f:Math.cos(5*a+q*.3)>.036?0xb86736:0x98512c);
    for(const s of both){
      orb(0x663623,s*.258,.071,.704,.206,.191,.073,s*.13,0,s*.3);
      quill(0xc98645,[s*.119,.186,.734],[s*.441,.298,.564],.059);
      for(let j=0;j<4;j++)quill(j%2?0x91b740:0x4d8135,[s*(.37+.07*j),.51,.163],[s*(.46+.086*j),.84-.09*j,.251],.081);
    }
    orb(0xe89c58,0,.634,0,.681,.052,.681);
    for(let j=1;j<=4;j++)shape(new T.TorusGeometry(.127*j,.011,4,24),0xb8622f,0,.686-j*j*.0011,0,1,1,1,0,pi*.5);
    line(bark,[[0,.62,0,.077],[-.063,.855,.047,.048],[0,.987,.082,.032]]);
    sprout(0,.887,.063,.842);
    line(0x7c502d,[[-.21,.581,-.15,.052],[-.36,.731,-.182,.038],[-.579,.783,-.153,.014]]);
    orb(0xe58526,-.554,.801,-.125,.186,.132,.139, .256);
    orb(0xffde9f,-.523,.896,-.043,.051,.024,.038);
    for(let j=0;j<(lite?16:38);j++){
      const a=j*2.39,d=.677+.194*sin(a*4);
      quill(j%2?0x567638:0x86973b,[.794*sin(a),-.642,.794*cos(a)],[d*sin(a),-.286+.124*cos(11*a),d*cos(a)],.071);
    }
    for(const s of both){
      for(let i=0;i<8;i++)puff(i%3?0x5d8525:0x8bbb3a,s*.77*sin(.42*i),-.464+.073*cos(i*7),.776*cos(.42*i),.15);
      joint('bough',s*.64,-.05,0,part,s);
      line(oak,[[0,0,0,.24],[s*.432,.082,0,.223],[s*.632,.281,.073,.167],[s*.659,.747,.102,.082]],3);
      line(bark,[[s*.47,.213,.051,.114],[s*.379,.427,.11,.079],[s*.398,.566,.085,.003]]);
      sprout(s*.65,.664,.105,.42);sprout(s*.385,.49,.126,.26);
      part=part.parent;
    }
    for(let j=0;j<2;j++){
      orb(vanilla,-.553-j*.126,-.303-j*.123,.742,.059,.131,.077);
      orb(0xf09025,-.562-j*.124,-.199-j*.12,.74,.151,.104,.139);
    }
    if(!lite)for(let j=0;j<6;j++){
      const x=-.566+.086*sin(j*1.047);
      orb(vanilla,x,-.121+.036*cos(j*1.047),.783,.028,.018,.024);
    }
    face(.256,.072,.768,.129,.337);
    button(-.12,.764,1.593,false,.012);
  }
  if(k==='kame'||k==='suiren'){
    const frog=k==='suiren',skin=frog?0x279479:0x879441;
    legs(frog?.643:.582,.419,.508,frog?.211:.249,skin,skin,!frog,.41);
    if(frog){
      for(const s of both){
        orb(0x287353,s*.647,.471,-.394,.346,.424,.472,s*.274);
        for(let j=-1;j<=1;j++){
          orb(0x439d78,s*(.717+j*.12),.08,.816-.016*j*j,.098,.064,.17,0,0,s*j*.266);
          orb(0xffcb67,s*(.717+j*.156),.067,.938-.016*j*j,.059,.044,.076);
        }
      }
      for(let j=0;j<6;j++){
        const a=j*tau/6;
        orb(j%2?0x4d923a:0x8eae3b,.547*sin(a),.926+.038*sin(a),-.312+.412*cos(a),.416,.073,.496,.176,-.21,a);
      }
    }
    orb(skin,0,.531,-.111,.819,.533,.846);
    orb(vanilla,0,.384,.238,.606,.326,.599);
    if(!frog){
      mantle(lite?36:84,lite?15:25,(a,q)=>{
        const phi=(.5-q)*3.14, v=cos(phi)*(1+.023*cos(a*12));
        return V(.97*v*sin(a),.73+.559*sin(phi),-.219+1.028*v*cos(a));
      },(a,q)=>cos(a*12)<-.88||q>.54?0x654d39:cos(a*6)>.08?0x9d8254:0x947044);
      for(let j=0;j<12;j++){
        const a=j*tau/12;
        orb(j%2?0x86714b:0x726246,.839*sin(a),.91+.031*cos(a*3),-.22+.91*cos(a),.271,.223,.171,0,-.437,a);
        orb(j%3?0x6c9634:0x8ead3d,.818*sin(a),1.038,-.22+.894*cos(a),.246,.134,.134,0,-.483,a);

        orb(j%2?0x779231:0x57732a,.637*sin(a),1.112,-.22+.674*cos(a),.186,.059,.161,0,-.572,a);
        if(j%3===0)blossom(.667*sin(a),1.198,-.128+.694*cos(a),.069,vanilla);
      }
      orb(0x718729,0,1.197,-.221,.704,.159,.646);
      line(0x724029,[[0,1.168,-.231,.155],[-.091,1.426,-.264,.115],[.064,1.632,-.258,.094],[.104,1.757,-.29,.047]],3);
      for(const s of both){
        line(0x66402b,[[0,1.475,-.231,.108],[s*.236,1.492,-.242,.052],[s*.482,1.621,-.226,.02]]);
        for(let i=0;i<5;i++)puff(0x759236,s*(.656+.075*sin(i)),1.068+.086*cos(i),-.07+i*.107,.104);
        for(let j=0;j<2;j++){
          orb(0xf8d899,s*(.541+.145*j),1.254-.066*j,-.116,.033,.127,.045);
          orb(0xff921a,s*(.541+.145*j),1.348-.066*j,-.115,.118,.065,.113);
        }
      }
      for(let j=0;j<5;j++){
        const x=.357*sin(3.77*j),y=1.728+.078*sin(j),z=-.285+.236*cos(3.77*j);
        fleece([0x5e7925,0x799627,0x557629][j%3],x,y,z,.324,.139,.286,.056);
      }
      fleece(0x769830,.071,1.881,-.315,.411,.181,.323,.116);
      for(const s of both){
        line(0x764127,[[s*.017,1.432,-.239,.084],[s*.376,1.472,-.268,.063],[s*.565,1.636,-.254,.034]],2);
        fleece(s<0?0x487139:0x81a32f,s*.543,1.626,-.248,.279,.14,.245,.129);
        for(let i=0;i<3;i++)orb(0xffae25,s*(.38+i*.102),1.598-.045*cos(i*2),-.109,.054);
      }
    }
    head(0,frog?.663:.703,frog?.379:.888);
    const w=frog?1.39:1.12;
    // 頬から口の下まで同じ曲面にして、あごの色だけを切り替える。
    mantle(lite?28:48,lite?16:32,(a,t)=>{
      const b=(.5-t)*(pi-.001),r=cos(b)*(1-.117*sin(b));
      return V(.483*w*r*sin(a),(.411*sin(b)-.031)*w,.478*w*r*cos(a)+.027*w);
    },(a,t)=>t>.53?0xffe0ae:skin);
    for(const s of both){
      if(frog){
        orb(skin,s*.353,.239,.289,.226,.239,.211);
        
        orb(0x5db6ea,s*.561,-.038,.421,.106,.112,.094);
      }
      orb(0x534326,s*.055*w,-.019,.502*w,.015,.011,.014);
    }
    if(frog){
      for(let j=0;j<9;j++){
        const a=tau*j/9;
        quill(j%2?0x478332:0x7aa333,[0,.59,0],[.875*sin(a),.442,.809*cos(a)],.185,0x91b238);
        quill(j%2?0xff709f:0xf9a1b4,[.048*sin(a),.544,.063*cos(a)],[.509*sin(a),.876,.521*cos(a)],.145);
        point(0xff6693,.139*sin(a),.816,.139*cos(a),.121,.276,.085,0,.524,a);
        if(j%2)point(0xffbec9,.079*sin(a),.859,.079*cos(a),.099,.269,.091,0,.21,a);
      }
      face(.354,.234,.505,.134,.259);
    }else {
      for(const s of both){
        quill(0x65712c,[s*.064,.227,.414],[s*.481,.243,.185],.066);
        for(let i=0;i<3;i++)orb(0xd4ce6e,s*(.367+i*.041),.034-i*.027,.414-i*.045,.031);
      }
      face(.295,.079,.447,.091,.519);
    }
    const lip=[];
    for(let i=-6;i<=6;i++){
      const a=i*.174;lip.push([.488*w*sin(a),(-.068-.119*(1-cos(a)))*w,(.485*cos(a)+.027)*w,.009*w*(1-.87*Math.pow(i/6,4))]);
    }mouth(ink,lip);
  }
  if(k==='hanabira'||k==='kumofuwa'){
    const bird=k==='kumofuwa',fluff=bird?white:0xffca54;
    fleece(fluff,0,.688,0,bird?.618:.443,bird?.537:.578,bird?.523:.424,.027);
    if(bird){
      for(let j=-2;j<=2;j++){
        const x=.197*j,y=.662-.038*j*j,z=.382-.029*j*j;
        puff(j%2?0xfff8e7:white,x,y,z,.198);
        if(j%2===0)curl(0xe8cfb2,x,y,z+.192,.093,.013);
      }
      for(let j=-1;j<=1;j++)quill(j===0?0xa4c2e4:0xe1edff,[.16*j,.622,-.239],[.327*j,.584,-1.048],.167);
    }
    if(!bird)for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
      quill(j===2?0xe69531:j===1?0xffbf46:0xffdf7d,[i*.121,.887-j*.176,.382-.027*i*i],[i*.188,.564-j*.206,.443-.044*i*i],.103);
    }

    legs(.212,.015,.284,.118,0xb06a2c,honey,false,0);
    for(const s of both){
      joint('wing',s*.271,.727,0,null,s);
      for(let j=0;j<(bird?6:9);j++){
        const a=(bird?.82:1.213)-j*(bird?.238:.284),r=bird?.621+.359*a:[.69,.832,.921,.852,.625,.568,.698,.721,.548][j];
        orb(bird?(j%2?0x92add7:0xb0d4f2):(j%2?0xce4672:0xef7190),s*r*cos(a),r*sin(a),-.236+j*.022,bird?.188:.239,r*.882,.121,s*(a-pi/2),0,0,bird?.237:-.139);
        orb(bird?0xe0f0ff:j%2?0xffb59e:0xffd7a6,s*r*.789*cos(a),r*.755*sin(a),-.114+j*.021,bird?.143:.157,r*.637,.087,s*(a-pi/2),0,0,.12);
        if(!bird&&[1,2,3,6,7].includes(j)){
          const xx=s*r*cos(a),yy=r*sin(a);
          orb(0xffefd1,xx*1.417,yy*1.417,-.128+.022*j,.054,.112,.044,s*(a-pi/2));
        }
        if(bird&&j<4)puff(j%2?0xb3cfee:0xe3ecff,s*r*.569*cos(a),r*.463*sin(a),.029,.151);
        if(!lite&&!bird){
          const X=s*r*cos(a),Y=r*sin(a);
          line(0xcf5972,[[X*.622,Y*.622,-.033+j*.021,.017],[X,Y,-.031+j*.021,.021],[X*1.356,Y*1.356,-.073+j*.021,.007]]);
        }

      }
    }
    head(0,bird?1.069:1.121,bird?.217:.216);
    orb(bird?white:vanilla,0,0,0,.48,.36,.375);
    if(bird){
      for(let j=-1;j<=1;j++){
        orb([0xff907a,honey,0x59c7f0][j+1],j*.161,.435,.01,.112,j?.206:.276,.115,-.611*j,-.26,0,-.277);
        if(!lite)curl(0xd7c2a6,j*.205,-.373,.449-.044*j*j,.084,.009);
      }
      orb(0xffb633,0,-.067,.408,.125,.077,.126);
      point(0xd6741a,0,-.101,.418,.114,.137,.052,0,1.82);
      for(const s of both)quill(0xe2ebfd,[s*.278,.014,.107],[s*.556,.12,-.028],.115);
    }else{
      for(const s of both){
        line(ink,[[s*.157,.28,0,.031],[s*.21,.497,0,.02],[s*.392,.684,.091,.015]],2);
        orb(honey,s*.393,.684,.092,.086);
        for(let j=-1;j<=1;j++)orb(j?0xff91a2:0xf65e89,s*.393+.053*j,.746,.097,.043,.085,.047,-j*.614);
        blossom(s*.281,-.199,.185,.108,0xffa296);
      }
      button(-.079,.377,.802,false);
    }
    face(bird?.181:.159,bird?.003:-.013,.351,bird?.086:.078,.334);
  }

  // めまいとキラの星。静止時には描画しない。
  const stars=joint('stars');
  for(let j=0;j<(lite?3:5);j++){
    const a=tau*j/(lite?3:5);crystal(0xffce14,.52*sin(a),.045*cos(a*2),.52*cos(a),.067,.108,0,.15);
  }
  let max=0;
  // 三角形の面積に応じて表面に根元を固定する。細い繊維を関節のメッシュへ直接収録。
  // 同じ個体の毛がコマごとに入れ替わらないよう、乱数列と上限を決める。
  function tufts() {
    if(lite)return;
    const length={sheep:.045,chibimoko:.028,kiramoko:.029,mokodon:.023,risu:.024,
      ookami:.025,shika:.016,hanabira:.02,kumofuwa:.041,moyadora:.031}[k];
    if(!length)return;
    let seed=71;const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const P=V(),B=V(),C=V(),dir=V(),side=V(),norm=V(),tip=V();
    for(const geom of pieces){
      if(!['coat','head','tail'].includes(geom.name))continue;
      part=geom;
      const {idx,pos,nor,col}=part;
      const tris=[],sizes=[];
      let total=0;
      for(let i=0;i<idx.length;i+=3){
        const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
        P.fromArray(pos,a);
        // 顔の正面や目元、角、くちばしには生やさない。
        if(geom.name==='head' && ((P.z>.22 && Math.abs(P.x)<.424)||P.y>.43||k==='shika'))continue;
        if(k==='moyadora'&&(col[a]<.54||col[a+2]<.46))continue;
        if(k==='hanabira' && geom.name!=='coat')continue;
        const area=B.fromArray(pos,b).sub(P).cross(C.fromArray(pos,c).sub(P)).length()*.5;
        if(area<.000001)continue;
        total+=area;tris.push(i);sizes.push(total);
      }
      const count=Math.min(k==='sheep'?1380:720,Math.floor(total*(k==='sheep'?195:111)));
      for(let i=0,j=0;i<count;i++){
        const p=(i+next())*total/count;
        while(j+1<sizes.length&&sizes[j]<p)j++;
        const tr=tris[j],a=idx[tr]*3,b=idx[tr+1]*3,c=idx[tr+2]*3;
        const u=Math.sqrt(next()),v=next()*u,wa=1-u,wb=u-v,wc=v;
        const sample=(src,out)=>out.fromArray(src,a).multiplyScalar(wa)
          .addScaledVector(B.fromArray(src,b),wb).addScaledVector(C.fromArray(src,c),wc);
        sample(pos,P);sample(nor,norm).normalize();
        if(norm.y<-.69)continue;
        const len=length*(.43+.86*next());
        dir.set(next()-.5,-.52,-.53+next()*.29);
        side.crossVectors(norm,dir).normalize();
        dir.addScaledVector(norm,-dir.dot(norm)).normalize();
        const start=part.pos.length/3;
        color.fromArray(col,a).multiplyScalar(1.19+.49*next());
        const width=len*.109;
        P.addScaledVector(norm,-.0026);
        for(let j=0;j<2;j++){
          const q=j*.635;
          tip.copy(P).addScaledVector(norm,q*len).addScaledVector(dir,q*q*len*.43);
          for(const s of both)vertex(color,B.copy(tip).addScaledVector(side,s*width*(1-q*.64)),norm,.94+q*.23);
        }
        vertex(color,tip.copy(P).addScaledVector(norm,len*.87).addScaledVector(dir,len*.63),norm,1.3);
        for(const j of [0,1,2,1,3,2,2,3,4,2,1,0,2,3,1,4,3,2])idx.push(start+j);
      }
    }
  }
  const silhouette={
    chibimoko:[1.06,1.045],kiramoko:[1.051,1.023],mokodon:[1.096,1.061],
    sheep:[.937,1.037],risu:[1.087,1.081],usagi:[1.034,1.044],kirikabu:[1.036,.94],
    shika:[1.051,.89],ookami:[1.044,1.031],hidora:[1.104,1.112],yamidora:[1.04,1.047],
    kiradora:[1.06,1.01],moyadora:[1.122,1.085],honoo:[1.183,1.134],
    kame:[1.031,.943],suiren:[1.027,.983],hanabira:[1.072,1.123],kumofuwa:[1.081,1.084]
  }[k];
  if(silhouette){
    const p=pieces.find(p=>p.name==='head');p.silhouette=silhouette;
  }
  tufts();
  for(const p of pieces){
    if(p.pos.length){
      // 頬、毛束と衣の重なり。大きい部品の近くに限って柔らかな影を頂点色に足す。
      if(!lite&&!p.parent&&p!==stars){
        for(let i=0;i<p.pos.length;i+=3){
          const x=p.pos[i]+p.x,y=p.pos[i+1]+p.y,z=p.pos[i+2]+p.z;
          let shade=0;
          for(let j=0;j<occluders.length;j++){
            const q=occluders[j],r=q[3],dx=q[0]-x,dy=q[1]-y,dz=q[2]-z;
            const dd=dx*dx+dy*dy+dz*dz;
            if(dd>(r+.32)**2)continue;
            const toward=dx*p.nor[i]+dy*p.nor[i+1]+dz*p.nor[i+2];
            if(toward<=-.48*r)continue;
            const d=Math.sqrt(dd)+.0001;
            const a=Math.max(0,1-(d-r)/.32)*Math.min(1,r*r/dd);
            shade+=a*Math.min(1,(toward+.48*r)/d);
          }
          const f=.26+.74/(1+shade*1.31);
          p.col[i]*=f;p.col[i+1]*=f*f**.15;p.col[i+2]*=f;
        }
      }
      const geo=new T.BufferGeometry();
      for(const [name,arr] of [['position',p.pos],['normal',p.nor],['color',p.col]]){
        geo.setAttribute(name,new T.Float32BufferAttribute(arr,3));
      }
      if(p.name==='eye'){
        geo.setAttribute('lid',new T.Float32BufferAttribute(p.uv,3));
      } else {
        const lip=new Float32Array(p.pos.length/3);
        for(const [i,weight] of p.lips)lip[i]=weight;
        geo.setAttribute('lip',new T.BufferAttribute(lip,1));
      }
      geo.setIndex(p.idx);geo.computeBoundingSphere();
      p.geo=geo;
      if(p!==stars)for(let j=1;j<p.pos.length;j+=3)max=Math.max(max,p.y+p.pos[j]*(p.silhouette?.[1]||1)+(p.parent?.y||0));
    }
    delete p.lips;delete p.uv;delete p.pos;delete p.col;delete p.nor;delete p.idx;
  }
  stars.y=max+.135;
  return {pieces,max};
}
// 変形は関節だけで。まばたきや感情で本体の毛色や当たり判定は変えない。
// 丸い眼球の上を上下のまぶたが滑る。左右の目は同一の材質で、視線と開き具合は個体ごと。
function glass(T,s,pose,gaze,mood) {
  const lens=new T.MeshLambertMaterial({vertexColors:true});
  const white=new T.Color(s.tree?0x663117:s.frog?0xffbc2b:s.water?0xb1ecfe:0xffebc6);
  const iris=new T.Color(s.iris), edge=new T.Color(s.edge);
  const shape=new T.Vector4(s.w,s.h,s.slope,s.r);
  lens.customProgramCacheKey=()=> 'glass-lid-2';
  lens.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{shape:{value:shape},pose:{value:pose},gaze:{value:gaze},
      emotion:mood,sclera:{value:white},irisColor:{value:iris},lash:{value:edge}});
    const common='uniform float emotion;uniform vec4 shape,pose;uniform vec2 gaze;varying vec4 lensCoord;\n';
    sh.vertexShader=common+'attribute vec3 lid;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
      float u=lid.x,t=lid.y,side=lid.z,s=side*u;
      float arc=sqrt(max(0.,1.-u*u));
      float brow=shape.z*(.58-pose.z*.42-pose.w*.53)+pose.y*.348;
      float upper=.29*shape.y+brow*s*.94+(.723-.32*pose.y)*arc+.12*pose.z-.26*pose.y;
      float lower=mix(upper,-1.03*shape.y+.095*s,arc);
      float fold=.032+pose.w*(.53-.83*u*u)-.06*u*u - smoothstep(.48,.62,-emotion)*(.3-.52*u*u);
      float up=mix(fold,upper,pose.x)+.076;
      float down=mix(fold,lower,pose.x)-.061;
      float y=mix(down,up,t);
      float x=u*shape.x*1.08;
      float depth=.437-.184*u*u-.132*y*y;
      vec3 transformed=vec3(x,y,depth)*shape.w;
      lensCoord=vec4(x+.047*side,y,up-y,(y-down)*arc);
    `);
    sh.fragmentShader=common+'uniform vec3 sclera,irisColor,lash;\n'+sh.fragmentShader.replace('#include <output_fragment>',`
      vec2 pt=lensCoord.xy-gaze;
      float radius=length(pt/vec2(.849*min(1.11,shape.x),1.07));
      vec3 caramel=mix(irisColor*.31,irisColor*1.32,smoothstep(-.31,.84,-pt.y));
      vec3 pupil=mix(vec3(.034,.012,.009),caramel,smoothstep(.58,.67,radius));
      pupil=mix(pupil,lash*.45,smoothstep(.83,.97,radius));
      vec3 eyeShade=mix(pupil,sclera*.96,smoothstep(.975,1.046,radius));
      eyeShade*=.65+.35*smoothstep(.11,.68,lensCoord.z);
      float sparkle=1.-smoothstep(.149,.204,length((pt-vec2(-.245,.143))*vec2(1.,.9)));
      sparkle+=.62*(1.-smoothstep(.045,.094,length(pt-vec2(.221,-.519))));
      eyeShade+=vec3(1.,.969,.91)*sparkle*1.88;
      eyeShade+=vec3(.086,.071,.067)*smoothstep(.02,.72,pt.y)*(1.-smoothstep(.58,.95,radius));
      float inside=smoothstep(.093,.168,lensCoord.z)*smoothstep(.033,.126,lensCoord.w);
      vec3 rimColor=mix(lash*.68,lash*1.6+vec3(.051,.021,.009),smoothstep(.13,.44,lensCoord.z));
      outgoingLight=mix(rimColor,eyeShade,inside*smoothstep(.05,.29,pose.x))+totalEmissiveRadiance*.5;
      #include <output_fragment>
    `);
  };
  return lens;
}
function make(T,k,D,lite){
  if(k==='kinoko'&&g.ForestKinoko&&!D.fallback){
    const model=g.ForestKinoko.make(T,D.model?.height||1);
    if(model)return model;
  }
  const key=k+(lite?'L':'H');
  if(!cache.has(key))cache.set(key,sculpt(T,k,lite));
  const {pieces,max}=cache.get(key);
  const pose=new T.Vector4(1,0,0,0),gaze=new T.Vector2(),mood={value:0},clock={value:0};
  const eyeMat=glass(T,pieces.find(p=>p.name==='eye').spec,pose,gaze,mood);
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  const drake=['hidora','yamidora','kiradora','moyadora','honoo'].includes(k);
  const fire=k==='honoo'||k==='hidora',fur=['risu','chibimoko','kiramoko','mokodon','sheep','ookami','kumofuwa','shika','hanabira'].includes(k);
  const dew=k==='drop',wool=k==='sheep'||k==='kumofuwa'||k==='moyadora';
  mat.onBeforeCompile=sh=>{
    sh.uniforms.grin=mood;sh.uniforms.tick=clock;
    sh.vertexShader='attribute float lip;uniform float grin;varying vec3 fibers;varying vec3 worldPoint;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.y+=lip*grin;transformed.z+=abs(lip*grin)*.43;fibers=position;worldPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader='varying vec3 fibers;varying vec3 worldPoint;uniform float tick;\n'+sh.fragmentShader.replace('#include <output_fragment>',`
      vec3 vDir=normalize(vViewPosition);
      float rim=pow(clamp(1.0-dot(vDir,normal),0.,1.),2.6);
      float sun=smoothstep(-.4,.8,dot(normal,vec3(.38,.74,.52)));
      outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.,.94,.945)*(.411+.78*sun)+totalEmissiveRadiance,.50);
      vec3 softbox=normalize(vec3(-.54,.84,.78));
      float shine=clamp(dot(normal,normalize(vDir+softbox)),0.,1.);
      outgoingLight+=pow(shine,19.)*.135*(diffuseColor.rgb+.034)*vec3(1.,.85,.71);
      ${dew?`outgoingLight+=vec3(.58,.86,1.)*(.24*rim+pow(shine,70.)*.8+.116*smoothstep(.6,1.,-normal.y))*smoothstep(.04,.45,diffuseColor.b);`:''}
      outgoingLight+=rim*(diffuseColor.rgb+.08)*mix(vec3(.10,.084,.081),vec3(.56,.43,.28),sun);
      ${lite?'':`vec3 grain=fract(floor(fibers*vec3(177.,99.,163.))*.1031);
      grain+=dot(grain,grain.yzx+33.33);
      float pile=fract((grain.x+grain.y)*grain.z);
      outgoingLight*=1.+(pile-.5)*${wool?'.078':'.028'};
      outgoingLight+=vec3(.8,.68,.57)*rim*max(0.,pile-.57)*.105;`}
      ${lite?'':`
      vec2 shadeUV=worldPoint.xz+worldPoint.y*vec2(-.7,.31);
      float lightPatch=sin(2.1*shadeUV.x+.91*shadeUV.y+.59*tick)*sin(3.2*shadeUV.y+.37*tick+shadeUV.x);
      outgoingLight*=.965+.19*smoothstep(.23,.96,lightPatch);
      `}
      ${fur?`
      float nap=.2+.8*smoothstep(-.42,.8,normal.y+.26*normal.x);
      outgoingLight+=rim*(.074+.22*nap)*vec3(1.,.84,.65)*sqrt(max(diffuseColor.rgb,vec3(0.)));
      `:`outgoingLight+=vec3(1.,.87,.76)*pow(shine,9.)*.072*diffuseColor.rgb;`}
      ${drake&&!lite?`
      vec2 scaleUV=vec2(fibers.x+fibers.z, fibers.y)*10.;
      scaleUV.x+=.5*mod(floor(scaleUV.y),2.);
      float ridge=fract(scaleUV.y)+.44*pow(abs(fract(scaleUV.x)-.5)*2.,2.);
      float plates=(smoothstep(.74,.88,ridge)-smoothstep(.91,1.04,ridge))*smoothstep(.7,1.0,abs(normal.x));
      outgoingLight+=.155*plates*diffuseColor.rgb*(.37+sun);
      `:''}
      ${fire?`outgoingLight+=smoothstep(.19,.53,diffuseColor.r-diffuseColor.g)*vec3(.29,.054,.003)*(.79+.21*sin(tick*4.+fibers.y*5.));`:''}
      outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.29,.58,.13)))*vec3(1.13,1.,.79),.073);
      #include <output_fragment>
    `);
  };
  mat.customProgramCacheKey=()=> 'marionette2'+[lite,dew,wool,fur,drake,fire].map(Number).join('');
  const root=new T.Group(),body=new T.Group(),fit=new T.Group(),nodes=new Map(),parts={};
  const h=D.height||D.model?.height||D.cy*2;
  root.add(body);body.add(fit);fit.scale.setScalar(h/max/(D.scale||1));
  for(const p of pieces){
    const o=p.geo?new T.Mesh(p.geo,p.name==='eye'?eyeMat:mat):new T.Group();
    o.position.set(p.x,p.y,p.z);o.userData.side=p.side;o.userData.noLine=true;o.rotation.y=p.yaw||0;
    if(p.silhouette)o.scale.set(p.silhouette[0],p.silhouette[1],p.silhouette[0]);
    if(p.name==='brow'){o.userData.slant=p.slant;o.userData.height=p.y;}
    o.userData.noCast=!!p.parent||p.name==='stars';
    if(p.name==='dizzy'||p.name==='stars')o.visible=false;
    if(p.name==='cheek')o.scale.set(.78,.51,.21);
    (p.parent?nodes.get(p.parent):fit).add(o);nodes.set(p,o);
    (parts[p.name]||(parts[p.name]=[])).push(o);
  }
  let shield;
  if(D.big){
    if(!cache.has('shell'))cache.set('shell',new T.SphereGeometry(1,18,12));
    shield=new T.Mesh(cache.get('shell'),new T.MeshBasicMaterial({color:0xdff6ff,transparent:true,depthWrite:false}));
    shield.position.y=D.top*.4;shield.scale.setScalar(D.r*1.2);shield.visible=false;body.add(shield);
  }
  const blush=['chibimoko','kiramoko','mokodon','sheep','risu','kinoko','usagi'].includes(k);
  function move(t,walk,rest,sad,joy,arms,angry,blink=0,alert=false,look=0,day=t){
    // 視線と首振りに、まぶた・ほお・口もとの表情を重ねる。
    const grin=joy?1:sad?-.62:angry?-.54:alert?.3:D.companion?.56:.16;
    mood.value=grin;clock.value=day;
    gaze.set(.226*look+.043*sin(t*1.29),sad?-.18:alert?.105:joy?.032:-.037+.021*sin(t*1.87));
    pose.set((1-blink)*(sad?.018:joy?.02:1),angry?1:0,alert?1:0,joy?1:0);
    for(const e of parts.eye)e.scale.y=1;
    for(const p of parts.cheek){
      p.scale.set(angry?1.1:joy?1.18:.91,angry?.8:joy?.89:.56,angry?.94:joy?.89:.59);
      p.visible=angry||joy||blush;
    }
    const beat=sin(t*(walk>1?15:9));
    for(const p of parts.leg||[]){
      // 四足の子は後ろ脚をたたんで座り、前足を顔の横まで振り上げない。
      const front=parts.leg.length===4&&p.position.z>0;
      const angle=front?(k==='ookami'?-.185:-.31):-.91;
      p.rotation.x=rest?angle:walk?.52*p.userData.side*beat:0;
    }
    for(const p of parts.wing||[]){
      p.rotation.z=p.userData.side*(rest?-.59:.142*sin(t*5)+(k==='honoo'?-.041:.031)+(angry?.166:0));
      p.rotation.y=p.userData.side*(.349+.156*cos(t*5));
    }
    if(parts.tail)parts.tail[0].rotation.y=(walk?.33:joy?.41:.18)*sin(t*3.1);
    for(const p of parts.ears||[])p.rotation.z=p.userData.side*(joy?.28:.092*sin(t*2.07)+.018*beat);
    if(parts.bough)for(const p of parts.bough)p.rotation.z=p.userData.side*(arms*.8+.09*sin(t*2.1));

    const H=parts.head[0];
    H.rotation.x=sad?.37:joy?-.154:(angry?.115:D.companion?-.079:0)+.044*sin(t*2.5);
    H.rotation.z=rest?.126:alert?.095:(D.companion?.091:.038)*cos(t*2.5);
    H.rotation.y=look*.159+.016*sin(t*2.1);
    for(const p of parts.brow){
      const slope=p.userData.slant;
      p.rotation.z=p.userData.side*(sad?-.31:joy?-.08:alert?-.055:slope*(angry?1.06:.36)+(angry?.098:0));
      p.position.y=p.userData.height+(sad?.028:alert?.04:joy?.008:angry?-.012:.017);
    }
  }
  move(0,0,false,false,false,0,false);
  return {root,body,shield,voice:parts.head[0],sockets:parts.socket,eyes:parts.eye,cheeks:parts.cheek,brows:[],legs:[],stars:parts.stars[0],dizzy:parts.dizzy,mats:[mat,eyeMat],move,pose,gaze,
    release(){eyeMat.dispose();mat.dispose();if(shield)shield.material.dispose();}};
}
g.Woodland={make};
})(window);
