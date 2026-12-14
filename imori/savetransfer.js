/* きろくの出し入れ（もちゃおさん追加分）
   このタブレットのブラウザに保存されている きろく（localStorage の kidschara.* キー全部）を
   1つの「あいことばコード」にしてコピーでき、別のブラウザで貼ると続きから遊べる。
   ゲーム本体の保存は store.js のまま。ここは読み書きの窓口だけ。 */
(function () {
  var PREFIX = 'KIDSCHARA1:';

  function collect() {
    var data = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf('kidschara.') === 0) data[k] = localStorage.getItem(k);
    }
    return data;
  }

  function encode(data) {
    var json = JSON.stringify(data);
    var bytes = new TextEncoder().encode(json);
    var bin = '';
    var CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    }
    return PREFIX + btoa(bin);
  }

  function decode(code) {
    code = String(code).replace(/\s+/g, '');
    if (code.indexOf(PREFIX) !== 0) throw new Error('prefix');
    var bin = atob(code.slice(PREFIX.length));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function el(tag, css, text) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    return e;
  }

  var BTN = 'font-size:16px;padding:10px 14px;border-radius:12px;border:2px solid #f2b64f;background:#fff;color:#4a3226;font-weight:bold;';

  function openPanel() {
    if (document.getElementById('st-panel')) return;
    var wrap = el('div', 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:99999;display:flex;align-items:center;justify-content:center;');
    wrap.id = 'st-panel';
    var box = el('div', 'background:#fff7e8;border-radius:18px;padding:18px;width:92%;max-width:440px;max-height:88vh;overflow:auto;color:#4a3226;font-family:sans-serif;');
    box.appendChild(el('div', 'font-size:19px;font-weight:bold;margin-bottom:8px;', 'きろくの うつしかえ'));
    box.appendChild(el('div', 'font-size:14px;line-height:1.6;margin-bottom:10px;', 'いまの きろくを コードにして もっていけます。べつの ブラウザで コードを いれると、つづきから あそべます。'));
    var ta = el('textarea', 'width:100%;height:110px;font-size:12px;border:2px solid #f2b64f;border-radius:10px;padding:8px;box-sizing:border-box;');
    ta.placeholder = 'ここに コードが でます／いれる ときは ここに はってね';
    box.appendChild(ta);
    var msg = el('div', 'font-size:14px;min-height:20px;margin:8px 0;color:#b3541e;');
    box.appendChild(msg);
    var row = el('div', 'display:flex;gap:8px;flex-wrap:wrap;');
    var bOut = el('button', BTN, 'コードを だす');
    bOut.onclick = function () {
      var data = collect();
      if (!Object.keys(data).length) { msg.textContent = 'まだ きろくが ありません'; return; }
      ta.value = encode(data);
      ta.select();
      msg.textContent = 'コードが できました。「コピー」を おしてね';
    };
    var bCopy = el('button', BTN, 'コピー');
    bCopy.onclick = function () {
      ta.select();
      function done() { msg.textContent = 'コピーしました'; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ta.value).then(done, function () { document.execCommand('copy'); done(); });
      } else { document.execCommand('copy'); done(); }
    };
    var bIn = el('button', BTN, 'このコードで はじめる');
    bIn.onclick = function () {
      if (!ta.value.trim()) { msg.textContent = 'コードを はってから おしてね'; return; }
      if (!window.confirm('いまの きろくは きえて、コードの きろくに なります。いいですか？')) return;
      try {
        var data = decode(ta.value);
        Object.keys(data).forEach(function (k) {
          if (k.indexOf('kidschara.') === 0) localStorage.setItem(k, data[k]);
        });
        msg.textContent = 'よみこみました。ページを ひらきなおします';
        setTimeout(function () { location.reload(); }, 600);
      } catch (e) {
        msg.textContent = 'コードが ちがうみたいです';
      }
    };
    var bClose = el('button', BTN, 'とじる');
    bClose.onclick = function () { wrap.remove(); };
    row.appendChild(bOut); row.appendChild(bCopy); row.appendChild(bIn); row.appendChild(bClose);
    box.appendChild(row);
    wrap.appendChild(box);
    document.body.appendChild(wrap);
  }

  function init() {
    if (!window.CHARA || document.getElementById('st-open')) return;
    var menu = document.getElementById('menu');
    if (!menu) return;
    var b = el('button', '', 'きろくの うつしかえ');
    b.id = 'st-open';
    b.type = 'button';
    b.onclick = function () {
      menu.hidden = true;
      var more = document.getElementById('moreBtn');
      if (more) more.setAttribute('aria-expanded', 'false');
      openPanel();
    };
    menu.insertBefore(b, document.getElementById('creditBtn') || document.getElementById('resetBtn'));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
