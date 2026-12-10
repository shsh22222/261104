/* ココロ寄席 ― 見物席「妄想見物」（第十三回：docs/EXPERT_DEBATE_13.md）
 * 考えの多くは、頭の中の上演。妄想は悪者ではなく、心の自然なはたらき。ただ、それが妄想だと気づければいい。
 *   ・風が吹けば：小さな事実（一本目の矢）から、「それで？」のたびに妄想がふくらむ → カーン → 巻き戻し
 *   ・あ、妄想：気づいたら、ワンタップ。種類は気が向けば。数えるのは「気づけた回数」
 *   ・妄想のしくみ：ふれる → 感じる → 名づける → 考える → ふくらむ（最初の二つが事実、三つめからが上演）
 */
(function () {
  'use strict';
  (window.KY_EXT = window.KY_EXT || []).push(function (K) {
    const { D, $, esc, uid, ymd, today, pick, openSheet, closeSheet, addXP, VIEWS, ACT, FORM, Sfx, buzz, reduceMotion, isRisky, openSos } = K;
    const MS = D.MOSO;
    const SEED = Object.fromEntries(MS.seeds.map(s => [s.id, s]));
    const KIND = Object.fromEntries(MS.kinds.map(k => [k.id, k]));
    const GENRE = { kako: '回想劇', mirai: '予告編', hito: '読心ミステリー', jibun: '自分いじり', nanto: '即興劇' };
    const LEVEL = ['いまの事実', 'ちょっと心配', 'よくある心配', 'ふくらみ中', '大作', '超大作', '歴史的超大作', '宇宙規模', '宇宙規模'];

    // 巻き戻しの音（だんだん下がっていく）
    if (!Sfx.rewind) Sfx.rewind = function (i) { const c = this.c(); if (!c) return; const t = c.currentTime + 0.01; const f = Math.max(260, 980 - i * 110); this.tone(c, t, f, f * 0.72, 0.12, 0.12, 'triangle'); };

    function ms() {
      const S = K.state();
      if (!S.moso) S.moso = {};
      const m = S.moso;
      m.days = m.days || {}; m.kaze = m.kaze || []; m.total = m.total || 0;
      return m;
    }
    const dayOf = d => ms().days[d] || { n: 0, k: {} };
    const todayN = () => dayOf(today()).n;
    K.mosoToday = todayN;

    // ============ あ、妄想（ワンタップの気づき） ============
    let NOTE = null; // いまのシートで数えた気づき（種類のつけかえ用）
    function addNote() {
      const m = ms(); const t = today();
      const d = m.days[t] || (m.days[t] = { n: 0, k: {} });
      d.n += 1; m.total += 1;
      const keys = Object.keys(m.days).sort(); while (keys.length > 90) delete m.days[keys.shift()];
      const up = d.n <= 10 ? addXP(D.XP.mosoNote) : null;
      K.save();
      if (K.mark) K.mark('moso');
      return { day: t, kind: null, n: d.n, up };
    }
    ACT.msNote = () => {
      NOTE = addNote();
      Sfx.pop(); buzz(12);
      openSheet(`<div class="form ms-noted">
        <p class="ms-noted-big">あ、妄想。</p>
        <p class="ms-noted-n">今日 <b>${NOTE.n}</b> 回目の気づき</p>
        <p class="muted small">気が向けば。どんな上演でしたか？</p>
        <div class="ms-kinds" role="group" aria-label="妄想の種類">${MS.kinds.map(k => `<button class="ms-kind" data-act="msKind" data-k="${k.id}" aria-pressed="false"><b>${esc(k.name)}</b><small>${esc(k.hint)}</small></button>`).join('')}</div>
        <p class="ms-noted-line" id="msNotedLine">${esc(pick(MS.notedLines))}</p>
        ${NOTE.up ? `<p class="ms-up">${esc(NOTE.up)}に昇進しました</p>` : ''}
        <div class="btn-col">
          ${K.openHitoiki ? '<button class="btn btn-primary btn-block" data-act="msNoteBreath">ひと呼吸して、戻る</button>' : ''}
          <button class="btn btn-ghost btn-block" data-act="msNoteDone">そのまま戻る</button>
        </div>
      </div>`, { label: 'あ、妄想', onClose: () => { NOTE = null; setTimeout(() => { if (['home', 'moso'].includes(K.current()) && !document.querySelector('#sheet-root .sheet-wrap.open') && !K.overlayOpen()) K.rerender(); }, 0); } });
    };
    ACT.msKind = el => {
      if (!NOTE) return;
      const d = ms().days[NOTE.day]; if (!d) return;
      const k = el.dataset.k;
      if (NOTE.kind) d.k[NOTE.kind] = Math.max(0, (d.k[NOTE.kind] || 0) - 1);
      if (NOTE.kind === k) { NOTE.kind = null; } else { d.k[k] = (d.k[k] || 0) + 1; NOTE.kind = k; }
      K.save();
      document.querySelectorAll('.ms-kind').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === NOTE.kind)));
      const line = $('#msNotedLine');
      if (line) line.textContent = NOTE.kind ? `「${GENRE[NOTE.kind]}」の上演でした。気づいたところで、幕です。` : pick(MS.notedLines);
      Sfx.pop();
    };
    ACT.msNoteDone = () => closeSheet();
    ACT.msNoteBreath = () => { closeSheet(); setTimeout(() => { if (K.openHitoiki) K.openHitoiki(); }, 160); };

    // ============ 入口 ============
    let EX = 0;
    // 第十四回：妄想大喜利。今日のお題は、だれの端末でも同じ（日付で決まる）
    function odaiToday() {
      const list = MS.odai || [];
      if (!list.length) return '';
      const d = new Date(); const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
      return list[n % list.length];
    }
    K.mosoOdai = odaiToday;
    function heroArt() {
      return `<svg viewBox="0 0 260 130" class="ms-hero-svg" aria-hidden="true">
        <rect x="0" y="0" width="260" height="130" rx="12" class="hs-bg"/>
        <path class="hs-maku" d="M0 0 H260 V14 Q195 30 130 16 Q65 30 0 14 Z"/>
        <path class="hs-head" d="M86 98 C70 60 92 26 130 26 C168 26 190 60 174 98 Z"/>
        <g class="hs-bubs"><ellipse cx="108" cy="58" rx="14" ry="10"/><ellipse cx="140" cy="46" rx="18" ry="12"/><ellipse cx="160" cy="70" rx="12" ry="9"/><circle cx="122" cy="78" r="5"/></g>
        <g class="hs-seats"><circle cx="30" cy="122" r="12"/><circle cx="62" cy="126" r="12"/><circle cx="94" cy="122" r="12"/><circle cx="166" cy="122" r="12"/><circle cx="198" cy="126" r="12"/><circle cx="230" cy="122" r="12"/></g>
        <g class="hs-you"><circle cx="130" cy="114" r="11"/><path d="M112 130 Q114 120 130 120 Q146 120 148 130 Z"/></g>
      </svg>`;
    }
    function billHtml() {
      const d = dayOf(today());
      const g = MS.kinds.filter(k => d.k[k.id]).map(k => `<li><span>${esc(GENRE[k.id])}</span><b>${d.k[k.id]}</b></li>`).join('');
      const rest = d.n - MS.kinds.reduce((a, k) => a + (d.k[k.id] || 0), 0);
      return `<div class="ms-bill"><p class="ms-bill-k">本日の頭の中劇場</p><p class="ms-bill-n">上演 <b id="msBillN">${d.n}</b>本</p>
        ${d.n ? `<ul class="ms-bill-list">${g}${rest > 0 ? `<li><span>演目不明</span><b>${rest}</b></li>` : ''}</ul>` : '<p class="ms-bill-none">まだ幕は上がっていません。気づいたら、どうぞ。</p>'}</div>`;
    }
    function weekHtml() {
      const days = [];
      for (let i = 6; i >= 0; i--) { const t = ymd(new Date(Date.now() - i * 864e5)); days.push([t, dayOf(t).n]); }
      if (!days.some(x => x[1])) return '';
      const max = Math.max(...days.map(x => x[1]));
      return `<div class="ms-week" aria-label="この7日間の気づき"><p class="ms-week-k">この7日間の気づき</p><ol class="ms-week-bars">${days.map(([t, n]) => `<li><span class="ms-week-bar" style="height:${n ? Math.max(8, Math.round(n / max * 100)) : 0}%"></span><b>${n || ''}</b><small>${+t.slice(8)}日</small></li>`).join('')}</ol></div>`;
    }
    function danHtml(i) {
      const ex = MS.danEx[i];
      return MS.dan.map((d, j) => `<li class="ms-dan-step ${d.fact ? 'fact' : 'play'}"><span class="ms-dan-no">${j + 1}</span><span class="ms-dan-body"><b>${esc(d.name)}</b><small>${esc(d.desc)}</small><span class="ms-dan-q">${esc(ex.lines[j])}</span></span></li>` +
        (j === 1 ? '<li class="ms-dan-line" aria-hidden="true"><span>ここまでが、いまの事実。ここからが、頭の上演</span></li>' : '')).join('');
    }
    VIEWS.moso = function () {
      const m = ms();
      return `<header class="page-head"><p class="eyebrow">見物席</p><h1 class="page-title">妄想見物</h1><p class="page-sub">頭の中の上演を、客席から楽しむ</p></header>

      <section class="ms-hero" aria-labelledby="ms-h">
        ${heroArt()}
        <div class="ms-hero-body">
          <h2 id="ms-h" class="ms-hero-t">その考え、いま上演中です。</h2>
          <p>人の頭は、小さな出来事から、勝手に物語をつくる名人です。それは、心の自然なはたらき。悪いことではありません。ただ、それが「頭の中の上演」だと気づければ、舞台に上がらずに、客席から見物できます。</p>
        </div>
      </section>

      <section aria-labelledby="ms-note-h">
        <h2 id="ms-note-h" class="sec-title"><span>あ、妄想</span></h2>
        <div class="ms-note-row">
          <button class="ms-note-big" data-act="msNote"><b>あ、妄想</b><small>気づいたら</small></button>
          ${billHtml()}
        </div>
        <p class="zk-shelf-note">坐禅では、考えに気づいたら、そっと「妄想」と名前をつけて、息に戻ります。回数は、多いほど、よく気づけた日です。</p>
        ${weekHtml()}
      </section>

      <section aria-labelledby="ms-kaze-h">
        <h2 id="ms-kaze-h" class="sec-title"><span>風が吹けば</span></h2>
        ${odaiToday() ? `<div class="ms-odai"><p class="ms-odai-k">妄想大喜利・今日のお題</p><p class="ms-odai-t">${esc(odaiToday())}</p>
          <p class="ms-odai-s">今日は、だれのスマホでも、このお題。あなたの頭なら、どこまでふくらむ？ ふくらませたら、友だちに見せられます。</p>
          <button class="btn btn-primary btn-block" data-act="msOdai">このお題で、ふくらませる</button></div>` : ''}
        <button class="ms-kaze" data-act="msKaze">
          <span class="ms-kaze-top"><b>妄想ふくらまし</b><small>約1分</small></span>
          <span class="ms-kaze-d">小さな事実から、「それで？」のたびに、妄想が一段ずつふくらみます。最後に、カーン。そして、巻き戻し。</span>
          <span class="ms-kaze-ex">返信がない → 嫌われた → …… → たぬきに人生相談</span>
        </button>
      </section>

      <section class="ms-shikumi" aria-labelledby="ms-sk-h">
        <h2 id="ms-sk-h" class="sec-title"><span>妄想のしくみ</span></h2>
        <p class="zk-shelf-note">妄想は、五つの段をのぼって、ふくらみます。例をえらんで、のぼり方を見てください。</p>
        <div class="ms-ex-tabs" role="group" aria-label="例をえらぶ">${MS.danEx.map((e, i) => `<button class="ms-ex-tab${i === EX ? ' on' : ''}" data-act="msEx" data-i="${i}" aria-pressed="${i === EX}">${esc(e.name)}</button>`).join('')}</div>
        <ol class="ms-dan" id="msDan">${danHtml(EX)}</ol>
        <div class="ms-ya"><p class="ms-ya-k">二本目の矢</p><p>出来事や、体の痛みは、一本目の矢。そこから頭がつくる物語は、二本目の矢。苦しみの多くは、二本目から来ています。一本目は避けられなくても、二本目は、気づけば刺さなくていい。</p>${K.snStart ? '<button class="link-btn" data-act="msToShinan">指南所で「二本目の矢」を受ける</button>' : ''}</div>
        <div class="ms-ya ms-baku"><p class="ms-ya-k">莫妄想（まくもうぞう）</p><p>禅のことばで、「妄想することなかれ」。考えるな、という命令ではありません。妄想を妄想と見ぬけば、追いかけなくてすむ、という意味です。浮かぶのは止められなくても、乗らないことは、えらべます。</p></div>
      </section>

      <p class="ms-stat">見物した妄想 <b>${m.kaze.length}</b>本・気づいた妄想 通算 <b>${m.total}</b>回</p>

      <aside class="howto"><p class="howto-k">この演目の考え方</p>
        <p>考えを消すための演目ではありません。考えが「頭の中の上演」だと気づくための演目です。気づくと、考えと自分のあいだに、少しすき間ができます。そのすき間から、いま、目の前のことを選べます。</p>
        <p class="muted small">初期仏教の経典（蜜丸経）にある、知覚から妄想（戯論）がふくらむ流れ、箭経の「二本目の矢」、禅の「莫妄想」、ACTの脱フュージョン（考えを、わざと大げさにする）を参考にした、ココロ寄席なりのアレンジです。</p>
      </aside>`;
    };
    ACT.msEx = el => {
      EX = +el.dataset.i || 0;
      document.querySelectorAll('.ms-ex-tab').forEach((b, i) => { b.classList.toggle('on', i === EX); b.setAttribute('aria-pressed', String(i === EX)); });
      const ol = $('#msDan'); if (ol) { ol.innerHTML = danHtml(EX); ol.classList.remove('swap'); void ol.offsetWidth; ol.classList.add('swap'); }
      Sfx.pop();
    };
    ACT.msToShinan = () => { if (RUN) closeOv(); if (K.snStart) K.snStart('ya2'); };

    // ============ 風が吹けば（全画面） ============
    let RUN = null;
    function later(fn, ms_) { const r = RUN; const t = setTimeout(() => { if (r && RUN === r) fn(); }, ms_); if (r) r.timers.push(t); return t; }
    function openOv() {
      closeOv(true);
      $('#moso-root').innerHTML = `<div class="ms-ov" role="dialog" aria-modal="true" aria-label="妄想見物・風が吹けば">
        <div class="ms-top"><p class="ms-title">妄想見物・風が吹けば</p><button class="ms-x" data-act="msClose">とじる</button></div>
        <div class="ms-scene" id="msScene"></div>
        <div class="ms-bar" id="msBar"></div>
      </div>`;
      document.body.classList.add('no-scroll');
      RUN = { timers: [], steps: [], n: 0, own: false, seed: '', phase: 'pick', ownSteps: [], tailsUsed: false };
    }
    function closeOv(keepRoot) {
      if (RUN) RUN.timers.forEach(clearTimeout);
      RUN = null;
      if (keepRoot) return;
      const root = $('#moso-root'); if (root) root.innerHTML = '';
      if (!document.querySelector('#sheet-root .sheet-wrap') && !K.overlayOpen()) document.body.classList.remove('no-scroll');
    }
    ACT.msClose = () => {
      const shared = RUN && RUN.shared;
      closeOv(); if (K.current() === 'moso' || K.current() === 'home') K.rerender();
      if (shared && !K.state().profile.seenIntro && K.arrive) setTimeout(() => K.arrive('moso'), 200);
    };
    ACT.msKaze = () => { openOv(); pickScene(); };
    K.mosoKaze = () => ACT.msKaze();

    function pickScene() {
      RUN.phase = 'pick';
      $('#msScene').innerHTML = `<div class="ms-pick">
        <p class="ms-pick-k">小さな「いまの事実」を、ひとつ</p>
        <p class="ms-pick-s">ここから、頭が勝手に物語をつくります。あなたは客席で、見物するだけ。</p>
        ${odaiToday() ? `<button class="ms-seed ms-seed-odai" data-act="msOdai"><small>今日のお題・自分でふくらませる</small>${esc(odaiToday())}</button>` : ''}
        <ul class="ms-seeds">${MS.seeds.map(s => `<li><button class="ms-seed" data-act="msSeed" data-id="${s.id}">${esc(s.seed)}</button></li>`).join('')}</ul>
      </div>`;
      $('#msBar').innerHTML = '<button class="btn ms-ghost btn-block" data-act="msOwnStart">自分の妄想で、ふくらませる</button>';
    }
    ACT.msSeed = el => {
      const s = SEED[el.dataset.id]; if (!s || !RUN) return;
      Object.assign(RUN, { own: false, seed: s.seed, steps: s.steps.slice(), seedId: s.id });
      playScene();
    };
    ACT.msOwnStart = () => {
      if (!RUN) return;
      RUN.phase = 'ownseed';
      $('#msScene').innerHTML = `<form class="ms-ownseed" data-form="msSeedOwn" id="msSeedForm">
        <label class="ms-pick-k" for="msSeedIn">いまの事実（一本目の矢）</label>
        <input type="text" id="msSeedIn" maxlength="60" placeholder="例：返信がまだない" autocomplete="off">
        <p class="ms-pick-s">まずは、カメラに写るような出来事だけを。「嫌われた」などの考えは、次の段で。</p>
      </form>`;
      $('#msBar').innerHTML = '<button class="btn ms-primary btn-block" type="submit" form="msSeedForm">上演をはじめる</button><button class="link-btn ms-link" data-act="msBack">お題から選ぶ</button>';
      setTimeout(() => { const i = $('#msSeedIn'); if (i) i.focus(); }, 80);
    };
    ACT.msBack = () => { if (RUN) pickScene(); };
    function ownWith(seed) {
      Object.assign(RUN, { own: true, seed, steps: [], seedId: 'odai', ownSteps: [], tailsUsed: false, shared: false, early: false });
      playScene();
    }
    ACT.msOdai = () => { if (!RUN) openOv(); ownWith(odaiToday()); };
    ACT.msSame = () => { const seed = RUN && RUN.seed; if (!seed) return; ownWith(seed); };
    FORM.msSeedOwn = () => {
      const v = (($('#msSeedIn') || {}).value || '').trim();
      if (!v) { const i = $('#msSeedIn'); if (i) { i.focus(); i.classList.add('shake'); setTimeout(() => i.classList.remove('shake'), 400); } return; }
      if (isRisky(v)) { closeOv(); openSos(); return; }
      Object.assign(RUN, { own: true, seed: v, steps: [], seedId: 'own' });
      playScene();
    };

    function playScene() {
      RUN.phase = 'play'; RUN.n = 0;
      $('#msScene').innerHTML = `<div class="ms-meter" aria-hidden="true"><span class="ms-meter-k">妄想度</span><span class="ms-meter-bar"><i id="msMeterI"></i></span><b id="msMeterT">${LEVEL[0]}</b></div>
        <div class="ms-theater" id="msTheater">
          <div class="ms-tower" id="msTower" aria-live="polite"></div>
          <p class="ms-line" id="msLine" hidden><span>ここから上は、頭の中の上演</span></p>
          <div class="ms-fact" id="msFact"><span class="ms-fact-k">一本目の矢・ほんとうにあったこと</span><p>${esc(RUN.seed)}</p></div>
        </div>
        <div class="ms-telop" id="msTelop" hidden>${esc(MS.telop)}</div>
        <div class="ms-crowd" aria-hidden="true">${'<span></span>'.repeat(7)}</div>`;
      barPlay();
      Sfx.pop();
    }
    function barPlay() {
      if (RUN.own) {
        $('#msBar').innerHTML = `<form class="ms-own" data-form="msOwn" id="msOwnForm"><input type="text" id="msOwnIn" maxlength="60" placeholder="頭は、何と言っている？" autocomplete="off" aria-label="次の妄想"><button class="btn ms-primary" type="submit">それで？</button></form>
          <button class="btn ms-ghost btn-block" id="msMeijin" data-act="msMeijin"${RUN.ownSteps.length ? '' : ' disabled'}>ここから先は、妄想の名人へ</button>
          <button class="link-btn ms-link" id="msStop" data-act="msStop"${RUN.n ? '' : ' hidden'}>あ、妄想！（ここで幕）</button>`;
        setTimeout(() => { const i = $('#msOwnIn'); if (i) i.focus({ preventScroll: true }); }, 60);
      } else {
        $('#msBar').innerHTML = `<button class="btn ms-primary btn-block ms-sorede" id="msGo" data-act="msNext">それで？</button>
          <button class="btn ms-ghost btn-block" id="msStop" data-act="msStop"${RUN.n ? '' : ' hidden'}>あ、妄想！（ここで幕）</button>`;
      }
    }
    function addBubble(text, tail) {
      const tower = $('#msTower'); if (!tower) return;
      const i = RUN.n;
      const b = document.createElement('div');
      b.className = 'ms-bub l' + Math.min(i, 6) + (tail ? ' tail' : '') + (reduceMotion() ? '' : ' pop');
      b.innerHTML = `<span class="ms-bub-no">${i + 1}段め</span><span class="ms-bub-t">${esc(text)}</span>`;
      tower.prepend(b);
      RUN.n += 1;
      const line = $('#msLine'); if (line) line.hidden = false;
      const fact = $('#msFact'); if (fact) fact.style.setProperty('--shrink', String(Math.max(0.82, 1 - RUN.n * 0.03)));
      const lv = Math.min(RUN.n, LEVEL.length - 1);
      const mi = $('#msMeterI'); if (mi) mi.style.width = Math.min(100, Math.round(RUN.n / 6 * 100)) + '%';
      const mt = $('#msMeterT'); if (mt) mt.textContent = LEVEL[lv];
      const th = $('#msTheater'); if (th) th.scrollTop = 0;
      Sfx.combo(RUN.n); buzz(6 + RUN.n * 2);
      const st = $('#msStop'); if (st) st.hidden = false;
    }
    ACT.msNext = () => {
      if (!RUN || RUN.phase !== 'play' || RUN.own) return;
      if (RUN.n >= RUN.steps.length) return;
      addBubble(RUN.steps[RUN.n], RUN.n >= 3);
      if (RUN.n >= RUN.steps.length) { const g = $('#msGo'); if (g) g.disabled = true; later(() => kaan(false), reduceMotion() ? 300 : 1100); }
    };
    FORM.msOwn = () => {
      if (!RUN || RUN.phase !== 'play' || !RUN.own) return;
      const inp = $('#msOwnIn'); const v = ((inp || {}).value || '').trim();
      if (!v) { if (inp) inp.focus(); return; }
      if (isRisky(v)) { closeOv(); openSos(); return; }
      RUN.ownSteps.push(v); RUN.steps.push(v);
      addBubble(v, false);
      inp.value = '';
      const m = $('#msMeijin'); if (m) m.disabled = false;
      if (RUN.ownSteps.length >= 4) ACT.msMeijin();
    };
    ACT.msMeijin = () => {
      if (!RUN || RUN.phase !== 'play' || !RUN.own || RUN.tailsUsed || !RUN.ownSteps.length) return;
      RUN.tailsUsed = true;
      const pool = MS.tails.slice().sort(() => Math.random() - 0.5).slice(0, 3);
      $('#msBar').innerHTML = '<p class="ms-note">妄想の名人が、ふくらませています……</p>';
      pool.forEach((t, i) => later(() => { RUN.steps.push(t); addBubble(t, true); }, (reduceMotion() ? 150 : 900) * (i + 1)));
      later(() => kaan(false), (reduceMotion() ? 150 : 900) * (pool.length + 1) + 400);
    };
    ACT.msStop = () => { if (RUN && RUN.phase === 'play' && RUN.n) kaan(true); };

    // カーン：ツッコミのハリセン → テロップ
    function kaan(early) {
      if (!RUN || RUN.phase !== 'play') return;
      RUN.phase = 'telop'; RUN.early = early && RUN.n < Math.max(RUN.steps.length, 3);
      RUN.timers.forEach(clearTimeout); RUN.timers = [];
      Sfx.harisen(); buzz([20, 40, 20]);
      const ov = document.querySelector('.ms-ov'); if (ov) { ov.classList.remove('kaan'); void ov.offsetWidth; ov.classList.add('kaan'); }
      const tl = $('#msTelop'); if (tl) tl.hidden = false;
      $('#msBar').innerHTML = `<p class="ms-note">${RUN.early ? `${RUN.n}段めで、気づきました。` : '最後まで、見物しました。'}</p><button class="btn ms-primary btn-block" id="msRew" data-act="msRewind">巻き戻す</button>`;
      setTimeout(() => { const b = $('#msRew'); if (b) b.focus({ preventScroll: true }); }, 60);
    }
    ACT.msRewind = () => {
      if (!RUN || RUN.phase !== 'telop') return;
      RUN.phase = 'rewind';
      const tl = $('#msTelop'); if (tl) tl.hidden = true;
      $('#msBar').innerHTML = '<p class="ms-note">巻き戻しています……</p>';
      const bubs = Array.from(document.querySelectorAll('#msTower .ms-bub'));
      const gap = reduceMotion() ? 40 : 220;
      bubs.forEach((b, i) => later(() => {
        b.classList.add('shrink'); Sfx.rewind(i);
        const left = bubs.length - i - 1;
        const mi = $('#msMeterI'); if (mi) mi.style.width = Math.round(left / 6 * 100) + '%';
        const mt = $('#msMeterT'); if (mt) mt.textContent = LEVEL[Math.min(left, LEVEL.length - 1)];
      }, gap * i));
      later(() => {
        const line = $('#msLine'); if (line) line.hidden = true;
        const fact = $('#msFact'); if (fact) { fact.style.setProperty('--shrink', '1'); fact.classList.add('glow'); }
        Sfx.bell();
      }, gap * bubs.length + 200);
      later(endScene, gap * bubs.length + (reduceMotion() ? 400 : 1500));
    };

    function endScene() {
      if (!RUN) return;
      RUN.phase = 'end';
      if (RUN.shared) { sharedEnd(); return; }
      const m = ms();
      m.kaze.unshift({ id: uid(), date: new Date().toISOString(), seed: RUN.seed, n: RUN.n, early: !!RUN.early, own: RUN.own });
      if (m.kaze.length > 300) m.kaze.length = 300;
      const up = addXP(D.XP.moso);
      K.save();
      if (K.mark) K.mark('kaze');
      const first = RUN.own && RUN.ownSteps[0];
      $('#msScene').innerHTML = `<div class="ms-end">
        <p class="ms-end-k">ほんとうにあったのは、これだけ。</p>
        <div class="ms-fact glow"><span class="ms-fact-k">一本目の矢</span><p>${esc(RUN.seed)}</p></div>
        <p class="ms-end-n">見物した妄想 <b>${RUN.n}</b>段</p>
        <p class="ms-end-note">${RUN.early ? `${RUN.n}段めで「あ、妄想」と気づけました。気づいたところで、上演はおしまい。早く気づくほど、話は短くてすみます。` : '頭は、小さな事実ひとつから、ここまで物語をつくれる名人です。ふだんの心配も、ときどき、この上演の途中かもしれません。'}</p>
        <p class="ms-end-note">二段めから上は、頭の中の上演でした。一本目の事実には、事実の分だけ、向きあえば大丈夫です。</p>
        ${up ? `<p class="ms-up">${esc(up)}に昇進しました</p>` : ''}
      </div>`;
      const canShare = K.share && RUN.n >= 2;
      $('#msBar').innerHTML = `${canShare ? '<button class="btn ms-share btn-block" data-act="msShare">この妄想をシェア</button>' : ''}
        ${first ? `<button class="btn ms-primary btn-block" data-act="msManzai">「${esc(first.length > 18 ? first.slice(0, 18) + '…' : first)}」に、妖怪漫才でツッコむ</button>` : ''}
        ${K.snStart ? '<button class="btn ms-ghost btn-block" data-act="msToShinan">指南所で「二本目の矢」を受ける</button>' : ''}
        <button class="btn ${first ? 'ms-ghost' : 'ms-primary'} btn-block" data-act="msAgain">もうひとつ見物する</button>
        <button class="link-btn ms-link" data-act="msClose">閉じる</button>`;
      RUN.first = first;
    }
    ACT.msAgain = () => { if (RUN) { Object.assign(RUN, { steps: [], n: 0, own: false, ownSteps: [], tailsUsed: false, early: false, shared: false }); pickScene(); } };

    // ============ 第十四回：妄想大喜利のシェアと、届いた妄想の見物 ============
    const clip = (t, n) => String(t == null ? '' : t).slice(0, n);
    ACT.msShare = () => {
      if (!RUN || RUN.phase !== 'end' || !K.share) return;
      const seed = RUN.seed; const steps = RUN.steps.slice(0, RUN.n).map(t => clip(t, 60)).slice(0, 8);
      const odai = seed === odaiToday();
      const last = steps[steps.length - 1] || '';
      const payload = { s: clip(seed, 60), t: steps };
      if (odai) payload.d = K.today();
      K.share.open({
        title: 'この妄想をシェア', kind: 'moso',
        risky: [seed].concat(steps).join(' '),
        linkNote: 'リンクを開いた人は、この妄想を「それで？」で一段ずつ見物して、同じお題でふくらませられます。名前は入りません。',
        build: () => ({
          card: { theme: 'moso', tag: '#妄想大喜利', blocks: [
            { k: 'eyebrow', t: odai ? `妄想大喜利・今日のお題（${K.share.md()}）` : '妄想見物・風が吹けば', size: 32 },
            { k: 'paper', label: 'ほんとうにあったこと', t: seed, size: 44, f: 'd' },
            { k: 'arrow' },
            ...steps.map((t, i) => ({ k: 'bubble', t, size: i === steps.length - 1 ? 44 : 36, inset: Math.max(0, 40 - i * 8), bold: i === steps.length - 1 })),
            { k: 'telop', t: MS.telop || 'ここまで、頭の中の上演でした', size: 34 },
            { k: 'text', t: `妄想 ${steps.length}段`, size: 30, color: K.share.THEME.moso.muted }
          ] },
          text: `お題「${seed}」\n妄想が${steps.length}段ふくらみました。最後は「${last}」\n同じお題で、あなたも。\n#ココロ寄席 #妄想大喜利`,
          url: K.share.link('moso', { m: K.share.enc(payload) })
        })
      });
    };
    function sharedEnd() {
      $('#msScene').innerHTML = `<div class="ms-end">
        <p class="ms-end-k">友だちの頭に、ほんとうにあったのは、これだけ。</p>
        <div class="ms-fact glow"><span class="ms-fact-k">一本目の矢</span><p>${esc(RUN.seed)}</p></div>
        <p class="ms-end-n">見物した妄想 <b>${RUN.n}</b>段</p>
        <p class="ms-end-note">頭は、小さな事実ひとつから、ここまで物語をつくれる名人です。あなたの頭なら、同じお題で、どうふくらむ？</p>
      </div>`;
      $('#msBar').innerHTML = `<button class="btn ms-primary btn-block" data-act="msSame">同じお題で、あなたもふくらませる</button>
        <button class="btn ms-ghost btn-block" data-act="msWhat">ココロ寄席って？</button>
        <button class="link-btn ms-link" data-act="msClose">閉じる</button>`;
    }
    ACT.msWhat = () => { closeOv(); if (K.arrive) K.arrive('moso'); };
    function validShared(d) {
      if (!d || typeof d.s !== 'string' || !Array.isArray(d.t)) return null;
      const seed = clip(d.s, 60).trim();
      const steps = d.t.filter(t => typeof t === 'string' && t.trim()).map(t => clip(t, 60)).slice(0, 8);
      if (!seed || !steps.length) return null;
      if (isRisky([seed].concat(steps).join(' '))) return null;
      return { seed, steps };
    }
    K.onRoute((h, q) => {
      if (h !== 'moso' || !q.get('m')) return;
      const v = K.share ? validShared(K.share.dec(q.get('m'))) : null;
      K.clearQuery();
      setTimeout(() => {
        if (!v) { K.toast('このリンクは、ひらけませんでした'); return; }
        openOv();
        const t = document.querySelector('.ms-title'); if (t) t.textContent = '届いた妄想・風が吹けば';
        Object.assign(RUN, { own: false, shared: true, seed: v.seed, steps: v.steps, seedId: 'shared' });
        playScene();
      }, 80);
    });
    ACT.msManzai = () => { const t = RUN && RUN.first; closeOv(); if (t && K.startManzaiWith) K.startManzaiWith(t); };

    document.addEventListener('keydown', e => { if (e.key === 'Escape' && RUN && !document.querySelector('#sheet-root .sheet-wrap')) ACT.msClose(); });
    window.addEventListener('hashchange', () => { if (RUN) closeOv(); });
  });
})();
