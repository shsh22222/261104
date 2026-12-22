/* ココロ寄席 ― 妖怪診断（第十四回：docs/EXPERT_DEBATE_14.md）
 * 12問・40秒。あなたの頭の「看板妖怪」と、一座の番付がわかる、遊びの診断。
 *   ・医学的な診断ではない。点数で人をはからない。「だれの頭にも、全員すこしずつ住んでいる」
 *   ・結果は、責める言葉ではなく、ツッコミの入り口として返す（妖怪は、守ろうとして出てくる）
 *   ・友だちから届いたリンク（#shindan?r=妖怪）には、友だちの看板妖怪だけが入る。名前も回答も入らない
 */
(function () {
  'use strict';
  (window.KY_EXT = window.KY_EXT || []).push(function (K) {
    const { D, A, $, esc, today, VIEWS, ACT, Sfx, buzz, toast } = K;
    const SD_DATA = D.SHINDAN;
    if (!SD_DATA) return;
    const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const valid = id => !!(id && D.yokaiById[id] && (!D.yokaiById[id].kind || id === SD_DATA.calm));
    const hist = () => { const S = K.state(); if (!S.shindan) S.shindan = { history: [] }; if (!Array.isArray(S.shindan.history)) S.shindan.history = []; return S.shindan.history; };
    let SD = fresh();
    function fresh(friend) { return { phase: 'land', order: [], i: 0, ans: {}, friend: friend || null, res: null }; }

    VIEWS.shindan = function () {
      const r = K.query().get('r');
      if (valid(r)) SD.friend = r;
      if (SD.phase === 'q') return question();
      if (SD.phase === 'result' && SD.res) return result(SD.res);
      return landing();
    };

    function head(sub) {
      return `<header class="page-head"><p class="eyebrow">遊びの診断</p><h1 class="page-title">妖怪診断</h1><p class="page-sub">${sub}</p></header>`;
    }
    function landing() {
      const f = SD.friend ? D.yokaiById[SD.friend] : null;
      const last = hist().slice(-1)[0];
      const crowd = ['satori', 'namazu', 'bekibouzu', 'kudan', 'noppera'];
      return `${head('12問・40秒。あなたの頭の一座が、わかります')}
      <section class="sd-hero${f ? ' is-friend' : ''}" aria-labelledby="sd-h">
        ${f ? `<div class="sd-friend-art" aria-hidden="true">${A.yokai(f.id, 'smug')}</div>
          <p class="sd-friend-k">友だちの頭には、</p>
          <h2 id="sd-h" class="sd-hero-t"><span class="sd-friend-name">${esc(f.name)}</span>が<br>住んでいました。</h2>
          <p class="sd-hero-s">あなたの頭には、だれが？</p>`
        : `<div class="sd-crowd" aria-hidden="true">${crowd.map((id, i) => `<span class="sd-crowd-${i}">${A.yokai(id, 'smug', { silhouette: true })}</span>`).join('')}</div>
          <h2 id="sd-h" class="sd-hero-t">あなたの頭に住む<br>妖怪は？</h2>
          <p class="sd-hero-s">頭に浮かぶクセのあるセリフは、妖怪のボケ。いちばんよく出てくる「看板妖怪」と、一座の番付を出します。</p>`}
        <button class="btn btn-primary btn-big sd-start" data-act="sdStart">診断する（12問）</button>
      </section>
      <p class="note-card sd-note">${esc(SD_DATA.note)}</p>
      ${last && valid(last.top) ? `<button class="sd-last" data-act="sdLast"><span class="sd-last-art" aria-hidden="true">${A.yokai(last.top, 'happy')}</span><span><span class="sd-last-k">前回の看板（${esc(K.fmtMD(last.date))}）</span><b>${esc(D.yokaiById[last.top].name)}</b></span></button>` : ''}`;
    }
    function question() {
      const n = SD_DATA.qs.length;
      const q = SD.order[SD.i];
      const pct = Math.round(SD.i / n * 100);
      return `${head('いまの自分に、近いものを')}
      <section class="sd-q" aria-labelledby="sd-qt">
        <div class="sd-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${SD.i}" aria-label="すすみぐあい"><span style="width:${pct}%"></span></div>
        <p class="sd-qn">${SD.i + 1} / ${n}</p>
        <h2 id="sd-qt" class="sd-qt">${esc(q.t)}</h2>
        <div class="sd-ans">${SD_DATA.ans.map(a => `<button class="sd-a sd-a${a.v}" data-act="sdAns" data-v="${a.v}">${esc(a.t)}</button>`).join('')}</div>
        <div class="sd-q-foot">${SD.i > 0 ? '<button class="link-btn" data-act="sdBack">← 前の問い</button>' : '<span></span>'}<button class="link-btn" data-act="sdQuit">やめる</button></div>
      </section>`;
    }
    function score() {
      // 「あるある」が同点なら、先に答えたほうを上に
      const rows = SD.order.map((q, idx) => ({ id: q.y, v: SD.ans[q.y] || 0, idx })).filter(r => r.v > 0);
      rows.sort((a, b) => b.v - a.v || a.idx - b.idx);
      return rows;
    }
    function result(res) {
      const y = D.yokaiById[res.top];
      const calm = res.top === SD_DATA.calm;
      const T = !calm && y.weak && D.tsukkomiById[y.weak[0]];
      const line = T ? T[K.styleOf()] || T.yasashi : '';
      const ban = res.ban;
      return `${head(calm ? 'いまの頭は、静かな一座' : 'あなたの頭の一座')}
      <section class="sd-res" aria-labelledby="sd-rt">
        <p class="sd-res-k">${calm ? 'いまの頭の看板は' : 'あなたの頭の看板妖怪は'}</p>
        <div class="sd-res-art" aria-hidden="true">${A.yokai(y.id, calm ? 'happy' : 'smug')}</div>
        <h2 id="sd-rt" class="sd-res-name">${esc(y.name)}</h2>
        <p class="sd-res-dist">${calm ? '' : '得意芸：'}${esc(y.distortion)}</p>
        <p class="sd-res-desc">${esc(y.desc)}</p>
        ${y.kuchiguse && y.kuchiguse[0] ? `<p class="sd-res-q">口ぐせ<span>『${esc(y.kuchiguse[0])}』</span></p>` : ''}
        ${calm ? '<p class="sd-res-calm">いまは、クセのあるセリフが、あまり出てきていないようです。そんな日は、小さな福に気づく力の出番。</p>'
        : `<div class="sd-res-tk"><p class="sd-res-tk-k">この妖怪には、このツッコミ</p><p class="sd-res-tk-v">「${esc(line)}」</p></div>
        <p class="sd-res-kind">妖怪は、あなたを困らせたくて出てくるのではありません。たいてい、あなたを守ろうとして、大げさに言っているだけ。</p>`}
      </section>
      ${ban.length > 1 ? `<section class="sd-ban" aria-labelledby="sd-ban-h">
        <h2 id="sd-ban-h" class="sd-ban-h">頭の中の一座・番付</h2>
        <ol class="sd-ban-list">${ban.map((b, i) => `<li><span class="sd-ban-r">${esc(SD_DATA.ranks[i] || '出演')}</span><span class="sd-ban-n">${esc(D.yokaiById[b.id].name)}</span><span class="sd-ban-bar" aria-hidden="true"><span style="width:${b.v * 50}%"></span></span></li>`).join('')}</ol>
        <p class="muted small">だれの頭にも、どの妖怪も、少しずつ住んでいます。</p>
      </section>` : ''}
      <div class="btn-col sd-cta">
        ${calm ? '<a class="btn btn-primary btn-block" href="#fuku">福日記をひらく</a>' : '<button class="btn btn-primary btn-block" data-act="sdManzai">この妖怪に、ツッコんでみる</button>'}
        <button class="btn btn-ghost btn-block" data-act="sdShare">結果をシェア</button>
        ${K.inAppNotice ? K.inAppNotice() : ''}
        <div class="btn-row sd-cta-sub"><a class="link-btn" href="#zukan">妖怪図鑑へ</a><button class="link-btn" data-act="sdStart">もう一度</button></div>
      </div>`;
    }

    ACT.sdStart = () => {
      SD = fresh(SD.friend);
      SD.phase = 'q';
      SD.order = shuffle(SD_DATA.qs);
      Sfx.pop();
      K.render('shindan');
    };
    ACT.sdAns = el => {
      if (SD.phase !== 'q') return;
      const q = SD.order[SD.i];
      SD.ans[q.y] = +el.dataset.v || 0;
      el.classList.add('is-on');
      buzz(10);
      const next = () => {
        if (SD.phase !== 'q') return;
        SD.i += 1;
        if (SD.i >= SD.order.length) finish(); else { Sfx.pop(); K.rerender(); }
      };
      setTimeout(next, K.reduceMotion() ? 0 : 140);
    };
    ACT.sdBack = () => { if (SD.phase === 'q' && SD.i > 0) { SD.i -= 1; K.rerender(); } };
    ACT.sdQuit = () => { SD = fresh(SD.friend); K.rerender(); };
    ACT.sdLast = () => {
      const last = hist().slice(-1)[0]; if (!last || !valid(last.top)) return;
      SD.res = { top: last.top, ban: (last.ban || []).filter(b => valid(b.id)) };
      SD.phase = 'result';
      K.render('shindan');
    };
    function finish() {
      const rows = score();
      const top = rows.length ? rows[0].id : SD_DATA.calm;
      const ban = rows.slice(0, SD_DATA.ranks.length).map(r => ({ id: r.id, v: r.v }));
      SD.res = { top, ban };
      SD.phase = 'result';
      const S = K.state();
      const h = hist();
      const firstToday = !h.some(x => x.date === today());
      h.push({ date: today(), top, ban });
      if (h.length > 30) h.splice(0, h.length - 30);
      if (firstToday) K.addXP(D.XP.shindan || 0);
      S.shindan.total = (S.shindan.total || 0) + 1;
      K.save();
      Sfx.chon(); buzz([20, 40, 60]);
      K.render('shindan');
    }
    ACT.sdManzai = () => {
      const y = SD.res && D.yokaiById[SD.res.top];
      ACT.startManzai();
      if (y) setTimeout(() => toast(`${y.name}の口ぐせに似たセリフが浮かんだら、書いてみよう`), 400);
    };
    ACT.sdShare = () => {
      if (!SD.res) return;
      const y = D.yokaiById[SD.res.top];
      const calm = SD.res.top === SD_DATA.calm;
      const ban = SD.res.ban.slice(1, 4).map((b, i) => `${SD_DATA.ranks[i + 1]}　${D.yokaiById[b.id].name}`).join('\n');
      K.share.open({
        title: '診断の結果をシェア', kind: 'shindan',
        linkNote: 'リンクに入るのは、看板妖怪の名前だけです（見出しの絵を出すため）。回答や名前は入りません。',
        build: () => ({
          card: { theme: 'shindan', tag: '#妖怪診断', blocks: [
            { k: 'eyebrow', t: calm ? 'いまの頭の看板は' : 'わたしの頭の看板妖怪', size: 36 },
            { k: 'img', svg: A.yokai(y.id, calm ? 'happy' : 'smug'), px: 360 },
            { k: 'title', t: y.name, size: 72, f: 'd' },
            { k: 'text', t: (calm ? '' : '得意芸：') + y.distortion, size: 38 },
            y.kuchiguse && y.kuchiguse[0] ? { k: 'bubble', label: '口ぐせ', t: `『${y.kuchiguse[0]}』`, size: 38 } : { k: 'gap', h: 4 },
            ban ? { k: 'text', t: ban, size: 32, color: K.share.THEME.shindan.muted } : { k: 'gap', h: 4 }
          ] },
          text: `わたしの頭の看板妖怪は「${y.name}」でした。${calm ? '' : '（得意芸：' + y.distortion + '）'}\nあなたの頭には、だれが住んでる？\n#ココロ寄席 #妖怪診断`,
          url: K.share.link('shindan', { r: y.id })
        })
      });
    };

    // 届いたリンクの中身は、読んだらすぐ消す。ほかの画面へ行ったら、診断は最初から
    K.onRoute((h, q) => {
      if (h === 'shindan') { if (q.get('r')) K.clearQuery(); return; }
      if (SD.phase !== 'land' || SD.friend) SD = fresh();
    });
  });
})();
