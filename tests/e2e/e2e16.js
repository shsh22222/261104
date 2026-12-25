/* 第十六回：きょうの一席「頭の中長屋」 */
const { chromium, devices } = require('playwright');
const { join } = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8765/index.html';
const OUT = join(__dirname, 'out'); require('fs').mkdirSync(OUT, { recursive: true });
const errors = [];
const is = (label, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) errors.push(`${label}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); };
const KEY = 'kokoro-yose.v1';

(async () => {
  const b = await chromium.launch();
  const mk = async (opt, date) => {
    const c = await b.newContext({ ...devices['Pixel 7'], colorScheme: 'light', ...opt }); const p = await c.newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', e => errors.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errors.push('console ' + m.text()); });
    if (date) await p.clock.setFixedTime(new Date(date));
    return p;
  };
  const st = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  const put = (p, fn, a) => p.evaluate(([k, src, a]) => { const s = JSON.parse(localStorage.getItem(k)); (0, eval)('(' + src + ')')(s, a); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, fn.toString(), a]);
  const shot = (p, n, full) => p.screenshot({ path: join(OUT, `r16-${n}.png`), fullPage: !!full });
  const wide = async (p, l) => { const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); if (w[0] > w[1]) errors.push(`${l} 横にはみ出し ${w}`); };
  const intro = async p => { await p.goto(BASE); await p.waitForSelector('[data-act="introStart"]'); await p.waitForTimeout(350); await p.click('[data-act="introStart"]'); await p.waitForTimeout(350); };
  // ひと通り上演する。c はとどめの一言（0か1）
  const play = async (p, c, tag) => {
    await p.waitForSelector('.ny-run'); if (tag) { await p.waitForTimeout(350); await shot(p, tag + '-title'); }
    await p.click('[data-act="nyNext"]');
    for (let i = 0; i < 2; i++) { await p.waitForSelector('.ny-tk'); if (tag && !i) { await p.waitForTimeout(2600); await shot(p, tag + '-tk'); } await p.click('.ny-tk'); await p.waitForSelector('.ny-judge'); if (tag && !i) { await p.waitForTimeout(250); await shot(p, tag + '-hit'); } await p.click('[data-act="nyNext"]'); }
    await p.waitForSelector('[data-act="nyPick"]'); if (tag) { await p.waitForTimeout(350); await shot(p, tag + '-pick'); }
    await p.click(`[data-act="nyPick"][data-i="${c}"]`); await p.waitForSelector('.hj-end', { timeout: 8000 });
  };

  // ---- 1日目：第1話。終わったら、つづきは明日 ----
  const p = await mk({}, '2026-11-02T20:00:00');
  await intro(p);
  if (!(await p.textContent('.ny-card')).includes('大家、就任')) errors.push('第1話が出ない');
  await p.click('.ny-y1'); await p.waitForTimeout(100);
  if (!(await p.isVisible('#nyKoto'))) errors.push('住人が話さない');
  const q1 = await p.textContent('#nyKoto'); await p.click('.ny-y1'); if (q1 === await p.textContent('#nyKoto')) errors.push('ひとことが変わらない');
  await p.click('.ny-card [data-act="nyOpen"]'); await play(p, 0, 'a'); await p.waitForTimeout(500); await shot(p, 'a-end'); await wide(p, '幕');
  let S = await st(p); is('1日目', [S.kyo.n, S.kyo.ep, S.kyo.last, S.kyo.ends['1']], [1, 1, '2026-11-02', [1, 0]]);
  if (!(await p.textContent('.hj-end')).includes('座布団')) errors.push('座布団がふえない');
  await p.click('[data-act="nyOther"]'); await p.waitForTimeout(200);
  S = await st(p); is('もう一つのオチ', [S.kyo.ends['1'], S.kyo.n], [[1, 1], 1]);
  if (!(await p.textContent('#nyTalk')).includes('人見知り')) errors.push('もう一つのオチの中身');
  // シェア：リンクに話の番号だけ。オチは書かれない
  await p.click('[data-act="nyShare"]'); await p.waitForSelector('#shPrev img', { timeout: 9000 }); await shot(p, 'share');
  const sh = await p.textContent('.sh-sheet'); if (!/s\/kyo\.html/.test(sh) || /人見知り|生まれてはじめて/.test(sh)) errors.push('シェアの文 ' + sh.slice(0, 200));
  await p.keyboard.press('Escape'); await p.waitForTimeout(350);
  await p.goBack(); await p.waitForTimeout(500); is('戻るで舞台を閉じる', !!(await p.$('.ny-run')), false);
  const done = await p.textContent('.ny-card'); if (!done.includes('またあした') || !done.includes('針の穴')) errors.push('おしまいの表示 ' + done);
  is('その日は次の話が開かない', await p.$$eval('.ny-card [data-act="nyOpen"]', e => e.map(x => x.dataset.id)), ['1']);
  await shot(p, 'home-done', true);

  // ---- 5日休んでも、つぎは第2話。減るものはない ----
  await p.clock.setFixedTime(new Date('2026-11-08T10:00:00')); await p.reload(); await p.waitForTimeout(500);
  const t2 = await p.textContent('.ny-card'); if (!t2.includes('第2話') || !t2.includes('針の穴')) errors.push('休んだあとの話 ' + t2);
  if (/連続|途切れ|日連/.test(t2)) errors.push('連続記録のことば');
  // 途中で閉じたら、進まない
  await p.click('.ny-card [data-act="nyOpen"]'); await p.waitForTimeout(200); await p.click('[data-act="nyNext"]'); await p.click('[data-act="nyClose"]'); await p.waitForTimeout(200);
  is('途中で閉じても進まない', (await st(p)).kyo.ep, 1);
  await p.click('.ny-card [data-act="nyOpen"]'); await play(p, 1); is('2日目', [(await st(p)).kyo.n, (await st(p)).kyo.ends['2']], [2, [0, 1]]);
  await p.click('[data-act="nyClose"]'); await p.waitForTimeout(300);

  // ---- 間：輪が重なったところで押すと「ドッ」、早いと「食いぎみ」。どちらも進む ----
  const g = await mk({}); await intro(g);
  await g.click('.ny-card [data-act="nyOpen"]'); await g.click('[data-act="nyNext"]');
  await g.waitForSelector('.ny-ring.go', { timeout: 4000 });
  const press = f => g.evaluate(f => { const r = document.querySelector('.ny-ring'); const an = r.getAnimations()[0]; an.pause(); an.currentTime = 1600 * f; document.querySelector('.ny-tk').click(); return document.querySelector('.ny-judge').textContent; }, f);
  is('いい間', await press(0.8), 'いい間です');
  await g.click('[data-act="nyNext"]'); await g.waitForSelector('.ny-ring.go', { timeout: 4000 });
  is('早い間', await press(0.4), '早めのツッコミも、味です');
  await g.click('[data-act="nyClose"]');

  // ---- 季節の特別編：その日だけ。連続ばなしは進まない ----
  for (const [day, title] of [['2026-12-25', '赤い服の人'], ['2026-12-31', '除夜'], ['2027-01-01', '初席']]) {
    await p.clock.setFixedTime(new Date(day + 'T09:00:00')); await p.reload(); await p.waitForTimeout(400);
    if (!(await p.textContent('.ny-card')).includes(title)) errors.push('特別編 ' + day);
  }
  await p.click('.ny-card [data-act="nyOpen"]'); await play(p, 0); S = await st(p); is('特別編のあと', [S.kyo.n, S.kyo.ep, !!S.kyo.ends.s0101], [3, 2, true]);

  // ---- 全部観たあとは再演。長屋は、にぎやか ----
  await put(p, s => { s.kyo.n = 60; s.kyo.ep = 48; s.kyo.last = '2027-01-09'; for (let i = 1; i <= 48; i++) s.kyo.ends[i] = [1, 0]; });
  await p.clock.setFixedTime(new Date('2027-01-10T13:00:00')); await p.goto(BASE + '#home'); await p.reload(); await p.waitForTimeout(500);
  const re = await p.textContent('.ny-card'); if (!re.includes('再演') || !re.includes('大家、就任')) errors.push('再演 ' + re);
  await p.locator('.ny-scene').screenshot({ path: join(OUT, 'r16-full-hiru.png') });
  await p.goto(BASE + '#kyo'); await p.waitForTimeout(400); is('これまでの話', await p.$$eval('.ny-row', e => e.length), 49); await wide(p, '一覧'); await shot(p, 'list');
  await p.click('.ny-row[data-id="7"]'); await p.waitForTimeout(150); await p.click('[data-act="nyNext"]'); await p.click('.ny-tk'); await p.click('[data-act="nyNext"]'); await p.click('.ny-tk'); await p.click('[data-act="nyNext"]');
  is('まだ聞いていないオチの印', await p.$$eval('.hj-c .ny-new', e => e.length), 1); await p.click('[data-act="nyClose"]');

  // ---- 全57話、どの話も小さい画面で文字がはみ出さない ----
  const s = await mk({ viewport: { width: 320, height: 568 }, reducedMotion: 'reduce' }); await intro(s);
  const bad = await s.evaluate(async () => {
    const N = window.KY_NAGAYA, out = []; const wait = ms => new Promise(r => setTimeout(r, ms)); const ids = N.EP.map((_, i) => String(i + 1)).concat(Object.keys(N.SP).map(x => 's' + x));
    const k = 'kokoro-yose.v1';
    for (const id of ids) {
      location.hash = '#kyo?e=' + id; for (let i = 0; i < 40 && !document.querySelector('.ny-run'); i++) await wait(20);
      const run = document.querySelector('.ny-run'); if (!run) { out.push(id + ' 開かない'); continue; }
      const chk = w => { const pick = document.querySelector('#nyPick').getBoundingClientRect(), top = document.querySelector('.ny-run .hj-top').getBoundingClientRect(), tk = document.querySelector('#nyTalk').getBoundingClientRect(), seat = document.querySelector('.ny-seats').getBoundingClientRect(); if (run.scrollWidth > run.clientWidth || tk.top < top.bottom - 1 || seat.bottom > pick.top + 1) out.push(id + ' ' + w); };
      const c = q => document.querySelector(q).click();
      chk('題'); for (let i = 0; i < 2; i++) { c('[data-act="nyNext"]'); chk('ボケ' + i); c('.ny-tk'); chk('ツッコミ' + i); } c('[data-act="nyNext"]'); chk('選ぶ');
      c('[data-act="nyPick"]'); for (let i = 0; i < 40 && !document.querySelector('.ny-run .hj-end'); i++) await wait(20); if (!document.querySelector('.ny-run .hj-end')) out.push(id + ' 幕が下りない'); chk('幕');
      c('[data-act="nyClose"]') ; await wait(10);
    }
    return out;
  }).catch(e => ['FATAL ' + e.message]);
  if (bad.length) errors.push('全話の点検 ' + bad.slice(0, 12).join(' / '));
  await s.goto(BASE + '#home'); await s.waitForTimeout(300); await wide(s, '320番組'); 

  // ---- 友だちのリンク：はじめての人にも、いきなり舞台。自分の話は進まない ----
  const f = await mk({}, '2026-11-02T20:00:00'); await f.goto(BASE + '#kyo?e=7'); await play(f, 1);
  if (!(await f.textContent('.hj-end')).includes('友だちが送ってくれた')) errors.push('友だちの幕');
  is('友だちのリンクでは進まない', ((await st(f)) || { kyo: { n: 0 } }).kyo.n, 0);
  await f.click('[data-act="nyMine"]'); await f.waitForTimeout(500); if (!(await f.textContent('.ny-run')).includes('大家、就任')) errors.push('第1話からにならない');
  await f.click('[data-act="nyClose"]'); await f.goto(BASE + '#kyo?e=99'); await f.waitForTimeout(400); if (await f.$('.ny-run')) errors.push('ない話が開いた');

  // ---- 古い記録（kyo なし）でも動く・夜の絵 ----
  const o = await mk({ colorScheme: 'dark' }, '2026-11-02T22:00:00'); await intro(o); await put(o, s => { delete s.kyo; s.xp = 300; }); await o.reload(); await o.waitForTimeout(400);
  const pos = await o.evaluate(() => [document.querySelector('.ny-card').getBoundingClientRect().top, document.querySelector('.seat-pick').getBoundingClientRect().top]); if (!(pos[0] < pos[1])) errors.push('常連の番組で、きょうの一席が先頭でない ' + pos);
  await put(o, s => { s.kyo = { n: 60, ep: 30, last: null, lastId: null, ends: {} }; }); await o.reload(); await o.waitForTimeout(400); await shot(o, 'home-dark', true);

  await b.close();
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'ALL OK');
  process.exit(errors.length ? 1 : 0);
})().catch(e => { console.log('ERRORS:\n' + errors.join('\n') + '\nFATAL ' + e.stack); process.exit(1); });
