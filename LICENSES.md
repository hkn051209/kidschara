# つかっている 外の素材と ライセンス(売る時の チェック表)

本人「作り込んで最終売れたらいいな」(12-11)。外から入れた物は ぜんぶ ここに書く。
新しく入れる時は 1行足す: どこから / ライセンス / お金をとって売ってよいか / のせる表記 / 変えたところ。
「?」は まだ わからない所。売る前に 本人が たしかめる。

| もの | どこから | ライセンス | 売ってよい? | のせる表記 | 変えたところ | 使っている所 |
|---|---|---|---|---|---|---|
| 遠景8枚 (dodai/story/vistas.webp) | 今回の制作で OpenAI の画像生成を使用 | 生成物。適用される OpenAI 利用規約に従う | 販売時に利用条件と権利を確認 | 制作方法をこの表に記載 | 新規作成し、8場面を1枚のWebPに配置。参考動画のフレームは不使用 | 冒険、おうちの窓、アルバム |
| ボタンの新しい絵11点 | 今回の制作でSVGを記述 | 新規の図形 | 販売時に利用条件を確認 | この表に制作方法を記載 | food, play, outing, adventure, sleep, home, aim, dodge, skill, attack を刷新して memory を追加 | メニュー・冒険・アルバム |
| 以前からの絵本の森の背景6点 (dodai/story/ の vistas.webp 以外) | 今回の制作で OpenAI の画像生成を使用 | 生成物。利用は適用される OpenAI 利用規約に従う | 販売時は利用条件と権利を確認 | 本表に制作方法を記載 | ゲーム用にWebPに変換。動画のフレームは不使用 | ぼうけん・おでかけ |
| three.js r147 (web/vendor/three.min.js) | threejs.org | MIT | よい | 著作権表記とMITの文を残す(ファイルの頭にある) | なし | 3ページ |
| GLTFLoader.js r147 (web/vendor) | three.js examples | MIT | よい | three.js と同じ | なし | 3ページ |
| three.js r187 (forest-test/three) | threejs.org | MIT | よい | forest-test/three/LICENSE を残す | なし | もりの おためし だけ |
| 森素材10点 (forest-test/objects/*.js) | 00GameDevs (@00vchannel) | MIT(配った元のコードだけ。サイトのロゴ・作者画像・UIは対象外) | よい | 各ファイルの頭の著作権・MIT表記を残す + three.js の表記 | 変更あり: three r147 の ふつうのスクリプトに かえた(tools/forestkit.js → web/forest/)。ゲームでは forestglue.js で たくさん ならべる・きり・夜の くらさに あうよう 絵の命令(シェーダー)を 書きたし | もりの おためし(元のまま) + 3キャラの ぼうけんの森(丸い木・とがった木・草・花・岩・さく の6点。宝箱と水彩の木3点は まだ 使っていない) |
| 炎のドラゴン (assets-00gamedevs-extra/fire-dragon.js → web/boss/fire-dragon.js) | 00GameDevs | MIT(同上) | よい | ファイルの頭の表記を残す + three.js の表記 | ゲームの「つかった そざい」にあり | 入れた(12-11)。変更: r147 で動くよう包みなおし(export→g.BossKit)、WebGL1 用の設定を足した。最後の大ボス「ほのおドラゴン」 |
| polyfork の GLB 6体 (assets-polyfork/*.glb → tools/polyfork_slim.py → polyfork/*.glb) | polyfork.dev | CC BY 4.0 | よい(表記が必要) | 表記はゲームのメニュー「つかった そざい」と README に入れた。変更あり: 色をやわらかく、うごきのコマを間引き、数のかたを小さく | 入れた(12-11、もりオオカミ・ひかりじか・ちびドラ4種) | 入れた |
| polyfork の .mjs | polyfork.dev | 再配布できない | だめ | — | — | 入れない・ページに出さない |
| フォント Zen Maru Gothic | Google Fonts | SIL Open Font License 1.1 | よい | なし(フォントだけ売るのは だめ) | なし | 3ページ(読みこみ) |
| 敵のモデル (bosses/*.model.json: ぬしがめ・スイレンガエル・ハナビラチョウ・クモフワドリ・どんぐりリス・きのこのこ) | 本人がくれた3D(本人の四面図から、Tripo) | Tripo Pro プラン | 本人ともちゃおさん談で 商用OK(12-11。こちらでは 未確認) | ? | ハナビラチョウの右羽を左羽の鏡で直した・軽くした | 3ページ |
| キャラのモデル (models/imori, models/hikono) | 本人がくれたGLB | Tripo で作った物なら Tripo Pro プラン | Tripo製なら 本人ともちゃおさん談で 商用OK(こちらでは 未確認)。ほかの道具なら その条件を確認 | ? | 軽くした | いもり王子・けちゃお |
| キャラのモデル けちゃお(ゴミを とった版 2026-12-11, charas/kechao) | 本人がくれたGLB(kodomo-ikusei-chars-20261211 の hikono/model_light.glb) | Tripo Pro プラン(本人談) | 本人ともちゃおさん談で 商用OK(こちらでは 未確認) | 本人の子(絵) | 軽い版を そのまま。はだの 絵は まえに なおした ものを つかう | けちゃお |
| 従来のボタンの え 19こ（この版では9点を継続使用） (web/icons/*.svg、「森のえほんアイコン」) | 本人がくれた poko-icons-pack.zip(2026-12-11、本人がChatGPTで作った) | ChatGPT(OpenAI)で 作った絵。OpenAI の 利用規約では 作った物の 権利は 使う人に | 本人の もの として あつかう(こちらでは 未確認) | なし | 形は そのまま。ボタンに はめた | 全ページ |
| キャラのモデル ペンペン(からだ と ぼうし, charas/penpen) | 本人がくれたGLB(同じ パック) | Tripo Pro プラン(本人談) | 本人ともちゃおさん談で 商用OK(こちらでは 未確認) | のどか(絵) | ぼうしを 別の モデルに して つけはずし。目の 絵を 表情用に けした | ペンペン |
| キャラのモデル るる(charas/ruru) | 本人がくれたGLB(同じ パック) | Tripo Pro プラン(本人談) | 本人ともちゃおさん談で 商用OK(こちらでは 未確認) | こはる(絵) | 目と 口の 絵を 表情用に けした | るる |
| キャラのモデル ぽち(charas/hiyori) | 本人がくれたGLB(同じ パック) | Tripo Pro プラン(本人談) | 本人ともちゃおさん談で 商用OK(こちらでは 未確認) | ひより(絵) | 目の 絵を 表情用に けした | ぽち |
| キャラ・敵の絵 (refs/) | 本人・子ども・友だちの絵、ChatGPT(本人呼称チャッピ)で作った絵 | ? | ? 使った道具の条件を本人が確認 | ? | — | 参考(ページには出さない) |

## 自分たちで作った物(外の素材ではない)
- ちびもこ・モコドン・キリカブン・キラもこ・もこひつじ・みずしずく・ぼうけんの森・部屋・音(コードで作った形と音)。本人の絵をもとに Claude Duet で作った。
- かぐ・あそびどうぐ10こ(web/furniture.js: すべりだい・ブランコ・トランポリン・つみき・シーソー・おふろ・トイレごや・おともの ベッド・きのこの いす・はなの ベンチ)。コードで作った形。もちゃおさんの遊具メモは 参考だけ(本人談)。
- tools/, web/ の .js(three.js と GLTFLoader をのぞく)。

## 入れないもの(本人が言うまで)
- Low Poly パック(作者表記が要る)、Effekseer(重い)。
- 00GameDevs サイトへの使用報告の送信。

## おでかけ・おとも追加素材
- 花とスイレン: [Kenney Nature Kit](https://kenney.nl/assets/nature-kit)、CC0。
- ベンチ・道しるべ・アシ: [Free Low Poly Rocks & Forest Props by Kuro Assets](https://kuro-assets.itch.io/free-low-poly-rocks-forest)。配布元のライセンスに基づきゲーム内で使用。
- リス: [Low Poly Squirrel by vinish.dev](https://vinish.dev/free-3d-models/low-poly-animals)、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。ゲーム内で表示サイズ・位置を調整し、キラのおともでは発光色を追加。
- ランタン: [Lantern Post by Polyfork](https://polyfork.dev/asset/lantern-post-f47665)、[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。ゲーム内で表示サイズ・位置を調整。
- しぜんの そざい16こ(花5・しだ・くさ・きのこ2・まるた2・きりかぶ2・いわ3): FreeGame3DAssets、CC0(本人がくれた kidschara-assets-freegame3d-nature-20261212 の README による。売る前に 配布元で CC0 を 本人が たしかめる)。web/scenery/nf_*.glb と scenery/tex/。変えたところ: 色の絵だけ のこして(ほかの絵と つやの設定を はずした)、色を うすく やさしく して JPEG/PNG に まとめた(tools/slim_nature.py --pastel)。のせる表記は いらないが ゲームの「つかった そざい」に 書いた。使っている所: おでかけの 原っぱ と ぼうけんの森(きのこのもり・おくのもり・かわべり)。さくらと 2本の木は 12-12 に 見た目が あわず 外した。12-12 の 見た目の見なおしで 広葉樹2本(nf_tree_broad1/2)だけ もどした: 色は うすく しないで(パステルに しない)、原っぱの いちばん おくの 森(かべ)だけに つかう。ぜんぶで 18こ。


## 絵本の森の19匹（2026-12-13）
今回の敵は提供された見本を参考に、woodland.js で組み立てる3Dモデルです。
portraits/ は同モデルを描画したゲーム内図鑑用の画像です。
旧版のモデル、ライブラリとそのクレジットも、互換性のため残しています。
おとものリスは otomo.js のぬいぐるみを表示します。

## 瞳・毛並みと魔法の光（2026-12-14）

以下は技法を調べた資料です。追加の描画処理とエフェクトの絵は、このゲームに合わせて JavaScript、GLSL と Canvas で作成しました。リンク先のコード、モデル、画像、動画、スキルは同梱していません。図鑑の絵は更新後のゲームモデルを描画したものです。

- 事例を探した一覧 [awesome-gpt-6.3-astra](https://github.com/flowith-ai/awesome-gpt-6.3-astra)
- 眼球の曲面とまぶた [cpp-3d-styles #4](https://github.com/petergpt/cpp-3d-styles/blob/main/skills/code-to-video-cpp/library/source/04/sneeze.hpp)
- 視線と表情の連動 [cpp-3d-styles #167](https://github.com/petergpt/cpp-3d-styles/blob/main/skills/code-to-video-cpp/library/source/39/a.hpp)
- 毛先を表面に固定して縁の光を拾う考え方 [cpp-3d-styles #419](https://github.com/petergpt/cpp-3d-styles/blob/main/skills/code-to-video-cpp/library/source/48/fleece.hpp)
- 遠景を複数の層に分けて霧と合わせる描画法 [OpenShanshui](https://github.com/flowith-ai/OpenShanshui/blob/main/examples/web/index.html#L114-L139)
- 同じ条件で向きと表情を並べる検証方法 [vibe-puppet](https://github.com/flowith-ai/vibe-puppet/blob/main/tools/audit.mjs)

## 水辺と小さななかま（2026-12-14）

- creatures/0.png〜3.png は依頼者の立体風の見本、4.png〜7.png はイラスト版の見本に基づいて今回画像生成した透過素材。各10種。river.png と meadow.png も今回生成した背景。
- 名前、特徴、出現条件の案は依頼者提供。外部素材集からの追加はありません。配布・販売時は元の見本の利用権と生成サービスの適用条件を確認してください。
