/* 保存の入り口(ここだけを通す)。
   いまは その端末の中(localStorage)に保存する。キー: kidschara.<キャラid>.v1 = 育成・ぼうけんの記録(JSON)、
   kidschara.<id>.pace / .fight = ためし版の切りかえ、kidschara.mute = 音。
   サーバーに保存したくなったら、この3つの関数の中身を差しかえる(読む時は端末の写しを先に返し、
   うしろでサーバーと合わせる形にすると、ほかのファイルは そのまま動く)。 */
(function (g) {
  const Store = {
    getItem(k) { try { return g.localStorage.getItem(k); } catch (e) { return null; } },
    setItem(k, v) { try { g.localStorage.setItem(k, v); } catch (e) { /* 保存できない時も そのまま遊べる */ } },
    removeItem(k) { try { g.localStorage.removeItem(k); } catch (e) {} }
  };
  g.Store = Store;
})(typeof window !== 'undefined' ? window : globalThis);

// 手動アルバムとセーブ領域を圧迫しないよう、初回の小さい画像だけを端末の別領域に置く。
(function(g){
  let db;
  function open(){
    if(!db)db=new Promise((ok,no)=>{
      const r=g.indexedDB.open('kidschara.story',1);
      r.onupgradeneeded=()=>r.result.createObjectStore('cards');
      r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no();
    });
    return db;
  }
  g.Store.card=async function(key,value){
    try{
      const c=await open();
      return await new Promise((ok,no)=>{
        const box=c.transaction('cards',value===undefined?'readonly':'readwrite').objectStore('cards');
        const req=value===undefined?box.get(key):value===null?box.delete(key):box.put(value,key);
        req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);
      });
    }catch(_){return null;}
  };
})(window);
