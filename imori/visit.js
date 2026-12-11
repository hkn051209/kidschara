/* きょうだいで 見せあう 時の つなぎ口。いまは「つながっていない」中身(サーバーは もちゃおさん)。
   ページの ほかの 部分は この かたちで よぶので、サーバーと つなぐ時は ここの 中身だけ 差しかえる。

   出すもの(じぶんの カード) Visit.card(s, C) … 画面に さわらない 計算だけ。ここは 中身つき(そのまま 使える)
     {id, name, color, stage, stageName, bond(0-5), otomo(なかまの kind か null), decor:[かざり], dex:{monsters, otomo, items},
      wins:{kind: かった数}, waza:[おぼえた わざの id], at(ミリ秒)}
     ※ 名前・すがた・あそんだ きろく だけ。保存データ まるごとや 端末の 情報は 入れない

   つなぐ時に 中身を 入れるもの:
     online           … つながっていたら true(true の時だけ 画面に「みせあう」ボタンが でる)
     send(card)       … じぶんの カードを おくる。Promise を かえす
     list()           … きょうだいの カード [card, ...] を Promise で かえす(じぶんは のぞく)
     onVisit(cb)      … だれかが あそびに きた/カードが かわった時に cb(card) を よぶ
     cheer(id, kind)  … きょうだいの カードに ハートなどを おくる(kind: 'heart' だけ いまは)
   保存は いつもどおり store.js(この ファイルは 保存しない) */
(function (g) {
  const Visit = {
    online: false,
    card(s, C) {
      const Care = g.Care, Adv = g.Adventure, Ot = g.Otomo, met = (s.adv && s.adv.met) || {};
      const mons = Adv ? Object.keys(Adv.MONS).filter(k => met[k]).length : 0;
      const ots = Ot ? Object.keys(Ot.DEFS).filter(k => met['otomo:' + k] || ((s.otomo && s.otomo.fr[k]) || 0) > 0).length : 0;
      const items = Care ? Object.keys(Care.ITEMS).filter(k => s.dex[k] > 0).length : 0;
      return {id: C.id, name: C.name, color: C.color, stage: s.stage, stageName: Care ? Care.STAGES[s.stage] : '',
              bond: Care ? Care.bondLevel(s) : 0, otomo: (s.otomo && s.otomo.with) || null, decor: s.decor.slice(0, 12),
              dex: {monsters: mons, otomo: ots, items}, wins: Object.assign({}, (s.adv && s.adv.wins) || {}),
              waza: Adv && Adv.WAZA ? Adv.WAZA.filter(w => s.stage >= w.stage).map(w => w.id) : [], at: Date.now()};
    },
    send(card) { return Promise.resolve(false); },
    list() { return Promise.resolve([]); },
    onVisit(cb) {},
    cheer(id, kind) { return Promise.resolve(false); }
  };
  g.Visit = Visit;
})(typeof window !== 'undefined' ? window : globalThis);
