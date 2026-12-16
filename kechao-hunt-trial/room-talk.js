/* Explicit one-shot speech. No game backend, no audio/text storage, no automatic fallback to remote recognition. */
(function (g) {
  'use strict';
  const phrases = [
    ['おはよう', 'morning', /^(?:おはよ(?:う)?(?:ございます)?|ぐっどもーにんぐ)$/],
    ['あそぼ', 'play', /^(?:一緒に|いっしょに)?(?:遊ぼ(?:う)?|あそぼ(?:う)?|遊んで|あそんで)$/],
    ['ただいま', 'home', /^(?:ただいま|帰ったよ|かえったよ)$/],
    ['だいすき', 'love', /^(?:だいすき|大好き|すき|好き|かわいい|可愛い)(?:だよ|よ)?$/],
    ['おやすみ', 'night', /^(?:おやすみ(?:なさい)?|お休み(?:なさい)?|またあした|また明日)$/],
    ['こんにちは', 'hello', /^(?:こんにちは|こんにちわ|こんばんは|こんばんわ|やっほ[ー〜]?|もしもし|はろー)$/],
    ['ありがとう', 'thanks', /^(?:ありがとう(?:ございます)?|ありがと|さんきゅ[ー〜]?)$/]
  ];
  function match(phrase, name) {
    const norm = v => String(v || '').normalize('NFKC').toLowerCase().replace(/[\s、。！？!?.,♪♡♥・]/gu, '');
    let v=norm(phrase);
    const n=norm(name);
    if (n && v.startsWith(n)) v=v.slice(n.length).replace(/^ちゃん/,'');
    if (n && v.endsWith(n)) v=v.slice(0,-n.length);
    return phrases.find(p=>p[2].test(v)) || null;
  }
  function bind({name, canOpen, onOpen, onReact}) {
    const $ = id => document.getElementById(id);
    const btn=$('roomTalkBtn'), dlg=$('roomTalkDialog'), localBtn=$('roomTalkLocal'), remoteBtn=$('roomTalkRemote'),
      stopBtn=$('roomTalkStop'), info=$('roomTalkInfo'), form=$('roomTalkForm'), field=$('roomTalkText');
    let active=null, startWait=0, generation=0, localReady=false, localChecked=false, remoteOK=false;
    const Speech=g.SpeechRecognition||g.webkitSpeechRecognition;
    const supported=!!Speech&&g.isSecureContext;
    const msg=v=>{info.textContent=v};
    function reflect() {
      localBtn.disabled=!!active;
      remoteBtn.disabled=!!active;
      stopBtn.hidden=!active;
      localBtn.hidden=!localReady;
      $('roomTalkBrowser').hidden=!supported;
    }
    function abort() {
      clearTimeout(startWait);
      const rec=active; active=null;
      if(rec) { rec.onstart=rec.onend=rec.onerror=rec.onresult=rec.onspeechend=null; try{rec.abort()}catch(_){} }
      reflect();
    }
    function reset() {
      generation++;
      abort(); field.value=''; remoteOK=false; $('roomTalkConfirm').hidden=true;
      if(dlg.open) dlg.close();
    }
    function send(value, source) {
      if(!dlg.open || !canOpen()) { reset(); return }
      const command=match(value,name);
      if(!command) {
        abort(); field.value='';
        msg(source==='voice'?'ことばが むずかしかったみたい。「おはよう」などで ためしてね。':'「おはよう」や「あそぼ」など、れいの ことばで よんでね。');
        return;
      }
      reset();onReact(command[1]);
    }
    function listen(local) {
      if(!dlg.open || !canOpen() || !supported || active || (local && !localReady)) return;
      if(!local && !remoteOK)return;
      try {
        const rec=new Speech();
        rec.lang='ja-JP';rec.continuous=false;rec.interimResults=false;rec.maxAlternatives=1;
        if(local) {
          if(!('processLocally' in rec)) throw new Error('no-local-mode');
          rec.processLocally=true;
        }
        active=rec; reflect();
        msg('マイクの じゅんびを しているよ…');
        rec.onstart=()=>{
          if(active!==rec)return;
          clearTimeout(startWait);
          msg('きいてるよ。「おはよう」って いってみて');
          startWait=setTimeout(()=>{ if(active===rec){abort();msg('おしまい。もういちど マイクを おしてね。');} },6500);
        };
        rec.onspeechend=()=>{
          if(active===rec){msg('ことばを きいているよ…');try {rec.stop()} catch(_){}}
        };
        rec.onresult=e=>{
          if(active!==rec)return;
          const result=e.results[e.resultIndex||0];
          if(result&&result.isFinal) send(result[0]?.transcript,'voice');
        };
        rec.onerror=e=>{
          if(active!==rec)return;
          abort();
          const reason=e.error;
          msg(reason==='not-allowed'||reason==='service-not-allowed'?'マイクが つかえなかったよ。文字でも おはなし できるよ。'
             :reason==='no-speech'?'こえが きこえなかったよ。もういちど ためしてね。'
             :'こえを ききとれなかったよ。文字でも おはなし できるよ。');
        };
        rec.onend=()=>{if(active===rec){abort(); msg('こえが ききとれなかったよ。マイクか 文字で もういちど。')}};
        startWait=setTimeout(()=>{if(active===rec){abort();msg('マイクを はじめられなかったよ。文字でも はなせるよ。')}},16000);
        rec.start();
      } catch(_) {
        abort();msg('マイクを はじめられなかったよ。文字でも はなせるよ。');
      }
    }
    btn.addEventListener('click',()=>{
      if(!canOpen()||dlg.open)return;
      onOpen();
      const ticket=++generation;dlg.showModal();
      msg(supported?'「おはよう」や「あそぼ」で よんでね。':'この画面ではマイクを使えないよ。文字や、キーボードの音声入力で話してね。');
      $('roomTalkCancel').focus();reflect();
      if(supported&&!localChecked&&typeof Speech.available==='function'){
        Promise.resolve().then(()=>Speech.available({langs:['ja-JP'],processLocally:true})).then(v=>{
          localReady=v==='available';localChecked=true;
          if(dlg.open&&generation===ticket)reflect();
        }).catch(()=>{});
      }
    });
    $('roomTalkCancel').addEventListener('click',reset);
    dlg.addEventListener('cancel',e=>{e.preventDefault();reset()});
    dlg.addEventListener('close',()=>{ if(!dlg.open)abort(); });
    form.addEventListener('submit',e=>{e.preventDefault();send(field.value,'text')});
    $('roomTalkSamples').querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>send(b.textContent,'text')));
    localBtn.addEventListener('click',()=>listen(true));
    $('roomTalkBrowser').addEventListener('toggle',()=>{if(!$('roomTalkBrowser').open) { remoteOK=false; $('roomTalkConfirm').hidden=true; if(active)abort(); }});
    remoteBtn.addEventListener('click',()=>{ remoteOK=false; $('roomTalkConfirm').hidden=false; $('roomTalkAccept').focus(); });
    $('roomTalkAccept').addEventListener('click',()=>{ remoteOK=true;$('roomTalkConfirm').hidden=true;listen(false);remoteOK=false; });
    stopBtn.addEventListener('click',()=>{abort();msg('マイクを とめたよ。')});
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&dlg.open)reset()});
    g.addEventListener('pagehide',reset);
    return {reset};
  }
  g.RoomTalk={bind,match};
})(window);
