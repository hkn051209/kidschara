/* Fishing clock and movement. Coordinates are normalized to the playable
   water pane; fish and float share one point once the fish has the bait. */
(()=>{
'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,f)=>a+(b-a)*f;
const smooth=t=>t*t*(3-2*t);
const aim=(q,dx,dy)=>{
 if(Math.abs(dx)+Math.abs(dy)<.00005)return;
 const a=Math.hypot(dx,dy*(q.h||400)/(q.w||330));
 if(a<.00005)return;
 q.ux=dx/a;q.uy=dy/a;
 if(Math.abs(dx/a)>.16)q.dir=dx>0?1:-1;
};
function start(q){
 q.motion=Number.isFinite(q.motion)?q.motion:0;
 q.ux=1;q.uy=0;q.reelInput=false;q.accessUntil=0;q.shake=0;q.tension=0;
 q.reelProgress=0;q.floatSink=0;q.lineMode='run';q.angling=false;
}
function patrol(q,dt){
 q.motion+=dt;
 const rate=.81+(q.a.id%5)*.07,arc=q.motion*rate;
 const wide=q.site===0?.252:.235,high=q.site===0?.199:.152;
 q.x=.485+wide*Math.sin(arc);q.y=.50+high*Math.sin(arc*.92+1.18+q.a.id*.125);
 aim(q,wide*rate*Math.cos(arc),high*rate*.92*Math.cos(arc*.92+1.18+q.a.id*.125));
 q.leadX=clamp(q.x+.130*q.ux,.148,.852);
 q.leadY=clamp(q.y+.130*q.uy,.165,.822);
}
function cast(q,x,y){
 q.fx=clamp(x,.13,.87);q.fy=clamp(y,.144,.85);
 q.startX=q.x;q.startY=q.y;
 const dx=q.fx-q.x,dy=q.fy-q.y,tall=(q.h||380)/(q.w||320);
 const d=Math.hypot(dx,dy*tall);
 q.interest=d>.037&&d<.391;
 const lead=q.ux*dx+q.uy*dy*tall*tall;
 const advance=clamp(d*.63,.058,.21);
 q.ctrlX=clamp(q.x+q.ux*advance,.09,.91);
 q.ctrlY=clamp(q.y+q.uy*advance,.112,.875);
 q.wait=clamp(1.16+d*4.45+(lead<-.025?.35:0)+(q.a.id%3)*.12,1.19,3.4);
 if(!q.interest)q.wait=d<=.037?.9:2.12;
 q.nibbles=q.interest?[q.wait-.19]:[];q.lastNib=-1;q.shake=0;
}
function swimTo(q,dt){
 if(!q.interest){patrol(q,dt);return;}
 const v=clamp((q.age-.24)/(q.wait-.24));
 const p=smooth(v),r=1-p;
 const x=r*r*q.startX+2*r*p*q.ctrlX+p*p*q.fx;
 const y=r*r*q.startY+2*r*p*q.ctrlY+p*p*q.fy;
 aim(q,p===0?q.ctrlX-q.startX:x-q.x,p===0?q.ctrlY-q.startY:y-q.y);
 q.x=x;q.y=y;
}
function follow(q){
 // The line uses this same exact mouth/surface point when there is a bite.
 q.lineX=q.x=q.fx;q.lineY=q.y=q.fy;q.wNow=q.window;
}
function strike(q){
 q.fightAge=0;q.reelProgress=0;q.tension=.22;q.hotTime=0;q.lineMode='run';q.modeAge=0;
 q.hookX=q.fx;q.hookY=q.fy;q.modeIndex=0;
 q.reelInput=false;q.accessUntil=0;q.angling=true;q.shake=.59;
}
function duration(q){
 const base=q.lineMode==='run'?.95:1.68;
 return base+(q.goal-1)*(q.lineMode==='run'?.13:-.055)+(q.modeIndex%4)*.077;
}
function step(q,dt){
 const was=q.lineMode;
 q.fightAge+=dt;q.modeAge+=dt;
 if(q.modeAge>=duration(q)){
   q.modeAge=0;q.lineMode=q.lineMode==='run'?'reel':'run';q.modeIndex++;
   q.accessUntil=0;
 }
 const pulled=q.reelInput||q.accessUntil>q.fightAge;
 const running=q.lineMode==='run';
 q.tension=clamp(q.tension+dt*(pulled?(running?.92:.225):running?-.51:-.39));
 q.hotTime=q.tension>.975?q.hotTime+dt:Math.max(0,q.hotTime-dt*1.8);
 if(q.hotTime>.18)return 'break';
 if(q.fightAge>15+q.goal*2.8)return 'free';
 // Even the smallest fish requires steady winding after its first run.
 if(pulled&&!running)q.reelProgress=clamp(q.reelProgress+dt*(.77/(1+.47*(q.goal-1))));
 const t=q.fightAge,wave=Math.sin(t*(3.65+q.goal*.34)+q.a.id*.12);
 const thrash=running?(.65+.35*Math.sin(t*9.12)**2):.15;
 q.shake=mix(q.shake,thrash,Math.min(1,dt*9));
 const settle=Math.min(.90,q.reelProgress*.62)*(running?.78:1);
 const k=.047+q.shake*(.083+.012*q.goal),vertical=k*(q.w||320)/(q.h||415);
 const x=clamp(mix(q.hookX,Math.max(.20,Math.min(.70,q.hookX+.051)),settle)+k*wave,.12,.875);
 const y=clamp(mix(q.hookY,.80,settle)+vertical*.56*Math.cos(t*3.55+q.a.id*.14),.14,.854);
 const nextX=mix(q.x,x,Math.min(1,dt*9)),nextY=mix(q.y,y,Math.min(1,dt*9));
 aim(q,nextX-q.x,nextY-q.y);
 q.x=q.lineX=nextX;q.y=q.lineY=nextY;
 q.pipeTaut=pulled||running;
 return q.reelProgress>=1?'win':was!==q.lineMode?q.lineMode:'';
}
window.ShoreFishing={start,patrol,cast,swimTo,follow,strike,step};
})();
