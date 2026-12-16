/* おへやの取っ手。開放・消費・保存・場面切替は必ずゲーム本体に任せる。 */
(function(g) {
  'use strict';
  const names={home:'1かい',yard:'あそび庭',upstairs:'2かい',cellar:'ちか'};
  const zones=Object.keys(names);
  const icon={
    home:'<img alt="" src="icons/home.svg">',
    yard:'<img alt="" src="icons/outing.svg">',
    upstairs:'<path fill="#fee5ad" d="M8 38V20L24 7L40 20V38Q40 42 36 42H12Q8 42 8 38Z"/><path fill="#ee9165" d="M4 21L21 5Q24 2 27 5L44 21Q46 26 39 26L24 13L9 26Q2 27 4 21Z"/><circle cx="24" cy="27" r="7" fill="#9de7ea"/><path d="M17 27H31M24 20V34"/><path fill="#ce8f54" d="M6 38H42V43H6Z"/>',
    cellar:'<path fill="#ce9266" d="M4 11H44V18H4Z"/><path fill="#b899ab" d="M7 18H41V42H7Z"/><path fill="#674654" d="M14 42V32A10 10 0 0 1 34 32V42Z"/><path d="M7 26H14M34 26H41M7 34H14M34 34H41"/><path fill="#ffd975" d="M20 34V28L24 26L28 28V34Q24 37 20 34Z"/><path fill="#8dd776" d="M24 11Q12 12 12 4Q22 2 24 11Q25 3 34 4Q34 12 24 11Z"/>'
  };
  function node(target,tag,cls,text){
    const e=document.createElement(tag);
    if(cls)e.className=cls;
    if(text!=null)e.textContent=text;
    target.appendChild(e);return e;
  }
  function picture(target,z){
    const e=node(target,'span','hxIcon');e.setAttribute('aria-hidden','true');
    // Only static illustration markup. Item and room labels use textContent.
    e.innerHTML=icon[z].startsWith('<img')?icon[z]:'<svg viewBox="0 0 48 48" stroke="#673f2e" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">'+icon[z]+'</svg>';
  }
  function button(target,cls,text,fn){
    const b=node(target,'button',cls,text);b.type='button';b.addEventListener('click',fn);return b;
  }
  function mount({onMove,onUnlock,items}){
    const stage=document.getElementById('stage');
    let state=null, view='', previous='';
    const press=button(stage,'',null,()=>open());
    press.id='houseHandle';press.hidden=true;
    press.setAttribute('aria-haspopup','dialog');press.setAttribute('aria-controls','houseMenu');press.setAttribute('aria-expanded','false');
    picture(press,'home');
    const text=node(press,'span','hxLabel','おへや');
    const here=node(text,'small');
    node(press,'span','hxArrow').setAttribute('aria-hidden','true');
    const dlg=node(document.body,'dialog');dlg.id='houseMenu';dlg.setAttribute('aria-labelledby','houseMenuTitle');
    const head=node(dlg,'header'), title=node(head,'h2');title.id='houseMenuTitle';
    const closeBtn=button(head,'hxClose','とじる',close);
    const content=node(dlg,'section','hxContent');
    const isOpen=z=>z==='home'||!!state.locks?.[z]?.open;
    function info(z){
      const lock=state.locks?.[z]||{};
      const prior=names[lock.prev]&&!isOpen(lock.prev)?names[lock.prev]:'';
      const needs=Object.entries(lock.req||{}).filter(([,n])=>n>0).map(([k,n])=>{
        const it=items?.(k), have=Number(state.bag?.[k])||0;
        return {name:(typeof it==='string'?it:it?.name)||k,n,have};
      });
      const missing=needs.filter(it=>it.have<it.n).length;
      return {prior,needs,missing,can:!!lock.can&&!prior&&!missing};
    }
    const signature=()=>JSON.stringify(zones.slice(1).map(z=>[z,isOpen(z),info(z)]));
    function close(){
      if(dlg.open)dlg.close();
      press.setAttribute('aria-expanded','false');view='';previous='';
    }
    function open(z){
      if(!state?.visible||press.hidden)return;
      if(!dlg.open){
        if(!press.getClientRects().length)return;
        g.Sound?.unlock?.();
        dlg.showModal();press.setAttribute('aria-expanded','true');
      }
      previous=signature();
      render(zones.includes(z)&&!isOpen(z)?z:'');
    }
    function render(target,returnZone){
      view=target;content.replaceChildren();content.scrollTop=0;
      title.textContent=target?names[target]+'を つくる':'おへや';
      if(!target){
        const grid=node(content,'div','hxList');
        for(const z of zones){
          const current=z===state.zone, unlocked=isOpen(z);
          const row=button(grid,'hxRow',null,()=>{
            if(current)return;
            if(isOpen(z)){close();onMove(z);}else render(z);
          });
          row.dataset.zone=z;
          picture(row,z);
          const desc=node(row,'span','hxDesc');node(desc,'b',null,names[z]);
          let action='いく', subtype='move';
          if(current){
            action='いま ここ';subtype='here';row.setAttribute('aria-current','location');row.disabled=true;
          }else if(!unlocked){
            const {prior,missing,can}=info(z);
            action=can?'つくる':'みる';subtype=can?'ready':'lock';
            node(desc,'small',null,prior?'さきに '+prior+'を つくろう':can?'そざいが そろったよ！':missing?'そざいが たりないよ':'ひつような もの');
          }
          row.dataset.status=subtype;node(row,'span','hxAction',action);
        }
      }else{
        const {needs,prior,can,missing}=info(target);
        const top=node(content,'div','hxIntro');picture(top,target);
        node(top,'b',null,prior?'まず '+prior+'を つくろう。':can?'この そざいを つかって つくる？':missing?'たりない そざいを あつめよう。':'ひつような もの');
        if(needs.length){
          const list=node(content,'div','hxCost');
          for(const {name,n,have} of needs){
            const row=node(list,'div',have<n?'hxMissing':'hxFull');
            node(row,'b',null,name);
            const count=node(row,'span',null,have+' / '+n);count.setAttribute('aria-label',n+'こ ひつよう、'+have+'こ もっている');
            node(row,'small',null,have<n?'あと '+(n-have)+'こ':'そろった');
          }
        }
        const foot=node(content,'div','hxFoot');
        button(foot,'hxBack','もどる',()=>render('',target));
        if(prior){
          const z=state.locks[target].prev;
          button(foot,'hxGo',prior+'を みる',()=>render(z));
        }else{
          const confirm=button(foot,'hxGo','つくって いく',()=>{
            if(!dlg.open||view!==target||!state.visible||isOpen(target)||!info(target).can)return;
            close();onUnlock(target);
          });
          confirm.disabled=!can;confirm.dataset.unlock=target;
        }
      }
      (returnZone&&content.querySelector('[data-zone="'+returnZone+'"]')||closeBtn).focus({preventScroll:true});
    }
    dlg.addEventListener('cancel',ev=>{ev.preventDefault();if(view)render('',view);else close();});
    dlg.addEventListener('click',ev=>{
      if(ev.target!==dlg)return;
      const r=dlg.getBoundingClientRect();
      if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)close();
    });
    function refresh(next){
      if(!next?.visible){
        state=next;
        if(!press.hidden)press.hidden=true;
        if(dlg.open)close();
        return;
      }
      const changed=state&&state.zone!==next.zone;
      state=next;
      if(press.hidden)press.hidden=false;
      const name=names[next.zone]||names.home;
      if(here.textContent!==name){
        here.textContent=name;press.setAttribute('aria-label','おへや　いまは '+name);
      }
      if(!dlg.open)return;
      if(changed){close();return;}
      // The parent may refresh every frame. Never replace a pressed button unless its cost or state changed.
      const key=signature();
      if(previous&&previous!==key)render(view&&!isOpen(view)?view:'');
      previous=key;
    }
    return {refresh,open,close};
  }
  g.HouseExpansionUI={mount};
})(window);
