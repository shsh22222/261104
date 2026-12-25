/* ココロ寄席 ― きょうの一席「頭の中長屋」（第十六回：docs/EXPERT_DEBATE_16.md）
 * ・毎日ひとつ、話が進む。進むのは「来た日」だけなので、休んでも話は待っている（連続記録はない）
 * ・ツッコミは「間（ま）」でタップ。早くても遅くても、客席は笑う（失敗はない）
 * ・来た日の数だけ、長屋に物がふえる。減ることはない
 * 台本は js/nagaya.js
 */
(function () {
  'use strict';
  (window.KY_EXT = window.KY_EXT || []).push(function (K) {
    const { D, A, $, esc, today, ACT, VIEWS, Sfx, Voice, buzz, reduceMotion, toast } = K;
    const N = window.KY_NAGAYA; if (!N) return;
    const TOTAL = N.EP.length;
    const CAST = Object.keys(N.KOTO);
    const PERIOD = 1600, SWEET = 0.8, WIDTH = 0.14; // 輪がボタンに重なるのは、周期の8割のところ
    const kyo = () => { const S = K.state(); if (!S.kyo || typeof S.kyo !== 'object') S.kyo = {}; const k = S.kyo; if (!k.ends) Object.assign(k, { n: k.n || 0, ep: k.ep || 0, last: k.last || null, lastId: k.lastId || null, ends: {} }); return k; };
    const parse = id => {
      const e = /^s(\d{4})$/.exec(id || ''); if (e) return N.SP[e[1]] ? { id, sp: true, no: 0, d: N.SP[e[1]] } : null;
      const n = /^\d{1,2}$/.test(id || '') ? +id : 0; return n >= 1 && n <= TOTAL ? { id: String(n), sp: false, no: n, d: N.EP[n - 1] } : null;
    };
    const label = x => x.sp ? '季節の特別編' : `第${x.no}話`;
    const seen = id => !!kyo().ends[id];

    // きょうの番組：特別編の日はそれを、ふだんは次の話を。全話のあとは、もう一つのオチをさがす再演
    function program() {
      const k = kyo(), t = today();
      if (k.last === t && parse(k.lastId)) return Object.assign({ done: true }, parse(k.lastId));
      const sp = 's' + t.slice(5).replace('-', '');
      if (parse(sp)) return Object.assign({ done: false }, parse(sp));
      return Object.assign({ done: false, again: k.ep >= TOTAL }, parse(String(k.ep % TOTAL + 1)));
    }
    function nextTitle() { const k = kyo(); return k.ep < TOTAL ? `第${k.ep + 1}話「${N.EP[k.ep][1]}」` : `再演「${N.EP[k.ep % TOTAL][1]}」`; }

    // ============ 長屋（番組の絵） ============
    const INK = '#1b1712';
    const lamp = (x, y) => `<path d="M${x} ${y - 9}v5" stroke="${INK}" stroke-width="1.5"/><ellipse cx="${x}" cy="${y + 5}" rx="8" ry="10" fill="#e8643a" stroke="${INK}" stroke-width="1.5"/><path d="M${x - 7} ${y + 1}h14M${x - 8} ${y + 6}h16M${x - 6} ${y + 11}h12" stroke="#ffcf8a" stroke-width="1"/>`;
    const PROPS = [
      { at: 1, t: '座布団', s: '<path d="M126 187q-5-14 5-15h98q10 1 5 15z" fill="#7a4c9e" stroke="#1b1712" stroke-width="1.5"/><path d="M134 184h92" stroke="#f2d27a" stroke-width="1.5" stroke-dasharray="4 4"/>' },
      { at: 2, t: '提灯', s: lamp(70, 92) + lamp(290, 92) },
      { at: 4, t: '湯のみ', s: '<path d="M17 162h13l-1.5 12h-10z" fill="#3f7f8c" stroke="#1b1712" stroke-width="1.5"/><path class="ny-yuge" d="M21 158q-3-4 0-7t0-7M26 158q-3-4 0-7" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.5" stroke-linecap="round"/>' },
      { at: 6, t: 'のぼり', s: '<path d="M350 58v115" stroke="#7a4f2a" stroke-width="3"/><path d="M349 60h-20v64h20z" fill="#c4512a" stroke="#1b1712" stroke-width="1.5"/><text x="339" y="84" text-anchor="middle" font-size="15" fill="#fff3d8" style="font-family:var(--f-display)">寄</text><text x="339" y="108" text-anchor="middle" font-size="15" fill="#fff3d8" style="font-family:var(--f-display)">席</text>' },
      { at: 9, t: '猫', s: () => A.cat().replace('<svg ', '<svg x="104" y="134" width="40" height="40" ') },
      { at: 12, t: '朝顔の鉢', s: '<path d="M240 160h20l-3 13h-14z" fill="#b5713a" stroke="#1b1712" stroke-width="1.5"/><path d="M250 160v-26M250 150q-9-1-10-8M250 145q8 0 10-8" fill="none" stroke="#2f7d55" stroke-width="2"/><circle cx="250" cy="132" r="6" fill="#6f7be0" stroke="#1b1712"/><circle cx="240" cy="141" r="4.5" fill="#d06aa8" stroke="#1b1712"/><circle cx="260" cy="136" r="4.5" fill="#6f7be0" stroke="#1b1712"/><circle cx="250" cy="132" r="2" fill="#fff"/>' },
      { at: 16, t: '風鈴', s: '<g transform="translate(57 0)"><g class="ny-furin"><path d="M180 82v7" stroke="#1b1712" stroke-width="1.5"/><path d="M172 99q0-10 8-10t8 10z" fill="#a9dfe4" fill-opacity=".9" stroke="#1b1712" stroke-width="1.5"/><path d="M180 99v8" stroke="#1b1712"/><path d="M176 107h8v14h-8z" fill="#fff3d8" stroke="#1b1712"/></g></g>' },
      { at: 20, t: '金魚鉢', s: '<g transform="translate(42 0)"><path d="M284 160q-6 13 5 13h16q11 0 5-13-4-6-13-6t-13 6z" fill="#8fd0e0" fill-opacity=".9" stroke="#1b1712" stroke-width="1.5"/><path class="ny-kingyo" d="M291 165q5-4 10 0l5-3v7l-5-3q-5 3-10-1z" fill="#e8502e"/></g>' },
      { at: 25, t: '竹', s: '<path d="M8 173V84M5 112h6M5 138h6M5 92h6" stroke="#3f8f5a" stroke-width="5"/><path d="M8 96q12-10 18-2-9 5-18 2M8 122q12-8 17 0-9 4-17 0M8 84q9-14 18-9-6 9-18 9" fill="#4fa96c" stroke="#1b1712"/>' },
      { at: 31, t: 'くす玉', s: '<path d="M125 82v6" stroke="#1b1712" stroke-width="1.5"/><circle cx="125" cy="97" r="9" fill="#f2c14e" stroke="#1b1712" stroke-width="1.5"/><path d="M116 97h18M125 88v18" stroke="#c4512a" stroke-width="1.5"/><path d="M122 106l-2 12M125 106v14M128 106l2 12" stroke="#e8643a" stroke-width="2"/>' },
      { at: 38, t: '金屏風', back: true, s: '<path d="M120 173v-62l20 4v58zM140 173v-58l20-4v62zM160 173v-62l20 4v58zM180 173v-58l20-4v62zM200 173v-62l20 4v58zM220 173v-58l20-4v62z" fill="#f0c95a" stroke="#1b1712" stroke-width="1.5"/><path d="M124 132q14-14 32-6M204 128q16-10 32 2" fill="none" stroke="#2f7d55" stroke-width="2.5" stroke-linecap="round"/><circle cx="130" cy="121" r="3" fill="#c4512a"/><circle cx="230" cy="120" r="3" fill="#c4512a"/>' },
      { at: 48, t: '大入りの額', s: '<rect x="156" y="62" width="48" height="19" rx="2" fill="#c4512a" stroke="#f2d27a" stroke-width="2"/><text x="180" y="76.5" text-anchor="middle" font-size="13" fill="#fff3d8" style="font-family:var(--f-display)">大入</text>' }
    ];
    function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
    function residents(main) {
      const pool = CAST.filter(id => id !== main && (id !== 'zashiki' || kyo().ep >= 21));
      const h = hash(today() + 'nagaya'); const a = pool.splice(h % pool.length, 1)[0]; const b = pool[(h >>> 8) % pool.length];
      return [a, main, b];
    }
    function scene(main) {
      const h = new Date().getHours(); const k = kyo();
      const t = h < 5 || h >= 19 ? 'yoru' : h < 9 ? 'asa' : h < 16 ? 'hiru' : 'yu';
      const lit = t === 'yoru' || t === 'yu';
      const sky = { yoru: ['#141a3a', '#33306a'], asa: ['#f6c9a8', '#cfe6ee'], hiru: ['#8fcbe4', '#dff1f0'], yu: ['#d9693f', '#f3bd6c'] }[t];
      const pane = on => on ? '#ffdf97' : '#efe6d0';
      const shoji = x => `<rect x="${x}" y="104" width="62" height="69" fill="${pane(lit)}" stroke="#5a3a20" stroke-width="3"/><path d="M${x + 31} 104v69M${x} 127h62M${x} 150h62" stroke="#5a3a20" stroke-width="1.5"/>`;
      const upper = k.ep >= 14; // 第14話から、二階の奥に明かりがつく
      return `<div class="ny-scene" data-time="${t}">
        <svg viewBox="0 0 360 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <defs><linearGradient id="nySky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
          <rect width="360" height="190" fill="url(#nySky)"/>
          ${t === 'yoru' ? '<circle cx="312" cy="26" r="13" fill="#ffeeb8"/><g fill="#fff"><circle cx="30" cy="20" r="1.3"/><circle cx="74" cy="34" r="1"/><circle cx="256" cy="14" r="1.2"/><circle cx="342" cy="48" r="1"/></g>' : `<circle cx="${t === 'asa' ? 46 : t === 'yu' ? 314 : 300}" cy="${t === 'hiru' ? 22 : 38}" r="14" fill="${t === 'yu' ? '#fff0c0' : '#fff7d6'}"/>`}
          <path d="M108 44L124 20H236L252 44z" fill="#3d4657" stroke="${INK}" stroke-width="2"/><rect x="118" y="44" width="124" height="22" fill="#8a5a34" stroke="${INK}" stroke-width="2"/>
          <rect x="130" y="47" width="26" height="15" fill="${lit ? '#ffdf97' : '#efe6d0'}" stroke="#5a3a20" stroke-width="2"/><rect x="204" y="47" width="26" height="15" fill="${upper ? '#ffe9ae' : '#2a2620'}" stroke="#5a3a20" stroke-width="2"/>
          <path d="M-4 84L16 62H344L364 84z" fill="#4a5468" stroke="${INK}" stroke-width="2"/><path d="M20 70H340M12 77H348" stroke="#39425a" stroke-width="1.5"/>
          <rect x="10" y="84" width="340" height="89" fill="#9a6a40" stroke="${INK}" stroke-width="2"/>
          ${shoji(44)}${shoji(149)}${shoji(254)}
          <rect y="173" width="360" height="17" fill="#6b4a2c"/><path d="M0 173h360" stroke="${INK}" stroke-width="2"/>
          ${PROPS.filter(p => k.n >= p.at).sort((x, y) => !!y.back - !!x.back).map(p => typeof p.s === 'function' ? p.s() : p.s).join('')}
        </svg>
        <div class="ny-koto" id="nyKoto" aria-live="polite" hidden></div>
        <div class="ny-cast">${residents(main).map((id, i) => `<button class="ny-y ny-y${i}" data-act="nyPoke" data-id="${id}" aria-label="${esc(D.yokaiById[id].name)}に声をかける">${A.yokai(id, id === main ? 'smug' : 'norm')}</button>`).join('')}</div>
      </div>`;
    }
    let kotoSeq = 0, kotoAt = {};
    ACT.nyPoke = el => {
      const id = el.dataset.id; const list = N.KOTO[id]; if (!list) return;
      kotoAt[id] = kotoAt[id] === undefined ? hash(today() + id) % list.length : (kotoAt[id] + 1) % list.length;
      const b = el.closest('.ny-scene').querySelector('.ny-koto'); const my = ++kotoSeq;
      b.hidden = false; b.innerHTML = `<b>${esc(D.yokaiById[id].name)}</b>${esc(list[kotoAt[id]])}`;
      b.classList.remove('in'); el.classList.remove('hop'); void b.offsetWidth; b.classList.add('in'); el.classList.add('hop');
      Sfx.pop(); buzz(12);
      setTimeout(() => { if (my === kotoSeq) b.hidden = true; }, 6000);
    };
    K.kyoCard = () => {
      const p = program(), k = kyo(); const next = PROPS.find(x => x.at > k.n);
      return `<section class="ny-card${p.done ? ' done' : ''}" aria-labelledby="ny-h">
        ${scene(p.d[0])}
        <div class="ny-body">
          <p class="ny-k">${p.done ? 'きょうの一席・おしまい' : 'きょうの一席'}<span>${p.again ? '再演・' : ''}${label(p)}</span></p>
          <h2 id="ny-h" class="ny-t">${esc(p.d[1])}</h2>
          ${p.done ? `<p class="ny-s">つづきは、またあした。次は ${esc(nextTitle())}</p>
            <div class="btn-row"><button class="btn btn-small btn-ghost" data-act="nyOpen" data-id="${p.id}">もう一度</button><a class="btn btn-small btn-ghost" href="#kyo">これまでの話</a></div>`
          : `<p class="ny-s">${esc(p.d[2])}</p>
            <button class="btn btn-primary btn-block" data-act="nyOpen" data-id="${p.id}">幕をあける<small>約1分</small></button>`}
          ${next ? `<p class="ny-next">あと${next.at - k.n}席で、長屋に「${next.t}」がふえます</p>` : ''}
        </div></section>`;
    };

    // ============ これまでの話 ============
    VIEWS.kyo = () => {
      const k = kyo(), p = program();
      const row = x => { const e = k.ends[x.id]; const y = D.yokaiById[x.d[0]];
        return e ? `<li><button class="ny-row" data-act="nyOpen" data-id="${x.id}"><span class="ny-row-a">${A.yokai(x.d[0], 'norm')}</span><span class="ny-row-b"><small>${label(x)}・${esc(y.name)}</small><b>${esc(x.d[1])}</b></span><span class="ny-ends" aria-label="オチ 2つのうち${(e[0] ? 1 : 0) + (e[1] ? 1 : 0)}つ">${[0, 1].map(i => `<i class="${e[i] ? 'on' : ''}"></i>`).join('')}</span></button></li>` : ''; };
      const eps = N.EP.map((d, i) => parse(String(i + 1))), sps = Object.keys(N.SP).sort().map(s => parse('s' + s));
      const list = eps.map(row).join(''), slist = sps.map(row).join('');
      const ends = Object.values(k.ends).reduce((a, e) => a + (e[0] ? 1 : 0) + (e[1] ? 1 : 0), 0);
      return `<header class="page-head"><p class="eyebrow">きょうの一席</p><h1 class="page-title">頭の中長屋</h1><p class="page-sub">考えは、店子。大家は、あなた。</p></header>
        ${scene(p.d[0])}
        <p>来た日だけ、話がひとつ進みます。休んでも、話は待っています。</p>
        <dl class="tally"><div><dt>観た話</dt><dd>${Math.min(k.ep, TOTAL)}<small>/${TOTAL}</small></dd></div><div><dt>オチ</dt><dd>${ends}<small>/${(TOTAL + sps.length) * 2}</small></dd></div><div><dt>長屋の物</dt><dd>${PROPS.filter(x => k.n >= x.at).length}<small>/${PROPS.length}</small></dd></div></dl>
        ${p.done ? '' : `<button class="btn btn-primary btn-block" data-act="nyOpen" data-id="${p.id}">きょうの一席をあける</button>`}
        <section aria-labelledby="ny-l"><h2 id="ny-l" class="sec-title">これまでの話</h2>${list ? `<p class="muted small">丸は、見つけたオチの数。とどめの一言を変えると、もう一つのオチが聞けます。</p><ul class="ny-list">${list}</ul>` : '<p class="empty">まだ、ありません。きょうの一席が、第1話です。</p>'}</section>
        ${slist ? `<section aria-labelledby="ny-sl"><h2 id="ny-sl" class="sec-title">季節の特別編</h2><ul class="ny-list">${slist}</ul></section>` : ''}
        <a class="link-btn" href="#home">番組へもどる</a>`;
    };

    // ============ 上演 ============
    let RUN = null;
    const root = () => $('#kyo-root');
    function laugh(big) { // 客席の笑い声（声のようにふるえる音を、人数ぶん重ねる）
      const c = Sfx.c(); if (!c) return;
      const t0 = c.currentTime + 0.05; const people = big ? 9 : 4;
      for (let i = 0; i < people; i++) {
        const f = 170 + Math.random() * 260, st = Math.random() * 0.25, n = (big ? 5 : 3) + Math.floor(Math.random() * 3);
        for (let j = 0; j < n; j++) { const t = t0 + st + j * (0.13 + Math.random() * 0.03); const g = (big ? 0.05 : 0.035) * (1 - j / (n + 2)); Sfx.tone(c, t, f * 1.12, f * 0.82, g, 0.1, 'triangle'); Sfx.burst(c, t, 950 + i * 90, 2.5, g * 1.4, 0.08); }
      }
    }
    const HEADS = Array.from({ length: 9 }, (_, i) => { const x = 20 + i * 40, r = 15 + (i * 7) % 5; return `<g class="ny-head" style="--d:${(i * 37) % 9 * 28}ms"><circle cx="${x}" cy="30" r="${r}"/><path d="M${x - r - 7} 64q0-20 ${r + 7}-20t${r + 7} 20z"/>${i % 3 === 1 ? `<circle cx="${x}" cy="${30 - r}" r="5"/>` : ''}</g>`; }).join('');
    function talk(list) { const b = $('#nyTalk'); b.innerHTML = list.map(([w, t], i) => `<p class="ny-say from-${w}${i === list.length - 1 ? ' in' : ''}">${esc(t)}</p>`).join(''); }
    function actors(ym, um) { $('#nyActors').innerHTML = `<span class="hj-yokai">${A.yokai(RUN.x.d[0], ym)}</span><span class="hj-you">${A.you(um)}</span>`; }
    function pickArea(html) { $('#nyPick').innerHTML = html; }
    function speak(t) { const v = D.yokaiById[RUN.x.d[0]].voice || {}; if (/[ぁ-んァ-ヶ一-龠]/.test(t)) Voice.speak(t, { pitch: v.pitch, rate: v.rate }); }
    function react(word, big) {
      const b = $('#nyBurst'), s = root().querySelector('.ny-seats'), ac = $('#nyActors');
      b.textContent = word; b.className = 'hj-burst' + (big ? '' : ' small'); s.classList.remove('laugh', 'big'); ac.classList.remove('hit'); void b.offsetWidth;
      b.classList.add('pop'); ac.classList.add('hit'); s.classList.add('laugh'); if (big) s.classList.add('big');
      Sfx.harisen(); laugh(big); buzz(big ? [30, 30, 50] : 25);
    }
    function open(x, guest) {
      close(true);
      RUN = { x, guest: !!guest, beat: -1, marks: [], t0: 0, timers: [], choice: null };
      root().innerHTML = `<div class="hj ny-run" role="dialog" aria-modal="true" aria-label="頭の中長屋 ${esc(x.d[1])}">
        <div class="hj-top"><p class="hj-title">頭の中長屋</p><ol class="hj-dots" aria-hidden="true"><li></li><li></li><li></li></ol><button class="hj-x" data-act="nyClose">とじる</button></div>
        <div class="hj-stage"><p class="ny-fuda" aria-hidden="true">${esc(x.d[1])}</p><div class="ny-talk" id="nyTalk" aria-live="polite"></div><div class="hj-burst" id="nyBurst" aria-hidden="true"></div><div class="hj-actors" id="nyActors" aria-hidden="true"></div>
          <svg class="ny-seats" viewBox="0 0 360 52" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${HEADS}</svg></div>
        <div class="hj-pick" id="nyPick"></div></div>`;
      document.body.classList.add('no-scroll');
      Sfx.taiko();
      actors('norm', 'norm'); $('#nyActors').classList.add('mada');
      $('#nyTalk').innerHTML = `<div class="ny-title in"><p>${label(x)}</p><h2>${esc(x.d[1])}</h2><p class="ny-makura">${esc(x.d[2])}</p></div>`;
      pickArea('<button class="btn btn-primary btn-block btn-big" data-act="nyNext" id="nyGo">はじまり、はじまり</button>');
      focusGo();
    }
    const focusGo = () => { const g = $('#nyGo'); if (g) g.focus({ preventScroll: true }); };
    function close(keep) {
      if (RUN) { RUN.timers.forEach(clearTimeout); Voice.stop(); }
      RUN = null; const r = root(); if (r) r.innerHTML = '';
      if (!keep && !document.querySelector('#sheet-root .sheet-wrap.open') && !K.overlayOpen()) document.body.classList.remove('no-scroll');
    }
    const later = (fn, ms) => { const r = RUN; r.timers.push(setTimeout(() => { if (RUN === r) fn(); }, reduceMotion() ? Math.min(ms, 60) : ms)); };
    ACT.nyNext = () => {
      if (!RUN || RUN.beat >= 2 || RUN.wait) return;
      const i = ++RUN.beat, d = RUN.x.d, boke = d[3 + i * 2];
      $('#nyActors').classList.remove('mada');
      root().querySelectorAll('.hj-dots li').forEach((el, k) => el.classList.toggle('on', k <= i));
      $('#nyBurst').className = 'hj-burst'; actors(i === 1 ? 'norm' : 'smug', 'norm'); talk([['yokai', boke]]); Sfx.pop(); speak(boke);
      if (i === 2) {
        const e = kyo().ends[RUN.x.id]; const one = e && (e[0] ? 1 : 0) + (e[1] ? 1 : 0) === 1;
        pickArea(`<p class="hj-q" id="nyQ">とどめの一言は？　オチが変わります</p><div class="hj-list" role="group" aria-labelledby="nyQ">${[8, 9].map((n, c) => `<button class="hj-c" data-act="nyPick" data-i="${c}">${esc(d[n][0])}${one && !e[c] ? '<small class="ny-new">まだ聞いていないオチ</small>' : ''}</button>`).join('')}</div>`);
        return;
      }
      RUN.wait = true; RUN.t0 = 0;
      pickArea(`<button class="ny-tk" data-act="nyTk" id="nyGo"><i class="ny-ring" aria-hidden="true"></i><b>ツッコむ</b></button><p class="ny-hint">${reduceMotion() ? 'いつでも、どうぞ' : '輪が重なったら、いい間。外しても、笑いになります'}</p>`);
      focusGo();
      if (!reduceMotion()) later(() => { const r = $('.ny-ring'); if (r) { r.classList.add('go'); RUN.t0 = performance.now(); } }, Math.min(2200, 500 + boke.length * 40));
    };
    ACT.nyTk = () => {
      if (!RUN || !RUN.wait) return;
      const r = root().querySelector('.ny-ring'); const an = r && r.getAnimations ? r.getAnimations()[0] : null;
      const ms = an && an.currentTime != null ? +an.currentTime : performance.now() - RUN.t0;
      const f = RUN.t0 ? ms % PERIOD / PERIOD : -1;
      const good = reduceMotion() || Math.abs(f - SWEET) <= WIDTH;
      const d = RUN.x.d, i = RUN.beat;
      RUN.wait = false; RUN.marks.push(good ? 'ドッ' : 'クスッ');
      talk([['yokai', d[3 + i * 2]], ['you', d[4 + i * 2]]]); actors('shock', 'happy'); Voice.stop();
      react(good ? 'ドッ！' : f < SWEET ? '食いぎみ！' : 'ためたね！', good);
      pickArea(`<p class="ny-judge">${good ? 'いい間です' : f < SWEET ? '早めのツッコミも、味です' : 'ためるツッコミも、味です'}</p><button class="btn btn-primary btn-block" data-act="nyNext" id="nyGo">つづき</button>`);
      focusGo();
    };
    ACT.nyPick = el => {
      if (!RUN || RUN.beat !== 2 || RUN.choice !== null) return;
      const c = RUN.choice = +el.dataset.i, d = RUN.x.d, [say, ochi] = d[8 + c];
      talk([['yokai', d[7]], ['you', say]]); actors('shock', 'happy'); Voice.stop(); pickArea('');
      react('スパーン！', false); RUN.marks.push('ドカン');
      later(() => {
        talk([['you', say], ['yokai', ochi]]); actors(RUN.x.d[0] === 'zashiki' ? 'happy' : 'meek', 'happy'); speak(ochi);
        later(() => { react('お後が、よろしいようで', true); Sfx.applause(); finish(); }, Math.min(2600, 900 + ochi.length * 45));
      }, 1300);
    };
    function finish() {
      const r = RUN, x = r.x; const k = kyo(); let newProp = null, first = false;
      if (!r.guest) {
        const p = program();
        const e = k.ends[x.id] || [0, 0]; r.fresh = !e[r.choice]; e[r.choice] = 1; k.ends[x.id] = e;
        if (!p.done && p.id === x.id) {
          first = true; k.last = today(); k.lastId = x.id; k.n += 1; if (!x.sp) k.ep += 1;
          newProp = PROPS.find(q => q.at === k.n); K.mark('kyo'); K.addXP(D.XP.kyo || 0);
          const S = K.state(); const y = S.yokai[x.d[0]] || (S.yokai[x.d[0]] = { met: 0, friend: 0 }); y.met += 1;
        }
        K.save();
      }
      const y = D.yokaiById[x.d[0]], other = x.d[8 + (1 - r.choice)], heard = !r.guest && k.ends[x.id][1 - r.choice];
      const canAsk = !['zashiki'].includes(x.d[0]);
      pickArea(`<div class="hj-end">
        <p class="ny-marks" aria-label="客席の笑い">${r.marks.map(m => `<span class="${m === 'クスッ' ? '' : 'on'}">${m}</span>`).join('')}</p>
        ${newProp ? `<p class="ny-got"><b>長屋に「${newProp.t}」がふえました</b></p>` : ''}
        ${r.guest ? `<p class="hj-end-s">友だちが送ってくれた一席でした。あなたの頭の中にも、長屋があります。</p>
          <button class="btn btn-primary btn-block" data-act="nyMine" id="nyGo">わたしの長屋で、第1話から</button>`
        : `<p class="hj-end-s">${first ? `きょうの一席は、これぎり。次は ${esc(nextTitle())}` : '何度でも、観られます。'}</p>
          <button class="btn btn-primary btn-block" data-act="nyClose" id="nyGo">${first ? 'また、あした' : 'とじる'}</button>`}
        <button class="btn hj-ghost btn-block" data-act="nyOther"><span>「${esc(other[0])}」と言っていたら？${heard ? '' : '<small class="ny-new">まだ聞いていないオチ</small>'}</span></button>
        <div class="ny-links"><button class="hj-link" data-act="nyShare">この話をシェア</button>${canAsk && !r.guest ? `<button class="hj-link" data-act="nyMe">${esc(y.name)}、きょう自分の頭にもいた</button>` : ''}</div></div>`);
    }
    ACT.nyOther = () => {
      if (!RUN || RUN.choice === null) return;
      const d = RUN.x.d, c = 1 - RUN.choice; RUN.choice = c;
      talk([['you', d[8 + c][0]], ['yokai', d[8 + c][1]]]); actors(d[0] === 'zashiki' ? 'happy' : 'meek', 'happy'); react('もう一席！', true); speak(d[8 + c][1]);
      finish(); root().querySelector('.hj').scrollTop = 0;
    };
    ACT.nyOpen = el => { const x = parse(el.dataset.id); if (x) open(x); };
    ACT.nyClose = () => { close(); if (K.current() === 'home' || K.current() === 'kyo') K.rerender(); };
    ACT.nyMe = () => { ACT.nyClose(); setTimeout(() => ACT.quickStart(), 120); };
    ACT.nyMine = () => { K.state().profile.seenIntro = true; K.save(); close(); K.go('home'); const p = program(); setTimeout(() => { if (!p.done) open(p); else K.rerender(); }, 120); };
    ACT.nyShare = () => {
      if (!RUN) return; const x = RUN.x, d = x.d, y = D.yokaiById[d[0]], marks = RUN.marks.join('・');
      const boke = d[3] === '……' ? d[5] : d[3], tk = d[3] === '……' ? d[6] : d[4];
      K.share.open({
        title: 'この話をシェア', kind: 'kyo', linkNote: 'リンクを開いた人は、この話を舞台で観られます。オチは、カードに書かれません。',
        build: () => ({
          card: { theme: 'stage', tag: '#頭の中長屋', blocks: [
            { k: 'eyebrow', t: `頭の中長屋　${label(x)}`, size: 34 }, { k: 'title', t: d[1], size: 76, f: 'd' }, { k: 'img', svg: A.yokai(d[0], 'smug'), px: 340 },
            { k: 'bubble', label: y.name, t: `『${boke}』`, size: 38 }, { k: 'text', t: `「${tk}」`, size: 38 }, { k: 'text', t: 'オチは、舞台で。', size: 30, color: K.share.THEME.stage.muted }] },
          text: `頭の中長屋 ${label(x)}「${d[1]}」\n客席：${marks}\n${y.name}『${boke}』\n#ココロ寄席 #頭の中長屋`,
          url: K.share.link('kyo', { e: x.id })
        })
      });
    };
    K.onRoute((h, q) => {
      if (h !== 'kyo' || !q.get('e')) return;
      const x = parse(q.get('e')); K.clearQuery();
      setTimeout(() => { if (!x) { toast('このリンクは、ひらけませんでした'); return; } open(x, !seen(x.id)); }, 80);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && RUN && !document.querySelector('#sheet-root .sheet-wrap')) ACT.nyClose(); });
    window.addEventListener('hashchange', () => { if (RUN) close(); });
  });
})();
