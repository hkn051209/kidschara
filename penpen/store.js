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
