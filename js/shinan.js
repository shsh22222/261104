/* ココロ寄席 ― 別館「指南所」（第十三回：docs/EXPERT_DEBATE_13.md）
 * 1〜3分で、別の角度から。同じ悩みに、三つの角度から。
 *   ・覚者の道：二本目の矢／わたしは、誰？／ただ、知っている／これも、過ぎていく／慈しみ
 *   ・ACTの道：考えに名札／場所をあける／錨をおろす／価値の羅針盤／バスの運転手
 *   ・呼吸の道：ため息呼吸／吐く息長め／箱呼吸／4・7・8呼吸／ゆっくり呼吸
 * 覚者の名前は、出どころとして書く。本人のセリフにはしない。
 */
(function () {
  'use strict';
  (window.KY_EXT = window.KY_EXT || []).push(function (K) {
    const { D, $, esc, uid, ymd, today, pick, openSheet, closeSheet, addXP, VIEWS, ACT, FORM, Sfx, Voice, buzz, reduceMotion, isRisky, openSos } = K;
    const SN = D.SHINAN;
    const G = Object.fromEntries(SN.guides.map(g => [g.id, g]));
    const SCH = Object.fromEntries(SN.schools.map(s => [s.id, s]));
    const MOOD = Object.fromEntries(SN.moods.map(m => [m.id, m]));
    const SCENE = Object.fromEntries((SN.scenes || []).map(m => [m.id, m]));
    const EFF = [{ k: 'raku', t: '楽になった' }, { k: 'sukoshi', t: 'すこし' }, { k: 'kawaranai', t: '変わらない' }];

    function sn() {
      const S = K.state();
      if (!S.shinan) S.shinan = {};
      const s = S.shinan;
      s.sessions = s.sessions || [];
      return s;
    }
    let SEL = null; // 入口でえらんだ「いまの状態」
    let SCN = null; // 第十四回：入口でえらんだ「いまの場面」（気分がふつうの日でも、場面なら、えらべる）

    // ============ 入口 ============
    function card(g, withSchool) {
      return `<li><button class="sn-card sn-c-${g.school}" data-act="snOpen" data-id="${g.id}"${SEL ? ` data-mood="${SEL}"` : ''}${SCN ? ` data-scene="${SCN}"` : ''}>
        <span class="sn-card-top"><b>${esc(g.name)}</b><small>${esc(g.min)}</small></span>
        ${withSchool ? `<span class="sn-card-school">${esc(SCH[g.school].name)}</span>` : ''}
        <span class="sn-card-when">${esc(g.when)}</span></button></li>`;
    }
    function fitList() {
      // よく効いた指南（「楽になった」を2点、「すこし」を1点として）
      const sc = {};
      sn().sessions.forEach(x => { if (x.eff === 'raku') sc[x.g] = (sc[x.g] || 0) + 2; else if (x.eff === 'sukoshi') sc[x.g] = (sc[x.g] || 0) + 1; });
      return Object.entries(sc).filter(([id]) => G[id]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => G[id]);
    }
    function picksHtml(kind) {
      const m = kind === 'scene' ? (SCN && SCENE[SCN]) : (SEL && MOOD[SEL]);
      if (!m) return '';
      return `<div class="sn-picks" id="snPicks"><p class="sn-picks-k">「${esc(m.name)}」に、三つの角度から</p>
        <ul class="sn-list">${m.picks.map(id => card(G[id], true)).join('')}</ul>
        <p class="sn-picks-s">どれから始めても大丈夫。効く角度は、人によっても、日によっても変わります。</p></div>`;
    }
    VIEWS.shinan = function () {
      const s = sn();
      const fit = fitList();
      return `<header class="page-head"><p class="eyebrow">別館</p><h1 class="page-title">指南所</h1><p class="page-sub">1〜3分で、別の角度から</p></header>

      <section class="sn-hero" aria-labelledby="sn-h">
        <div class="sn-sign" aria-hidden="true"><span>指南所</span></div>
        <div class="sn-hero-body">
          <h2 id="sn-h" class="sn-hero-t">同じ悩みに、<br>三つの角度から。</h2>
          <p>見方を根っこから変える「覚者の道」。考えとうまくつきあう「ACTの道」。体からすぐに効く「呼吸の道」。いまの場面か、気分をえらぶと、三つの道から、ひとつずつ指南が出てきます。</p>
        </div>
      </section>

      ${hitoHtml(true)}

      ${(SN.scenes || []).length ? `<section aria-labelledby="sn-scene-h">
        <h2 id="sn-scene-h" class="sec-title"><span>いま、どんな場面？</span></h2>
        <p class="sn-scene-note">とくに困っていない日にも。一日の区切りに、1分の指南を。</p>
        <div class="sn-moods sn-scenes" role="group" aria-label="いまの場面">${SN.scenes.map(m => `<button class="sn-mood sn-bamen${SCN === m.id ? ' on' : ''}" data-act="snScene" data-id="${m.id}" aria-pressed="${SCN === m.id}">${esc(m.name)}</button>`).join('')}</div>
        ${picksHtml('scene')}
      </section>` : ''}

      <section aria-labelledby="sn-mood-h">
        <h2 id="sn-mood-h" class="sec-title"><span>いま、どんな感じ？</span></h2>
        <div class="sn-moods" role="group" aria-label="いまの状態">${SN.moods.map(m => `<button class="sn-mood${SEL === m.id ? ' on' : ''}" data-act="snMood" data-id="${m.id}" aria-pressed="${SEL === m.id}">${esc(m.name)}</button>`).join('')}</div>
        ${picksHtml('mood')}
      </section>

      ${fit.length ? `<section aria-labelledby="sn-fit-h"><h2 id="sn-fit-h" class="sec-title"><span>あなたに効いた指南</span></h2><ul class="sn-list">${fit.map(g => card(g, true)).join('')}</ul></section>` : ''}

      ${SN.schools.map(sc => `<section class="sn-school sn-s-${sc.id}" aria-labelledby="sn-s-${sc.id}">
        <h2 id="sn-s-${sc.id}" class="sec-title"><span>${esc(sc.name)}</span></h2>
        <p class="sn-school-sub"><b>${esc(sc.sub)}。</b>${esc(sc.desc)}</p>
        <ul class="sn-list">${SN.guides.filter(g => g.school === sc.id).map(g => card(g, false)).join('')}</ul>
      </section>`).join('')}

      <p class="sn-stat">指南を受けた回数 <b>${s.sessions.length}</b>回</p>

      <aside class="howto"><p class="howto-k">この別館の考え方</p>
        <p>ココロ寄席の演目は、どれも少しずつ時間をかけて、考えとの関係を育てていきます。指南所は、いますぐ、別の角度から手当てをしたいときの引き出しです。</p>
        <p class="muted small">${esc(SN.note)}</p>
        <button class="btn btn-ghost btn-small" data-act="openSos">休憩所（相談先）をひらく</button>
      </aside>`;
    };
    ACT.snScene = el => {
      const id = el.dataset.id;
      SCN = SCN === id ? null : id; SEL = null;
      K.rerender();
      Sfx.pop();
      if (SCN) setTimeout(() => { const p = $('#snPicks'); if (p) p.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }); }, 40);
    };
    // 今日のひと指南：時間帯から場面をえらび、三つの道を日がわりでひとつ
    function hitoPick() {
      const hito = SN.hito || []; if (!hito.length) return null;
      let h = new Date().getHours(); if (h < 4) h += 24;
      const slot = hito.find(x => h >= x.from && h < x.to) || hito[0];
      const sc = SCENE[slot.scene]; if (!sc) return null;
      const d = new Date(); const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
      const g = G[sc.picks[day % sc.picks.length]]; if (!g) return null;
      return { slot, sc, g };
    }
    function hitoHtml(inHub) {
      const p = hitoPick(); if (!p) return '';
      const done = sn().sessions.some(x => x.g === p.g.id && ymd(new Date(x.date)) === today());
      return `<section class="hito-shinan hito-${p.g.school}${inHub ? ' in-hub' : ''}" aria-label="今日のひと指南">
        <p class="hito-k">今日のひと指南・${esc(p.slot.k)}<span>${esc(p.sc.name)}</span></p>
        <button class="hito-main" data-act="snQuick" data-id="${p.g.id}" data-scene="${p.sc.id}">
          <span class="hito-school">${esc(SCH[p.g.school].name)}</span>
          <b class="hito-name">${esc(p.g.name)}</b>
          <span class="hito-when">${esc(p.g.when)}</span>
          <span class="hito-go">${done ? '今日は受けました・もう一度' : '1分だけ、受ける'}</span>
        </button>
        ${inHub ? '' : '<a class="link-btn hito-more" href="#shinan">ほかの指南を見る</a>'}
      </section>`;
    }
    K.hitoShinan = () => hitoHtml(false);
    ACT.snQuick = el => {
      const g = G[el.dataset.id]; if (!g) return;
      const hold = g.breath && g.breath.some(p => p.k.startsWith('hold'));
      // 注意書きのある指南は、はじめる前のシートを通す
      if (g.caution || hold) { openPre(g.id, null, el.dataset.scene || null); return; }
      start(g.id, { voice: false, min: 1, scene: el.dataset.scene || null });
    };
    ACT.snMood = el => {
      const id = el.dataset.id;
      SEL = SEL === id ? null : id; SCN = null;
      K.rerender();
      Sfx.pop();
      if (SEL) setTimeout(() => { const p = $('#snPicks'); if (p) p.scrollIntoView({ block: 'nearest', behavior: reduceMotion() ? 'auto' : 'smooth' }); }, 40);
    };

    // ============ 始める前のシート ============
    function cyclesOf(g, min) {
      if (g.cycles) return g.cycles;
      const per = g.breath.reduce((a, p) => a + p.s, 0);
      return Math.max(2, Math.round((min || 1) * 60 / per));
    }
    function openPre(id, mood, scene) {
      const g = G[id]; if (!g) return;
      const sc = SCH[g.school];
      const voice = Voice.can();
      const hold = g.breath && g.breath.some(p => p.k.startsWith('hold'));
      openSheet(`<div class="form sn-pre sn-pre-${g.school}">
        <p class="eyebrow">指南所・${esc(sc.name)}</p>
        <h2 class="sheet-title">${esc(g.name)}</h2>
        <p>${esc(g.intro || g.steps[0].x)}</p>
        <p class="muted small">もとにした考え方：${esc(g.src)}</p>
        ${g.caution ? `<p class="note-card">${esc(g.caution)}</p>` : ''}
        ${g.breath ? `<p class="note-card">息苦しさや、めまいを感じたら、すぐに、ふつうの呼吸に戻してください。${hold ? '息をとめるところは、短くしても、とめなくてもかまいません。' : ''}</p>` : ''}
        ${g.lengths ? `<div class="sn-len" role="radiogroup" aria-label="長さ">${g.lengths.map((n, i) => `<label class="sn-len-opt"><input type="radio" name="snLen" value="${n}"${i === 0 ? ' checked' : ''}><span>${n}分</span></label>`).join('')}</div>` : ''}
        ${voice ? '<label class="toggle"><input type="checkbox" id="snVoice"><span class="toggle-ui" aria-hidden="true"></span><span>音声ガイドで、目を閉じたまま進める</span></label>' : ''}
        <button class="btn btn-primary btn-block" data-act="snGo" data-id="${g.id}"${mood ? ` data-mood="${mood}"` : ''}${scene ? ` data-scene="${scene}"` : ''}>はじめる</button>
      </div>`, { label: g.name });
    }
    ACT.snOpen = el => openPre(el.dataset.id, el.dataset.mood || SEL || null, el.dataset.scene || SCN || null);
    K.snStart = (id, mood) => { if (!G[id]) { K.go('shinan'); return; } openPre(id, mood || null); };
    ACT.snGo = el => {
      const v = $('#snVoice'); const voice = !!(v && v.checked);
      const len = document.querySelector('input[name="snLen"]:checked');
      const id = el.dataset.id; const mood = el.dataset.mood || null; const scene = el.dataset.scene || null;
      closeSheet();
      setTimeout(() => start(id, { voice, min: len ? +len.value : 1, mood, scene }), 120);
    };

    // ============ 指南の画面 ============
    let RUN = null;
    function later(fn, ms) { const r = RUN; const t = setTimeout(() => { if (r && RUN === r && !r.ended) fn(); }, ms); if (r) r.timers.push(t); return t; }
    function halt() { if (RUN) { RUN.timers.forEach(clearTimeout); RUN.timers = []; } }
    function speak(t, o) { if (RUN && RUN.voice) Voice.speak(t, Object.assign({ force: true, rate: 0.9, pitch: 1 }, o || {})); }
    function openOv(g) {
      closeOv(true);
      $('#shinan-root').innerHTML = `<div class="sn-ov sn-ov-${g.school}" role="dialog" aria-modal="true" aria-label="${esc(g.name)}">
        <div class="sn-top"><p class="sn-title">${esc(SCH[g.school].name)}・${esc(g.name)}</p><button class="sn-x" data-act="snClose">とじる</button></div>
        <div class="sn-scene" id="snScene"></div>
        <div class="sn-bar" id="snBar"></div>
      </div>`;
      document.body.classList.add('no-scroll');
    }
    function closeOv(keepRoot) {
      halt(); Voice.stop();
      RUN = null;
      if (keepRoot) return;
      const root = $('#shinan-root'); if (root) root.innerHTML = '';
      if (!document.querySelector('#sheet-root .sheet-wrap') && !K.overlayOpen()) document.body.classList.remove('no-scroll');
    }
    ACT.snClose = () => { closeOv(); if (K.current() === 'shinan' || K.current() === 'home') K.rerender(); };
    ACT.snHub = () => { closeOv(); K.go('shinan'); };
    function start(id, opt) {
      const g = G[id]; if (!g) return;
      openOv(g);
      RUN = { g, id, timers: [], ended: false, t0: Date.now(), voice: !!opt.voice, mood: opt.mood, scene: opt.scene || null, min: opt.min || 1, i: -1, data: {} };
      Sfx.chon(); buzz(10);
      if (g.breath) runBreath(); else runSteps();
    }

    // ---- ことばの指南（ステップ） ----
    function runSteps() {
      $('#snScene').innerHTML = `<div class="sn-card-text">
          <p class="sn-step" id="snStep"></p>
          <h2 class="sn-h" id="snH"></h2>
          <p class="sn-guide" id="snGuide"></p>
          <div class="sn-extra" id="snExtra"></div>
          <div class="sn-prog" aria-hidden="true"><i id="snProg"></i></div>
        </div>`;
      $('#snBar').innerHTML = '<button class="btn sn-primary btn-block" id="snNext" data-act="snNext">次へ</button>';
      step(0);
    }
    function setProg(sec) {
      const p = $('#snProg'); if (!p) return;
      p.style.transition = 'none'; p.style.width = '0%'; void p.offsetWidth;
      if (sec) { p.style.transition = 'width ' + sec + 's linear'; p.style.width = '100%'; }
    }
    function nafudaHtml(n) {
      const t = RUN.data.thought || 'この考え';
      return `<ol class="sn-nafuda">${SN.nafudaLines.slice(0, n + 1).map((l, i) => `<li class="${i === n ? 'now' : ''}">${esc(l.replace('{t}', t))}</li>`).join('')}</ol>`;
    }
    function step(i) {
      if (!RUN || RUN.ended) return;
      const g = RUN.g; const steps = g.steps;
      if (i >= steps.length) { finish(); return; }
      halt();
      RUN.i = i;
      const st = steps[i];
      $('#snStep').textContent = (i + 1) + ' / ' + steps.length;
      $('#snH').textContent = st.t;
      $('#snGuide').textContent = st.x;
      const ex = $('#snExtra'); ex.innerHTML = '';
      const next = $('#snNext');
      next.hidden = false;
      next.textContent = i === steps.length - 1 ? 'おわる' : '次へ';
      const card = document.querySelector('.sn-card-text');
      if (card && !reduceMotion()) { card.classList.remove('in'); void card.offsetWidth; card.classList.add('in'); }
      if (st.input === 'nafuda') {
        ex.innerHTML = `<form class="sn-form" data-form="snInput" id="snForm"><input type="text" id="snIn" maxlength="40" placeholder="例：どうせ、うまくいかない" autocomplete="off" aria-label="いちばんうるさい考え"></form>`;
        next.textContent = '名札をつける'; next.setAttribute('form', 'snForm'); next.type = 'submit'; next.dataset.act = '';
        setProg(0); speak(st.t + '。' + st.x);
        setTimeout(() => { const n = $('#snIn'); if (n) n.focus({ preventScroll: true }); }, 80);
        return;
      }
      if (st.input === 'value') {
        ex.innerHTML = `<div class="sn-values" role="group" aria-label="大切にしたいこと">${SN.values.map(v => `<button class="sn-value" data-act="snValue" data-v="${esc(v)}" aria-pressed="false">${esc(v)}</button>`).join('')}</div>
          <form class="sn-form" data-form="snInput" id="snForm"><input type="text" id="snIn" maxlength="30" placeholder="ほかのことばで（なくてもOK）" autocomplete="off" aria-label="大切にしたいこと"></form>`;
        next.textContent = 'これを大切に'; next.setAttribute('form', 'snForm'); next.type = 'submit'; next.dataset.act = '';
        setProg(0); speak(st.t + '。' + st.x);
        return;
      }
      if (st.input === 'step') {
        ex.innerHTML = `${RUN.data.value ? `<p class="sn-compass"><span>羅針盤</span><b>${esc(RUN.data.value)}</b></p>` : ''}<form class="sn-form" data-form="snInput" id="snForm"><input type="text" id="snIn" maxlength="50" placeholder="例：水を一杯のむ／「ありがとう」を一言送る" autocomplete="off" aria-label="今日の小さな一歩"></form>`;
        next.textContent = 'これにする'; next.setAttribute('form', 'snForm'); next.type = 'submit'; next.dataset.act = '';
        setProg(0); speak(st.t + '。' + st.x);
        setTimeout(() => { const n = $('#snIn'); if (n) n.focus({ preventScroll: true }); }, 80);
        return;
      }
      next.removeAttribute('form'); next.type = 'button'; next.dataset.act = 'snNext';
      if (st.show != null) ex.innerHTML = nafudaHtml(st.show);
      if (g.id === 'rashin' && RUN.data.value && !st.input) ex.innerHTML = `<p class="sn-compass"><span>羅針盤</span><b>${esc(RUN.data.value)}</b></p>${RUN.data.step ? `<p class="sn-ippo">今日の一歩：${esc(RUN.data.step)}</p>` : ''}`;
      speak(st.t + '。' + st.x + (st.show != null ? '　' + SN.nafudaLines[st.show].replace('{t}', RUN.data.thought || 'この考え') : ''));
      setProg(st.sec);
      if (st.sec) later(() => step(i + 1), st.sec * 1000);
    }
    ACT.snNext = () => { if (RUN && !RUN.ended && !RUN.g.breath) { Voice.stop(); step(RUN.i + 1); } };
    ACT.snValue = el => {
      document.querySelectorAll('.sn-value').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
      const i = $('#snIn'); if (i) i.value = el.dataset.v;
      Sfx.pop();
    };
    FORM.snInput = () => {
      if (!RUN || RUN.ended) return;
      const st = RUN.g.steps[RUN.i]; if (!st || !st.input) return;
      const v = (($('#snIn') || {}).value || '').trim();
      if (v && isRisky(v)) { closeOv(); openSos(); return; }
      if (st.input === 'nafuda') RUN.data.thought = v.slice(0, 40);
      if (st.input === 'value') { if (!v) { const b = document.querySelector('.sn-values'); if (b) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); } return; } RUN.data.value = v.slice(0, 30); }
      if (st.input === 'step') RUN.data.step = v.slice(0, 50);
      Voice.stop(); buzz(8);
      step(RUN.i + 1);
    };

    // ---- 呼吸の指南（息の輪） ----
    function runBreath() {
      const g = RUN.g;
      RUN.cycles = cyclesOf(g, RUN.min); RUN.c = 0;
      $('#snScene').innerHTML = `<p class="sn-step" id="snStep">1 / ${RUN.cycles}</p>
        <div class="sn-ring-wrap"><div class="sn-ring" id="snRing"><span id="snWord">はじめます</span><b id="snCount"></b></div></div>
        <p class="sn-guide" id="snGuide">${esc(g.intro)}</p>
        <div class="sn-prog sn-prog-all" aria-hidden="true"><i id="snProg"></i></div>`;
      $('#snBar').innerHTML = '<button class="btn sn-ghost btn-block" data-act="snBreathEnd">ここまでにする</button>';
      const total = RUN.cycles * g.breath.reduce((a, p) => a + p.s, 0);
      later(() => { setProg(total); phase(0); }, reduceMotion() ? 200 : 2200);
    }
    const SCALE = { in: 1.15, in2: 1.3, hold: null, out: 0.7, hold2: null };
    function phase(j) {
      if (!RUN || RUN.ended) return;
      const g = RUN.g; const ps = g.breath;
      if (j >= ps.length) {
        RUN.c += 1;
        if (RUN.c >= RUN.cycles) { finish(); return; }
        $('#snStep').textContent = (RUN.c + 1) + ' / ' + RUN.cycles;
        j = 0;
      }
      const p = ps[j];
      const ring = $('#snRing'); const word = $('#snWord'); const cnt = $('#snCount');
      if (!ring) return;
      const sc = SCALE[p.k];
      ring.dataset.k = p.k;
      if (sc != null) { ring.style.transitionDuration = p.s + 's'; ring.style.transform = 'scale(' + sc + ')'; }
      word.textContent = p.w;
      if (RUN.c === 0 || RUN.voice) speak(p.w);
      if (RUN.c === 0 && j === 0) { const gd = $('#snGuide'); if (gd) gd.textContent = '輪に合わせて、息をします。'; }
      let left = p.s;
      cnt.textContent = left;
      for (let k = 1; k < p.s; k++) later(() => { left -= 1; const c = $('#snCount'); if (c) c.textContent = left; }, k * 1000);
      if (j === 0) buzz(6);
      later(() => phase(j + 1), p.s * 1000);
    }
    ACT.snBreathEnd = () => { if (RUN && !RUN.ended && RUN.g.breath) finish(true); };

    // ---- おわり ----
    function others() {
      const g = RUN.g;
      const m = (RUN.mood && MOOD[RUN.mood]) || (RUN.scene && SCENE[RUN.scene]);
      if (m) return m.picks.filter(id => id !== g.id).map(id => G[id]);
      return SN.schools.filter(s => s.id !== g.school).map(s => pick(SN.guides.filter(x => x.school === s.id)));
    }
    function finish(early) {
      if (!RUN || RUN.ended) return;
      const r = RUN;
      r.ended = true; halt(); Voice.stop();
      const s = sn();
      const rec = { id: uid(), date: new Date().toISOString(), g: r.g.id, mood: r.mood || null, scene: r.scene || null, sec: Math.round((Date.now() - r.t0) / 1000), eff: null };
      s.sessions.unshift(rec);
      if (s.sessions.length > 500) s.sessions.length = 500;
      r.rec = rec;
      const up = addXP(D.XP.shinan);
      K.save();
      if (K.mark) K.mark('shinan');
      Sfx.bell();
      let extra = '';
      if (r.g.id === 'nafuda' && r.data.thought) extra = `<p class="sn-end-big">${esc(SN.nafudaLines[3].replace('{t}', r.data.thought))}</p>`;
      if (r.g.id === 'rashin' && r.data.value) extra = `<div class="sn-end-card"><p class="sn-compass"><span>羅針盤</span><b>${esc(r.data.value)}</b></p>${r.data.step ? `<p class="sn-ippo">今日の一歩：${esc(r.data.step)}</p>` : ''}</div>`;
      if (r.g.breath) extra = `<p class="sn-end-big">${early ? r.c : r.cycles}<small>回の呼吸</small></p>`;
      const alt = others();
      $('#snScene').innerHTML = `<div class="sn-end">
        <p class="sn-end-k">おつかれさまでした</p>
        ${extra}
        <p class="sn-end-note">${esc(r.g.end)}</p>
        <div class="sn-eff" role="group" aria-label="いまの感じ"><p class="sn-eff-k">いまの感じは？（えらばなくてもOK）</p>
          <div class="sn-eff-btns">${EFF.map(e => `<button class="sn-eff-b" data-act="snEff" data-k="${e.k}" aria-pressed="false">${esc(e.t)}</button>`).join('')}</div></div>
        ${up ? `<p class="sn-up">${esc(up)}に昇進しました</p>` : ''}
        <div class="sn-alt"><p class="sn-alt-k">${esc(SN.ends[0])}</p>
          <ul class="sn-alt-list">${alt.map(g => `<li><button class="sn-alt-b sn-c-${g.school}" data-act="snSwitch" data-id="${g.id}"><small>${esc(SCH[g.school].name)}</small><b>${esc(g.name)}</b></button></li>`).join('')}</ul></div>
      </div>`;
      $('#snBar').innerHTML = '<button class="btn sn-primary btn-block" data-act="snClose">閉じる</button><button class="link-btn sn-link" data-act="snHub">指南所の入口へ</button>';
      setTimeout(() => { const b = $('#snBar .btn'); if (b) b.focus({ preventScroll: true }); }, 60);
    }
    ACT.snEff = el => {
      if (!RUN || !RUN.rec) return;
      const k = el.dataset.k;
      RUN.rec.eff = RUN.rec.eff === k ? null : k;
      document.querySelectorAll('.sn-eff-b').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === RUN.rec.eff)));
      K.save(); Sfx.pop();
    };
    ACT.snSwitch = el => {
      const mood = RUN && RUN.mood;
      closeOv();
      openPre(el.dataset.id, mood);
    };

    document.addEventListener('keydown', e => { if (e.key === 'Escape' && RUN && !document.querySelector('#sheet-root .sheet-wrap')) ACT.snClose(); });
    window.addEventListener('hashchange', () => { if (RUN) closeOv(); });
  });
})();
