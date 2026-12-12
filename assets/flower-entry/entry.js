/* 右下角插花入口：往下讀，花一枝一枝插進瓶子，點了開插花遊戲。
   進度從客人進來的地方開始算；點選單跳到別處不算在讀；插好的花留在瓶裡（換頁也留著，關掉分頁才重來）。 */
(() => {
  'use strict';
  const I = '/assets/flower-entry/', KEY = 'ch_flower_entry';
  const $ = id => document.getElementById(id);
  const garden = $('garden'), feature = $('feature'), consult = $('consult'), studio = $('studio'), menu = $('navLinks'), footer = document.querySelector('footer');
  // 照插進去的順序：[圖, 往右斜幾度, 高度, 疊在第幾層]
  const STEMS = [['v-lily', -5, 166, 3], ['v-gyp', -25, 128, 1], ['v-blue', 33, 118, 4], ['v-gyp', 13, 150, 2]];
  const N = STEMS.length;
  const el = document.createElement('a');
  el.className = 'fe'; el.href = 'https://game.riverflower2025.com/'; el.target = '_blank'; el.rel = 'noopener';
  el.setAttribute('aria-label', '來玩川花插花遊戲（開新分頁）');
  el.innerHTML = `<img class="v" src="${I}vase-pink-back.webp" alt="">` +
    STEMS.map(([f, r, h, z]) => `<img class="f" style="--r:${r}deg;height:${h}px;z-index:${z}" src="${I}${f}.webp" alt="">`).join('') +
    `<img class="v" style="z-index:5" src="${I}vase-pink-front.webp" alt=""><span class="chip" style="z-index:6"></span>`;
  const flowers = [...el.querySelectorAll('.f')], chip = el.querySelector('.chip');

  let shown = 0;                                     // 已經插進瓶子幾枝
  try { shown = Math.min(N, Math.max(0, parseInt(sessionStorage.getItem(KEY), 10) || 0)); } catch (_) {}
  let ready = false, pageNow = '';
  let goal = shown, had = shown;                     // 這一段路開始前已經有幾枝
  let box = null, y0 = 0, need = 1, went = 0, jumping = true, calm = 0, tick = 0, rest = 0, lastHey = 0;

  function paint() {
    flowers.forEach((f, i) => f.classList.toggle('on', i < shown));
    chip.textContent = shown === 0 ? '往下讀，花漸成束' : shown < N ? `插了 ${shown} 枝` : '換你插一束';
    el.classList.toggle('full', shown === N);
  }
  function insert() {                                // 滑再快也是一枝一枝插
    if (tick || shown >= goal || !ready || !inside() || busy()) return;
    shown++; paint();
    try { sessionStorage.setItem(KEY, shown); } catch (_) {}
    tick = setTimeout(() => { tick = 0; insert(); }, 450);
  }

  const open = e => !!e && e.classList.contains('open');
  const inside = () => open(feature) || open(studio) || !garden || garden.classList.contains('out') || getComputedStyle(garden).visibility === 'hidden';
  // 現在客人真正在滑的是哪一層
  const layer = () => open(feature) ? feature : open(studio) ? studio : document.scrollingElement;
  // 填詢價單、預約、做測驗、打開手機選單時先收起來
  const busy = () => open(consult) || open(menu) || (open(feature) && feature.dataset.page === 'quote');
  function lift() {                                  // 頁尾出現時，花瓶站到頁尾上面，不擋連結；站不下就收起來
    let up = 0;
    if (footer && layer() === document.scrollingElement) {
      const base = parseFloat(getComputedStyle(el).bottom) || 0;
      up = Math.max(0, innerHeight - footer.getBoundingClientRect().top - base + 6);
    }
    el.classList.toggle('foot', up > 0); el.style.setProperty('--up', up + 'px');
    const s = parseFloat(getComputedStyle(el).getPropertyValue('--s')) || 1;
    return innerHeight - (parseFloat(getComputedStyle(el).bottom) || 0) - up - 250 * s > 64;
  }
  function refresh() {
    const on = ready && inside() && !busy() && lift();
    if (on === el.classList.contains('show')) return;
    el.classList.toggle('show', on);
    el.tabIndex = on ? 0 : -1; el.setAttribute('aria-hidden', String(!on));
    if (on) { if (jumping) jump(1600); setTimeout(insert, 500); }   // 剛進站會自動捲到那一區，等捲完再開始算
  }

  function startHere() {                             // 把現在的位置當成新的起點
    clearTimeout(calm);
    if (!inside()) { calm = setTimeout(startHere, 600); return; }
    jumping = false; box = layer(); y0 = box.scrollTop; went = 0; had = goal;
    const room = box.scrollHeight - box.clientHeight - y0;
    let way = room;                                  // 主頁的頁尾在手機上很高，要在頁尾之前插完
    if (footer && box === document.scrollingElement) way = Math.min(way, footer.getBoundingClientRect().top - innerHeight * .75);
    need = Math.max(way, innerHeight * .6);
    if (room < 60) { goal = N; insert(); }           // 這一頁沒有路可以往下讀，就自己一枝一枝插完
  }
  function jump(ms) { jumping = true; clearTimeout(calm); calm = setTimeout(startHere, ms > 0 ? ms : 900); }
  const byHand = () => { if (jumping && inside()) startHere(); };
  function onScroll(e) {
    const t = e.target === document ? document.scrollingElement : e.target;
    refresh();
    if (t !== layer() || !inside() || busy()) return;
    clearTimeout(rest); rest = setTimeout(hey, 1300);
    if (t !== box) { jump(); return; }
    if (jumping) { clearTimeout(calm); calm = setTimeout(startHere, 250); return; }
    went += Math.abs(t.scrollTop - y0); y0 = t.scrollTop;
    const left = N - had, p = went / need; let n = 0;
    while (n < left && p >= (left === 1 ? .5 : .1 + n * .72 / (left - 1))) n++;
    if (had + n > goal) { goal = had + n; insert(); }
  }
  function hey() {                                   // 停下來看東西時輕輕動一下，12 秒內不重複
    if (!el.classList.contains('show') || Date.now() - lastHey < 12000) return;
    lastHey = Date.now(); el.classList.add('hey'); setTimeout(() => el.classList.remove('hey'), 1100);
  }

  document.body.appendChild(el); paint(); el.tabIndex = -1; el.setAttribute('aria-hidden', 'true');
  addEventListener('scroll', onScroll, { capture: true, passive: true });
  addEventListener('resize', refresh, { passive: true });
  // 只有會換位置的連結才重算起點；分類、展開這種按鈕照樣算在讀
  const MOVES = 'a[href^="#"],a[data-route],.g-flower,[data-studio],.st-back,#navLogo,#reGarden,#g-skip';
  addEventListener('click', e => { if (e.target.closest && e.target.closest(MOVES)) jump(1200); }, true);
  addEventListener('popstate', () => jump(1200));
  ['wheel', 'touchmove', 'keydown'].forEach(k => addEventListener(k, byHand, { capture: true, passive: true }));
  const mo = new MutationObserver(() => { refresh(); const p = open(feature) ? feature.dataset.page : ''; if (layer() !== box || p !== pageNow) { pageNow = p; jump(); } });
  [garden, feature, consult, studio, menu].forEach(x => x && mo.observe(x, { attributes: true, attributeFilter: ['class', 'data-page'] }));
  jump();
  // 花和瓶子都載好才一起出現；圖壞掉就整組不出現
  Promise.all([...el.querySelectorAll('img')].map(i => i.decode())).then(() => { ready = true; refresh(); setTimeout(refresh, 1200); }, () => el.remove());
})();
