// 右下角插花入口小考：從不同地方進來、上下滑、換頁、彈窗、手機，花都要一枝一枝插、不擋東西。
//   TEST_BASE=http://127.0.0.1:8080 node tools/test_flower_entry.cjs   （設 SHOT_DIR 會存截圖）
const {chromium} = require('C:/Users/Riva/AppData/Roaming/npm/node_modules/playwright');
const base = process.env.TEST_BASE || 'http://127.0.0.1:8080', shots = process.env.SHOT_DIR;
const W = ms => new Promise(r => setTimeout(r, ms));
let bad = 0;
const ok = (c, name, info) => { if (!c) bad++; console.log((c ? '過　' : '沒過') + ' ' + name + (info === undefined ? '' : '　' + JSON.stringify(info))); };

(async () => {
  const browser = await chromium.launch();
  const local = new URL(base).host;
  async function open(path, o = {}) {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 800}, ...o});
    await ctx.route('**/*', r => new URL(r.request().url()).host === local ? r.continue() : r.abort());
    const pg = await ctx.newPage(); pg.errs = []; pg.on('pageerror', e => pg.errs.push(String(e)));
    await pg.goto(base + path, {waitUntil: 'load'}); await W(2500); return pg;
  }
  const st = pg => pg.evaluate(() => { const e = document.querySelector('.fe'); if (!e) return null; const c = e.querySelector('.chip'), r = c.getBoundingClientRect();
    return {show: e.classList.contains('show'), n: e.querySelectorAll('.f.on').length, text: c.textContent, right: Math.round(innerWidth - r.right), bottom: Math.round(innerHeight - r.bottom), font: +(parseFloat(getComputedStyle(c).fontSize) * (parseFloat(getComputedStyle(e).getPropertyValue('--s')) || 1)).toFixed(1)}; });
  // 一直滾，記下每次枝數改變；回傳一次多幾枝的最大值
  async function roll(pg, dy, times, gap = 60) { const seq = [(await st(pg)).n]; for (let i = 0; i < times; i++) { await pg.mouse.wheel(0, dy); await W(gap); const n = (await st(pg)).n; if (n !== seq.at(-1)) seq.push(n); } for (let i = 0; i < 23; i++) { await W(100); const n = (await st(pg)).n; if (n !== seq.at(-1)) seq.push(n); } return seq; }
  const steps = q => q.every((n, i) => !i || n === q[i - 1] + 1);
  const shot = (pg, n) => shots && pg.screenshot({path: `${shots}/${n}.png`});
  const site = async (pg, sel = '#g-skip') => { await pg.mouse.move(400, 400); await pg.click(sel); await W(4200); };
  // 花瓶看得到的部分有沒有壓到頁尾連結
  const hitsFooter = pg => pg.evaluate(() => { const e = document.querySelector('.fe'); if (!e.classList.contains('show')) return []; const b = [...e.querySelectorAll('.chip,.v,.f.on')].map(x => x.getBoundingClientRect());
    return [...document.querySelectorAll('footer a')].filter(a => { const r = a.getBoundingClientRect(); return r.width && b.some(k => k.left < r.right && r.left < k.right && k.top < r.bottom && r.top < k.bottom); }).map(a => a.textContent); });

  let pg = await open('/');
  ok(!(await st(pg)).show, '花園開場時不出現'); await site(pg);
  let s = await st(pg); ok(s.show && s.n === 0 && s.text === '往下讀，花漸成束', '直接進站：空瓶開始', s); await shot(pg, '01_最上面');
  let q = await roll(pg, 120, 75); ok(steps(q) && q.at(-1) === 4, '從最上面往下滑：一枝一枝插到滿', q);
  ok((await st(pg)).text === '換你插一束', '滿了換成「換你插一束」'); await shot(pg, '02_最下面');
  ok(!(await hitsFooter(pg)).length, '滑到底不擋頁尾連結', await hitsFooter(pg));
  q = await roll(pg, -300, 10); ok((await st(pg)).n === 4, '往回滑：花留在瓶裡');
  await pg.click('#navLogo'); await W(2500); ok(!(await st(pg)).show, '按標誌回花園：收起來');
  ok(!pg.errs.length, '沒有程式錯誤', pg.errs); await pg.context().close();

  for (const [i, name] of ['關於我們', '我們做的事', '我們開過的花', '找川花說話'].entries()) {
    pg = await open('/'); await pg.mouse.move(400, 400); await pg.waitForFunction(i => document.querySelectorAll('#garden .g-flower')[i].classList.contains('bloomed'), i); await W(1300); await pg.locator('#garden .g-flower').nth(i).click(); await W(5200);
    s = await st(pg); const y = await pg.evaluate(() => +(scrollY / (document.scrollingElement.scrollHeight - innerHeight)).toFixed(2));
    ok(s.show && s.n === 0, `花園點「${name}」：空瓶開始`, {位置: y, 枝: s.n, 出現: s.show});
    q = await roll(pg, 100, i === 3 ? 12 : 80); ok(steps(q) && q.at(-1) === 4, `　接著往下滑：一枝一枝插滿`, q); if (i === 3) { await shot(pg, '03_從找川花說話'); ok(!(await hitsFooter(pg)).length, '　不擋頁尾', await hitsFooter(pg)); }
    await pg.context().close();
  }
  pg = await open('/courses/'); s = await st(pg); ok(s.show && s.n === 0, '直接打開中間那一區的網址：空瓶開始', s);
  q = await roll(pg, -120, 45); ok(steps(q) && q.at(-1) >= 3, '從中間往上滑也會插', q); await pg.context().close();

  for (const p of ['/services/ads/', '/notes/ai-receipt-photo-bookkeeping/', '/services/', '/ai/', '/notes/', '/studio/', '/policy/']) {
    pg = await open(p); s = await st(pg); const room = await pg.evaluate(() => { const f = document.getElementById('feature'), t = document.getElementById('studio'), b = f.classList.contains('open') ? f : t.classList.contains('open') ? t : document.scrollingElement; return b.scrollHeight - b.clientHeight - b.scrollTop; });
    ok(s.show && s.n === 0, `直接打開 ${p}：有出現、空瓶`, {剩下可滑: Math.round(room), 枝: s.n});
    await pg.mouse.move(500, 400); q = await roll(pg, 140, Math.min(160, Math.ceil(room / 140) + 2), 45); ok(steps(q) && q.at(-1) === 4, `　滑到底插滿`, q); if (p === '/notes/ai-receipt-photo-bookkeeping/') await shot(pg, '04_筆記頁');
    ok(!pg.errs.length, '　沒有程式錯誤', pg.errs); await pg.context().close();
  }

  pg = await open('/services/ads/'); await pg.mouse.move(500, 400); let g = 0; while ((await st(pg)).n < 2 && g++ < 120) { await pg.mouse.wheel(0, 120); await W(60); }
  await W(700); const keep = (await st(pg)).n; await pg.reload(); await W(3000); ok((await st(pg)).n === keep, '重新整理：花還在', [keep, (await st(pg)).n]);
  await pg.goto(base + '/notes/ai-receipt-photo-bookkeeping/'); await W(3000); ok((await st(pg)).n === keep, '換到另一頁：花還在', (await st(pg)).n);
  await pg.goBack(); await W(3000); ok((await st(pg)).n === keep && (await st(pg)).show, '按上一頁：花還在', await st(pg)); await pg.context().close();

  for (const p of ['/ai/quote/', '/quiz/']) { pg = await open(p); if ((await pg.title()).length) ok(!(await st(pg)).show, `${p} 填寫中：收起來`); await pg.context().close(); }

  pg = await open('/'); await site(pg); await pg.mouse.move(400, 400); await pg.evaluate(() => scrollTo({top: 99999, behavior: 'instant'})); await W(2600);
  const jumpN = await st(pg); ok(jumpN.n <= 4, '一口氣拉到底：照順序補插', jumpN.n); await pg.context().close();

  pg = await open('/about/'); await pg.mouse.move(400, 400); const before = (await st(pg)).n; await pg.click('#navLinks a[href="#contact"]'); await W(3500);
  s = await st(pg); ok(s.n === before, '上方選單跳到「找川花說話」：不會一次冒出來', {前: before, 後: s.n}); await pg.context().close();

  pg = await open('/services/ads/'); const hit = await pg.evaluate(() => { const e = document.querySelector('.fe'), r = e.getBoundingClientRect(); const a = document.elementFromPoint(r.left + 12, r.top + 12), v = e.querySelector('.v').getBoundingClientRect(), b = document.elementFromPoint(v.left + v.width / 2, v.top + v.height / 2); return [!!(a && a.closest('.fe')), !!(b && b.closest('.fe'))]; });
  ok(!hit[0] && hit[1], '旁邊空白點得到後面，花瓶本身點得到', hit);
  const [pop] = await Promise.all([pg.context().waitForEvent('page'), pg.click('.fe .v >> nth=1')]); await W(500); ok(true, '點花瓶開新分頁'); ok(await pg.getAttribute('.fe', 'href') === 'https://game.riverflower2025.com/', '　網址是插花遊戲'); await pop.close(); await pg.context().close();

  for (const [name, vp] of [['手機直拿', {width: 375, height: 812}], ['小手機', {width: 320, height: 568}], ['手機橫拿', {width: 844, height: 390}], ['平板', {width: 768, height: 1024}], ['小筆電', {width: 1024, height: 700}], ['大螢幕', {width: 1920, height: 1080}]]) {
    pg = await open('/about/', {viewport: vp, hasTouch: vp.width < 800, isMobile: vp.width < 900});
    s = await st(pg); ok(s.show && s.right >= 0 && s.bottom >= 0 && s.font >= 12, `${name}：在畫面內、字看得清`, s);
    const wide = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(wide <= 0, '　沒有把畫面撐寬', wide);
    if (vp.width < 900) { const b = pg.locator('#burger'); if (await b.isVisible()) { await b.click(); await W(900); ok(!(await st(pg)).show, '　打開選單：收起來'); await pg.evaluate(() => document.getElementById('navClose').click()); await W(900); ok((await st(pg)).show, '　關掉選單：回來'); } }
    await shot(pg, '05_' + name + '_上');
    for (let i = 0; i < 400; i++) { const end = await pg.evaluate(() => { dispatchEvent(new Event('touchmove')); scrollBy({top: 220, behavior: 'instant'}); return scrollY + innerHeight >= document.scrollingElement.scrollHeight - 2; }); await W(25); if (end) break; } await W(2600);
    s = await st(pg); ok(s.n === 4, '　滑到底插滿', s); ok(!(await hitsFooter(pg)).length, '　不擋頁尾連結', await hitsFooter(pg)); await shot(pg, '06_' + name + '_底'); await pg.context().close();
  }
  pg = await open('/about/', {reducedMotion: 'reduce'}); ok((await st(pg)).show, '「減少動態」設定下也正常'); await pg.context().close();
  { const ctx = await browser.newContext({viewport: {width: 1280, height: 800}}); await ctx.route('**/*', r => { const u = new URL(r.request().url()); return u.host !== local || u.pathname.includes('v-lily') ? r.abort() : r.continue(); }); pg = await ctx.newPage(); await pg.goto(base + '/about/'); await W(2500); ok(await pg.locator('.fe').count() === 0, '有一張圖壞掉：整組不出現，不會看到破圖'); await ctx.close(); }
  await browser.close(); console.log(bad ? `\n有 ${bad} 項沒過` : '\n全部通過'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
