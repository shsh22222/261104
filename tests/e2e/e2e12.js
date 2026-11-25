// 第十二回 E2E：口ぐせ抜き・ふたりで対決・あなたのボケ・免状・問題の増量
const { chromium } = require('playwright');
const path = require('path');
const OUT = require('path').join(__dirname, 'out'); require('fs').mkdirSync(OUT, { recursive: true });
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
  const shot = (p, n, full) => p.screenshot({ path: path.join(OUT, 'k-' + n + '.png'), fullPage: !!full });
  const state = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await ctx.addInitScript(autoKojo);
  const p = await ctx.newPage();
  watch(p, 'main');
  await p.goto(BASE);
  await p.waitForTimeout(700);
  await p.click('[data-act="introStart"]');
  await p.goto(BASE + '#ogiri'); await p.waitForTimeout(400);

  // ---- 入口 ----
  if (!(await p.$('[data-act="kuseStart"]')) || !(await p.$('[data-act="duoStart"]'))) errors.push('new game cards missing');
  const badges = await p.$$eval('.mj', e => e.length);
  if (badges !== 16) errors.push('badges ' + badges);
  const hidden = await p.$$eval('.mj b', e => e.filter(x => x.textContent === '？？？').length);
  if (hidden !== 3) errors.push('hidden badges ' + hidden);
  if (!(await p.textContent('.run-desc')).includes('6つから')) errors.push('run desc not updated');
  await shot(p, '01-ogiri', true);
  await overflow(p, 'ogiri');

  // ---- 口ぐせ抜き ----
  await p.click('[data-act="kuseStart"]'); await p.waitForTimeout(800);
  let sentences = 0, wrongDone = false;
  for (let k = 0; k < 500; k++) {
    if (await p.$('.game-result')) break;
    const reveal = await p.$('#kuFb.reveal');
    const chip = await p.$('#kuChips .ku-chip[data-k="1"]:not(.out):not([disabled])');
    if (reveal || !chip) { await p.waitForTimeout(80); continue; }
    if (sentences === 1 && !wrongDone) {
      const plain = await p.$('#kuChips .ku-chip[data-k="0"]:not([disabled])');
      if (plain) { wrongDone = true; await plain.click(); await p.waitForTimeout(150); await shot(p, '02-kuse-wrong'); continue; }
    }
    await chip.click().catch(() => {});
    await p.waitForTimeout(60);
    if (await p.$('#kuFb.reveal')) {
      sentences++;
      if (sentences === 1) { await shot(p, '03-kuse-reveal'); const t = await p.textContent('#kuFb'); if (!t.includes('口ぐせでした') || !t.includes('「')) errors.push('kuse reveal ' + t); }
    }
  }
  await p.waitForSelector('.game-result', { timeout: 60000 });
  const kr = await p.textContent('.game-result');
  notes.push('kuse result ' + kr.replace(/\s+/g, ' ').slice(0, 160));
  await shot(p, '04-kuse-result');
  if (!kr.includes('抜いた文') || !kr.includes('免状を授かりました') || !kr.includes('はじめての高座')) errors.push('kuse result / badge ' + kr.slice(0, 80));
  if (!kr.includes('見分ける力')) errors.push('kuse should train miwake');
  await p.click('[data-act="gameQuit"]'); await p.waitForTimeout(300);

  // ---- ふたりで対決（上手がお手つき → 下手が取る、を5回） ----
  await p.click('[data-act="duoStart"]'); await p.waitForTimeout(500);
  await shot(p, '05-duo-intro');
  await p.click('#duoGo'); await p.waitForTimeout(400);
  for (let r = 0; r < 5; r++) {
    await p.waitForSelector('.duo-side.side1 .duo-choice:not([disabled])', { timeout: 8000 });
    const ans = await p.evaluate(() => { const t = document.querySelector('.side1 .duo-q').textContent.replace(/^「|」$/g, ''); return window.KY_NETA.LIST.find(x => x.thought === t).y; });
    if (r === 0) {
      const wrong = await p.$(`.side0 .duo-choice:not([data-id="${ans}"])`);
      await wrong.click(); await p.waitForTimeout(150);
      if (!(await p.$('.duo-side.side0.locked'))) errors.push('top not locked after wrong');
      await shot(p, '06-duo-locked');
    }
    await p.click(`.side1 .duo-choice[data-id="${ans}"]`);
    await p.waitForTimeout(r === 0 ? 400 : 200);
    if (r === 0) await shot(p, '07-duo-point');
    await p.waitForTimeout(2000);
  }
  await p.waitForSelector('.game-result', { timeout: 5000 });
  const dr = await p.textContent('.game-result');
  if (!dr.includes('下手の勝ち') || !dr.includes('掛け合い')) errors.push('duo result ' + dr.slice(0, 80));
  await shot(p, '08-duo-result');
  await p.click('[data-act="gameQuit"]'); await p.waitForTimeout(300);

  // ---- あなたのボケ（ネタが3本以上） ----
  await p.evaluate(k => {
    const s = JSON.parse(localStorage.getItem(k));
    [['nurikabe', '会議の資料が一枚抜けてた。もう全部ダメ'], ['satori', '先輩の返事が短い。私にあきれてるんだ'], ['bekibouzu', '休みの日も勉強しなきゃいけないのに'], ['kudan', 'どうせ来週の面談もうまくいかない']].forEach(([y, t], i) => {
      s.scripts.push({ id: 'own' + i, date: new Date().toISOString(), emotion: 'fuan', emoBefore: 50, situation: '', thought: t, beliefBefore: 70, beliefAfter: null, yokai: [y], tk: [{ id: 'evidence', a: 'a' }], newThought: 'n' });
    });
    localStorage.setItem(k, JSON.stringify(s));
  }, KEY);
  await p.reload(); await p.waitForTimeout(500);
  let ownSeen = 0;
  for (let round = 0; round < 3 && ownSeen === 0; round++) {
    await p.click('.lv[data-level="zenza"]'); await p.waitForTimeout(800);
    for (let i = 0; i < 10; i++) {
      await p.waitForSelector('#qChoices .q-choice:not([disabled])', { timeout: 15000 });
      const q = await p.evaluate(() => {
        const t = document.querySelector('#qBubble span').textContent.replace(/^「|」$/g, '');
        const own = document.querySelector('#qKind').textContent.includes('あなたのボケ');
        const S = JSON.parse(localStorage.getItem('kokoro-yose.v1'));
        const n = own ? S.scripts.find(x => x.thought === t) : window.KY_NETA.LIST.find(x => x.thought === t);
        const isTk = document.querySelector('#qChoices').classList.contains('tk');
        return { own, ans: own ? n.yokai[0] : isTk ? n.tk[0].id : n.y };
      });
      if (q.own) { ownSeen++; if (ownSeen === 1) await shot(p, '09-own'); }
      await p.click(`#qChoices .q-choice[data-id="${q.ans}"]`);
      await p.waitForTimeout(1100);
    }
    await p.waitForSelector('.game-result', { timeout: 5000 });
    await p.click('[data-act="gameQuit"]'); await p.waitForTimeout(300);
  }
  const g = (await state(p)).game;
  notes.push('own seen ' + ownSeen + ' ownHits ' + g.ownHits + ' badges ' + Object.keys(g.badges).join(','));
  if (!ownSeen) errors.push('own boke never appeared');
  if (g.ownHits < 1 || !g.badges.jibun || !g.badges.zenmon) errors.push('own/badges ' + JSON.stringify({ hits: g.ownHits, b: Object.keys(g.badges) }));
  await p.goto(BASE + '#ogiri'); await p.waitForTimeout(300);
  const gotN = await p.$$eval('.mj.got', e => e.length);
  if (gotN < 4) errors.push('badge board got ' + gotN);
  await shot(p, '10-badges', true);

  // ---- 320px ----
  const sm = await browser.newContext({ viewport: { width: 320, height: 640 }, colorScheme: 'dark' });
  await sm.addInitScript(autoKojo);
  const sp = await sm.newPage();
  watch(sp, 'small');
  await sp.goto(BASE); await sp.waitForTimeout(600);
  await sp.click('[data-act="introStart"]');
  await sp.goto(BASE + '#ogiri'); await sp.waitForTimeout(400);
  await overflow(sp, '320 ogiri');
  await sp.click('[data-act="kuseStart"]'); await sp.waitForTimeout(900);
  await sp.screenshot({ path: path.join(OUT, 'k-11-kuse-320.png') });
  let ov = await sp.evaluate(() => { const m = document.querySelector('#gMain'); return m.scrollWidth > m.clientWidth + 1; });
  if (ov) errors.push('kuse overflows at 320');
  await sp.click('[data-act="gameQuit"]'); await sp.waitForTimeout(300);
  await sp.click('[data-act="duoStart"]'); await sp.waitForTimeout(400);
  await sp.click('#duoGo'); await sp.waitForTimeout(600);
  await sp.screenshot({ path: path.join(OUT, 'k-12-duo-320.png') });
  ov = await sp.evaluate(() => { const m = document.querySelector('#gMain'); return m.scrollWidth > m.clientWidth + 1 || m.scrollHeight > m.clientHeight + 1; });
  if (ov) errors.push('duo overflows at 320x640');

  await browser.close();
  console.log(notes.join('\n'));
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'ALL OK');
})();
