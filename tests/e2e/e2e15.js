/* 第十五回：はじめの一席・番組の折りたたみ・戻る・つまみ・休憩所・シェアの中継ページ */
const { chromium, devices } = require('playwright');
const { readdirSync, readFileSync } = require('fs');
const { join } = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8765/index.html';
const OUT = join(__dirname, 'out'); require('fs').mkdirSync(OUT, { recursive: true });
const errors = [];
const W = 300;
const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('kokoro-yose.v1')));
const hash = p => p.evaluate(() => location.hash);
const sheets = p => p.evaluate(() => document.querySelectorAll('.sheet-wrap:not(.closing)').length);
const is = (label, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) errors.push(`${label}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
const noWide = async (p, label) => { const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); if (w[0] > w[1]) errors.push(`${label} 横にはみ出し ${w}`); };

(async () => {
  const b = await chromium.launch();
  const mk = async (opt) => { const c = await b.newContext({ ...devices['Pixel 7'], ...opt }); const p = await c.newPage(); p.on('pageerror', e => errors.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errors.push('console ' + m.text()); }); return p; };

  // ---- はじめの一席：三回タップで一席 ----
  const p = await mk({ colorScheme: 'light' });
  await p.goto(BASE); await p.waitForTimeout(700);
  await p.screenshot({ path: join(OUT, 'r15-intro.png') });
  await p.click('[data-act="introHajime"]'); await p.waitForTimeout(500);
  is('はじめの一席のセリフ', await p.$$eval('.hj-c', e => e.length), 4);
  await noWide(p, 'はじめ1');
  await p.screenshot({ path: join(OUT, 'r15-hj1.png') });
  await p.click('.hj-c'); await p.waitForTimeout(W);
  await p.screenshot({ path: join(OUT, 'r15-hj2.png') });
  await p.click('.hj-c'); await p.waitForTimeout(1700);
  await p.screenshot({ path: join(OUT, 'r15-hj3.png') });
  await p.click('.hj-c'); await p.waitForTimeout(500);
  await p.screenshot({ path: join(OUT, 'r15-hj4.png') });
  if (!(await p.$('.hj-end'))) errors.push('幕がない');
  const nameInk = await p.evaluate(() => { const c = getComputedStyle(document.querySelector('#hjName')); const l = s => s.match(/[\d.]+/g).slice(0, 3).map(Number).reduce((a, b) => a + b, 0); return Math.abs(l(c.color) - l(c.backgroundColor)); });
  if (nameInk < 300) errors.push('芸名の字が読めない ' + nameInk);
  await p.fill('#hjName', 'ためし亭');
  await p.click('[data-act="hjGo"][data-to="home"]'); await p.waitForTimeout(W);
  let S = await st(p);
  is('芸名', S.profile.name, 'ためし亭'); is('seenIntro', S.profile.seenIntro, true); is('図鑑', S.yokai.satori.met, 1);
  if (await p.$('.hj')) errors.push('はじめの一席が閉じていない');

  // ---- 番組：先頭の案内と、折りたたみ。演目は減らしていない ----
  const top = await p.evaluate(() => { const r = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect().top + scrollY : null; }; return { card: r('.hj-card'), seat: r('.seat-pick'), fold: !!document.querySelector('.daily-fold:not([open])'), sandai: document.querySelectorAll('.daily-fold .sandai-item').length, bangumi: document.querySelectorAll('.bangumi [data-act], .bangumi a').length, scroll: document.body.classList.contains('no-scroll') }; });
  if (top.card === null || !(top.card < top.seat)) errors.push('案内が先頭にない ' + JSON.stringify(top));
  is('折りたたみ', top.fold, true); is('三題噺は中にある', top.sandai, 3); is('スクロール固定が残らない', top.scroll, false);
  if (top.bangumi < 8) errors.push('番組表の演目 ' + top.bangumi);
  await p.screenshot({ path: join(OUT, 'r15-home-new.png'), fullPage: true });
  await noWide(p, '番組');

  // ---- 戻る：シートを一枚閉じるだけで、画面は変わらない ----
  await p.evaluate(() => { location.hash = 'nagame'; }); await p.waitForTimeout(W);
  await p.evaluate(() => { location.hash = 'home'; }); await p.waitForTimeout(W);
  await p.click('.sos-btn'); await p.waitForTimeout(400);
  is('シートが開く', await sheets(p), 1);
  await p.goBack(); await p.waitForTimeout(500);
  is('戻る→閉じる', await sheets(p), 0); is('戻る→画面そのまま', await hash(p), '#home');
  await p.goBack(); await p.waitForTimeout(400);
  is('もう一度戻る→前の画面', await hash(p), '#nagame');
  // ボタンで閉じたあとは、戻る一回で前の画面へ（見張りが残らない）
  await p.evaluate(() => { location.hash = 'home'; }); await p.waitForTimeout(W);
  await p.click('.sos-btn'); await p.waitForTimeout(400);
  await p.click('.sheet-close'); await p.waitForTimeout(1000);
  is('とじる', [await sheets(p), await hash(p)], [0, '#home']);
  await p.goBack(); await p.waitForTimeout(400);
  is('閉じたあとの戻る', await hash(p), '#nagame');
  // 閉じた直後に再読み込みしても、読み込みは止まらず、戻る一回で前の画面へ
  await p.evaluate(() => { location.hash = 'home'; }); await p.waitForTimeout(W);
  await p.click('.sos-btn'); await p.waitForTimeout(400);
  await p.click('.sheet-close'); await p.waitForTimeout(300);
  await p.reload(); await p.waitForTimeout(1200);
  await p.goBack(); await p.waitForTimeout(400);
  is('再読み込みのあとの戻る', await hash(p), '#nagame');
  // 全画面も同じ
  await p.evaluate(() => { location.hash = 'home'; }); await p.waitForTimeout(W);
  await p.click('.hj-card [data-act="hjStart"]'); await p.waitForTimeout(400);
  await p.goBack(); await p.waitForTimeout(500);
  is('全画面を戻るで閉じる', [!!(await p.$('.hj')), await hash(p)], [false, '#home']);
  // シートの中のリンクで画面を移っても、迷子にならない
  await p.click('.sos-btn'); await p.waitForTimeout(400);
  await p.evaluate(() => { location.hash = 'zukan'; }); await p.waitForTimeout(1000);
  is('移動', await hash(p), '#zukan');
  await p.goBack(); await p.waitForTimeout(1000);
  is('移動のあとの戻る', await hash(p), '#home');

  // ---- つまみを引いて閉じる ----
  await p.click('.sos-btn'); await p.waitForTimeout(450);
  const g = await p.locator('.sheet-top').boundingBox();
  const drag = async d => { await p.mouse.move(g.x + g.width / 2, g.y + 14); await p.mouse.down(); for (let i = 1; i <= 6; i++) { await p.mouse.move(g.x + g.width / 2, g.y + 14 + d * i / 6); await p.waitForTimeout(40); } await p.mouse.up(); await p.waitForTimeout(400); };
  await drag(30); is('少し引いただけなら戻る', await sheets(p), 1);
  await drag(220); is('引いて閉じる', await sheets(p), 0);
  await p.waitForTimeout(700);

  // ---- 休憩所：電話がいちばん上 ----
  await p.click('.sos-btn'); await p.waitForTimeout(450);
  const sos = await p.evaluate(() => { const now = document.querySelector('.sos-now'), bl = document.querySelector('.sos-block'); return { tels: [...document.querySelectorAll('.sos-now a[href^="tel:"]')].map(a => a.getAttribute('href')), first: now.getBoundingClientRect().top < bl.getBoundingClientRect().top, seen: document.querySelector('.sos-now-btns').getBoundingClientRect().bottom < innerHeight, chat: document.querySelector('.sos-chat').href }; });
  is('すぐ押せる番号', sos.tels.sort(), ['tel:0120061338', 'tel:0120279338']);
  if (!sos.first || !sos.seen) errors.push('電話が最初に見えない ' + JSON.stringify(sos));
  if (!sos.chat.startsWith('https://www.mhlw.go.jp/')) errors.push('chat ' + sos.chat);
  await p.screenshot({ path: join(OUT, 'r15-sos.png') });
  await p.click('.sheet-close'); await p.waitForTimeout(800);

  // ---- 楽屋：架空は架空と書く ----
  await p.goto(BASE + '#gakuya'); await p.waitForTimeout(400);
  const gk = await p.textContent('#view');
  if (!/架空の専門家/.test(gk) || !/監修や、効果の検証は受けていません/.test(gk)) errors.push('楽屋の説明');
  if (/3回の設計会議|何度でも引き直せます/.test(gk)) errors.push('古い説明が残っている');

  // ---- 常連の番組：いつもの並び、暗い画面の色の差 ----
  const d = await mk({ colorScheme: 'dark' });
  await d.goto(BASE); await d.waitForTimeout(500); await d.click('[data-act="introStart"]'); await d.waitForTimeout(W);
  await d.evaluate(() => { const k = 'kokoro-yose.v1'; const s = JSON.parse(localStorage.getItem(k)); s.xp = 200; localStorage.setItem(k, JSON.stringify(s)); });
  await d.reload(); await d.waitForTimeout(500);
  is('常連には折りたたまない', [!!(await d.$('.daily-fold')), !!(await d.$('.hj-card')), (await d.$$('.sandai-item')).length], [false, false, 3]);
  const contrast = sel => d.evaluate(sel => {
    const px = c => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data]; };
    const lum = c => { const f = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
    const el = document.querySelector(sel); if (!el) return null;
    let bg = null; for (let e = el; e && !bg; e = e.parentElement) { const c = px(getComputedStyle(e).backgroundColor); if (c[3] > 250) bg = c; }
    const a = lum(px(getComputedStyle(el).color)), z = lum(bg || [255, 255, 255]); return Math.round((Math.max(a, z) + .05) / (Math.min(a, z) + .05) * 10) / 10;
  }, sel);
  const cc = async (view, sel) => { await d.goto(BASE + '#' + view); await d.waitForTimeout(400); const r = await contrast(sel); console.log('contrast', view, sel, r); if (r === null || r < 4.5) errors.push(`色の差 ${sel} ${r}`); };
  await cc('home', '.mekuri-rank'); await cc('omikuji', '.okite b'); await cc('moso', '.ms-ex-tab.on');
  await d.goto(BASE + '#home'); await d.waitForTimeout(300);
  await d.screenshot({ path: join(OUT, 'r15-home-dark.png'), fullPage: true });

  // ---- 小さい画面 ----
  const s = await mk({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' });
  await s.goto(BASE); await s.waitForTimeout(500); await s.click('[data-act="introHajime"]'); await s.waitForTimeout(W);
  for (let i = 0; i < 3; i++) { await noWide(s, '320 はじめ' + i); await s.locator('.hj-c').last().click(); await s.waitForTimeout(W); }
  const ov = await s.evaluate(() => [document.querySelector('.hj-actors').getBoundingClientRect().bottom, document.querySelector('.hj-pick').getBoundingClientRect().top, document.querySelector('.hj-top').getBoundingClientRect().bottom, document.querySelector('.hj-bubble').getBoundingClientRect().top]);
  if (ov[0] > ov[1] + 1 || ov[2] > ov[3] + 1) errors.push('小さい画面で重なる ' + ov);
  await s.screenshot({ path: join(OUT, 'r15-hj-320.png') });
  await s.locator('[data-to="quick"]').click(); await s.waitForTimeout(500);
  if (!(await s.$('.sheet-wrap.open #qmThought'))) errors.push('一言漫才へ進めない');

  // ---- iPhone・LINE の案内 ----
  const i = await mk({ ...devices['iPhone 13'] });
  await i.goto(BASE); await i.waitForTimeout(500); await i.click('[data-act="introSample"]'); await i.waitForTimeout(500);
  await i.evaluate(() => { const k = 'kokoro-yose.v1'; const s = JSON.parse(localStorage.getItem(k)); s.xp = 200; s.shinan = Object.assign(s.shinan || {}, { sessions: [1, 2, 3].map(n => ({ id: 'x' + n, date: '2026-12-0' + n })) }); localStorage.setItem(k, JSON.stringify(s)); });
  await i.goto(BASE + '#home'); await i.reload(); await i.waitForTimeout(500);
  if (!(await i.$('.install-steps'))) errors.push('iPhone の案内が出ない');
  const l = await mk({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.0.0' });
  await l.goto(BASE); await l.waitForTimeout(500); await l.click('[data-act="introStart"]'); await l.waitForTimeout(W);
  is('LINE の案内', await l.$$eval('.inapp a', e => e.map(a => /openExternalBrowser=1#home$/.test(a.href))), [true]);
  if (await l.$('.install-steps')) errors.push('LINE の中でホーム画面の案内が出ている');

  // ---- 中継ページ：全部、絵があって、正しい場所へ移る ----
  const root = join(__dirname, '..', '..', 's');
  const pages = readdirSync(root).filter(f => f.endsWith('.html')).map(f => f.slice(0, -5));
  is('中継ページの数', pages.length, 16);
  const imgs = readdirSync(join(root, 'img'));
  pages.forEach(n => { const h = readFileSync(join(root, n + '.html'), 'utf8'); if (!imgs.includes(n + '.jpg') || !h.includes(`/s/img/${n}.jpg`) || !h.includes('summary_large_image')) errors.push('中継 ' + n); });
  const r = await mk({});
  const rel = async (path, want) => { await r.goto('about:blank'); await r.goto(BASE.replace('index.html', 's/' + path)); await r.waitForTimeout(900); const u = await r.evaluate(() => location.pathname + '|' + !!document.querySelector('#view')); if (u !== new URL(BASE).pathname.replace('index.html', '') + '|true') errors.push('中継の行き先 ' + path + ' ' + u); const t = await r.textContent('body'); if (!t.includes(want)) errors.push(`中継の中身 ${path} に「${want}」がない`); };
  await rel('satori.html?openExternalBrowser=1', 'サトリ');
  const enc = o => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  await rel('moso.html?openExternalBrowser=1#m=' + enc({ s: '返信がまだない', t: ['嫌われたかも', '明日から気まずい'] }), '返信がまだない');

  await b.close();
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'ALL OK');
  process.exit(errors.length ? 1 : 0);
})().catch(e => { console.log('ERRORS:\n' + errors.join('\n') + '\nFATAL ' + e.stack); process.exit(1); });
