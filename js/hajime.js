/* ココロ寄席 ― はじめの一席（第十五回：docs/EXPERT_DEBATE_15.md）
 * 説明する前に、一回やってもらう。三回タップしたら、一席できている。入力はなし。
 *   一 セリフを借りる → 二 ツッコむ → 三 言い直す → 幕
 * 言い直しに「正解」はない。どれを選んでも、現実に合った言い方になっている。
 */
(function () {
  'use strict';
  (window.KY_EXT = window.KY_EXT || []).push(function (K) {
    const { D, A, $, esc, today, ACT, Sfx, buzz, reduceMotion } = K;
    const NETA = [
      { id: 'henshin', y: 'satori', t: '返信が来ない。嫌われたのかも', tk: ['esper', 'evidence'],
        o: ['返信はまだ。理由は、まだわからない', '忙しいだけかもしれない。明日もう一度、聞いてみよう'] },
      { id: 'miss', y: 'nurikabe', t: 'ひとつミスした。もう全部ダメだ', tk: ['evidence', 'friend'],
        o: ['ミスはひとつ。残りは、ちゃんとできている', 'ミスは痛い。でも、直せるところから直せばいい'] },
      { id: 'douse', y: 'kudan', t: 'どうせ、明日もうまくいかない', tk: ['evidence', 'worst'],
        o: ['うまくいくかは、明日になるまでわからない', '不安はある。準備できることを、ひとつだけやろう'] },
      { id: 'kurabe', y: 'noppera', t: 'みんなは、ちゃんとできてるのに', tk: ['evidence', 'friend'],
        o: ['見えているのは、みんなの一部分だけ', '人は人。わたしは、わたしの今日の分をやろう'] }
    ];
    let RUN = null;
    const root = () => $('#hajime-root');
    const later = (fn, ms) => { const r = RUN; r.timers.push(setTimeout(() => { if (RUN === r) fn(); }, reduceMotion() ? Math.min(ms, 60) : ms)); };
    const line = id => { const t = D.tsukkomiById[id]; return t[K.styleOf()] || t.yasashi; };

    function open() {
      close(true);
      RUN = { timers: [], step: 0, n: null };
      root().innerHTML = `<div class="hj" role="dialog" aria-modal="true" aria-label="はじめの一席">
        <div class="hj-top"><p class="hj-title">はじめの一席</p><ol class="hj-dots" aria-hidden="true"><li></li><li></li><li></li></ol><button class="hj-x" data-act="hjClose">とじる</button></div>
        <div class="hj-stage"><div class="hj-bubble" id="hjBubble" aria-live="polite"></div><div class="hj-burst" id="hjBurst" aria-hidden="true"></div>
          <div class="hj-actors" id="hjActors" aria-hidden="true"></div></div>
        <div class="hj-pick" id="hjPick"></div></div>`;
      document.body.classList.add('no-scroll');
      Sfx.hyoshigi();
      pickNeta();
    }
    function close(keep) {
      if (RUN) RUN.timers.forEach(clearTimeout);
      RUN = null;
      const r = root(); if (r) r.innerHTML = '';
      if (!keep && !document.querySelector('#sheet-root .sheet-wrap.open') && !K.overlayOpen()) document.body.classList.remove('no-scroll');
    }
    function dots(i) { root().querySelectorAll('.hj-dots li').forEach((d, k) => d.classList.toggle('on', k <= i)); }
    function bubble(who, text) { const b = $('#hjBubble'); b.className = 'hj-bubble from-' + who; void b.offsetWidth; b.classList.add('in'); b.textContent = text; }
    function actors(yid, ym, um) { $('#hjActors').innerHTML = `<span class="hj-yokai">${yid ? A.yokai(yid, ym) : ''}</span><span class="hj-you">${A.you(um)}</span>`; }
    function choices(k, list, act) {
      const p = $('#hjPick');
      p.innerHTML = `<p class="hj-q" id="hjQ">${esc(k)}</p><div class="hj-list" role="group" aria-labelledby="hjQ">${list.map((t, i) => `<button class="hj-c" data-act="${act}" data-i="${i}">${esc(t)}</button>`).join('')}</div>`;
    }
    function pickNeta() {
      dots(0); actors('', '', 'norm');
      bubble('you', '頭の中で、こんなセリフが聞こえたこと、ありませんか？');
      choices('ひとつ、えらんでください', NETA.map(n => `「${n.t}」`), 'hjNeta');
    }
    ACT.hjNeta = el => {
      if (!RUN || RUN.step !== 0) return;
      RUN.step = 1; const n = RUN.n = NETA[+el.dataset.i]; const y = D.yokaiById[n.y];
      dots(1); actors(n.y, 'smug', 'norm'); Sfx.pop();
      bubble('yokai', `「${n.t}」`);
      choices(`それは、${y.name}のボケ。ツッコんでみよう`, n.tk.map(line), 'hjTk');
    };
    ACT.hjTk = el => {
      if (!RUN || RUN.step !== 1) return;
      RUN.step = 2; const n = RUN.n; RUN.tk = n.tk[+el.dataset.i];
      $('#hjPick').innerHTML = '';
      bubble('you', line(RUN.tk));
      actors(n.y, 'shock', 'happy');
      root().querySelector('.hj-actors').classList.add('hit');
      const b = $('#hjBurst'); b.textContent = 'スパーン！'; b.classList.add('pop');
      Sfx.harisen(); buzz([30, 30, 40]);
      later(() => {
        dots(2); b.classList.remove('pop'); root().querySelector('.hj-actors').classList.remove('hit');
        actors(n.y, 'meek', 'norm');
        bubble('yokai', D.yokaiById[n.y].concede);
        choices('じゃあ、どう言い直す？　どちらも正解です', n.o, 'hjOchi');
      }, 1300);
    };
    ACT.hjOchi = el => {
      if (!RUN || RUN.step !== 2 || !el) return;
      RUN.step = 3; const n = RUN.n; const o = n.o[+el.dataset.i];
      actors(n.y, 'happy', 'happy'); bubble('you', `「${o}」`);
      root().querySelector('.hj').classList.add('done'); Sfx.applause(); buzz(60);
      const S = K.state(); const first = !S.profile.hajime;
      S.profile.hajime = today(); S.profile.seenIntro = true;
      if (first) { const r = S.yokai[n.y] || (S.yokai[n.y] = { met: 0, friend: 0 }); r.met += 1; K.addXP(D.XP.hajime || 0); }
      K.save();
      $('#hjPick').innerHTML = `<div class="hj-end">
        <p class="hj-end-t">一席、できました。</p>
        <p class="hj-end-s">いまのが、ココロ寄席です。考えを消したのではなく、「頭の中のセリフ」として、少し離れて見られました。${first ? `<br>${esc(D.yokaiById[n.y].name)}が、図鑑に入りました。` : ''}</p>
        ${first ? `<div class="hj-name"><label for="hjName">あなたの芸名</label><input type="text" id="hjName" maxlength="16" value="${esc(S.profile.name)}" autocomplete="off" data-bind="hjName"></div>` : ''}
        <button class="btn btn-primary btn-block" data-act="hjGo" data-to="quick">自分のセリフでやってみる（60秒）</button>
        <button class="btn hj-ghost btn-block" data-act="hjGo" data-to="shindan">妖怪診断をする（40秒）</button>
        <button class="hj-link" data-act="hjGo" data-to="home">番組を見る</button></div>`;
    };
    K.BIND.hjName = el => { const v = el.value.trim().slice(0, 16); if (v) { K.state().profile.name = v; K.save(); } };
    ACT.hjGo = el => {
      const to = el.dataset.to; close();
      if (to === 'shindan') { K.go('shindan'); return; }
      if (K.current() !== 'home') K.go('home'); else K.rerender();
      if (to === 'quick') setTimeout(() => ACT.quickStart(), 120);
    };
    ACT.hjStart = () => { K.closeAllSheets(); open(); };
    ACT.hjClose = () => {
      const S = K.state(); S.profile.seenIntro = true; K.save();
      close(); if (K.current() === 'home') K.rerender();
    };
    K.isNewcomer = () => {
      const S = K.state(); const len = x => (Array.isArray(x) ? x.length : 0);
      return !S.scripts.length && !len((S.nagame || {}).sessions) && !len((S.shinan || {}).sessions) && !len((S.moso || {}).kaze) && !len((S.fuku || {}).goods) && !len((S.fuku || {}).finds) && (S.xp || 0) < 15 && !((S.kyo || {}).n > 1);
    };
    K.hajimeCard = () => {
      if (!K.isNewcomer()) return '';
      const done = !!K.state().profile.hajime;
      return `<section class="hj-card" aria-labelledby="hj-card-h"><div class="hj-card-art" aria-hidden="true">${A.yokai('satori', 'smug')}${A.you('happy')}</div>
        <h2 id="hj-card-h" class="hj-card-t">${done ? 'つぎは、自分のセリフで' : 'はじめの一席'}</h2>
        <p class="hj-card-s">${done ? '一行書いて、ツッコんで、言い直す。60秒で終わります。' : '三回タップするだけ。書かなくて大丈夫です。30秒で終わります。'}</p>
        <button class="btn btn-primary btn-block" data-act="${done ? 'quickStart' : 'hjStart'}">${done ? '一言漫才をやってみる' : 'やってみる'}</button>
        ${done ? '<button class="hj-link" data-act="hjStart">はじめの一席を、もう一度</button>' : ''}</section>`;
    };
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && RUN && !document.querySelector('#sheet-root .sheet-wrap')) ACT.hjClose(); });
    window.addEventListener('hashchange', () => { if (RUN) close(); });
  });
})();
