/* そだてる きまり: おなか・きげん・ねむけ・なかよし・そだち・もちもの・かざり。
   画面に触らない計算だけ。保存は1つの小さなJSON(キーにキャラのidが入るので、同じ端末でも混ざらない)。 */
(function (g) {
  const PACES = {
    // fast = ためし版(すぐ育つ)。full = 本番(あかちゃん→こども 約3日、おとなまで さらに約1週間)
    fast: {fullDrop: 1 / (20 * 60), moodDrop: 1 / (30 * 60), sleepyUp: 1 / (25 * 60), sleepDown: 1 / 90,
           need: [6, 16], minAge: [0, 0]},
    full: {fullDrop: 1 / (6 * 3600), moodDrop: 1 / (8 * 3600), sleepyUp: 1 / (12 * 3600), sleepDown: 1 / (40 * 60),
           need: [24, 80], minAge: [3 * 86400, 10 * 86400]}
  };
  const STAGES = ['あかちゃん', 'こども', 'おとな'];
  const SIZE = [0.62, 0.82, 1.0];
  // もってかえれるもの。food はごはんに、decor はおうちのかざりになる
  const ITEMS = {
    berry:    {name: 'きのみ', kind: 'food', full: .14, mood: .08},
    apple:    {name: 'りんご', kind: 'food', full: .24, mood: .06},
    mushroom: {name: 'きのこ', kind: 'food', full: .18, mood: .05},
    flower:   {name: 'おはな', kind: 'decor'},
    stone:    {name: 'きらきらいし', kind: 'decor'},
    fluff:    {name: 'ふわっこ', kind: 'decor'},
    // ぼうけんで もらえるもの
    bigberry: {name: 'おおきなきのみ', kind: 'food', full: .4, mood: .15},
    fur:      {name: 'ふわふわの け', kind: 'decor'},
    horn:     {name: 'むぎいろの つの', kind: 'decor'},
    goldleaf: {name: 'きんのはっぱ', kind: 'decor'},
    // 旧セーブの素材ID・装備スロット・効果はそのまま。素材の入手先は ForestRoster.loot。
    donguri:  {name: 'つやつやどんぐり', kind: 'mat'},
    kasa:     {name: 'もりの かさ',     kind: 'mat'},
    kiwood:   {name: 'きのねの かけら',    kind: 'mat'},
    moss:     {name: 'ひびきごけ',      kind: 'mat'},
    lotus:    {name: 'みなもの よろい',    kind: 'mat'},
    petal:    {name: 'かざぐるまの はなびら',  kind: 'mat'},
    cloud:    {name: 'そらの はね',    kind: 'mat'},
    rainbow:  {name: 'にじの かけら',    kind: 'mat'},
    kiba:     {name: 'ひかりの きば',  kind: 'mat'},
    uroko:    {name: 'きらめく うろこ', kind: 'mat'},
    ryuuroko: {name: 'よぞらの ぬいと',  kind: 'mat'},
    // もちもの作りで できるもの(RECIPES)。tool = ぼうけんで つかう / gear = もっていると わざが ふえる
    dango:    {name: 'いやしのおだんご', kind: 'tool'},
    kindango: {name: 'きんのおだんご',   kind: 'tool'},
    omamori:  {name: 'ふわふわのおまもり', kind: 'tool'},
    kora:     {name: 'まもりのこうら',   kind: 'gear'},
    // そうび: slot ごとに いちばん つよい ものを じどうで つかう(atk=こうげき ばい / hp=ハート ふえる / spd=はやさ ばい)
    buki1:    {name: 'ムギツノの つえ',  kind: 'equip', slot: 'ぶき', atk: 1.15},
    buki2:    {name: 'ツリネグモの つえ',  kind: 'equip', slot: 'ぶき', atk: 1.3},
    buki3:    {name: 'トバリワニの つえ',  kind: 'equip', slot: 'ぶき', atk: 1.5},
    buki4:    {name: 'ホロハネの にじづえ',      kind: 'equip', slot: 'ぶき', atk: 1.75},
    fuku1:    {name: 'ホロロクの ケープ',   kind: 'equip', slot: 'ふく', hp: 1},
    fuku2:    {name: 'ウロノオトの こけコート',    kind: 'equip', slot: 'ふく', hp: 2},
    fuku3:    {name: 'ホロハネの はごろも',      kind: 'equip', slot: 'ふく', hp: 3},
    kutsu1:   {name: 'ハリムジナの くつ',  kind: 'equip', slot: 'くつ', spd: 1.1},
    kutsu2:   {name: 'かざぐるまの くつ',  kind: 'equip', slot: 'くつ', spd: 1.2},
    buki5:    {name: 'ツギハギの つえ',    kind: 'equip', slot: 'ぶき', atk: 1.4},
    kutsu3:   {name: 'ヒカリヌスミの くつ',  kind: 'equip', slot: 'くつ', spd: 1.3},
    buki6:    {name: 'ヨルヌイの ほしづえ',    kind: 'equip', slot: 'ぶき', atk: 2},
    fuku4:    {name: 'ヨルヌイの マント',  kind: 'equip', slot: 'ふく', hp: 4},
    // かぐ・あそびどうぐ(へやに おける。かたちは furniture.js)
    caplamp: {name:'クチキバネの ランプ',kind:'furn'},
    meadowmat: {name:'ワタマユの はなラグ',kind:'furn'},
    gemclock: {name:'ミズカガミの とけい',kind:'furn'},
    pocketboss: {name:'フタツメクラゲの ぬいぐるみ',kind:'furn'},
    slide:      {name: 'すべりだい',     kind: 'furn'},
    swing:      {name: 'ブランコ',       kind: 'furn'},
    trampoline: {name: 'トランポリン',   kind: 'furn'},
    blocks:     {name: 'つみき',         kind: 'furn'},
    seesaw:     {name: 'シーソー',       kind: 'furn'},
    bath:       {name: 'おふろ',         kind: 'furn'},
    toilet:     {name: 'トイレごや',     kind: 'furn'},
    otomobed:   {name: 'おともの ベッド', kind: 'furn'},
    stool:      {name: 'きのこの いす',   kind: 'furn'},
    bench:      {name: 'はなの ベンチ',   kind: 'furn'},
    starlamp: {name: 'おやすみの ほしランプ', kind: 'furn'},
    cloudpillow: {name: 'くもの まくら', kind: 'furn'},
    bookshelf: {name: 'おやすみの えほんだな', kind: 'furn'},
    pinwheel: {name: 'にじの かざぐるま', kind: 'furn'},
    logseat: {name: 'もりの きりかぶ', kind: 'furn'},
    gemstand: {name: 'ほうせきの てんじだい', kind: 'furn'}
  };
  const SLOTS = ['ぶき', 'ふく', 'くつ'];
  // もちもの作り: need の そざいを つかって 1つ できる
  const RECIPES = {
    dango:    {need: {berry: 2, mushroom: 1},   desc: 'ぼうけんで たべると ハートが 2つ もどる'},
    kindango: {need: {bigberry: 1, goldleaf: 1}, desc: 'ぼうけんで たべると ハートが ぜんぶ もどる'},
    omamori:  {need: {fluff: 1, flower: 2},     desc: 'もっていくと、いちど だけ こうげきを ふせいでくれる'},
    kora:     {need: {stone: 2, fur: 1},        desc: 'もちものの「まもり」が えらべるように なる', once: true},
    // ぶき・ふく・くつの初級は、はらっぱの3種から1回ずつで3つとも作れる。
    buki1:    {need: {horn: 1, donguri: 1},              desc: 'こうげきが すこし つよくなる', once: true},
    fuku1:    {need: {fur: 1, horn: 1},                  desc: 'ハートが 1つ ふえる', once: true},
    kutsu1:   {need: {donguri: 1, fur: 1},               desc: 'すこし はやく はしれる', once: true},
    buki2:    {need: {kiwood: 2, kasa: 1},               desc: 'こうげきが つよくなる', once: true},
    buki5:    {need: {uroko: 3, stone: 2},               desc: 'こうげきが もっと つよくなる', once: true},
    fuku2:    {need: {moss: 2, kiwood: 1, fur: 1},       desc: 'ハートが 2つ ふえる', once: true},
    buki3:    {need: {lotus: 2, uroko: 2, goldleaf: 1},  desc: 'こうげきが ぐっと つよくなる', once: true},
    kutsu2:   {need: {petal: 2, lotus: 1},               desc: 'もっと はやく はしれる', once: true},
    kutsu3:   {need: {kiba: 2, petal: 1, fur: 1},        desc: 'いちばん はやく はしれる', once: true},
    fuku3:    {need: {cloud: 1, fluff: 2, goldleaf: 1},  desc: 'ハートが 3つ ふえる', once: true},
    buki4:    {need: {rainbow: 1, cloud: 2, goldleaf: 1},desc: 'こうげきが とても つよくなる', once: true},
    // さいごのボスからもらう ぬいと3本で、つえと マントを両方仕立てられる。
    buki6:    {need: {ryuuroko: 2, rainbow: 1, goldleaf: 1}, desc: 'こうげきが いちばん つよくなる', once: true},
    fuku4:    {need: {ryuuroko: 1, rainbow: 1, goldleaf: 1},  desc: 'ハートが 4つ ふえる', once: true},
    // かぐ・あそびどうぐ(1つずつ)。おみやげ4品はそれぞれ対応する子の通常のごほうび1回分。
    caplamp:    {need: {kasa: 2, mushroom: 1}, desc: 'はねの あかりを つけたり けしたり', once: true},
    meadowmat:  {need: {flower: 2, fluff: 2},  desc: 'ふんわりした まゆの おはなで ひとやすみ', once: true},
    gemclock:   {need: {uroko: 2, stone: 2},   desc: 'みずいろの とけいが じかんを おしえるよ', once: true},
    pocketboss: {need: {kasa: 1, fluff: 2},    desc: 'ぎゅっとすると、ゆらゆら ゆれるよ', once: true},
    slide:      {need: {kiwood: 2, donguri: 2}, desc: 'のぼって しゅーっと すべる', once: true},
    swing:      {need: {kiwood: 1, fur: 2},     desc: 'ゆらゆら こぐ', once: true},
    trampoline: {need: {fluff: 3, kasa: 2},     desc: 'ぴょんぴょん はねる', once: true},
    blocks:     {need: {donguri: 3, stone: 1},  desc: 'たかく つんで あそぶ', once: true},
    seesaw:     {need: {kiwood: 1, horn: 1},    desc: 'おともと ぎったん ばったん', once: true},
    bath:       {need: {stone: 3, fluff: 2},    desc: 'あわあわの おゆに かたまで つかる', once: true},
    toilet:     {need: {kiwood: 1, kasa: 1},    desc: 'ちいさな こや。なかは ないしょ', once: true},
    otomobed:   {need: {fur: 2, fluff: 2},      desc: 'おともが まるくなって ねる', once: true},
    stool:      {need: {kasa: 2},               desc: 'すわって ひとやすみ', once: true},
    bench:      {need: {kiwood: 1, flower: 3},  desc: 'おともと ならんで すわる', once: true},
    starlamp: {need: {stone: 2, goldleaf: 1}, desc: 'ほしの あかりを つけたり けしたり', once: true},
    cloudpillow: {need: {fur: 1, fluff: 2}, desc: 'ふわんと しずむ まくらで ひとやすみ', once: true},
    bookshelf: {need: {kiwood: 2, flower: 1}, desc: 'どんな おはなしが とびだすかな？', once: true},
    pinwheel: {need: {donguri: 1, flower: 2}, desc: 'くるくる まわして かぜあそび', once: true},
    logseat: {need: {kiwood: 1, mushroom: 1}, desc: 'ちょこんと すわって ひとやすみ', once: true},
    gemstand: {need: {stone: 2, uroko: 1}, desc: 'きらきら うかぶ ほうせきを ながめよう', once: true}
  };
  // かりの いらい: 1つずつ じゅんばんに。星が おおいほど つよい あいて。
  // kind の あいてに n かい かつ(strong=つよい すがたに かつ)。opens = クリアすると いける ばしょ(かつと ひらく みちと おなじ)
  const HUNTS = [
    {id: 'h1',  star: 1, kind: 'chibimoko', n: 3, text: 'ホロロクに 3かい かつ',          gift: [['fur', 2], ['berry', 2]]},
    {id: 'h2',  star: 1, kind: 'risu',      n: 2, text: 'ハリムジナに 2かい かつ',      gift: [['donguri', 2]]},
    {id: 'h3',  star: 1, kind: 'kinoko',    n: 2, text: 'クチキバネに 2かい かつ',        gift: [['kasa', 2]]},
    {id: 'h4',  star: 2, kind: 'mokodon',   n: 1, text: 'マルノコガイに かつ',                gift: [['horn', 1], ['bigberry', 2]], opens: 'おくのもり'},
    {id: 'h5',  star: 3, kind: 'kirikabu',  n: 1, text: 'ツリネグモに かつ',              gift: [['kiwood', 1], ['goldleaf', 1]], opens: 'こけの だいち'},
    {id: 'h6',  star: 4, kind: 'kame',      n: 1, text: 'ウロノオトと なかよく なる',        gift: [['moss', 2], ['goldleaf', 1]], opens: 'すいれんの いけ'},
    {id: 'h7',  star: 4, kind: 'suiren',    n: 1, text: 'トバリワニと なかよく なる',  gift: [['lotus', 2], ['goldleaf', 1]], opens: 'はなびらの おか'},
    {id: 'h8',  star: 5, kind: 'hanabira',  n: 1, text: 'カザグルマトカゲと なかよく なる',  gift: [['petal', 2], ['goldleaf', 1]], opens: 'くもの はらっぱ'},
    {id: 'h9',  star: 5, kind: 'kumofuwa',  n: 1, text: 'ホロハネと なかよく なる',    gift: [['cloud', 2], ['rainbow', 1]]},
    {id: 'h10', star: 5, kind: 'kirikabu',  n: 1, strong: true, text: 'つよい ツリネグモに かつ',         gift: [['kiwood', 2], ['rainbow', 1]]},
    {id: 'h11', star: 6, kind: 'kame',      n: 1, strong: true, text: 'つよい ウロノオトと なかよく なる',   gift: [['moss', 3], ['rainbow', 1]]},
    {id: 'h12', star: 6, kind: 'suiren',    n: 1, strong: true, text: 'つよい トバリワニと なかよく なる', gift: [['lotus', 3], ['rainbow', 1]]},
    {id: 'h13', star: 7, kind: 'hanabira',  n: 1, strong: true, text: 'つよい カザグルマトカゲと なかよく なる', gift: [['petal', 3], ['rainbow', 2]]},
    {id: 'h14', star: 7, kind: 'kumofuwa',  n: 1, strong: true, text: 'つよい ホロハネと なかよく なる',   gift: [['cloud', 3], ['rainbow', 2]]}
  ];
  // きょうの おねがい: 1日 1つ。ev は Care.ev で かぞえる できごと
  const WISHES = [
    {id: 'berry',  text: 'きのみを 3こ みつける',      ev: 'take:berry',     n: 3},
    {id: 'flower', text: 'おはなを 2こ みつける',      ev: 'take:flower',    n: 2},
    {id: 'mush',   text: 'きのこを 2こ みつける',      ev: 'take:mushroom',  n: 2},
    {id: 'stone',  text: 'きらきらいしを 1こ みつける', ev: 'take:stone',     n: 1},
    {id: 'chibi',  text: 'ぼうけんで ホロロクに 2かい かつ', ev: 'win:chibimoko', n: 2},
    {id: 'ball',   text: 'ボールで 2かい あそぶ',       ev: 'play',           n: 2},
    {id: 'bath',   text: 'おふろに はいる',            ev: 'bath',           n: 1},
    {id: 'pet',    text: '8かい なでる',              ev: 'pet',            n: 8},
    {id: 'craft',  text: 'もちものを 1つ つくる',       ev: 'craft',          n: 1},
    {id: 'fav',    text: 'すきな たべものを あげる',     ev: 'eat:fav',        n: 1}
  ];
  const WISH_GIFTS = [['bigberry', 1], ['goldleaf', 1], ['fav', 1]];
  const BASIC = {name: 'いつものごはん', full: .22, mood: .03};
  const MAX_DECOR = 12;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  function fresh(now) {
    const s = {v: 1, born: now, last: now, stage: 0, pts: 0, full: .7, mood: .7, sleepy: .15, bond: 0,
            asleep: false, bag: {fav: 1}, decor: [], dex: {}, favDay: dayKey(now), chestDay: '', outings: 0, caught: 0};
    Care.wish(s, now);
    return s;
  }

  const Care = {
    PACES, STAGES, SIZE, ITEMS, BASIC, MAX_DECOR, RECIPES, WISHES, HUNTS, SLOTS, dayKey,
    key: (id) => 'kidschara.' + id + '.v1',
    load(store, id, now) {
      let s = null;
      try { s = JSON.parse(store.getItem(Care.key(id)) || 'null'); } catch (e) { s = null; }
      if (!s || s.v !== 1) return {s: fresh(now), isNew: true, away: 0};
      const away = Math.max(0, (now - s.last) / 1000);
      Care.tick(s, Math.min(away, 3 * 86400), null, true);
      const newDay = Care.daily(s, now);
      s.last = now;
      return {s, isNew: false, away, newDay};
    },
    save(store, id, s, now) { s.last = now; try { store.setItem(Care.key(id), JSON.stringify(s)); } catch (e) { /* 保存できない時もそのまま遊べる */ } },
    reset(store, id, now) { try { store.removeItem(Care.key(id)); } catch (e) {} return fresh(now); },
    // その日はじめて開いた時: すきなたべものを1つもらえる
    daily(s, now) {
      const k = dayKey(now);
      Care.wish(s, now);
      if (s.favDay !== k) { s.favDay = k; s.bag.fav = (s.bag.fav || 0) + 1; return true; }
      return false;
    },
    // ---- もちもの作り ----
    canCraft(s, id) {
      const R = RECIPES[id]; if (!R) return false;
      if (R.once && s.bag[id] > 0) return false;
      return Object.keys(R.need).every(k => (s.bag[k] || 0) >= R.need[k]);
    },
    craft(s, id) {
      if (!Care.canCraft(s, id)) return false;
      const R = RECIPES[id];
      Object.keys(R.need).forEach(k => {
        s.bag[k] -= R.need[k];
        // かざりに ならべていた ぶんも へらす(もちものの 数より 多く かざらない)
        while (s.decor.filter(d => d === k).length > s.bag[k]) s.decor.splice(s.decor.lastIndexOf(k), 1);
      });
      s.bag[id] = (s.bag[id] || 0) + 1; s.dex[id] = (s.dex[id] || 0) + 1;
      Care.ev(s, 'craft');
      return true;
    },
    use(s, id) { if (!(s.bag[id] > 0)) return false; s.bag[id]--; return true; },
    // ---- そうび: もっている なかで slot ごとに いちばん つよい もの ----
    gear(s) {
      const G = {atk: 1, hp: 0, spd: 1, on: {}};
      Object.keys(ITEMS).forEach(k => {
        const I = ITEMS[k]; if (I.kind !== 'equip' || !(s.bag[k] > 0)) return;
        const cur = G.on[I.slot] && ITEMS[G.on[I.slot]], v = (x) => (x.atk || 1) * (x.spd || 1) + (x.hp || 0);
        if (!cur || v(I) > v(cur)) G.on[I.slot] = k;
      });
      Object.values(G.on).forEach(k => { const I = ITEMS[k]; G.atk *= I.atk || 1; G.hp += I.hp || 0; G.spd *= I.spd || 1; });
      return G;
    },
    // ---- かりの いらい ----
    // s.hunt = {i: いまの いらいの ばんごう, base: はじめた時の かった かず}。
    // opens の ある いらいは まえに かっていても クリア(みちは もう ひらいているので)
    winsOf(s, kind, strong) { const ad = s.adv || {}; return ((strong ? ad.strong : ad.wins) || {})[kind] || 0; },
    hunt(s) {
      s.hunt = s.hunt || {i: 0, base: null};
      const H = HUNTS[s.hunt.i]; if (!H) return null;
      const w = Care.winsOf(s, H.kind, H.strong);
      if (s.hunt.base == null) s.hunt.base = H.opens ? 0 : w;
      return {def: H, i: s.hunt.i, got: Math.max(0, Math.min(H.n, w - s.hunt.base))};
    },
    // いらいが かなっていたら ごほうびを 入れて つぎへ。かなった いらいを かえす
    huntCheck(s) {
      const h = Care.hunt(s); if (!h || h.got < h.def.n) return null;
      h.def.gift.forEach(([k, n]) => { for (let i = 0; i < n; i++) Care.take(s, k); });
      s.hunt.i++; s.hunt.base = null; Care.hunt(s); s.bond += 2;
      return h.def;
    },
    // ---- きょうの おねがい ----
    // s.wish = {day, id, got: 何回できたか, done, gift: [もの, 数], told: できた知らせを 出したか}
    wish(s, now) {
      const k = dayKey(now);
      if (!s.wish || s.wish.day !== k) {
        let h = 0; for (const c of k + (s.born || 0)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
        const last = s.wish && s.wish.id, list = WISHES.filter(w => w.id !== last), w = list[h % list.length];
        s.wish = {day: k, id: w.id, got: 0, done: false, gift: WISH_GIFTS[(h >>> 4) % WISH_GIFTS.length], told: true};
      }
      // 古いセーブで符号付きのシフトによりごほうびが抜けたときも、達成回数は保つ。
      if (!Array.isArray(s.wish.gift)) {
        let h=0;
        for (const c of k + (s.born || 0)) h=(h*31+c.charCodeAt(0))>>>0;
        s.wish.gift=WISH_GIFTS[(h>>>4)%WISH_GIFTS.length];
      }
      return s.wish;
    },
    wishDef(s) { return s.wish && WISHES.find(w => w.id === s.wish.id); },
    // できごとを かぞえる。おねがいが かなったら ごほうびを もちものに 入れて true
    ev(s, name, n) {
      const w = s.wish, D = Care.wishDef(s);
      if (!w || w.done || !D || D.ev !== name) return false;
      w.got = Math.min(D.n, w.got + (n || 1));
      if (w.got < D.n) return false;
      w.done = true; w.told = false;
      const [gk, gn] = w.gift; s.bag[gk] = (s.bag[gk] || 0) + gn; if (gk !== 'fav') s.dex[gk] = (s.dex[gk] || 0) + gn;
      s.bond += 2;
      return true;
    },
    // 時間の流れ。pace は 'fast' か 'full'。away=true は留守のあいだ(おなかは .15 より下がらない)
    tick(s, dt, pace, away) {
      const P = PACES[pace || Care.pace];
      if (s.asleep) {
        s.sleepy = clamp(s.sleepy - P.sleepDown * dt);
        s.full = clamp(s.full - P.fullDrop * dt * .5);
        if (s.sleepy <= 0.02) { s.asleep = false; s.woke = true; }
      } else {
        s.full = clamp(s.full - P.fullDrop * dt);
        s.sleepy = clamp(s.sleepy + P.sleepyUp * dt);
        const target = (s.full < .25 ? .2 : .55);
        if (s.mood > target) s.mood = clamp(s.mood - P.moodDrop * dt);
      }
      if (away && s.full < .15) s.full = .15;
    },
    pace: 'fast',
    grow(s, n, now) {
      s.pts += n;
      const P = PACES[Care.pace];
      if (s.stage < 2 && s.pts >= P.need[s.stage] && (now - s.born) / 1000 >= P.minAge[s.stage]) {
        s.stage++; return true;
      }
      return false;
    },
    // ごはん。what = 'basic' | 'fav' | ITEMS の food。返り値 'ok' | 'full' | 'none'
    canEat(s, what) {
      if (what !== 'basic' && !(s.bag[what] > 0)) return 'none';
      if (s.full > .93 && what !== 'fav') return 'full';
      return 'ok';
    },
    eat(s, what, now) {
      let f;
      if (what === 'basic') f = BASIC;
      else if (what === 'fav') f = {full: .3, mood: .4};
      else f = ITEMS[what];
      if (what !== 'basic') s.bag[what]--;
      s.full = clamp(s.full + f.full); s.mood = clamp(s.mood + f.mood);
      s.bond += what === 'fav' ? 3 : 1;
      if (what === 'fav') Care.ev(s, 'eat:fav');
      return Care.grow(s, what === 'fav' ? 3 : 1, now);
    },
    pet(s, amt) { s.mood = clamp(s.mood + amt); s.bond += amt * 4; },
    play(s, now) { s.mood = clamp(s.mood + .15); s.sleepy = clamp(s.sleepy + .03); s.bond += 1; Care.ev(s, 'play'); return Care.grow(s, 1, now); },
    bath(s, now) { s.mood = clamp(s.mood + .12); s.bond += 1; Care.ev(s, 'bath'); return Care.grow(s, 1, now); },
    sleep(s) { s.asleep = true; },
    wake(s) { s.asleep = false; s.mood = clamp(s.mood - (s.sleepy > .5 ? .05 : 0)); },
    // 見つけたものはまず持ち物へ。部屋に飾るときだけ decor を変更する。
    take(s, item) {
      s.bag[item] = (s.bag[item] || 0) + 1;
      s.dex[item] = (s.dex[item] || 0) + 1;
      if (item === 'fluff') s.caught++;
      Care.ev(s, 'take:' + item);
    },
    walkCost(s, dist) { s.full = clamp(s.full - dist * .0025); s.sleepy = clamp(s.sleepy + dist * .0015); },
    backHome(s, now) { s.outings++; s.mood = clamp(s.mood + .1); s.bond += 2; return Care.grow(s, 3, now); },
    chestReady(s, now) { return s.chestDay !== dayKey(now); },
    openChest(s, now) { s.chestDay = dayKey(now); s.bag.fav = (s.bag.fav || 0) + 1; },
    bondLevel(s) { return Math.min(5, Math.floor(Math.sqrt(s.bond / 3))); },
    // いまの気分(顔や反応に使う)
    feel(s) {
      if (s.asleep) return 'sleep';
      if (s.full < .2) return 'hungry';
      if (s.sleepy > .8) return 'sleepy';
      if (s.mood > .75) return 'happy';
      if (s.mood < .3) return 'sulky';
      return 'calm';
    }
  };
  g.Care = Care;
})(typeof window !== 'undefined' ? window : globalThis);
