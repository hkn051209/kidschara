/* Battle encounters keep the original progression keys; the visible species and model can be changed independently. */
(function(g){
 const rows=[
 // save key, GLB filename, name, habitat caption, target height, maximum horizontal width/length, signature actions, spawn positions
 ['chibimoko','holoroku','ホロロク','はらっぱの はねむし',1.03,2.1,['jump','tackle'],[['field',-4,14],['field',5,9],['windmeadow',-12,20]]],
 ['kiramoko','karapokke','カラポッケ','かぜの のはらの かくれんぼ',1.28,2.5,['tackle'],[['windmeadow',-13,16]]],
 ['risu','harimujina','ハリムジナ','はらっぱの あなほり',1.18,2.65,['charge','tackle'],[['field',-3,7],['sunnybank',12,24]]],
 ['mugitsuno','mugitsuno','ムギツノ','はらっぱの おおもの',1.94,3.55,['charge'],[['field',-1.8,18.6]]],
 ['kinoko','kuchikibane','クチキバネ','きのこのもりの はね',1.48,3.1,['tackle','throw'],[['shroom',-15,.5],['shroom',-24,1]]],
 ['yamidora','futatsume','フタツメクラゲ','きのこのもりの うきぐも',1.72,2.75,['jump','throw'],[['shroom',-22,-8]]],
 ['mokodon','marunokogai','マルノコガイ','きのこのもりの ぬし',2.3,3.25,['charge','spin'],[['shroom',-20,-3]]],
 ['kirikabu','tsurinegumo','ツリネグモ','おくのもりの ちゅうボス',2.55,4.0,['throw','spin','jump'],[['deep',0,-28]]],
 ['drop','kawakurumi','カワクルミ','かわべりの はさみ',1.02,2.15,['tackle','lunge'],[['river',16,2],['lake',38,-4]]],
 ['hidora','amasujiimori','アマスジイモリ','かわべりの あめしっぽ',1.16,2.85,['lunge','throw'],[['river',21,-6]]],
 ['kiradora','mizukagami','ミズカガミ','みずうみの なみ',.84,2.85,['spin','lunge'],[['lake',43,-9]]],
 ['suiren','tobariwani','トバリワニ','いけの だいボス',2.65,8.25,['lunge','stomp','shell','call'],[['suirenarena',66,16]]],
 ['sheep','watamayu','ワタマユ','はなばたけの わた',1.15,2.04,['jump','tackle'],[['hana',22,24],['hill',-22,26]]],
 ['hanabira','kazagurumatokage','カザグルマトカゲ','はなびらの おかの だいボス',4.1,7.9,['charge','spin','quake','call'],[['hanabiraarena',42,42]]],
 ['moyadora','kanemushi','カネムシ','おかの かねおと',1.51,2.20,['jump','throw'],[['hill',-21,30]]],
 ['kumofuwa','horohane','ホロハネ','くもの はらっぱの だいボス',3.65,8.3,['charge','jump','stomp','shell'],[['kumofuwaarena',-48,44]]],
 ['ookami','hikarinusumi','ヒカリヌスミ','おくのもりの しのびあし',1.77,3.65,['tackle','charge'],[['deep',-5,-30],['deep',6,-31]]],
 ['shika','tsugihagitokage','ツギハギトカゲ','いずみの いわよろい',1.94,4.4,['charge','spin'],[['spring',-40,-15]]],
 ['kame','uronoooto','ウロノオト','こけの だいちの だいボス',4.45,8.5,['stomp','quake','call','shell'],[['kamearena',0,-59]]],
 ['honoo','yorunui','ヨルヌイ','たにの さいごの だいボス',3.85,8.6,['spin','charge','stomp','call'],[['honooarena',-47,-41]]]
 ];
 const entries=Object.fromEntries(rows.map(([key,asset,name,sub,height,length,moves,positions])=>[key,{asset,name,sub,height,length,moves,positions}]));
 const places={
 holoroku:'なきながら ぴょん！',karapokke:'うつわが かたん',harimujina:'つちの におい…',kuchikibane:'はねが ひらいた！',futatsume:'ほうしが ふくらんだ！',
 marunokogai:'からに かくれた！',tsurinegumo:'いとを はった！',kawakurumi:'はさみを もちあげた！',amasujiimori:'しっぽが ゆれた！',mizukagami:'みなもが きらっ！',
 watamayu:'かぜが ふいた！',kazagurumatokage:'えりが ひらいた！',kanemushi:'ごぉん！',horohane:'みみを ひろげた！',hikarinusumi:'みみが ひかった！',
 tsugihagitokage:'いわの よろいが きしんだ！',uronoooto:'つのが ひびいた！',tobariwani:'みずが はねた！',yorunui:'しっぽが ひかった！',mugitsuno:'ツノを ひく…！'};
 const parts={kirikabu:'かさの こぶ',kame:'せなかの こけ',suiren:'かたい せなか',hanabira:'えりの かけら',kumofuwa:'みみの はし',honoo:'ひかる しっぽ'};
 const byPlace={};
 for(const [key,asset,name,sub,height,length,moves,positions] of rows) for(const [area] of positions) (byPlace[area]??=new Set()).add(name);
 const guide=Object.fromEntries(Object.entries(byPlace).map(([k,v])=>[k,[...v].join('・')]));
 const companions={chibimoko:['field','windmeadow'],mokodon:['shroom','lake'],risu:['hana','hill'],kinoko:['shroom','spring'],sheep:['hana','hill'],drop:['river','lake'],ookami:['deep','spring']};
 // Shared save/item keys, now tied to the visible habitat and design.
 const loot={
  holoroku:[['fur',1],['berry',1]],karapokke:[['stone',2],['goldleaf',1]],harimujina:[['donguri',2],['fur',1]],
  mugitsuno:[['horn',2],['bigberry',1]],kuchikibane:[['kasa',2],['mushroom',1]],futatsume:[['kasa',1],['fluff',2],['mushroom',1]],
  marunokogai:[['kiwood',2],['horn',1],['bigberry',2]],tsurinegumo:[['kiwood',3],['goldleaf',1],['kasa',1]],
  kawakurumi:[['stone',2],['donguri',1]],amasujiimori:[['uroko',2],['berry',1]],
  mizukagami:[['uroko',2],['stone',2],['rainbow',1,.42]],tobariwani:[['lotus',3],['uroko',3],['goldleaf',2]],
  watamayu:[['fluff',2],['flower',2]],kazagurumatokage:[['petal',3],['flower',3],['goldleaf',2]],kanemushi:[['stone',2],['goldleaf',1],['rainbow',1,.36]],
  horohane:[['cloud',3],['fluff',3],['rainbow',1]],hikarinusumi:[['kiba',2],['fur',2],['goldleaf',1]],
  tsugihagitokage:[['uroko',3],['stone',2],['rainbow',1,.47]],uronoooto:[['moss',3],['kiwood',2],['goldleaf',2]],
  yorunui:[['ryuuroko',3],['rainbow',2],['goldleaf',2]]
 };
 g.ForestRoster={loot,entries,ids:rows.map(r=>r[0]),assets:rows.map(r=>r[1]),spawns:rows.flatMap(r=>r[7].map(p=>[r[0],...p])),places,parts,guide,companions};
})(window);
