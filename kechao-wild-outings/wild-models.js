/* Shared transparent WebGL stage for the wild specimens, painted back into
   the existing interaction in its correct layer. None of this owns hits,
   movement, or the save. Always fall back to the original sprite. */
(()=>{
'use strict';
const makers={0:()=>window.StoryFish3D,20:()=>window.StoryLadybug3D,24:()=>window.StoryFrog3D};
function build(T){
 let renderer=null,stage=null,camera=null,anchor=null,failed=false,last=-1,disabled=false;
 const models=new Map(),measure=256;
 const has=(id)=>!!(T?.WebGLRenderer&&makers[id]?.()&&!disabled);
 function init(){
   renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
   renderer.setSize(measure,measure,false);renderer.setClearColor(0x000000,0);
   if('outputColorSpace' in renderer)renderer.outputColorSpace=T.SRGBColorSpace;
   else renderer.outputEncoding=T.sRGBEncoding;
   renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
   renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true});
   renderer.domElement.addEventListener('webglcontextrestored',()=>{failed=false;last=-1});
   stage=new T.Scene();
   stage.add(new T.HemisphereLight('#fff1cf','#8d7559',1.15));
   const key=new T.DirectionalLight('#fff1ce',1.24);key.position.set(-2.5,3.5,4);stage.add(key);
   const bounced=new T.DirectionalLight('#accbd6',.45);bounced.position.set(1,1.3,-3.5);stage.add(bounced);
   anchor=new T.Vector3();
   camera=new T.OrthographicCamera(-1.35,1.35,1.35,-1.35,.1,19);
 }
 function fit(id){
   if(id===last)return;
   last=id;
   const terrain=id!==0;
   camera.left=camera.bottom=terrain?-1.125:-1.20;
   camera.right=camera.top=-camera.left;camera.updateProjectionMatrix();
   camera.position.set(0,terrain?3.1:2.8,5);
   camera.lookAt(0,terrain?.47:0,0);camera.updateMatrixWorld();
 }
 function paint(c,id,x,y,pixels,o={}){
   if(!has(id)||failed||pixels<3)return false;
   try{
     if(!renderer)init();
     if(!models.has(id)){
       const model=makers[id]().create(T);stage.add(model.root);models.set(id,model)
     }
     for(const [k,m] of models)m.root.visible=k===id;
     const model=models.get(id);model.root.rotation.y=o.yaw??0;model.root.rotation.z=o.roll??0;
     model.pose(o);
     fit(id);
     renderer.render(stage,camera);
     if(!model.pin?.(o.pin,anchor))anchor.set(0,0,0);
     anchor.project(camera);
     c.save();if(o.alpha!=null)c.globalAlpha*=o.alpha;
     if(o.wet)c.filter=o.wet;
     c.drawImage(renderer.domElement,x-pixels*(.5+anchor.x*.5),y-pixels*(.5-anchor.y*.5),pixels,pixels);
     c.restore();return true;
   }catch(e){disabled=true;console.warn('Wild specimen fallback:', e?.message);return false}
 }
 return {has,paint};
}
window.WildModels={build};
})();
