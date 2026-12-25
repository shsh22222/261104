/* ココロ寄席 ― シェアの道具（第十四回：docs/EXPERT_DEBATE_14.md）
 * 笑いは、人から人へうつる。ただし、
 *   ・押すまで、何も送らない。送る中身は、送る前に、そのまま見せる。
 *   ・画像は端末の中で描く。リンクの中身は URL の # より後ろに入れる（サーバーに送られない）。
 *   ・友だちに送るリンクは s/ の中継ページ（tools/build-share-pages.mjs で作る）。見出しの絵を出してから、本体へ移る。
 *     診断だけは、絵をえらぶために妖怪の名前がアドレスの表に出る（シートにもそう書く）。
 *   ・リンクに芸名は入れない。つらい言葉は、シェアの代わりに休憩所へ。
 * ほかの演目からは K.share.open / K.share.link / K.share.enc / K.share.dec を使う。
 */
(function () {
  'use strict';
  (window.KY_EXT = window.KY_EXT || []).push(function (K) {
    const { D, A, $, esc, today, openSheet, closeSheet, toast, VIEWS, ACT, BIND, Sfx, isRisky, openSos } = K;
    // 公開先（GitHub Pages）。ホーム画面に置いた版では、いま開いている場所を使う
    const PUBLIC_URL = 'https://shsh22222.github.io/261104/';
    function baseUrl() {
      if (window.KY_PWA && /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname)) return location.origin + location.pathname;
      return PUBLIC_URL;
    }
    // ---- リンクの中身（UTF-8 → base64url） ----
    function enc(obj) {
      const bytes = new TextEncoder().encode(JSON.stringify(obj));
      let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); });
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    function dec(str) {
      try {
        let b = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
        while (b.length % 4) b += '=';
        const bin = atob(b);
        return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
      } catch (e) { return null; }
    }
    // 見出しの絵が出る中継ページ。openExternalBrowser は LINE の公式の指定（LINE の中ではなく、ふだんのブラウザで開く）
    function link(view, params) {
      const p = params || {};
      const page = view === 'shindan' ? (p.r || 'shindan') : view === 'moso' && p.m ? 'moso' : view === 'play' && p.n ? 'manzai' : view === 'kyo' && p.e ? 'kyo' : '';
      if (page) return baseUrl().replace(/[^/]*$/, '') + 's/' + page + '.html?openExternalBrowser=1' + (p.m ? '#m=' + p.m : p.n ? '#n=' + p.n : p.e ? '#e=' + p.e : '');
      const q = params ? new URLSearchParams(params).toString() : '';
      return baseUrl() + '#' + view + (q ? '?' + q : '');
    }
    const clip = (t, n) => String(t == null ? '' : t).slice(0, n);
    const md = () => { const d = new Date(); return (d.getMonth() + 1) + '/' + d.getDate(); };

    // ============ カードを描く（1080×1350、端末の中だけで） ============
    const FD = '"Potta One", "Hiragino Maru Gothic ProN", "Hiragino Sans", "Noto Sans JP", sans-serif';
    const FB = '"Zen Maru Gothic", "Hiragino Maru Gothic ProN", "Hiragino Sans", "Noto Sans JP", sans-serif';
    const THEME = {
      stage: { bg1: '#2c1b0f', bg2: '#0e0a06', fg: '#f3ead6', muted: '#c2b394', glow: '#e8b54e', bub: 'rgba(255,255,255,.08)', bubLine: 'rgba(255,255,255,.28)' },
      moso: { bg1: '#3d1d44', bg2: '#130915', fg: '#f7eefa', muted: '#cdb9d3', glow: '#ffd27a', bub: 'rgba(255,155,189,.14)', bubLine: '#ff9bbd' },
      shindan: { bg1: '#28326a', bg2: '#0c1025', fg: '#eef1fb', muted: '#b4bcdb', glow: '#e6c36a', bub: 'rgba(255,255,255,.08)', bubLine: 'rgba(255,255,255,.3)' }
    };
    const NO_START = '、。，．・：；？！ー）」』】〉》…ぁぃぅぇぉっゃゅょァィゥェォッャュョ';
    function wrap(g, text, maxW) {
      const out = [];
      String(text).split('\n').forEach(para => {
        let line = '';
        Array.from(para).forEach(ch => {
          const t = line + ch;
          if (line && g.measureText(t).width > maxW && !NO_START.includes(ch)) { out.push(line); line = ch; } else line = t;
        });
        out.push(line);
      });
      return out;
    }
    function rr(g, x, y, w, h, r) {
      g.beginPath();
      g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
      g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
      g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
    }
    function svgImg(svg, size) {
      return new Promise(res => {
        const s = String(svg).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" `);
        const img = new Image();
        img.onload = () => res(img); img.onerror = () => res(null);
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
      });
    }
    // ブロックを上から順に置く。draw=false なら高さだけ測る
    function flow(g, T, blocks, x0, W, y0, s, draw) {
      let y = y0;
      blocks.forEach(b => {
        const sz = (b.size || 40) * s;
        const lh = sz * 1.5;
        if (b.k === 'gap') { y += (b.h || 20) * s; return; }
        if (b.k === 'img') {
          const size = (b.px || 340) * s;
          if (draw && b.img) g.drawImage(b.img, x0 + (W - size) / 2, y, size, size);
          y += size + 12 * s; return;
        }
        if (b.k === 'arrow') {
          if (draw) { g.fillStyle = T.muted; g.font = `${28 * s}px ${FB}`; g.textAlign = 'center'; g.fillText('▼', x0 + W / 2, y + 26 * s); }
          y += 36 * s; return;
        }
        const font = (b.f === 'd' ? FD : FB);
        g.font = `${b.bold ? '700 ' : ''}${sz}px ${font}`;
        if (b.k === 'bubble' || b.k === 'paper' || b.k === 'telop') {
          const pad = (b.k === 'telop' ? 26 : 30) * s;
          const innerW = W - pad * 2 - (b.inset || 0) * s * 2;
          const lines = wrap(g, b.t, innerW);
          const labH = b.label ? 30 * s * 1.4 : 0;
          const h = pad * 2 + labH + lines.length * lh;
          const bx = x0 + (b.inset || 0) * s; const bw = W - (b.inset || 0) * s * 2;
          if (draw) {
            g.save();
            if (b.k === 'paper') { g.fillStyle = '#f6f0e1'; rr(g, bx, y, bw, h, 22 * s); g.fill(); if (b.glow) { g.strokeStyle = T.glow; g.lineWidth = 6 * s; g.stroke(); } }
            else if (b.k === 'telop') { g.fillStyle = 'rgba(8,4,10,.85)'; g.fillRect(bx, y, bw, h); g.fillStyle = T.glow; g.fillRect(bx, y, bw, 4 * s); g.fillRect(bx, y + h - 4 * s, bw, 4 * s); }
            else { g.fillStyle = b.bg || T.bub; rr(g, bx, y, bw, h, 30 * s); g.fill(); g.strokeStyle = b.line || T.bubLine; g.lineWidth = 3 * s; g.stroke(); }
            let ty = y + pad;
            if (b.label) { g.font = `700 ${26 * s}px ${FB}`; g.fillStyle = b.k === 'paper' ? '#6b604c' : T.muted; g.textAlign = 'center'; g.fillText(b.label, bx + bw / 2, ty + 26 * s); ty += labH; g.font = `${b.bold ? '700 ' : ''}${sz}px ${font}`; }
            g.fillStyle = b.k === 'paper' ? '#1d1a14' : (b.color || (b.k === 'telop' ? '#fff' : T.fg));
            g.textAlign = 'center';
            lines.forEach((l, i) => g.fillText(l, bx + bw / 2, ty + i * lh + sz * 1.05));
            g.restore();
          }
          y += h + 14 * s; return;
        }
        // 文字だけ（eyebrow / title / text）
        const lines = wrap(g, b.t, W);
        if (draw) {
          g.fillStyle = b.color || (b.k === 'title' ? T.glow : b.k === 'eyebrow' ? T.muted : T.fg);
          g.textAlign = 'center';
          lines.forEach((l, i) => g.fillText(l, x0 + W / 2, y + i * lh + sz * 1.05));
        }
        y += lines.length * lh + (b.k === 'eyebrow' ? 4 : 10) * s;
      });
      return y - y0;
    }
    async function drawCard(spec) {
      const W = 1080, H = 1350;
      const T = THEME[spec.theme] || THEME.stage;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      try { if (document.fonts && document.fonts.ready) await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch (e) { /* noop */ }
      for (const b of spec.blocks) if (b.k === 'img' && b.svg) b.img = await svgImg(b.svg, (b.px || 340) * 2);
      // 背景：夜の高座と、スポットライト
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, T.bg1); bg.addColorStop(1, T.bg2);
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      const sp = g.createRadialGradient(W / 2, 260, 40, W / 2, 260, 720); sp.addColorStop(0, 'rgba(255,230,170,.16)'); sp.addColorStop(1, 'rgba(255,230,170,0)');
      g.fillStyle = sp; g.fillRect(0, 0, W, H);
      // 定式幕の帯
      ['#17140f', '#b4471c', '#1b6a4f'].forEach((col, i) => { g.fillStyle = col; for (let x = i * 90; x < W; x += 270) g.fillRect(x, 0, 90, 56); });
      // 中身（はみ出すときは縮める）
      const x0 = 84, CW = W - 168, top = 104, bottom = H - 190;
      let s = 1; let h = flow(g, T, spec.blocks, x0, CW, 0, s, false);
      const room = bottom - top;
      if (h > room) { s = Math.max(0.5, room / h); h = flow(g, T, spec.blocks, x0, CW, 0, s, false); }
      else if (h < room * 0.8) { s = Math.min(1.35, room * 0.9 / h); h = flow(g, T, spec.blocks, x0, CW, 0, s, false); if (h > room) { s *= room / h; h = flow(g, T, spec.blocks, x0, CW, 0, s, false); } }
      flow(g, T, spec.blocks, x0, CW, top + Math.max(0, (room - h) / 2), s, true);
      // 足もと：看板
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(84, H - 160, W - 168, 2);
      g.textAlign = 'left'; g.fillStyle = T.glow; g.font = `52px ${FD}`; g.fillText('ココロ寄席', 84, H - 88);
      g.fillStyle = T.muted; g.font = `28px ${FB}`; g.fillText('頭の中のボケに、ツッコミを。', 84, H - 44);
      g.textAlign = 'right'; g.fillStyle = T.muted; g.font = `30px ${FB}`; g.fillText(spec.tag || '#ココロ寄席', W - 84, H - 88);
      return c;
    }

    // ============ シェアのシート ============
    let SH = null;
    function count(kind) { const S = K.state(); if (!S.shares) S.shares = {}; S.shares[kind] = (S.shares[kind] || 0) + 1; K.save(); }
    async function open(o) {
      const probe = o.build(o.toggle ? !!o.toggle.on : false);
      if (isRisky([o.risky || '', probe.text].join(' '))) { openSos(); return; }
      SH = { o, on: o.toggle ? !!o.toggle.on : false, canvas: null, cur: null, seq: 0 };
      openSheet(`<div class="form sh-sheet">
        <p class="eyebrow">シェア</p>
        <h2 class="sheet-title">${esc(o.title)}</h2>
        ${o.card === false ? '' : '<div class="sh-preview" id="shPrev"><p class="sh-wait">カードを描いています……</p></div>'}
        ${o.toggle ? `<label class="toggle"><input type="checkbox" id="shToggle" data-bind="shToggle"${SH.on ? ' checked' : ''}><span class="toggle-ui" aria-hidden="true"></span><span>${esc(o.toggle.label)}</span></label>` : ''}
        <div class="sh-text"><p class="sh-text-k">いっしょに送る文</p><p class="sh-text-v" id="shText"></p><p class="sh-url" id="shUrl" hidden></p></div>
        ${o.linkNote ? `<p class="note-card sh-note">${esc(o.linkNote)}</p>` : ''}
        <div class="btn-col">
          ${o.card === false ? '' : '<button class="btn btn-primary btn-block" data-act="shImg" id="shImgBtn" disabled>画像でシェア</button>'}
          <button class="btn ${o.card === false ? 'btn-primary' : 'btn-ghost'} btn-block" data-act="shLink">${probe.url ? 'リンクでシェア' : '文でシェア'}</button>
          <button class="link-btn" data-act="shCopy">文${probe.url ? 'とリンク' : ''}をコピー</button>
        </div>
        <p class="sh-privacy">ボタンを押すまで、どこにも送られません。送られるのは、この画面に見えているものだけです。</p>
      </div>`, { label: 'シェア', onClose: () => { SH = null; } });
      await refresh();
    }
    async function refresh() {
      if (!SH) return;
      const my = ++SH.seq;
      SH.cur = SH.o.build(SH.on);
      const t = $('#shText'); if (t) t.textContent = SH.cur.text;
      const u = $('#shUrl'); if (u) { u.hidden = !SH.cur.url; u.textContent = SH.cur.url ? shortUrl(SH.cur.url) : ''; }
      if (SH.o.card === false || !SH.cur.card) return;
      const btn = $('#shImgBtn'); if (btn) btn.disabled = true;
      const c = await drawCard(SH.cur.card);
      if (!SH || my !== SH.seq) return;
      SH.canvas = c;
      const prev = $('#shPrev');
      if (prev) prev.innerHTML = `<img src="${c.toDataURL('image/png')}" alt="シェアするカード" class="sh-img"><p class="sh-hint">${canShareFiles() ? '' : '画像を長押しすると、保存やシェアができます'}</p>`;
      if (btn) btn.disabled = false;
    }
    function shortUrl(u) { const page = (u.match(/^[^?#]+\/s\/\w+\.html/) || [])[0]; return page ? page + '……（リンク）' : u.length > 64 ? u.slice(0, 48) + '……（リンク）' : u; }
    function canShareFiles() {
      try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] })); } catch (e) { return false; }
    }
    const fullText = () => SH.cur.text + (SH.cur.url ? '\n' + SH.cur.url : '');
    BIND.shToggle = el => { if (SH) { SH.on = el.checked; refresh(); } };
    ACT.shImg = async () => {
      if (!SH || !SH.canvas) return;
      const kind = SH.o.kind;
      const blob = await new Promise(r => SH.canvas.toBlob(r, 'image/png'));
      if (!blob) return;
      const file = new File([blob], 'kokoro-yose.png', { type: 'image/png' });
      try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: fullText() }); count(kind); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      if (window.KY_PWA) {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'kokoro-yose.png';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        toast('画像を保存しました'); count(kind); return;
      }
      toast('画像を長押しすると、保存やシェアができます');
      const im = $('#shPrev img'); if (im) im.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    ACT.shLink = async () => {
      if (!SH) return;
      const kind = SH.o.kind;
      try {
        if (navigator.share) { await navigator.share(SH.cur.url ? { title: 'ココロ寄席', text: SH.cur.text, url: SH.cur.url } : { title: 'ココロ寄席', text: SH.cur.text }); count(kind); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      K.copyText(fullText()); count(kind);
    };
    ACT.shCopy = () => { if (SH) { K.copyText(fullText()); count(SH.o.kind); } };

    // ============ 漫才便：自分の漫才を、上演のリンクで ============
    K.shareScript = id => {
      const S = K.state();
      const sc = S.scripts.find(x => x.id === id); if (!sc) return;
      const y = D.yokaiById[sc.yokai[0]];
      const payload = { t: clip(sc.thought, 300), y: sc.yokai.slice(0, 2), k: (sc.tk || []).slice(0, 3).map(t => [t.id, clip(t.a, 300)]), o: clip(sc.newThought, 300), f: sc.fx || '' };
      const url = link('play', { n: enc(payload) });
      open({
        title: 'このネタをシェア', kind: 'manzai',
        risky: [sc.thought, sc.newThought].concat((sc.tk || []).map(t => t.a)).join(' '),
        toggle: { label: 'ボケ（もとの考え）も画像に入れる', on: false },
        linkNote: 'リンクを開いた人は、ボケもふくめた漫才を、舞台で観られます。芸名は入りません。',
        build: on => ({
          card: { theme: 'stage', tag: '#ココロ寄席', blocks: [
            { k: 'eyebrow', t: '今日のオチ', size: 34 },
            { k: 'img', svg: A.yokai(y.id, 'happy'), px: 300 },
            { k: 'text', t: `${y.name}のボケに、ツッコみました`, size: 34, color: THEME.stage.muted },
            on ? { k: 'bubble', label: 'ボケ', t: `「${sc.thought}」`, size: 36 } : { k: 'gap', h: 8 },
            { k: 'paper', label: 'オチ（言い直したセリフ）', t: `「${sc.newThought}」`, size: 50, f: 'd', glow: true }
          ] },
          text: `${y.name}のボケに、ツッコみました。\n今日のオチ「${sc.newThought}」\n#ココロ寄席`,
          url
        })
      });
    };
    ACT.shareScript = el => K.shareScript(el.dataset.id);

    // 届いた漫才を、舞台で上演する
    function validScript(d) {
      if (!d || typeof d.t !== 'string' || typeof d.o !== 'string' || !Array.isArray(d.y) || !Array.isArray(d.k)) return null;
      const ys = d.y.filter(id => D.yokaiById[id] && !D.yokaiById[id].kind).slice(0, 2);
      const tk = d.k.filter(x => Array.isArray(x) && D.tsukkomiById[x[0]] && typeof x[1] === 'string').slice(0, 3).map(x => ({ id: x[0], a: clip(x[1], 300) }));
      if (!ys.length || !tk.length || !d.t.trim() || !d.o.trim()) return null;
      const all = [d.t, d.o].concat(tk.map(t => t.a)).join(' ');
      if (isRisky(all)) return null;
      return { id: 'shared', shared: true, performer: 'ツッコミ担当', emotion: 'fuan', situation: '', thought: clip(d.t, 300), yokai: ys, tk, newThought: clip(d.o, 300), fx: typeof d.f === 'string' ? d.f : '' };
    }
    function arrive(kind) {
      openSheet(`<div class="form arrive">
        <p class="eyebrow">${kind === 'manzai' ? '届いたネタ' : 'ようこそ'}</p>
        <h2 class="sheet-title">頭の中のボケに、ツッコミを。</h2>
        <div class="arrive-art" aria-hidden="true">${A.yokai('satori', 'smug')}${A.you('happy')}</div>
        <p>ココロ寄席は、頭に浮かぶネガティブなセリフを妖怪のボケにして、あなたがツッコむアプリです。登録も広告もなく、記録はこの端末の中だけに残ります。</p>
        <div class="btn-col">
          ${ACT.hjStart && K.isNewcomer() ? '<button class="btn btn-primary btn-block" data-act="arriveGo" data-to="hajime">はじめの一席（三回タップ・30秒）</button>' : ''}
          <button class="btn ${ACT.hjStart && K.isNewcomer() ? 'btn-ghost' : 'btn-primary'} btn-block" data-act="arriveGo" data-to="manzai">自分のボケに、ツッコんでみる</button>
          ${VIEWS.shindan ? '<button class="btn btn-ghost btn-block" data-act="arriveGo" data-to="shindan">まず、妖怪診断（40秒）</button>' : ''}
          <button class="link-btn" data-act="arriveGo" data-to="home">番組を見る</button>
        </div>
        <p class="disclaimer">認知行動療法（CBT）の考え方を使ったセルフケアの道具です。医療の代わりではありません。</p>
      </div>`, { label: 'ようこそ' });
    }
    K.arrive = arrive;
    ACT.arriveGo = el => {
      const S = K.state(); S.profile.seenIntro = true; K.save();
      closeSheet();
      const to = el.dataset.to;
      if (to === 'hajime') { K.rerender(); ACT.hjStart(); } else if (to === 'manzai') ACT.startManzai(); else if (to === 'shindan') K.go('shindan'); else K.rerender();
    };
    K.onRoute((h, q) => {
      if (h === 'play' && q.get('n')) {
        const sc = validScript(dec(q.get('n')));
        K.clearQuery();
        setTimeout(() => {
          if (!sc) { toast('このリンクは、ひらけませんでした'); return; }
          // 最後まで観たら、ようこそ。途中でやめたら、はじめての人にだけ
          K.startPerformance(sc, {
            onEnd: () => setTimeout(() => arrive('manzai'), 200),
            onClose: () => { if (!K.state().profile.seenIntro) setTimeout(() => arrive('manzai'), 200); },
            endLabel: 'つづき'
          });
        }, 80);
      }
    });

    // ============ ホーム画面に置く・友だちに教える ============
    let deferred = null;
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; if (K.current() === 'home' || K.current() === 'gakuya') K.rerender(); });
    window.addEventListener('appinstalled', () => { deferred = null; });
    const standalone = () => { try { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
    const UA = navigator.userAgent;
    const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
    const INAPP = /\bLine\//i.test(UA) ? 'LINE' : /Instagram/.test(UA) ? 'Instagram' : /FBAN|FBAV/.test(UA) ? 'Facebook' : /Twitter/.test(UA) ? 'X' : '';
    // LINE などの中のブラウザでは、記録がそのアプリの中に閉じこもる
    K.inAppNotice = () => {
      if (!INAPP || !window.KY_PWA) return '';
      const u = location.origin + location.pathname + '?openExternalBrowser=1#' + K.current();
      return `<p class="notice inapp">${INAPP} の中で開いています。記録を長く残すなら、ふだんのブラウザがおすすめです。${INAPP === 'LINE' ? `<a href="${esc(u)}">ブラウザで開く</a>` : '画面のすみのメニューから「ブラウザで開く」を選べます。'}</p>`;
    };
    K.installCard = () => {
      const S = K.state();
      if ((!deferred && !(IOS && window.KY_PWA && !INAPP)) || S.profile.installHide || standalone()) return '';
      const used = S.scripts.length + ((S.shinan || {}).sessions || []).length + ((S.moso || {}).kaze || []).length + ((S.nagame || {}).sessions || []).length;
      if (used < 2) return '';
      if (!deferred) return `<section class="install-card" aria-label="ホーム画面に置く"><p class="install-k">記録を長く残すために</p><p class="install-t">iPhone や iPad のブラウザでは、しばらく開かないと、記録が消えることがあります。ホーム画面に置いておくと安心です。</p>
        <ol class="install-steps"><li>下のボタンで、いまの記録をコピー</li><li>共有ボタン（□に↑）から「ホーム画面に追加」</li><li>置いたアイコンから開いて、楽屋の「記録を読み込む」に貼る</li></ol>
        <div class="btn-row"><button class="btn btn-small btn-primary" data-act="exportData">記録をコピーする</button><button class="btn btn-small btn-ghost" data-act="installHide">今はいい</button></div></section>`;
      return `<section class="install-card" aria-label="ホーム画面に置く"><p class="install-k">ホーム画面に置く</p><p class="install-t">アイコンをタップするだけで、寄席が開きます。電波がなくても使えます。</p>
        <div class="btn-row"><button class="btn btn-small btn-primary" data-act="installGo">置く</button><button class="btn btn-small btn-ghost" data-act="installHide">今はいい</button></div></section>`;
    };
    ACT.installGo = async () => { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (e) { /* noop */ } deferred = null; K.rerender(); };
    ACT.installHide = () => { K.state().profile.installHide = true; K.save(); K.rerender(); };
    function installHelp() {
      if (!window.KY_PWA || standalone()) return '';
      if (deferred) return '<p class="invite-k">ホーム画面に置く</p><button class="btn btn-ghost btn-small" data-act="installGo">ホーム画面に置く</button>';
      return `<p class="invite-k">ホーム画面に置く</p><p class="muted small">${IOS ? '共有ボタン（□に↑）から「ホーム画面に追加」を選ぶと、アプリのように開けます。記録は別になるので、いまの記録は「書き出す」と「読み込む」で引っ越してください。' : 'ブラウザのメニューから「ホーム画面に追加」（または「アプリをインストール」）を選ぶと、アプリのように開けます。'}</p>`;
    }
    K.gakuyaShare = () => `<section class="panel invite" aria-labelledby="g-invite-h">
      <h2 id="g-invite-h" class="panel-title">友だちに教える</h2>
      <p class="muted small">登録も広告もありません。記録は、それぞれの端末の中だけ。</p>
      <div class="btn-row"><button class="btn btn-ghost" data-act="inviteApp">アプリを教える</button>${VIEWS.shindan ? '<button class="btn btn-ghost" data-act="inviteShindan">妖怪診断をすすめる</button>' : ''}</div>
      ${installHelp()}
    </section>`;
    ACT.inviteApp = () => open({
      title: 'アプリを教える', kind: 'app',
      build: () => ({
        card: { theme: 'stage', blocks: [
          { k: 'eyebrow', t: 'スマホの中の、ちいさな寄席', size: 34 },
          { k: 'title', t: '頭の中のボケに、\nツッコミを。', size: 76, f: 'd' },
          { k: 'img', svg: A.yokai('satori', 'smug'), px: 300 },
          { k: 'text', t: 'ネガティブなセリフは、妖怪のボケ。\nあなたは、ツッコミ担当。', size: 38 },
          { k: 'text', t: '妖怪漫才・妄想見物・指南所・大喜利', size: 30, color: THEME.stage.muted }
        ] },
        text: '頭の中のネガティブなセリフを、妖怪のボケにしてツッコむアプリ「ココロ寄席」。登録なし・広告なし・記録は端末の中だけ。\n#ココロ寄席',
        url: baseUrl()
      })
    });
    ACT.inviteShindan = () => open({
      title: '妖怪診断をすすめる', kind: 'invite', card: false,
      build: () => ({ text: 'あなたの頭に住む妖怪は？ 12問・40秒の妖怪診断。\n#ココロ寄席 #妖怪診断', url: link('shindan') })
    });

    K.share = { enc, dec, link, open, baseUrl, md, drawCard, THEME };
  });
})();
