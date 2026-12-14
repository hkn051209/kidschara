/* みんなで あそぶ時の つなぎ口。いまは「ひとりだけ」の 中身。
   サーバーと やりとりする時は、ここの 中身だけ 差しかえる(ほかの ファイルは このかたちで よぶ)。
   - count(): いっしょに いる子の 数(じぶんも ふくむ)。大ボスの HP は これで ふえる(BIGS の hpPer)
   - others(): ほかの子 [{id, name, color, x, z, yaw, act}]
   - join(room) / leave(): 部屋に 入る / 出る
   - sendMe(state): じぶんの いち・わざ を おくる(1びょうに 10回くらい)
   - sendBoss(state) / onBoss(cb): ボスの じょうたい(ホストの子だけ おくる) */
(function (g) {
  const actions=new Set();
  const Net = {
    onAction(fn){actions.add(fn);return ()=>actions.delete(fn)},
    recordAction(type,code){
      if(!['outing','combo','dodge'].includes(type)||!/^[a-z0-9]{1,16}$/.test(String(code)))return;
      const event=Object.freeze({type,code:String(code)});
      for(const fn of actions)try{fn(event)}catch(err){console.warn(err)}
    },
    online: false,
    count: () => 1,
    others: () => [],
    isHost: () => true,
    join(room) {}, leave() {},
    sendMe(state) {},
    sendBoss(state) {},
    onBoss(cb) {}
  };
  g.Net = Net;
})(typeof window !== 'undefined' ? window : globalThis);
