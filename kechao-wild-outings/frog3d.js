/* Small articulated storybook frog; +Y up and nose +Z. */
(function(g){
'use strict';
function create(T){
 const mat=(color,roughness=.83)=>new T.MeshStandardMaterial({color,roughness});
 const jade=mat(0x8bad47), leaf=mat(0x94b843), skin=mat(0xc3d581), cream=mat(0xf2d4a1), ochre=mat(0xe79a85), deep=mat(0x364738), ink=mat(0x30251e,.38), iGold=mat(0x9e663a,.53), glint=new T.MeshBasicMaterial({color:0xfff5dd}), spots=mat(0x85a749);
 const sphere=new T.SphereGeometry(1,20,14), detail=new T.SphereGeometry(1,10,7);
 const group=(p,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);p?.add(a);return a;};
 const root=group(), hero=group(root), trunk=group(hero,0,.39,-.16), head=group(hero,0,.54,.286);
 const orb=(p,m,x,y,z,a,b,c,small=false)=>{const v=new T.Mesh(small?detail:sphere,m);v.position.set(x,y,z);v.scale.set(a,b,c);p.add(v);return v;};
 const arc=(p,m,points,r,sections=12)=>{const path=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)));const a=new T.Mesh(new T.TubeGeometry(path,sections,r,6,false),m);p.add(a);return a;};
 orb(trunk,jade,0,0,0,.47,.346,.53);
 orb(trunk,cream,0,-.064,.286,.420,.273,.365);
 orb(head,leaf,0,0,0,.523,.305,.43);
 orb(head,leaf,0,-.052,.166,.449,.181,.266);
 arc(head,deep,[[-.274,-.007,.352],[-.178,-.062,.415],[0,-.082,.433],[.178,-.062,.415],[.274,-.007,.352]],.012,17);
 const eyes=[], legs=[];
 for(const sign of [-1,1]){
   const S=n=>n*sign;
   const n=orb(head,deep,S(.102),.038,.407,.019,.012,.015,true);n.rotation.y=S(.27);
   const cheek=orb(head,ochre,S(.339),-.055,.283,.092,.062,.063,true);cheek.rotation.y=S(.32);
   const bulge=group(head,S(.331),.177,.095);bulge.rotation.y=S(.18);
   orb(bulge,leaf,0,0,0,.223,.216,.192);
   const peek=group(bulge,0,.007,.035);
   orb(peek,ink,0,0,.083,.135,.135,.088);
   orb(peek,iGold,0,0,.109,.121,.119,.072);
   orb(peek,ink,0,.002,.158,.091,.099,.035);
   orb(peek,glint,-.033,.036,.189,.032,.034,.013,true);
   orb(peek,glint,.039,-.026,.188,.013,.013,.008,true);
   const lid=arc(bulge,deep,[[-.124,.008,.10],[-.077,-.016,.142],[0,-.028,.169],[.077,-.016,.142],[.124,.008,.10]],.012,10);
   eyes.push({peek,lid});
   const thigh=group(hero,S(.385),.306,-.284);
   orb(thigh,leaf,S(.030),.015,-.026,.24,.227,.343).rotation.y=S(-.34);
   orb(thigh,skin,S(.095),-.060,.100,.126,.112,.21);
   const shank=group(thigh,S(.108),-.136,-.102);
   orb(shank,jade,S(.013),0,-.033,.125,.113,.193).rotation.y=S(-.27);
   const hind=group(shank,S(.045),-.087,.109);
   orb(hind,skin,0,0,.015,.142,.057,.174);
   const arm=group(hero,S(.312),.331,.315);
   const upper=orb(arm,leaf,S(.030),-.091,.042,.095,.18,.102);upper.rotation.z=S(.29);upper.rotation.x=-.33;
   const wrist=group(arm,S(.041),-.234,.089);
   orb(wrist,skin,0,-.010,.049,.100,.046,.108);
   for(const [foot,size,n] of [[hind,1,4],[wrist,.72,3]]){
     for(let k=0;k<n;k++){
       const j=k-(n-1)/2,x=j*.057*size, z=(.198-.028*Math.abs(j))*size;
       arc(foot,skin,[[x*.42,0,.053*size],[x*.74,.009,.109*size],[x*1.42,.005,z-.022*size],[x*1.5,-.013,z]],.021*size,7);
       orb(foot,cream,x*1.5,-.012,z,.031*size,.021*size,.036*size,true);
     }
   }
   legs.push({sign,thigh,shank,hind,arm,wrist});
 }
 const marks=[[-.13,.316,-.18,.059],[.04,.334,-.071,.042],[.218,.261,-.23,.065],[.28,.224,-.28,.038],[-.298,.199,-.264,.049],[-.18,.285,-.293,.034]];
 marks.forEach(([x,y,z,r])=>{const t=orb(trunk,spots,x,y,z,r,.016,r*.73,true);t.rotation.z=-x*1.9;t.rotation.x=z*.94;});
 const sat=x=>Math.min(1,Math.max(0,Number(x)||0));
 function pose({time=0,hop=0,anticipation=0,alert=0,land=0,blink=0}={}){
   const t=Number(time)||0, h=sat(hop), a=sat(anticipation), l=sat(land), r=sat(alert), b=sat(blink), lift=Math.sin(h*Math.PI), launch=Math.sin(Math.min(1,h/.5)*Math.PI)*lift;
   const smooth=x=>{x=sat(x);return x*x*(3-2*x);};
   const tuck=smooth((h-.36)/.31), squat=a*.82+l*.63;
   hero.position.y=.008+lift*.46;
   hero.rotation.x=-.23*launch+.12*lift*tuck+.07*squat;
   hero.scale.set(1+.07*squat-.05*launch,1-.23*squat+.05*lift,1+.15*launch+.055*squat);
   const breath=Math.sin(t*3.4)*.013;
   trunk.scale.set(1+breath,1+breath,1+breath);
   head.rotation.x=-.11*r-.07*launch+.035*Math.sin(t*3.4+.8);
   head.rotation.y=.055*Math.sin(t*1.6)*r;
   for(const {peek,lid} of eyes){peek.scale.y=Math.max(.07,1-b*.97+r*.10);peek.visible=b<.9;lid.visible=b>.79;}
   for(const {sign:s,thigh,shank,hind,arm,wrist} of legs){
     thigh.rotation.x=.49*launch-.31*lift*tuck;
     thigh.rotation.y=s*(.09*squat-.18*launch);
     shank.rotation.x=.38*launch+.39*lift*tuck;
     hind.rotation.x=.50*launch-.20*lift;
     arm.rotation.x=-.45*launch+.62*lift*tuck;
     arm.rotation.z=s*(.15*lift-.09*squat);
     wrist.rotation.x=.36*launch-.45*lift;
   }
 }
 pose();
 return {root,pose};
}
g.StoryFrog3D={create};
})(window);

