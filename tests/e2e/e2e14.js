// 第十四回 E2E：広がる寄席（妖怪診断・シェアのシート・漫才便のリンク上演・妄想大喜利・指南所の場面とひと指南）
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, 'out'); require('fs').mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:8765/index.html';
const KEY = 'kokoro-yose.v1';

// アプリと同じ方法で、リンクの中身を作る・読む
const enc = o => Buffer.from(JSON.stringify(o), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = s => { let b = s.replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; return JSON.parse(Buffer.from(b, 'base64').toString('utf8')); };

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p, tag) => {
    p.on('console', m => { if (m.type() === 'error') errors.push(tag + ' console: ' + m.text()); });
    p.on('pageerror', e => errors.push(tag + ' pageerror: ' + e.message));
  };
  const overflow = async (p, label) => {
    const w = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    if (w[0] > w[1]) errors.push(label + ' overflow ' + w.join('>'));
  };
  const autoKojo = () => { document.addEventListener('DOMContentLoaded', () => { new MutationObserver(() => { const b = document.querySelector('.kojo [data-act="closeSheet"]'); if (b) setTimeout(() => b.click(), 50); const l = document.querySelector('#legend-root [data-act="legendOk"]'); if (l) setTimeout(() => l.click(), 300); }).observe(document.body, { childList: true, subtree: true }); }); };
  const shot = (p, n, full) => p.screenshot({ path: path.join(OUT, 's-' + n + '.png'), fullPage: !!full });
  const state = p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
  const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const sheetOpen = p => p.$('#sheet-root .sheet-wrap.open');
  const closeSheets = async p => { for (let i = 0; i < 4 && await sheetOpen(p); i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(320); } };
  const newCtx = async (w) => {
    const c = await browser.newContext({ viewport: { width: w || 390, height: 844 }, hasTouch: true });
    await c.addInitScript(autoKojo);
    return c;
  };

  // ============ 1. はじめての人：紹介から、妖怪診断へ ============
  const ctx = await newCtx();
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(BASE).origin });
  const p = await ctx.newPage();
  watch(p, 'main');
  await p.goto(BASE);
  await p.waitForTimeout(700);
  if (!(await p.$('[data-act="introShindan"]'))) errors.push('intro shindan button missing');
  await p.click('[data-act="introShindan"]');
  await p.waitForTimeout(500);
  if ((await p.evaluate(() => location.hash)) !== '#shindan') errors.push('not on shindan');
  if (!(await p.$('.sd-hero .sd-crowd'))) errors.push('shindan landing crowd missing');
  if (!(await p.$('.tab[data-tab="zukan"].is-active'))) errors.push('zukan tab not active on shindan');
  await shot(p, '01-land');

  const names = await p.evaluate(() => ({ satori: KY_DATA.yokaiById.satori.name, namazu: KY_DATA.yokaiById.namazu.name, zashiki: KY_DATA.yokaiById.zashiki.name }));
  await p.click('[data-act="sdStart"]');
  await p.waitForTimeout(200);
  const seenQ = new Set();
  for (let i = 0; i < 12; i++) {
    await p.waitForSelector('.sd-qt');
    const qn = await p.textContent('.sd-qn');
    if (!qn.startsWith((i + 1) + ' / 12')) errors.push('progress label ' + qn);
    const t = await p.textContent('.sd-qt');
    seenQ.add(t);
    if (i === 3) {
      // 戻るボタン：ひとつ前の問いに戻れる
      await p.click('[data-act="sdBack"]'); await p.waitForTimeout(100);
      const back = await p.textContent('.sd-qn');
      if (!back.startsWith('3 / 12')) errors.push('back failed ' + back);
      const tb = await p.textContent('.sd-qt');
      await p.click(tb.includes('相手の表情') ? '.sd-a2' : tb.includes('小さな心配') ? '.sd-a1' : '.sd-a0');
      await p.waitForTimeout(260);
    }
    const t2 = await p.textContent('.sd-qt');
    if (i === 0) await shot(p, '02-q');
    await p.click(t2.includes('相手の表情') ? '.sd-a2' : t2.includes('小さな心配') ? '.sd-a1' : '.sd-a0');
    await p.waitForTimeout(260);
  }
  if (seenQ.size !== 12) errors.push('questions seen ' + seenQ.size);
  await p.waitForSelector('.sd-res', { timeout: 3000 });
  const resName = await p.textContent('.sd-res-name');
  if (resName.trim() !== names.satori) errors.push('result name ' + resName);
  const ban = await p.$$eval('.sd-ban-list li', ls => ls.map(l => l.textContent));
  if (ban.length !== 2 || !ban[0].includes('看板') || !ban[1].includes(names.namazu)) errors.push('banzuke ' + JSON.stringify(ban));
  if (!(await p.$('.sd-res-tk-v'))) errors.push('tsukkomi line missing');
  if (!(await p.textContent('.sd-res')).includes('守ろうとして')) errors.push('kind line missing');
  await shot(p, '03-result', true);
  let S = await state(p);
  if (!S.shindan || S.shindan.history.length !== 1 || S.shindan.history[0].top !== 'satori' || S.shindan.history[0].date !== todayKey()) errors.push('shindan history ' + JSON.stringify(S.shindan));
  if (!S.profile.seenIntro) errors.push('intro not saved');

  // ---- 結果をシェア（カードと、友だちへのリンク） ----
  await p.click('[data-act="sdShare"]');
  await p.waitForSelector('.sh-sheet');
  await p.waitForSelector('#shPrev img.sh-img', { timeout: 8000 });
  const nat = await p.$eval('#shPrev img.sh-img', i => [i.naturalWidth, i.naturalHeight]);
  if (nat[0] !== 1080 || nat[1] !== 1350) errors.push('card size ' + nat);
  const shText = await p.textContent('#shText');
  if (!shText.includes(names.satori) || !shText.includes('#妖怪診断')) errors.push('share text ' + shText);
  const shUrl = await p.textContent('#shUrl');
  if (!shUrl.includes('/s/satori.html')) errors.push('share url ' + shUrl);
  if (!(await p.textContent('.sh-sheet')).includes('回答や名前は入りません')) errors.push('privacy note missing');
  if (await p.$eval('#shImgBtn', b => b.disabled)) errors.push('image button disabled after draw');
  await shot(p, '04-share');
  await p.click('[data-act="shCopy"]');
  await p.waitForTimeout(300);
  const clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  if (!clip.includes('https://shsh22222.github.io/261104/s/satori.html')) errors.push('clipboard ' + clip);
  S = await state(p);
  if (!S.shares || S.shares.shindan !== 1) errors.push('share count ' + JSON.stringify(S.shares));
  await closeSheets(p);

  // もう一度 → 全部「ない」なら、静かな一座（座敷わらし）
  await p.click('[data-act="sdStart"]');
  for (let i = 0; i < 12; i++) { await p.waitForSelector('.sd-a0'); await p.click('.sd-a0'); await p.waitForTimeout(220); }
  await p.waitForSelector('.sd-res');
  if ((await p.textContent('.sd-res-name')).trim() !== names.zashiki) errors.push('calm result missing');
  if (await p.$('.sd-ban')) errors.push('banzuke shown on calm result');
  S = await state(p);
  if (S.shindan.history.length !== 2) errors.push('history len ' + S.shindan.history.length);
  const xpAfter2 = S.xp;
  // ほかの画面に行って戻ると、最初から（前回の看板が出る）
  await p.click('.tab[data-tab="home"]'); await p.waitForTimeout(300);
  await p.evaluate(() => { location.hash = 'shindan'; }); await p.waitForTimeout(300);
  if (!(await p.$('.sd-hero'))) errors.push('shindan not reset');
  if (!(await p.$('[data-act="sdLast"]'))) errors.push('last result missing');
  await p.click('[data-act="sdLast"]'); await p.waitForTimeout(200);
  if ((await p.textContent('.sd-res-name')).trim() !== names.zashiki) errors.push('last result wrong');
  if ((await state(p)).xp !== xpAfter2) errors.push('xp changed by viewing last');

  // ============ 2. 友だちから届いた診断リンク ============
  const fctx = await newCtx();
  const f = await fctx.newPage();
  watch(f, 'friend');
  await f.goto(BASE + '#shindan?r=namazu');
  await f.waitForTimeout(900);
  if (await sheetOpen(f)) errors.push('intro opened on arrival link');
  const fn = await f.$('.sd-friend-name');
  if (!fn || (await fn.textContent()) !== names.namazu) errors.push('friend landing name');
  if ((await f.evaluate(() => location.hash)) !== '#shindan') errors.push('query not cleared ' + await f.evaluate(() => location.hash));
  await shot(f, '05-friend');
  // 診断をはじめても、友だちの看板は消えない（やめると戻る）
  await f.click('[data-act="sdStart"]'); await f.waitForTimeout(200);
  await f.click('[data-act="sdQuit"]'); await f.waitForTimeout(200);
  if (!(await f.$('.sd-friend-name'))) errors.push('friend landing lost after quit');
  // おかしな妖怪名は、ふつうの入口に
  await f.evaluate(() => { location.hash = 'home'; }); await f.waitForTimeout(200);
  await f.evaluate(() => { location.hash = 'shindan?r=<b>x</b>'; }); await f.waitForTimeout(300);
  if (await f.$('.sd-friend-name')) errors.push('invalid friend id accepted');
  if (!(await f.$('.sd-crowd'))) errors.push('invalid friend id: landing missing');
  await fctx.close();

  // ============ 3. 届いた漫才：舞台で上演 ============
  const show = { t: '会議で言葉につまった。みんなにあきれられた', y: ['satori'], k: [['evidence', '首をかしげた人は、ひとりだけ']], o: 'つまったのは事実。あきれられたかは、わからない', f: '' };
  const mctx = await newCtx();
  const m = await mctx.newPage();
  watch(m, 'manzai-link');
  await m.goto(BASE + '#play?n=' + enc(show));
  await m.waitForSelector('.stage', { timeout: 4000 });
  const title = await m.textContent('.stage-title');
  if (!title.includes('届いたネタ') || !title.includes('ツッコミ担当')) errors.push('stage title ' + title);
  if (await sheetOpen(m)) errors.push('intro over shared stage');
  let sawThought = false, sawOchi = false;
  for (let i = 0; i < 40; i++) {
    const nx = await m.$('#stNext');
    if (!nx) break;
    const label = (await nx.textContent()).trim();
    const bub = await m.textContent('#stBubble').catch(() => '');
    if (bub.includes('言葉につまった')) sawThought = true;
    if (bub.includes('あきれられたかは')) sawOchi = true;
    if (label === 'つづき') { await m.waitForTimeout(400); await nx.click(); break; }
    await nx.click();
    await m.waitForTimeout(i < 2 ? 1700 : 120);
  }
  if (!sawThought || !sawOchi) errors.push('shared stage lines ' + sawThought + ' ' + sawOchi);
  await m.waitForSelector('.arrive', { timeout: 3000 }).catch(() => errors.push('arrival sheet missing'));
  await shot(m, '06-arrive');
  let MS = await state(m);
  if (MS.scripts.length !== 0) errors.push('shared show saved as script');
  await m.click('[data-act="arriveGo"][data-to="manzai"]');
  await m.waitForTimeout(500);
  if ((await m.evaluate(() => location.hash)) !== '#manzai') errors.push('arrive → manzai failed');
  MS = await state(m);
  if (!MS.profile.seenIntro) errors.push('arrive did not mark intro');
  // 危ない言葉の入ったリンク・こわれたリンクは、上演しない
  await m.evaluate(() => { location.hash = 'home'; }); await m.waitForTimeout(200);
  const risky = Object.assign({}, show, { o: '消えたい' });
  await m.evaluate(h => { location.hash = h; }, 'play?n=' + enc(risky)); await m.waitForTimeout(500);
  if (await m.$('.stage')) errors.push('risky shared show played');
  if (!(await m.textContent('#toast').catch(() => '')).includes('ひらけません')) {
    const tt = await m.evaluate(() => document.body.innerText.includes('ひらけませんでした'));
    if (!tt) errors.push('risky link toast missing');
  }
  await m.evaluate(() => { location.hash = 'play?n=@@@'; }); await m.waitForTimeout(500);
  if (await m.$('.stage')) errors.push('broken link played');
  const bad = Object.assign({}, show, { y: ['daitengu'] });
  await m.evaluate(h => { location.hash = h; }, 'play?n=' + enc(bad)); await m.waitForTimeout(500);
  if (await m.$('.stage')) errors.push('legend yokai link played');
  await mctx.close();

  // ============ 4. 自分の漫才をシェア（オチのカード・ボケは入れない初期値） ============
  await p.evaluate(k => {
    const s = JSON.parse(localStorage.getItem(k));
    s.scripts.push({ id: 'sh1', date: new Date().toISOString(), emotion: 'fuan', emoBefore: 50, situation: '', thought: '返信が来ない。きっと嫌われた', beliefBefore: 70, beliefAfter: null, yokai: ['satori'], tk: [{ id: 'evidence', a: '忙しいだけかも' }, { id: 'friend', a: '友だちなら、気にしすぎと言う' }], newThought: '返信はまだ。理由は、まだわからない', fx: '' });
    s.scripts.push({ id: 'sh2', date: new Date().toISOString(), emotion: 'fuan', emoBefore: 50, situation: '', thought: 'もうだめだ', beliefBefore: 70, beliefAfter: null, yokai: ['nurikabe'], tk: [{ id: 'evidence', a: 'a' }], newThought: '消えたい', fx: '' });
    localStorage.setItem(k, JSON.stringify(s));
  }, KEY);
  await p.reload(); await p.waitForTimeout(500);
  await p.evaluate(() => { location.hash = 'neta'; }); await p.waitForTimeout(400);
  await p.click('[data-act="netaOpen"][data-id="sh1"]'); await p.waitForTimeout(400);
  await p.click('.sheet-wrap.open [data-act="shareScript"]');
  await p.waitForSelector('#shPrev img.sh-img', { timeout: 8000 });
  if (await p.$eval('#shToggle', c => c.checked)) errors.push('boke toggle on by default');
  let txt = await p.textContent('#shText');
  if (txt.includes('嫌われた') || !txt.includes('理由は、まだわからない')) errors.push('manzai share text ' + txt);
  const src1 = await p.$eval('#shPrev img', i => i.src);
  await p.click('.toggle:has(#shToggle)'); await p.waitForTimeout(150);
  await p.waitForFunction(s => { const i = document.querySelector('#shPrev img'); return i && i.src !== s; }, src1, { timeout: 8000 }).catch(() => errors.push('card not redrawn on toggle'));
  await shot(p, '07-manzai-share');
  await p.click('[data-act="shCopy"]'); await p.waitForTimeout(300);
  const mclip = await p.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  const mm = mclip.match(/\/s\/manzai\.html\?openExternalBrowser=1#n=([A-Za-z0-9_-]+)/);
  if (!mm) errors.push('manzai link missing ' + mclip);
  else {
    const d = dec(mm[1]);
    if (d.t !== '返信が来ない。きっと嫌われた' || d.o !== '返信はまだ。理由は、まだわからない' || d.y[0] !== 'satori' || d.k.length !== 2 || d.k[0][0] !== 'evidence') errors.push('manzai payload ' + JSON.stringify(d));
    if (JSON.stringify(d).includes((await state(p)).profile.name)) errors.push('stage name leaked into link');
    await closeSheets(p);
    // 送る前に、自分でも観られる（観ても、ようこそは出ない・記録はふえない）
    const before = (await state(p)).scripts.length;
    await p.evaluate(h => { location.hash = h; }, 'play?n=' + mm[1]);
    await p.waitForSelector('.stage', { timeout: 3000 });
    if (!(await p.textContent('.stage-title')).includes('ツッコミ担当')) errors.push('own link title');
    await p.click('[data-act="stageClose"]'); await p.waitForTimeout(500);
    if (await sheetOpen(p)) errors.push('arrive shown to existing user on close');
    if ((await state(p)).scripts.length !== before) errors.push('own link added script');
  }
  // 危ない言葉の入ったネタは、シェアの代わりに休憩所
  await p.evaluate(() => { location.hash = 'neta'; }); await p.waitForTimeout(400);
  await p.click('[data-act="netaOpen"][data-id="sh2"]'); await p.waitForTimeout(400);
  const sh2btn = await p.$('.sheet-wrap.open [data-act="shareScript"]');
  if (sh2btn) { await sh2btn.click(); await p.waitForTimeout(400); if (!(await p.$('.sheet-wrap.open .sos'))) errors.push('risky script share did not open SOS'); if (await p.$('.sh-sheet')) errors.push('risky script share sheet opened'); }
  await closeSheets(p);
  S = await state(p);
  if (S.shares.manzai !== 1) errors.push('manzai share count ' + JSON.stringify(S.shares));

  // ============ 5. 妄想大喜利：今日のお題 → シェア ============
  await p.evaluate(() => { location.hash = 'moso'; }); await p.waitForTimeout(400);
  const odai = await p.evaluate(() => { const l = KY_DATA.MOSO.odai; const d = new Date(); return l[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % l.length]; });
  if ((await p.textContent('.ms-odai-t')) !== odai) errors.push('odai mismatch');
  await p.click('[data-act="msOdai"]');
  await p.waitForSelector('#msOwnIn');
  if ((await p.textContent('#msFact p')) !== odai) errors.push('odai seed not set');
  for (const t of ['気まずくなる', '職場で孤立する']) { await p.fill('#msOwnIn', t); await p.click('#msOwnForm button[type="submit"]'); await p.waitForTimeout(250); }
  await p.click('[data-act="msStop"]'); await p.waitForTimeout(300);
  await p.click('#msRew'); await p.waitForSelector('.ms-end', { timeout: 6000 });
  if (!(await p.$('[data-act="msShare"]'))) errors.push('moso share button missing');
  await p.click('[data-act="msShare"]');
  await p.waitForSelector('#shPrev img.sh-img', { timeout: 8000 });
  await shot(p, '08-moso-share');
  await p.click('[data-act="shCopy"]'); await p.waitForTimeout(300);
  const oclip = await p.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  const om = oclip.match(/\/s\/moso\.html\?openExternalBrowser=1#m=([A-Za-z0-9_-]+)/);
  if (!om) errors.push('moso link missing');
  else {
    const d = dec(om[1]);
    if (d.s !== odai || d.t.length !== 2 || d.t[1] !== '職場で孤立する' || d.d !== todayKey()) errors.push('moso payload ' + JSON.stringify(d));
  }
  if (!oclip.includes('#妄想大喜利')) errors.push('moso share text');
  await closeSheets(p);
  await p.click('[data-act="msClose"]'); await p.waitForTimeout(300);
  S = await state(p);
  if (S.moso.kaze[0].seed !== odai) errors.push('odai kaze not recorded');

  // ---- 届いた妄想を見物する（記録はふえない） ----
  const octx = await newCtx();
  const o = await octx.newPage();
  watch(o, 'moso-link');
  await o.goto(BASE + '#moso?m=' + enc({ s: '返信がまだない', t: ['嫌われたかも', '明日から気まずい', 'たぬきに相談する'] }));
  await o.waitForSelector('.ms-ov', { timeout: 4000 });
  if (!(await o.textContent('.ms-title')).includes('届いた妄想')) errors.push('shared moso title');
  for (let i = 0; i < 3; i++) { await o.click('#msGo'); await o.waitForTimeout(200); }
  await o.waitForSelector('#msRew', { timeout: 4000 });
  await o.click('#msRew');
  await o.waitForSelector('[data-act="msSame"]', { timeout: 6000 });
  await shot(o, '09-moso-shared');
  let OS = await state(o);
  if ((OS.moso && OS.moso.kaze || []).length) errors.push('shared moso recorded');
  await o.click('[data-act="msSame"]');
  await o.waitForSelector('#msOwnIn');
  if ((await o.textContent('#msFact p')) !== '返信がまだない') errors.push('same odai seed');
  await o.click('[data-act="msClose"]'); await o.waitForTimeout(300);
  await octx.close();

  // ============ 6. 指南所：場面の入口と、今日のひと指南 ============
  await p.evaluate(() => { location.hash = 'shinan'; }); await p.waitForTimeout(400);
  if ((await p.$$('.sn-bamen')).length !== 6) errors.push('scene chips ' + (await p.$$('.sn-bamen')).length);
  if (!(await p.$('.hito-shinan.in-hub'))) errors.push('hito in hub missing');
  if (!(await p.$('.sn-mood[data-id="futsu"]')) || !(await p.$('.sn-mood[data-id="ii"]'))) errors.push('neutral moods missing');
  await p.click('.sn-bamen[data-id="neru"]'); await p.waitForTimeout(200);
  const neru = await p.$$eval('#snPicks .sn-card', b => b.map(x => x.dataset.id + ':' + (x.dataset.scene || '')));
  if (neru.join(',') !== 'sugiru:neru,nafuda:neru,478:neru') errors.push('neru picks ' + neru);
  await p.click('.sn-mood[data-id="futsu"]'); await p.waitForTimeout(200);
  if (await p.$('.sn-bamen.on')) errors.push('scene still selected after mood');
  const futsu = await p.$$eval('#snPicks .sn-card', b => b.map(x => x.dataset.mood || ''));
  if (futsu.length !== 3 || futsu.some(x => x !== 'futsu')) errors.push('futsu picks ' + futsu);
  await shot(p, '10-shinan', true);
  // 場面からはじめると、記録に場面が残る（呼吸の指南を最後まで）
  await p.click('.sn-bamen[data-id="neru"]'); await p.waitForTimeout(200);
  await p.click('#snPicks .sn-card[data-id="nafuda"]'); await p.waitForTimeout(400);
  if (!(await p.$('.sheet-wrap.open [data-act="snGo"][data-scene="neru"]'))) errors.push('pre sheet scene missing');
  await closeSheets(p);
  await p.click('.tab[data-tab="home"]'); await p.waitForTimeout(400);
  await p.evaluate(() => { const h = document.querySelector('.hito-shinan'); if (h) h.scrollIntoView({ block: 'center' }); });
  await shot(p, '12-home');
  const hito = await p.$('.hito-shinan:not(.in-hub) .hito-main');
  if (!hito) errors.push('hito card missing on home');
  else {
    const hk = await p.textContent('.hito-k');
    if (!/今日のひと指南・(朝|昼|夜)/.test(hk)) errors.push('hito label ' + hk);
    await hito.click(); await p.waitForTimeout(500);
    const pre = await p.$('.sheet-wrap.open [data-act="snGo"]');
    if (pre) { if (!(await pre.getAttribute('data-scene'))) errors.push('hito pre without scene'); await pre.click(); await p.waitForTimeout(400); }
    if (!(await p.$('.sn-ov'))) errors.push('hito did not start a guide');
    await p.click('[data-act="snClose"]'); await p.waitForTimeout(300);
  }

  // ============ 7. 楽屋：友だちに教える／ホーム画面に置く ============
  await p.click('.gakuya-btn'); await p.waitForTimeout(400);
  if (!(await p.$('.invite'))) errors.push('invite panel missing');
  await p.click('[data-act="inviteApp"]');
  await p.waitForSelector('#shPrev img.sh-img', { timeout: 8000 });
  await closeSheets(p);
  await p.click('[data-act="inviteShindan"]'); await p.waitForTimeout(300);
  if (await p.$('#shPrev')) errors.push('text-only share shows preview');
  if (!(await p.textContent('#shUrl')).includes('/s/shindan.html')) errors.push('invite shindan url');
  await closeSheets(p);
  // ホーム画面に置く案内（ブラウザが置ける合図を出したときだけ）
  await p.click('.tab[data-tab="home"]'); await p.waitForTimeout(300);
  if (await p.$('.install-card')) errors.push('install card without prompt');
  await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => {}; e.userChoice = Promise.resolve({ outcome: 'dismissed' }); window.dispatchEvent(e); });
  await p.waitForTimeout(300);
  if (!(await p.$('.install-card'))) errors.push('install card missing after prompt');
  await p.click('[data-act="installHide"]'); await p.waitForTimeout(200);
  if (await p.$('.install-card')) errors.push('install card not hidden');
  if (!(await state(p)).profile.installHide) errors.push('installHide not saved');
  await overflow(p, 'home390');

  // ============ 8. 320px：はみ出さない ============
  const nctx = await newCtx(320);
  const n = await nctx.newPage();
  watch(n, 'narrow');
  await n.goto(BASE + '#shindan?r=bekibouzu'); await n.waitForTimeout(700);
  await overflow(n, 'shindan-friend320');
  await n.click('[data-act="sdStart"]'); await n.waitForTimeout(200);
  await overflow(n, 'shindan-q320');
  for (let i = 0; i < 12; i++) { await n.click(i % 3 === 0 ? '.sd-a2' : '.sd-a1'); await n.waitForTimeout(200); }
  await n.waitForSelector('.sd-res'); await overflow(n, 'shindan-res320');
  await shot(n, '11-res320', true);
  await n.click('[data-act="sdShare"]'); await n.waitForSelector('#shPrev img.sh-img', { timeout: 8000 });
  await overflow(n, 'share320');
  await closeSheets(n);
  for (const v of ['moso', 'shinan', 'home', 'gakuya']) { await n.evaluate(h => { location.hash = h; }, v); await n.waitForTimeout(350); await overflow(n, v + '320'); }
  await nctx.close();

  await browser.close();
  if (errors.length) { console.log('ERRORS:\n' + errors.join('\n')); process.exit(1); }
  console.log('ALL OK');
})();
