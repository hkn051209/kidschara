# きろくの出し入れ（savetransfer.js）について

2026-12-11、公開担当（もちゃおさん）が本番ページ5人ぶんへ追加した機能です。

- 各キャラフォルダに `savetransfer.js` を置き、`index.html` の `</body>` 直前に `<script src="savetransfer.js"></script>` を1行追加しただけです。ゲーム本体のファイルは変更していません。
- 画面右上の「きろく」ボタンから、localStorage の `kidschara.*` キー全部を1つのコード（接頭辞 `KIDSCHARA1:` + base64）にしてコピーでき、別のブラウザで貼って読み込むと続きから遊べます。
- ためし版側にも同じ仕組みを入れてもらえると、次回の本番ZIPでそのまま引き継げます。その場合はこのファイルと savetransfer.js は不要になります。
