// ココロ寄席 ― シェア用の中継ページと、見出しの絵をつくる
// 使い方: node tools/build-share-pages.mjs
//   s/<名前>.html と s/img/<名前>.jpg（1200×630）、アプリ本体の icons/og.jpg を書き出します。
//   妖怪の名前や絵を変えたら、もう一度実行してください。必要なもの：Playwright とネット接続（文字の形を読みこむため）。
// 中継ページは、SNS に見出しの絵を見せてから、すぐアプリ本体へ移ります。
//   漫才・妄想の中身は、アドレスの # より後ろのまま渡すので、サーバーには届きません。
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://shsh22222.github.io/261104/';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
mkdirSync(join(root, 's', 'img'), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(pathToFileURL(join(root, 'index.html')).href);
const ys = await page.evaluate(() => {
  const D = window.KY_DATA, A = window.KY_ART;
  const ids = D.SHINDAN.qs.map(q => q.y).concat(D.SHINDAN.calm);
  return { list: ids.map(id => { const y = D.yokaiById[id]; return { id, name: y.name, dist: y.distortion, kuchi: (y.kuchiguse || [])[0] || '', svg: A.yokai(id, id === D.SHINDAN.calm ? 'happy' : 'smug') }; }), you: A.you('happy'), satori: A.yokai('satori', 'smug'), namazu: A.yokai('namazu', 'smug'), nurikabe: A.yokai('nurikabe', 'smug') };
});

const go = (view, key) => key ? `'../#${view}'+(m?'?${key}='+m[1]:'')` : `'../#${view}'`;
const items = [
  ...ys.list.map(y => ({ file: y.id, title: `友だちの頭には、${y.name}が住んでいました`, desc: 'あなたの頭には、だれが？ 12問・40秒の妖怪診断。遊びの診断で、医学的な診断ではありません。', to: `'../#shindan?r=${y.id}'`,
    k: '友だちの頭には、', big: y.name, s: 'が住んでいました', b: 'あなたの頭には、だれが？　妖怪診断・40秒', art: y.svg, bg: ['#28326a', '#0c1025'] })),
  { file: 'shindan', title: '妖怪診断｜あなたの頭に住む妖怪は？', desc: '12問・40秒。いちばんよく出てくる「看板妖怪」と、頭の中の一座の番付がわかります。遊びの診断です。', to: go('shindan'),
    k: '12問・40秒の妖怪診断', big: 'あなたの頭に\n住む妖怪は？', s: '', b: '登録なし・広告なし・無料', art: ys.namazu, bg: ['#28326a', '#0c1025'] },
  { file: 'manzai', title: '友だちから、漫才が届きました', desc: '頭の中のネガティブなセリフを、妖怪のボケにしてツッコむ。1分の漫才が、舞台で始まります。', to: go('play', 'n'), hash: 'n',
    k: 'ココロ寄席の漫才便', big: '友だちから、\n漫才が届きました', s: '', b: 'タップで開演・約1分', art: ys.satori, bg: ['#5a3515', '#120f0b'] },
  { file: 'kyo', title: '友だちから、一席届きました｜頭の中長屋', desc: '考えは、店子。大家は、あなた。毎日ひとつ話が進む、妖怪たちの連続ばなし。約1分。', to: go('kyo', 'e'), hash: 'e',
    k: '連続ばなし', big: '頭の中長屋', s: '考えは、店子。大家は、あなた。', b: 'ツッコむと、オチが変わる・約1分', art: ys.namazu, bg: ['#2f4a5a', '#0d1418'] },
  { file: 'moso', title: '友だちの妄想が、届きました', desc: '小さな事実から、頭はどこまで物語をふくらませる？ 見物したら、同じお題で、あなたも。', to: go('moso', 'm'), hash: 'm',
    k: 'ココロ寄席の妄想大喜利', big: '友だちの妄想を、\n見物しませんか', s: '', b: '最後は、カーン。そして、巻き戻し', art: ys.nurikabe, bg: ['#3d1d44', '#130915'] }
];
const card = c => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Potta+One&family=Zen+Maru+Gothic:wght@500;700&display=swap"><style>
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;color:#f6efdf;font:700 34px "Zen Maru Gothic",sans-serif;background:radial-gradient(90% 90% at 28% 40%,${c.bg[0]},${c.bg[1]})}
.m{height:26px;background:repeating-linear-gradient(90deg,#17140f 0 80px,#b4471c 80px 160px,#1b6a4f 160px 240px)}.a{position:absolute;left:56px;top:110px;width:400px;height:400px}.a svg{width:100%;height:100%}
.t{position:absolute;left:490px;right:44px;top:26px;bottom:104px;display:flex;flex-direction:column;justify-content:center;gap:14px}.g{font:400 ${Math.min(88, Math.floor(640 / Math.max(...c.big.split('\n').map(l => l.length))))}px/1.3 "Potta One",sans-serif;color:#ffd98a;white-space:pre}
.b{font-size:28px;opacity:.85;margin-top:8px}.f{position:absolute;left:56px;right:44px;bottom:34px;display:flex;justify-content:space-between;align-items:baseline;font-size:26px}.f b{font:400 42px "Potta One"}</style>
<div class="m"></div><div class="a">${c.art}</div><div class="t"><p>${esc(c.k)}</p><p class="g">${esc(c.big)}</p>${c.s ? `<p>${esc(c.s)}</p>` : ''}<p class="b">${esc(c.b)}</p></div><div class="f"><b>ココロ寄席</b><span>頭の中のボケに、ツッコミを。</span></div>`;
const shoot = async (c, path) => {
  await page.setContent(card(c), { waitUntil: 'networkidle' });
  const ok = await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('88px "Potta One"', 'あ'); });
  if (!ok) throw new Error('文字の形を読みこめませんでした（ネット接続を確かめてください）');
  await page.screenshot({ path, type: 'jpeg', quality: 84 });
};
for (const c of items) {
  await shoot(c, join(root, 's', 'img', c.file + '.jpg'));
  writeFileSync(join(root, 's', c.file + '.html'), `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.title)}</title>
<meta name="description" content="${esc(c.desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ココロ寄席">
<meta property="og:title" content="${esc(c.title)}">
<meta property="og:description" content="${esc(c.desc)}">
<meta property="og:url" content="${SITE}s/${c.file}.html">
<meta property="og:image" content="${SITE}s/img/${c.file}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script>${c.hash ? `var m=location.hash.match(/^#${c.hash}=([A-Za-z0-9_-]+)$/);` : ''}location.replace(${c.to});</script>
</head>
<body style="font-family:sans-serif;text-align:center;padding:40px 16px;background:#120f0b;color:#f3ead6">
<p>${esc(c.title)}</p>
<p><a href="../" style="color:#e8b54e">ココロ寄席をひらく</a></p>
</body>
</html>
`);
}
await shoot({ k: 'スマホの中の、ちいさな寄席', big: '頭の中のボケに、\nツッコミを。', s: '', b: '妖怪漫才・妖怪診断・妄想大喜利　登録なし・無料', art: ys.satori, bg: ['#5a3515', '#120f0b'] }, join(root, 'icons', 'og.jpg'));
await browser.close();
console.log('wrote', items.length, 'pages');
