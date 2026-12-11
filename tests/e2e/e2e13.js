// 第十三回 E2E：妄想見物（あ、妄想・風が吹けば・妄想のしくみ）と指南所（三つの道）
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, 'out'); require('fs').mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:8765/index.html';
const KEY = 'kokoro-yose.v1';

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const notes = [];
  const watch = (p, tag) => {
    p.on('console', m => { if (m.type() === 'error') errors.push(tag + ' console: ' + m.text()); });
    p.on('pageerror', e => errors.push(tag + ' pageerror: ' + e.message));
  };
  const overflow = async (p, label) => {
    const w = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    if (w[0] > w[1]) errors.push(label + ' overflow ' + w.join('>'));
  };
  const autoKojo = () => { document.addEventListener('DOMContentLoaded', () => { new MutationObserver(() => { const b = document.querySelector('.kojo [data-act="closeSheet"]'); if (b) setTimeout(() => b.click(), 50); const l = document.querySelector('#legend-root [data-act="legendOk"]'); if (l) setTimeout(() => l.click(), 300); }).observe(document.body, { childList: true, subtree: true }); }); };
  const shot = (p, n, full) => p.screenshot({ path: path.join(OUT, 'm-' + n + '.png'), fullPage: !!full });
  const state = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.addInitScript(autoKojo);
  const p = await ctx.newPage();
  watch(p, 'main');
  await p.goto(BASE);
  await p.waitForTimeout(700);
  await p.click('[data-act="introStart"]');
  await p.waitForTimeout(300);

  // ---- 番組：入口 ----
  if (!(await p.$('.seat-head .moso-pill'))) errors.push('moso pill missing');
  if (!(await p.$('.quick-row .shinan-btn'))) errors.push('shinan button missing');
  const sum = await p.textContent('.bangumi-sum-s');
  if (!sum.includes('11')) errors.push('program count ' + sum);
  await p.click('.bangumi-sum'); await p.waitForTimeout(200);
  const prog = await p.textContent('.program');
  if (!prog.includes('妄想見物') || !prog.includes('指南所') || !prog.includes('別館')) errors.push('program items missing');
  await shot(p, '01-home', true);
  await overflow(p, 'home');

  // ---- あ、妄想（番組のボタンから） ----
  await p.click('.moso-pill'); await p.waitForTimeout(400);
  const noted = await p.textContent('.ms-noted');
  if (!noted.includes('あ、妄想。') || !noted.includes('1')) errors.push('noted sheet ' + noted.slice(0, 60));
  await p.click('.ms-kind[data-k="mirai"]'); await p.waitForTimeout(150);
  if ((await p.getAttribute('.ms-kind[data-k="mirai"]', 'aria-pressed')) !== 'true') errors.push('kind not pressed');
  if (!(await p.textContent('#msNotedLine')).includes('予告編')) errors.push('genre line');
  await shot(p, '02-noted');
  await p.click('.ms-kind[data-k="hito"]'); await p.waitForTimeout(100);
  await p.click('[data-act="msNoteDone"]'); await p.waitForTimeout(400);
  let st = await state(p);
  const d0 = st.moso.days[todayKey()];
  if (!d0 || d0.n !== 1 || d0.k.hito !== 1 || d0.k.mirai) errors.push('note state ' + JSON.stringify(d0));
  if (!(await p.textContent('.moso-pill')).includes('今日 1')) errors.push('pill count not updated');
  // もう2回（三題噺のお題「3回」まで）
  for (let i = 0; i < 2; i++) { await p.click('.moso-pill'); await p.waitForTimeout(300); await p.click('[data-act="msNoteDone"]'); await p.waitForTimeout(300); }

  // ---- 妄想見物の入口 ----
  await p.goto(BASE + '#moso'); await p.waitForTimeout(400);
  const page = await p.textContent('#view');
  if (!page.includes('本日の頭の中劇場') || !page.includes('人のこと') === false) { /* noop */ }
  if (!(await p.textContent('.ms-bill')).includes('読心ミステリー')) errors.push('bill genre');
  if (!(await p.textContent('.ms-bill-n')).includes('3')) errors.push('bill count');
  if (!(await p.$('.ms-week'))) errors.push('week bars missing');
  if ((await p.$$eval('.ms-dan-step', e => e.length)) !== 5 || !(await p.$('.ms-dan-line'))) errors.push('dan ladder');
  const q0 = await p.textContent('#msDan .ms-dan-q');
  await p.click('.ms-ex-tab[data-i="1"]'); await p.waitForTimeout(200);
  const q1 = await p.textContent('#msDan .ms-dan-q');
  if (q1.includes('既読') || !(await p.textContent('#msDan')).includes('ため息')) errors.push('example switch ' + q0 + ' / ' + q1);
  await shot(p, '03-moso', true);
  await overflow(p, 'moso');

  // ---- 風が吹けば（お題・最後まで） ----
  await p.click('.ms-kaze'); await p.waitForTimeout(400);
  if ((await p.$$eval('.ms-seed', e => e.length)) < 6) errors.push('seeds');
  await shot(p, '04-kaze-pick');
  await p.click('.ms-seed[data-id="henshin"]'); await p.waitForTimeout(300);
  if (!(await p.isHidden('#msStop'))) errors.push('stop shown too early');
  for (let i = 0; i < 6; i++) {
    await p.click('#msGo'); await p.waitForTimeout(250);
    if (i === 2) await shot(p, '05-kaze-3');
  }
  if ((await p.$$eval('#msTower .ms-bub', e => e.length)) !== 6) errors.push('bubbles not 6');
  const top = await p.textContent('#msTower .ms-bub:first-child');
  if (!top.includes('たぬき')) errors.push('top bubble ' + top);
  await p.waitForSelector('#msTelop:not([hidden])', { timeout: 4000 });
  if (!(await p.textContent('#msTelop')).includes('頭の中の上演')) errors.push('telop');
  await shot(p, '06-kaze-telop');
  await p.click('#msRew');
  await p.waitForTimeout(500);
  await shot(p, '07-kaze-rewind');
  await p.waitForSelector('.ms-end', { timeout: 6000 });
  const end = await p.textContent('.ms-end');
  if (!end.includes('ほんとうにあったのは') || !end.includes('返信がない') || !end.includes('6')) errors.push('end ' + end.slice(0, 80));
  await shot(p, '08-kaze-end');

  // ---- 途中で「あ、妄想！」 ----
  await p.click('[data-act="msAgain"]'); await p.waitForTimeout(300);
  await p.click('.ms-seed[data-id="joshi"]'); await p.waitForTimeout(200);
  await p.click('#msGo'); await p.waitForTimeout(150);
  await p.click('#msGo'); await p.waitForTimeout(150);
  await p.click('#msStop'); await p.waitForTimeout(300);
  if (!(await p.textContent('#msBar')).includes('2段めで')) errors.push('early stop note');
  await p.click('#msRew');
  await p.waitForSelector('.ms-end', { timeout: 6000 });
  if (!(await p.textContent('.ms-end')).includes('2段めで「あ、妄想」')) errors.push('early end');

  // ---- 自分の妄想で ----
  await p.click('[data-act="msAgain"]'); await p.waitForTimeout(300);
  await p.click('[data-act="msOwnStart"]'); await p.waitForTimeout(200);
  await p.fill('#msSeedIn', '');
  await p.click('#msBar .ms-primary'); await p.waitForTimeout(450);
  if (!(await p.$('#msSeedIn'))) errors.push('empty seed accepted');
  await p.fill('#msSeedIn', '先輩の返事が一言だけだった');
  await p.click('#msBar .ms-primary'); await p.waitForTimeout(300);
  if ((await p.getAttribute('#msMeijin', 'disabled')) === null) errors.push('meijin enabled too early');
  await p.fill('#msOwnIn', 'あきれられている');
  await p.press('#msOwnIn', 'Enter'); await p.waitForTimeout(200);
  await p.fill('#msOwnIn', 'もう相談できない');
  await p.click('#msOwnForm .btn'); await p.waitForTimeout(200);
  await shot(p, '09-own');
  await p.click('#msMeijin');
  await p.waitForSelector('#msTelop:not([hidden])', { timeout: 8000 });
  if ((await p.$$eval('#msTower .ms-bub', e => e.length)) !== 5) errors.push('own bubbles not 5');
  await p.click('#msRew');
  await p.waitForSelector('.ms-end', { timeout: 6000 });
  if (!(await p.$('[data-act="msManzai"]'))) errors.push('manzai link missing');
  st = await state(p);
  if (st.moso.kaze.length !== 3 || !st.moso.kaze[0].own || st.moso.kaze[1].early !== true) errors.push('kaze state ' + JSON.stringify(st.moso.kaze.map(x => [x.n, x.early, x.own])));
  await p.click('[data-act="msManzai"]'); await p.waitForTimeout(600);
  const hash = await p.evaluate(() => location.hash);
  st = await state(p);
  if (hash !== '#manzai' || !st.draft || st.draft.thought !== 'あきれられている') errors.push('to manzai ' + hash + ' ' + JSON.stringify(st.draft && st.draft.thought));
  if (await p.$('.ms-ov')) errors.push('moso overlay left open');

  // ---- 指南所：いまの状態から ----
  await p.goto(BASE + '#shinan'); await p.waitForTimeout(400);
  if ((await p.$$eval('.sn-mood:not(.sn-bamen)', e => e.length)) !== 10) errors.push('moods'); // 第十四回：ふつう・いい感じを追加（場面のチップは別）
  if ((await p.$$eval('.sn-school .sn-card', e => e.length)) !== 15) errors.push('guide cards');
  await shot(p, '10-shinan', true);
  await overflow(p, 'shinan');
  await p.click('.sn-mood[data-id="ira"]'); await p.waitForTimeout(400);
  const picks = await p.$$eval('#snPicks .sn-card-school', e => e.map(x => x.textContent));
  if (picks.join() !== '覚者の道,ACTの道,呼吸の道') errors.push('picks ' + picks.join());
  await shot(p, '11-shinan-picks');
  await p.click('#snPicks .sn-card[data-id="ya2"]'); await p.waitForTimeout(400);
  if (!(await p.textContent('.sn-pre')).includes('箭経')) errors.push('source not shown');
  await p.click('[data-act="snGo"]'); await p.waitForTimeout(600);
  if (!(await p.$('.sn-ov.sn-ov-kakusha'))) errors.push('kakusha overlay');
  await shot(p, '12-ya2');
  for (let i = 0; i < 5; i++) { await p.click('#snNext'); await p.waitForTimeout(250); }
  await p.waitForSelector('.sn-end', { timeout: 3000 });
  if (!(await p.textContent('.sn-end')).includes('二本目は')) errors.push('ya2 end');
  const alts = await p.$$eval('.sn-alt-b', e => e.map(x => x.dataset.id));
  if (alts.join() !== 'anchor,sigh') errors.push('alts ' + alts.join());
  await p.click('.sn-eff-b[data-k="raku"]'); await p.waitForTimeout(100);
  await shot(p, '13-ya2-end');
  st = await state(p);
  if (!st.shinan.sessions.length || st.shinan.sessions[0].eff !== 'raku' || st.shinan.sessions[0].mood !== 'ira') errors.push('shinan state ' + JSON.stringify(st.shinan.sessions[0]));
  await p.click('.sn-alt-b[data-id="anchor"]'); await p.waitForTimeout(400);
  if (!(await p.textContent('.sn-pre')).includes('錨をおろす')) errors.push('switch pre');
  await p.click('[data-act="snGo"]'); await p.waitForTimeout(500);
  if (!(await p.$('.sn-ov.sn-ov-act'))) errors.push('act overlay');
  // 自動で進む（最初の段 14秒を待たずに、次へ）
  await p.click('#snNext'); await p.waitForTimeout(200);
  if ((await p.textContent('#snStep')) !== '2 / 5') errors.push('anchor step');
  await p.click('.sn-x'); await p.waitForTimeout(300);
  if (await p.$('.sn-ov')) errors.push('shinan overlay not closed');
  if (!(await p.$('.sn-fit, #sn-fit-h'))) errors.push('fit section missing');

  // ---- 考えに名札 ----
  await p.click('.sn-school .sn-card[data-id="nafuda"]'); await p.waitForTimeout(300);
  await p.click('[data-act="snGo"]'); await p.waitForTimeout(500);
  await p.fill('#snIn', 'どうせ失敗する');
  await p.click('#snNext'); await p.waitForTimeout(300);
  const nf = await p.textContent('.sn-nafuda');
  if (!nf.includes('どうせ失敗する」……という考えが')) errors.push('nafuda ' + nf);
  await shot(p, '14-nafuda');
  for (let i = 0; i < 3; i++) { await p.click('#snNext'); await p.waitForTimeout(250); }
  await p.waitForSelector('.sn-end', { timeout: 3000 });
  if (!(await p.textContent('.sn-end')).includes('ありがとう、頭さん')) errors.push('nafuda end');
  await p.click('[data-act="snClose"]'); await p.waitForTimeout(300);

  // ---- 価値の羅針盤 ----
  await p.click('.sn-school .sn-card[data-id="rashin"]'); await p.waitForTimeout(300);
  await p.click('[data-act="snGo"]'); await p.waitForTimeout(500);
  await p.click('#snNext'); await p.waitForTimeout(400); // 未選択 → すすまない
  if ((await p.textContent('#snStep')) !== '1 / 3') errors.push('value required');
  await p.click('.sn-value[data-v="やさしさ"]');
  await p.click('#snNext'); await p.waitForTimeout(300);
  if (!(await p.textContent('#snExtra')).includes('やさしさ')) errors.push('compass shown');
  await p.fill('#snIn', '母に一言送る');
  await p.click('#snNext'); await p.waitForTimeout(300);
  await p.click('#snNext');
  await p.waitForSelector('.sn-end', { timeout: 3000 });
  const re = await p.textContent('.sn-end');
  if (!re.includes('やさしさ') || !re.includes('母に一言送る')) errors.push('rashin end ' + re.slice(0, 80));
  await shot(p, '15-rashin-end');
  await p.click('[data-act="snClose"]'); await p.waitForTimeout(300);

  // ---- 呼吸の道（息の輪） ----
  await p.click('.sn-school .sn-card[data-id="sigh"]'); await p.waitForTimeout(300);
  if ((await p.$$eval('.sn-len-opt', e => e.length)) !== 3) errors.push('length options');
  await p.click('[data-act="snGo"]'); await p.waitForTimeout(2600);
  const k1 = await p.getAttribute('#snRing', 'data-k');
  await shot(p, '16-sigh-in');
  await p.waitForTimeout(2200);
  const k2 = await p.getAttribute('#snRing', 'data-k');
  if (k1 !== 'in' || !['in2', 'out'].includes(k2)) errors.push('breath phases ' + k1 + ' ' + k2);
  const cyc = await p.textContent('#snStep');
  if (cyc !== '1 / 7') errors.push('sigh cycles ' + cyc);
  await p.click('[data-act="snBreathEnd"]'); await p.waitForTimeout(300);
  if (!(await p.textContent('.sn-end')).includes('回の呼吸')) errors.push('breath end');
  await p.click('[data-act="snClose"]'); await p.waitForTimeout(300);
  await p.click('.sn-school .sn-card[data-id="478"]'); await p.waitForTimeout(300);
  if (!(await p.textContent('.sn-pre')).includes('とめなくても')) errors.push('hold caution');
  await p.click('[data-act="snGo"]'); await p.waitForTimeout(2600 + 4200);
  if ((await p.getAttribute('#snRing', 'data-k')) !== 'hold') errors.push('478 hold');
  await shot(p, '17-478-hold');
  if ((await p.textContent('#snStep')) !== '1 / 4') errors.push('478 cycles');
  await p.click('.sn-x'); await p.waitForTimeout(300);

  // ---- 休憩所から指南所へ／楽屋日誌 ----
  await p.goto(BASE + '#home'); await p.waitForTimeout(300);
  await p.click('.sos-btn'); await p.waitForTimeout(400);
  await p.click('[data-act="sosShinan"]'); await p.waitForTimeout(400);
  if ((await p.evaluate(() => location.hash)) !== '#shinan' || await p.$('#sheet-root .sheet-wrap')) errors.push('sos to shinan');
  await p.goto(BASE + '#neta'); await p.waitForTimeout(400);
  const jr = await p.textContent('.journal');
  if (!jr.includes('「あ、妄想」と気づいた') || !jr.includes('妄想を見物した') || !jr.includes('指南を受けた')) errors.push('journal rows');
  notes.push('marks ' + JSON.stringify((await state(p)).marks));

  // ---- 320px・ダーク ----
  const sm = await browser.newContext({ viewport: { width: 320, height: 640 }, colorScheme: 'dark' });
  await sm.addInitScript(autoKojo);
  const sp = await sm.newPage();
  watch(sp, 'small');
  await sp.goto(BASE); await sp.waitForTimeout(600);
  await sp.click('[data-act="introStart"]'); await sp.waitForTimeout(300);
  await overflow(sp, '320 home');
  await sp.screenshot({ path: path.join(OUT, 'm-18-home-320.png') });
  await sp.goto(BASE + '#moso'); await sp.waitForTimeout(400);
  await overflow(sp, '320 moso');
  await sp.screenshot({ path: path.join(OUT, 'm-19-moso-320.png'), fullPage: true });
  await sp.click('.ms-kaze'); await sp.waitForTimeout(300);
  await sp.click('.ms-seed[data-id="kazoku"]'); await sp.waitForTimeout(200);
  for (let i = 0; i < 6; i++) { await sp.click('#msGo'); await sp.waitForTimeout(200); }
  await sp.waitForTimeout(1300);
  await sp.screenshot({ path: path.join(OUT, 'm-20-kaze-320.png') });
  let ov = await sp.evaluate(() => { const m = document.querySelector('.ms-scene'); return m.scrollWidth > m.clientWidth + 1; });
  if (ov) errors.push('kaze overflows at 320');
  const barVis = await sp.evaluate(() => { const b = document.querySelector('#msRew'); if (!b) return false; const r = b.getBoundingClientRect(); return r.bottom <= window.innerHeight && r.top >= 0; });
  if (!barVis) errors.push('rewind button not visible at 320x640');
  await sp.click('.ms-x'); await sp.waitForTimeout(200);
  await sp.goto(BASE + '#shinan'); await sp.waitForTimeout(400);
  await overflow(sp, '320 shinan');
  await sp.screenshot({ path: path.join(OUT, 'm-21-shinan-320.png'), fullPage: true });
  await sp.click('.sn-school .sn-card[data-id="hako"]'); await sp.waitForTimeout(300);
  await sp.click('[data-act="snGo"]'); await sp.waitForTimeout(3000);
  await sp.screenshot({ path: path.join(OUT, 'm-22-hako-320.png') });
  ov = await sp.evaluate(() => { const m = document.querySelector('.sn-scene'); return m.scrollWidth > m.clientWidth + 1; });
  if (ov) errors.push('shinan overlay overflows at 320');

  await browser.close();
  console.log(notes.join('\n'));
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'ALL OK');
})();
