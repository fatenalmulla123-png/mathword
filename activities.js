/* عالم الرياضيات الذكي — الأنشطة التفاعلية (كل نشاط جولات، وبيانات جديدة في كل مرة) */
(function (root) {
  'use strict';
  const MW = root.MW = root.MW || {};
  const { ri, pick, shuffle, toAr, tx, F } = MW;
  const A = MW.ACT = {};

  const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
  const N = n => toAr(F(n));

  /* لوحة أرقام */
  function keypad(host, opts) {
    const k = el(`<div class="keypad"><div class="kp-display m" aria-live="polite"><span class="kp-val"></span><span class="kp-cur">|</span></div><div class="kp-keys">${[7, 8, 9, 4, 5, 6, 1, 2, 3].map(d => `<button data-d="${d}">${toAr(d)}</button>`).join('')}<button data-a="del" class="kp-del" aria-label="مسح">⌫</button><button data-d="0">${toAr(0)}</button><button data-a="ok" class="kp-ok">تَحَقَّقْ</button></div></div>`);
    let val = '';
    const disp = k.querySelector('.kp-val');
    const draw = () => { disp.textContent = toAr(val); opts.onChange && opts.onChange(val); };
    k.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; MW.sfx('tap');
      if (b.dataset.d != null) { if (val.length < (opts.max || 3)) { val = (val === '0' ? '' : val) + b.dataset.d; draw(); } }
      else if (b.dataset.a === 'del') { val = val.slice(0, -1); draw(); }
      else if (b.dataset.a === 'ok' && val !== '') opts.onSubmit(+val, () => { val = ''; draw(); });
    });
    host.appendChild(k); host.classList.add('has-kp');
    return { set(v) { val = String(v); draw(); }, get: () => val, el: k };
  }
  MW.keypad = keypad;

  /* إطار الجولات */
  function rounds(host, ctx, list) {
    host.innerHTML = `<div class="act"><div class="act-top"><div class="act-dots">${list.map((_, i) => `<i data-i="${i}"></i>`).join('')}</div><button class="act-say" aria-label="استمع للتعليمات">🔈</button><p class="act-inst"></p></div><div class="act-body"></div></div>`;
    const body = host.querySelector('.act-body'), inst = host.querySelector('.act-inst'), dots = [...host.querySelectorAll('.act-dots i')];
    let i = 0, curInst = '';
    host.querySelector('.act-say').onclick = () => MW.speech.say(curInst);
    const api = {
      setInst(t) { curInst = t; inst.innerHTML = tx(t); },
      next() { dots[i].classList.add('done'); i++; if (i < list.length) setTimeout(go, 1100); else setTimeout(() => ctx.done(), 1100); }
    };
    function go() { dots.forEach((d, k) => d.classList.toggle('cur', k === i)); body.innerHTML = ''; list[i](body, api); }
    go();
  }

  /* أدوات تحقق ورد فعل */
  const ok = (ctx, api, msg) => { ctx.good(msg); api.next(); };
  const shake = node => { node.classList.remove('shake'); void node.offsetWidth; node.classList.add('shake'); };

  /* ========== الأنماط ========== */
  const TOK = ['c-r', 'c-b', 's-y', 's-g', 't-p', 't-o', 'st-y', 'h-r', 'd-b'];
  function slotsUI(body, seq, blanks, palette, onFull) {
    const row = el(`<div class="v-pattern big"></div>`), pal = el(`<div class="palette"></div>`);
    const fill = {};
    seq.forEach((t, i) => { const c = el(`<button class="pcell ${blanks.includes(i) ? 'slot' : ''}" data-i="${i}">${blanks.includes(i) ? '' : MW.shapeSVG(t)}</button>`); row.appendChild(c); });
    palette.forEach(t => { const b = el(`<button class="pal" data-t="${t}" aria-label="${MW.esc(MW.shapeName(t))}">${MW.shapeSVG(t, 64)}</button>`); pal.appendChild(b); });
    row.addEventListener('click', e => { const c = e.target.closest('.slot'); if (!c) return; delete fill[c.dataset.i]; c.innerHTML = ''; c.classList.remove('filled'); });
    pal.addEventListener('click', e => {
      const b = e.target.closest('.pal'); if (!b) return; MW.sfx('tap');
      const next = blanks.find(i => !fill[i]); if (next == null) return;
      fill[next] = b.dataset.t; const c = row.querySelector(`[data-i="${next}"]`); c.innerHTML = MW.shapeSVG(b.dataset.t); c.classList.add('filled');
    });
    const check = el(`<button class="btn primary check">تَحَقَّقْ ✓</button>`);
    check.onclick = () => { if (blanks.some(i => !fill[i])) { shake(row); return; } onFull(fill, row); };
    body.append(row, pal, check);
  }
  A.pattern = function (host, ctx) {
    const mk = () => { const p = shuffle(TOK); const forms = ctx.easy ? [[p[0], p[1]]] : [[p[0], p[1]], [p[0], p[0], p[1]], [p[0], p[1], p[2]]]; return { unit: pick(forms), pool: p }; };
    const complete = (body, api) => {
      const { unit, pool } = mk(), L = unit.length, len = L * 3 + 2, seq = Array.from({ length: len }, (_, i) => unit[i % L]);
      const blanks = [len - 2, len - 1];
      api.setInst('أَكْمِلِ النَّمَطَ: اخْتَرِ الشَّكْلَيْنِ الْمُنَاسِبَيْنِ لِلْخَانَتَيْنِ الْفَارِغَتَيْنِ.');
      slotsUI(body, seq, blanks, shuffle([...new Set(unit), pool[3]]), (fill, row) => {
        if (blanks.every(i => fill[i] === seq[i])) ok(ctx, api, 'أَكْمَلْتَ النَّمَطَ بِالتَّرْتِيبِ الصَّحِيحِ!');
        else { ctx.bad('ابْحَثْ عَنِ الْوَحْدَةِ الَّتِي تَتَكَرَّرُ، ثُمَّ تَابِعْهَا بِالتَّرْتِيبِ.'); shake(row); }
      });
    };
    const arrange = (body, api) => {
      const { unit, pool } = mk(), L = unit.length, len = L * 3, seq = Array.from({ length: len }, (_, i) => unit[i % L]);
      api.setInst('رَتِّبِ الْأَشْكَالَ: كَرِّرِ الْوَحْدَةَ الْمُوَضَّحَةَ لِتَمْلَأَ الْخَانَاتِ كُلَّهَا.');
      body.appendChild(el(`<div class="unit-box"><small>الْوَحْدَةُ</small>${MW.VIS.shapes({ items: unit })}</div>`));
      slotsUI(body, seq, seq.map((_, i) => i), shuffle([...new Set(unit), pool[3]]), (fill, row) => {
        const wrong = seq.map((t, i) => fill[i] !== t ? i : -1).filter(i => i >= 0);
        if (!wrong.length) ok(ctx, api, 'رَتَّبْتَ الْأَشْكَالَ نَمَطًا رَائِعًا!');
        else { ctx.bad('رَاجِعِ الْخَانَاتِ الْمُلَوَّنَةَ: كَرِّرِ الْوَحْدَةَ بِالتَّرْتِيبِ نَفْسِهِ.'); wrong.forEach(i => row.querySelector(`[data-i="${i}"]`).classList.add('wrong')); setTimeout(() => row.querySelectorAll('.wrong').forEach(c => c.classList.remove('wrong')), 1500); }
      });
    };
    const create = (body, api) => {
      api.setInst('أَنْشِئْ نَمَطًا جَدِيدًا: اخْتَرْ وَحْدَةً مِنْ شَكْلَيْنِ أَوْ ثَلَاثَةٍ، ثُمَّ اضْغَطْ «كَرِّرِ الْوَحْدَةَ».');
      const pal = shuffle(TOK).slice(0, 5), unit = [];
      const ub = el(`<div class="unit-box editable"><small>وَحْدَتِي</small><div class="v-pattern"></div></div>`), out = el(`<div class="v-pattern big out"></div>`);
      const p = el(`<div class="palette"></div>`); pal.forEach(t => p.appendChild(el(`<button class="pal" data-t="${t}">${MW.shapeSVG(t, 64)}</button>`)));
      const draw = () => { ub.querySelector('.v-pattern').innerHTML = unit.map(t => `<span class="pcell">${MW.shapeSVG(t)}</span>`).join('') || '<span class="hint-t">اخْتَرْ مِنَ الْأَشْكَالِ بِالْأَسْفَلِ</span>'; };
      p.onclick = e => { const b = e.target.closest('.pal'); if (!b || unit.length >= 3) return; MW.sfx('tap'); unit.push(b.dataset.t); draw(); };
      const btns = el(`<div class="row-btns"><button class="btn ghost">مَسْح</button><button class="btn primary">كَرِّرِ الْوَحْدَةَ 🔁</button></div>`);
      btns.children[0].onclick = () => { unit.length = 0; draw(); out.innerHTML = ''; };
      btns.children[1].onclick = () => {
        if (unit.length < 2) { ctx.bad('الْوَحْدَةُ تَحْتَاجُ إِلَى شَكْلَيْنِ عَلَى الْأَقَلِّ.'); return; }
        if (new Set(unit).size < 2) { ctx.bad('اجْعَلْ فِي الْوَحْدَةِ شَكْلَيْنِ مُخْتَلِفَيْنِ عَلَى الْأَقَلِّ حَتَّى يَظْهَرَ النَّمَطُ.'); return; }
        const seq = Array.from({ length: unit.length * 3 }, (_, i) => unit[i % unit.length]);
        out.innerHTML = seq.map((t, i) => `<span class="pcell pop" style="--d:${i * 0.12}s">${MW.shapeSVG(t)}</span>`).join('');
        ok(ctx, api, 'أَنْشَأْتَ نَمَطًا جَدِيدًا! الْوَحْدَةُ تَتَكَرَّرُ ثَلَاثَ مَرَّاتٍ.');
      };
      draw(); body.append(ub, p, btns, out);
    };
    rounds(host, ctx, [complete, arrange, complete, create]);
  };

  /* ========== العد ========== */
  A.count = function (host, ctx) {
    const tapCount = (body, api) => {
      const n = ctx.easy ? ri(4, 10) : ri(8, 20), e = pick(['🍎', '⭐', '🐟', '🎈', '🌸', '🚗']);
      api.setInst('اضْغَطْ عَلَى كُلِّ شَيْءٍ مَرَّةً وَاحِدَةً لِتَعُدَّهُ، ثُمَّ اخْتَرِ الْعَدَدَ.');
      const grid = el(`<div class="tap-grid"></div>`); let c = 0;
      for (let i = 0; i < n; i++) { const b = el(`<button class="tap-obj">${e}<em></em></button>`); b.onclick = () => { if (b.classList.contains('on')) return; c++; b.classList.add('on'); b.querySelector('em').textContent = toAr(c); MW.sfx('tap'); MW.speech.say(MW.words(c)); }; grid.appendChild(b); }
      const opts = shuffle([...new Set([n, n + 1, n - 1, n + 2].filter(x => x > 0))]).slice(0, 4); if (!opts.includes(n)) opts[0] = n;
      const ch = el(`<div class="choices">${shuffle(opts).map(o => `<button class="choice m" data-v="${o}">${toAr(o)}</button>`).join('')}</div>`);
      ch.onclick = ev => { const b = ev.target.closest('.choice'); if (!b) return; if (+b.dataset.v === n) { b.classList.add('right'); ok(ctx, api, `صَحِيحٌ! الْعَدَدُ ${MW.words(n)}.`); } else { b.classList.add('wrong'); ctx.bad('أَعِدِ الْعَدَّ: اضْغَطْ عَلَى كُلِّ شَيْءٍ مَرَّةً وَاحِدَةً فَقَطْ.'); } };
      body.append(grid, ch);
    };
    const match = (body, api) => {
      api.setInst('طَابِقْ: اضْغَطْ عَلَى صُورَةٍ ثُمَّ عَلَى الْعَدَدِ الْمُنَاسِبِ لَهَا.');
      const nums = new Set(); while (nums.size < 3) nums.add(ctx.easy ? ri(2, 9) : ri(3, 20));
      const list = [...nums], e = pick(['⚽', '🧁', '🍓']);
      const L = el(`<div class="match-col"></div>`), R = el(`<div class="match-col"></div>`), wrap = el(`<div class="match"></div>`);
      list.forEach(n => L.appendChild(el(`<button class="mcard pic" data-v="${n}">${MW.VIS.objs({ e, n, frame: n > 10 })}</button>`)));
      shuffle(list).forEach(n => R.appendChild(el(`<button class="mcard num m" data-v="${n}">${toAr(n)}</button>`)));
      let sel = null, done = 0;
      wrap.onclick = ev => {
        const b = ev.target.closest('.mcard'); if (!b || b.classList.contains('paired')) return;
        if (b.classList.contains('pic')) { L.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); sel = b; b.classList.add('sel'); return; }
        if (!sel) { shake(L); return; }
        if (sel.dataset.v === b.dataset.v) { [sel, b].forEach(x => { x.classList.remove('sel'); x.classList.add('paired', 'c' + done); }); done++; MW.sfx('good'); sel = null; if (done === 3) ok(ctx, api, 'طَابَقْتَ كُلَّ الْأَعْدَادِ!'); }
        else { shake(b); ctx.bad('عُدَّ الصُّوَرَ مَرَّةً أُخْرَى ثُمَّ اخْتَرِ الْعَدَدَ.'); }
      };
      wrap.append(L, R); body.appendChild(wrap);
    };
    const write = (body, api) => {
      const n = ctx.easy ? ri(3, 10) : ri(11, 20);
      api.setInst(`اكْتُبِ الْعَدَدَ «${MW.words(n)}» بِالْأَرْقَامِ.`);
      const show = el(`<div class="v-text big">«${MW.words(n)}»</div>`); body.appendChild(show);
      keypad(body, { max: 2, onSubmit: (v, clear) => { if (v === n) ok(ctx, api, `مُمْتَازٌ! «${MW.words(n)}» = ${toAr(n)}`); else { ctx.bad('فَكِّرْ: كَمْ عَشَرَةً؟ وَكَمْ آحَادًا؟'); clear(); } } });
    };
    rounds(host, ctx, [tapCount, match, tapCount, write]);
  };

  /* ========== المقارنة والترتيب ========== */
  function symRound(lo, hi) {
    return (body, api, ctx) => {
      const a = ri(lo, hi), b = Math.random() < 0.2 ? a : ri(lo, hi), sym = a > b ? '>' : a < b ? '<' : '=';
      api.setInst('اخْتَرِ الرَّمْزَ الْمُنَاسِبَ: أَكْبَرُ مِنْ، أَصْغَرُ مِنْ، أَمْ يُسَاوِي؟');
      const v = el(MW.VIS.cmp({ a, b })); body.appendChild(v);
      const ch = el(`<div class="choices">${['>', '<', '='].map(s => `<button class="choice m sym" data-s="${s}" aria-label="${s === '>' ? 'أكبر من' : s === '<' ? 'أصغر من' : 'يساوي'}">${MW.symHTML(s)}</button>`).join('')}</div>`);
      ch.onclick = e => { const btn = e.target.closest('.choice'); if (!btn) return; if (btn.dataset.s === sym) { v.querySelector('.cs').innerHTML = MW.symHTML(sym); btn.classList.add('right'); ok(ctx, api, `${N(a)} ${sym === '>' ? 'أَكْبَرُ مِنْ' : sym === '<' ? 'أَصْغَرُ مِنْ' : 'يُسَاوِي'} ${N(b)}`); } else { btn.classList.add('wrong'); ctx.bad('الْفَتْحَةُ الْوَاسِعَةُ لِلرَّمْزِ جِهَةَ الْعَدَدِ الْأَكْبَرِ.'); } };
      body.appendChild(ch);
    };
  }
  function orderRound(gen, asc) {
    return (body, api, ctx) => {
      const nums = gen(), target = nums.slice().sort((x, y) => asc ? x - y : y - x);
      api.setInst(`رَتِّبِ الْأَعْدَادَ ${asc ? 'تَصَاعُدِيًّا: مِنَ الْأَصْغَرِ إِلَى الْأَكْبَرِ' : 'تَنَازُلِيًّا: مِنَ الْأَكْبَرِ إِلَى الْأَصْغَرِ'}. اضْغَطْ عَلَيْهَا بِالتَّرْتِيبِ.`);
      const slots = el(`<div class="order-slots">${target.map(() => '<span class="oslot"></span>').join('<b>،</b>')}</div>`);
      const pool = el(`<div class="choices">${shuffle(nums).map(n => `<button class="choice m" data-v="${n}">${N(n)}</button>`).join('')}</div>`);
      let k = 0;
      pool.onclick = e => {
        const b = e.target.closest('.choice'); if (!b || b.disabled) return;
        if (+b.dataset.v === target[k]) { slots.querySelectorAll('.oslot')[k].textContent = N(target[k]); slots.querySelectorAll('.oslot')[k].classList.add('filled'); b.disabled = true; b.classList.add('used'); k++; MW.sfx('tap'); if (k === target.length) ok(ctx, api, 'رَتَّبْتَ الْأَعْدَادَ تَرْتِيبًا صَحِيحًا!'); }
        else { shake(b); ctx.bad(asc ? 'ابْحَثْ عَنْ أَصْغَرِ عَدَدٍ مُتَبَقٍّ.' : 'ابْحَثْ عَنْ أَكْبَرِ عَدَدٍ مُتَبَقٍّ.'); }
      };
      if (nums[0] <= 20) body.appendChild(el(MW.VIS.nl({ from: 0, to: 20, step: 1 })));
      body.append(slots, pool);
    };
  }
  const wrap3 = f => (b, api) => f(b, api, A._ctx);
  A.compare = function (host, ctx) {
    A._ctx = ctx; const hi = ctx.easy ? 10 : 20; /* الصف الأول: المقارنة بالكلمات (أكثر من، أقل من، يساوي) كما في الكتاب */
    const pickBig = big => (body, api) => {
      const s = new Set(); while (s.size < 3) s.add(ri(0, hi)); const nums = [...s], ans = big ? Math.max(...nums) : Math.min(...nums), e = pick(['🎈', '🍊', '⭐']);
      api.setInst(`اضْغَطْ عَلَى الْمَجْمُوعَةِ الَّتِي فِيهَا عَدَدٌ ${big ? 'أَكْثَرُ' : 'أَقَلُّ'}.`);
      const row = el(`<div class="cmp-groups"></div>`);
      nums.forEach(n => row.appendChild(el(`<button class="gcard" data-v="${n}">${MW.VIS.objs({ e, n, frame: true })}<b class="m">${toAr(n)}</b></button>`)));
      row.onclick = ev => { const b = ev.target.closest('.gcard'); if (!b) return; if (+b.dataset.v === ans) { b.classList.add('right'); ok(ctx, api, `${toAr(ans)} هُوَ ${big ? 'الْأَكْثَرُ' : 'الْأَقَلُّ'}.`); } else { b.classList.add('wrong'); ctx.bad('عُدَّ كُلَّ مَجْمُوعَةٍ، أَوْ صِلِ الْأَشْيَاءَ بِالتَّقَابُلِ.'); } };
      body.appendChild(row);
    };
    const g3 = () => { const s = new Set(); while (s.size < (ctx.easy ? 3 : 4)) s.add(ri(0, hi)); return [...s]; };
    const words = (body, api) => {
      const a = ri(1, hi), b = Math.random() < 0.2 ? a : ri(1, hi), W = a > b ? 'أَكْثَرُ مِنْ' : a < b ? 'أَقَلُّ مِنْ' : 'يُسَاوِي', e = pick(['🍓', '⚽', '🐟']);
      api.setInst('قَارِنْ بَيْنَ الْمَجْمُوعَتَيْنِ بِالتَّقَابُلِ وَالْعَدِّ، ثُمَّ اخْتَرِ الْكَلِمَةَ الْمُنَاسِبَةَ.');
      body.appendChild(el(`<div class="cmp-groups">${[a, b].map(n => `<div class="gcard">${MW.VIS.objs({ e, n, frame: true })}<b class="m">${toAr(n)}</b></div>`).join('<b class="cw">○</b>')}</div>`));
      const ch = el(`<div class="choices">${['أَكْثَرُ مِنْ', 'أَقَلُّ مِنْ', 'يُسَاوِي'].map(w => `<button class="choice" data-w="${w}">${w}</button>`).join('')}</div>`);
      ch.onclick = ev => { const btn = ev.target.closest('.choice'); if (!btn) return; if (btn.dataset.w === W) { btn.classList.add('right'); ok(ctx, api, `${toAr(a)} ${W} ${toAr(b)}`); } else { btn.classList.add('wrong'); ctx.bad('صِلْ كُلَّ شَيْءٍ بِمَا يُقَابِلُهُ، أَوْ عُدَّ الْمَجْمُوعَتَيْنِ.'); } };
      body.appendChild(ch);
    };
    rounds(host, ctx, [pickBig(true), pickBig(false), words, wrap3(orderRound(g3, true))]);
  };
  A.order = function (host, ctx) {
    A._ctx = ctx; const lo = ctx.easy ? 1000 : 10000, hi = ctx.easy ? 9999 : 99999;
    const close = () => { const base = ri(lo, hi - 2000), s = new Set([base]); while (s.size < 4) { const p = Math.pow(10, ri(0, 3)); const v = base + ri(-9, 9) * p; if (v >= lo && v <= hi) s.add(v); } return [...s]; };
    const sym = (body, api) => {
      const ns = close(), a = ns[0], b = Math.random() < 0.15 ? ns[0] : ns[1], s = a > b ? '>' : a < b ? '<' : '=';
      api.setInst('قَارِنْ مَنْزِلَةً مَنْزِلَةً مِنَ الْيَسَارِ، ثُمَّ اخْتَرِ الرَّمْزَ الْمُنَاسِبَ.');
      body.appendChild(el(`<div class="v-multi">${MW.VIS.pv({ n: a, cols: 5 })}${MW.VIS.pv({ n: b, cols: 5 })}</div>`));
      const v = el(MW.VIS.cmp({ a, b })); body.appendChild(v);
      const ch = el(`<div class="choices">${['>', '<', '='].map(x => `<button class="choice m sym" data-s="${x}" aria-label="${x === '>' ? 'أكبر من' : x === '<' ? 'أصغر من' : 'يساوي'}">${MW.symHTML(x)}</button>`).join('')}</div>`);
      ch.onclick = e => { const btn = e.target.closest('.choice'); if (!btn) return; if (btn.dataset.s === s) { v.querySelector('.cs').innerHTML = MW.symHTML(s); btn.classList.add('right'); ok(ctx, api, 'مُقَارَنَةٌ صَحِيحَةٌ!'); } else { btn.classList.add('wrong'); ctx.bad('ابْحَثْ عَنْ أَوَّلِ مَنْزِلَةٍ يَخْتَلِفُ فِيهَا الرَّقْمَانِ.'); } };
      body.appendChild(ch);
    };
    rounds(host, ctx, [sym, sym, wrap3(orderRound(close, true)), wrap3(orderRound(close, false))]);
  };

  /* ========== الجمع بالمجموعات ========== */
  A.addGroups = function (host, ctx) {
    const max = ctx.easy ? 8 : 12;
    const combine = (body, api) => {
      const a = ri(1, max - 1), b = ri(1, max - a), s = a + b, e = pick(['🍎', '🍌', '🍓', '🟧', '🧁']);
      api.setInst('اضْغَطْ «ضُمَّ الْمَجْمُوعَتَيْنِ»، ثُمَّ أَكْمِلْ جُمْلَةَ الْجَمْعِ.');
      const g = el(`<div class="baskets"><div class="basket">${MW.VIS.objs({ e, n: a })}<b class="m">${toAr(a)}</b></div><div class="basket">${MW.VIS.objs({ e, n: b })}<b class="m">${toAr(b)}</b></div></div>`);
      const btn = el(`<button class="btn primary">ضُمَّ الْمَجْمُوعَتَيْنِ 🤲</button>`);
      const sent = el(`<div class="v-eq m"><span>${toAr(a)}</span> + <span>${toAr(b)}</span> = <span class="blank">؟</span></div>`);
      btn.onclick = () => { g.classList.add('merged'); g.innerHTML = `<div class="basket wide">${MW.VIS.objs({ e, n: s })}</div>`; btn.remove(); };
      body.append(g, btn, sent);
      keypad(body, { max: 2, onChange: v => sent.querySelector('.blank').textContent = v ? toAr(v) : '؟', onSubmit: (v, clear) => { if (v === s) { sent.classList.add('ok'); ok(ctx, api, `[[${a} + ${b} = ${s}]]`); } else { ctx.bad('ضُمَّ الْمَجْمُوعَتَيْنِ وَعُدَّ الْكُلَّ.'); clear(); } } });
    };
    const vertical = (body, api) => {
      const a = ri(2, max - 1), b = ri(1, max - a), s = a + b;
      api.setInst('اكْتُبْ نَاتِجَ حَقِيقَةِ الْجَمْعِ الرَّأْسِيَّةِ.');
      body.appendChild(el(MW.VIS.vert({ a, b, op: '+' })));
      keypad(body, { max: 2, onSubmit: (v, clear) => { if (v === s) ok(ctx, api, `${toAr(a)} + ${toAr(b)} = ${toAr(s)} رَأْسِيًّا وَأُفُقِيًّا.`); else { ctx.bad('ابْدَأْ بِالْعَدَدِ الْأَكْبَرِ وَعُدَّ إِلَى الْأَمَامِ.'); clear(); } } });
    };
    const missing = (body, api) => {
      const a = ri(2, max - 2), s = ri(a + 1, max), b = s - a;
      api.setInst(`أَضِفْ مُكَعَّبَاتٍ حَتَّى يُصْبِحَ الْمَجْمُوعُ ${toAr(s)}: [[${a} + □ = ${s}]]`);
      let k = 0;
      const area = el(`<div class="cubes"><div class="cg fixed">${'<i></i>'.repeat(a)}</div><b>+</b><div class="cg add"></div></div>`), info = el(`<div class="v-eq m"><span>${toAr(a)}</span> + <span class="blank">${toAr(0)}</span> = <span class="tot">${toAr(a)}</span></div>`);
      const draw = () => { area.querySelector('.add').innerHTML = '<i></i>'.repeat(k); info.querySelector('.blank').textContent = toAr(k); info.querySelector('.tot').textContent = toAr(a + k); };
      const btns = el(`<div class="row-btns"><button class="btn ghost">− مُكَعَّب</button><button class="btn ghost">+ مُكَعَّب</button><button class="btn primary">تَحَقَّقْ ✓</button></div>`);
      btns.children[0].onclick = () => { if (k > 0) { k--; draw(); } };
      btns.children[1].onclick = () => { if (a + k < 15) { k++; MW.sfx('tap'); draw(); } };
      btns.children[2].onclick = () => { if (k === b) ok(ctx, api, `[[${a} + ${b} = ${s}]]`); else ctx.bad(a + k > s ? 'الْمَجْمُوعُ أَكْبَرُ مِنَ الْمَطْلُوبِ، احْذِفْ مُكَعَّبًا.' : 'الْمَجْمُوعُ أَقَلُّ مِنَ الْمَطْلُوبِ، أَضِفْ مُكَعَّبًا.'); };
      body.append(area, info, btns);
    };
    rounds(host, ctx, [combine, vertical, missing, combine]);
  };

  /* ========== الخطوات الأربع لحل المسألة ========== */
  const STORY_E = ['🍎', '✏️', '⚽', '🌸', '📚', '🎈'];
  A.steps4 = function (host, ctx) {
    const g = ctx.skill.grade, R = g === 'g1' ? [3, 9] : g === 'g2' ? [12, 48] : [120, 480];
    const one = (body, api) => {
      const a = ri(R[0], R[1]), b = ri(R[0], R[1]), s = a + b;
      const e = pick(STORY_E), boy = Math.random() < 0.5, nm = boy ? pick(['سَعْد', 'فَهْد', 'خَالِد', 'عُمَر']) : pick(['رِيم', 'سَارَة', 'نُورَة', 'هِنْد']);
      const text = boy ? `مَعَ ${nm} [[${F(a)}]] ${e}، ثُمَّ حَصَلَ عَلَى [[${F(b)}]] ${e} أُخْرَى. كَمْ ${e} مَعَ ${nm} الْآنَ؟` : `مَعَ ${nm} [[${F(a)}]] ${e}، ثُمَّ حَصَلَتْ عَلَى [[${F(b)}]] ${e} أُخْرَى. كَمْ ${e} مَعَ ${nm} الْآنَ؟`;
      let step = 1;
      const head = el(`<div>${MW.VIS.steps({ active: 1 })}</div>`), prob = el(`<div class="v-problem"><span class="pe">${e}</span><p class="ptext"></p></div>`), area = el(`<div class="step-area"></div>`);
      body.append(head, prob, area);
      const setStep = n => { step = n; head.innerHTML = MW.VIS.steps({ active: n }); area.innerHTML = ''; };
      /* ١- أفهم: المعطيات ثم المطلوب */
      const understand = () => {
        api.setInst('أَفْهَمُ: اضْغَطْ عَلَى الْعَدَدَيْنِ الْمُعْطَيَيْنِ فِي الْمَسْأَلَةِ.');
        const parts = text.split(/(\[\[[\d,]+\]\])/); let picked = 0;
        prob.querySelector('.ptext').innerHTML = parts.map(p => /^\[\[/.test(p) ? `<button class="given m">${toAr(p.slice(2, -2))}</button>` : tx(p)).join('');
        prob.querySelectorAll('.given').forEach(b => b.onclick = () => { if (b.classList.contains('on')) return; b.classList.add('on'); MW.sfx('tap'); if (++picked === 2) askWanted(); });
      };
      const askWanted = () => {
        api.setInst('أَفْهَمُ: مَا الْمَطْلُوبُ فِي الْمَسْأَلَةِ؟');
        const opts = shuffle([['all', `عَدَدُ ${e} كُلِّهَا مَعَ ${nm} الْآنَ`], ['b', `عَدَدُ ${e} الَّتِي ${boy ? 'حَصَلَ' : 'حَصَلَتْ'} عَلَيْهَا فَقَطْ`], ['name', `اسْمُ صَدِيقِ ${nm}`]]);
        const ch = el(`<div class="choices col">${opts.map(o => `<button class="choice" data-k="${o[0]}">${MW.esc(o[1])}</button>`).join('')}</div>`);
        ch.onclick = ev => { const b = ev.target.closest('.choice'); if (!b) return; if (b.dataset.k === 'all') { b.classList.add('right'); ctx.good('أَحْسَنْتَ! فَهِمْتَ الْمَسْأَلَةَ.'); setTimeout(plan, 900); } else { b.classList.add('wrong'); ctx.bad('اقْرَأِ السُّؤَالَ فِي آخِرِ الْمَسْأَلَةِ: مَاذَا يَسْأَلُ؟'); } };
        area.appendChild(ch);
      };
      /* ٢- أخطط */
      const plan = () => {
        setStep(2); api.setInst('أُخَطِّطُ: مَا الْعَمَلِيَّةُ الْمُنَاسِبَةُ؟ ثُمَّ اخْتَرْ طَرِيقَةَ الْحَلِّ.');
        const ch = el(`<div class="choices">${shuffle(['+', '−']).map(o => `<button class="choice m sym" data-o="${o}">${o}</button>`).join('')}</div>`);
        ch.onclick = ev => {
          const b = ev.target.closest('.choice'); if (!b) return;
          if (b.dataset.o === '+') { b.classList.add('right'); MW.sfx('good'); strategy(); }
          else { b.classList.add('wrong'); ctx.bad('هَلْ زَادَ الْعَدَدُ أَمْ نَقَصَ؟ «حَصَلَ عَلَى أُخْرَى» تَعْنِي زَادَ.'); }
        };
        area.appendChild(ch);
      };
      const strategy = () => {
        const st = el(`<div class="choices col"><small class="lbl">اخْتَرْ خُطَّتَكَ (كُلُّهَا صَحِيحَةٌ):</small>${(g === 'g1' ? ['أَرْسُمُ صُورَةً 🎨', 'أَعُدُّ تَصَاعُدِيًّا عَلَى خَطِّ الْأَعْدَادِ 🔢', 'أَسْتَعْمِلُ حَقِيقَةَ جَمْعٍ أَعْرِفُهَا 🧠'] : ['أَجْمَعُ رَأْسِيًّا 🧮', 'أَجْمَعُ بِالتَّحْلِيلِ (عَشَرَاتٌ وَآحَادٌ) 🧱', 'أَرْسُمُ نَمُوذَجًا شَرِيطِيًّا 📏']).map(s => `<button class="choice">${s}</button>`).join('')}</div>`);
        st.onclick = ev => { const b = ev.target.closest('.choice'); if (!b) return; b.classList.add('right'); setTimeout(solve, 700); };
        area.appendChild(st);
      };
      /* ٣- أحل */
      const solve = () => {
        setStep(3); api.setInst('أَحُلُّ: اكْتُبِ النَّاتِجَ.');
        area.appendChild(el(g === 'g1' ? MW.VIS.groups({ a: { e, n: a }, b: { e, n: b } }) : MW.VIS.vert({ a, b, op: '+' })));
        keypad(area, { max: String(s).length + 1, onSubmit: (v, clear) => { if (v === s) { MW.sfx('good'); check(); } else { ctx.bad(g === 'g1' ? 'ابْدَأْ بِالْعَدَدِ الْأَكْبَرِ وَعُدَّ إِلَى الْأَمَامِ.' : 'ابْدَأْ بِالْآحَادِ، وَتَذَكَّرْ إِعَادَةَ التَّجْمِيعِ.'); clear(); } } });
      };
      /* ٤- أتحقق */
      const check = () => {
        setStep(4); api.setInst('أَتَحَقَّقُ: هَلْ إِجَابَتُكَ مَنْطِقِيَّةٌ؟');
        area.appendChild(el(`<div class="v-multi">${MW.VIS.eq({ s: `${F(a)} + ${F(b)} = ${F(s)}`, small: true })}${MW.VIS.eq({ s: `${F(s)} - ${F(b)} = ${F(a)}`, small: true })}</div>`));
        area.appendChild(el(`<p class="note">نَتَحَقَّقُ بِالطَّرْحِ: النَّاتِجُ نَاقِصُ الْعَدَدِ الثَّانِي يُعِيدُنَا إِلَى الْعَدَدِ الْأَوَّلِ.</p>`));
        const b = el(`<button class="btn primary">نَعَمْ، إِجَابَتِي صَحِيحَةٌ وَمَنْطِقِيَّةٌ ✓</button>`); b.onclick = () => ok(ctx, api, 'حَلَلْتَ الْمَسْأَلَةَ بِالْخُطُوَاتِ الْأَرْبَعِ!'); area.appendChild(b);
      };
      understand();
    };
    rounds(host, ctx, [one, one]);
  };

  /* ========== القيمة المنزلية ========== */
  A.placeValue = function (host, ctx) {
    const build = (body, api) => {
      const n = ri(ctx.easy ? 11 : 21, 99);
      api.setInst(`كَوِّنِ الْعَدَدَ [[${n}]] بِالْعِصِيِّ (عَشَرَاتٌ) وَالْمُكَعَّبَاتِ (آحَادٌ).`);
      let t = 0, o = 0;
      const vis = el(`<div class="pv-build"></div>`), info = el(`<div class="v-eq small pv-info"></div>`);
      const draw = () => { vis.innerHTML = MW.VIS.blocks({ tens: t, ones: o }); info.innerHTML = `${toAr(t)} عَشَرَاتٍ وَ ${toAr(o)} آحَادٍ ← الْعَدَدُ <b class="m">${toAr(t * 10 + o)}</b>`; };
      const ctl = el(`<div class="steppers"><div class="stp"><span>الْعَشَرَاتُ</span><button>−</button><button>+</button></div><div class="stp"><span>الْآحَادُ</span><button>−</button><button>+</button></div><button class="btn primary">تَحَقَّقْ ✓</button></div>`);
      const [s1, s2] = ctl.querySelectorAll('.stp');
      s1.children[1].onclick = () => { if (t > 0) { t--; draw(); } }; s1.children[2].onclick = () => { if (t < 9) { t++; MW.sfx('tap'); draw(); } };
      s2.children[1].onclick = () => { if (o > 0) { o--; draw(); } }; s2.children[2].onclick = () => { if (o < 9) { o++; MW.sfx('tap'); draw(); } };
      ctl.querySelector('.btn').onclick = () => { if (t * 10 + o === n) ok(ctx, api, `${toAr(Math.floor(n / 10))} عَشَرَاتٍ وَ ${toAr(n % 10)} آحَادٍ = ${toAr(n)}`); else ctx.bad(`الْعَدَدُ ${toAr(n)}: الرَّقْمُ الْأَيْسَرُ لِلْعَشَرَاتِ وَالْأَيْمَنُ لِلْآحَادِ.`); };
      draw(); body.append(vis, info, ctl);
    };
    const value = (body, api) => {
      let n; do { n = ri(12, 98); } while (Math.floor(n / 10) === n % 10 || n % 10 === 0);
      const tens = Math.random() < 0.5, d = tens ? Math.floor(n / 10) : n % 10, val = tens ? d * 10 : d;
      api.setInst(`مَا قِيمَةُ الرَّقْمِ الْمُلَوَّنِ [[${d}]] فِي الْعَدَدِ [[${n}]]؟`);
      body.appendChild(el(MW.VIS.pv({ n, hl: tens ? 0 : 1 })));
      const opts = shuffle([...new Set([val, tens ? d : d * 10, n, val + 10])]);
      const ch = el(`<div class="choices">${opts.map(v => `<button class="choice m" data-v="${v}">${toAr(v)}</button>`).join('')}</div>`);
      ch.onclick = e => { const b = e.target.closest('.choice'); if (!b) return; if (+b.dataset.v === val) { b.classList.add('right'); ok(ctx, api, `قِيمَتُهُ ${toAr(val)}.`); } else { b.classList.add('wrong'); ctx.bad('فِي أَيِّ مَنْزِلَةٍ يَقَعُ الرَّقْمُ؟'); } };
      body.appendChild(ch);
    };
    rounds(host, ctx, [build, value, build, value]);
  };

  /* ========== لوحة المئة ========== */
  A.hundredChart = function (host, ctx) {
    const steps = ctx.easy ? [10, 10, 10] : shuffle([2, 5, 10]);
    const mk = step => (body, api) => {
      const start = step === 10 ? ri(1, 9) : step, seq = Array.from({ length: 6 }, (_, i) => start + i * step);
      api.setInst(`عُدَّ قَفْزِيًّا بِـ [[${step}]]: اضْغَطْ عَلَى الْأَعْدَادِ الْأَرْبَعَةِ التَّالِيَةِ فِي لَوْحَةِ الْمِئَةِ.`);
      const h = el(`<div class="v-h100 interactive"></div>`); let k = 2;
      for (let i = 1; i <= 100; i++) h.appendChild(el(`<button data-n="${i}" class="${i === seq[0] || i === seq[1] ? 'hl' : ''}">${toAr(i)}</button>`));
      h.onclick = e => { const b = e.target.closest('button'); if (!b || b.classList.contains('hl')) return; if (+b.dataset.n === seq[k]) { b.classList.add('hl', 'pop'); MW.sfx('tap'); k++; if (k === seq.length) ok(ctx, api, `الْقَاعِدَةُ: أَضِفْ ${toAr(step)} فِي كُلِّ مَرَّةٍ.`); } else { shake(b); ctx.bad(`أَضِفْ ${toAr(step)} إِلَى آخِرِ عَدَدٍ مُلَوَّنٍ.`); } };
      body.appendChild(h);
    };
    rounds(host, ctx, steps.map(mk));
  };

  /* ========== التمثيل بالأعمدة ========== */
  A.graph = function (host, ctx) {
    const sets = [{ t: 'الْفَاكِهَةُ الْمُفَضَّلَةُ', r: [['تُفَّاح', '🍎'], ['مَوْز', '🍌'], ['عِنَب', '🍇']] }, { t: 'الْأَلْعَابُ الْمُفَضَّلَةُ', r: [['كُرَة', '⚽'], ['دَرَّاجَة', '🚲'], ['أَلْغَاز', '🧩']] }, { t: 'حَيَوَانَاتُ الْمَزْرَعَةِ', r: [['بَقَر', '🐄'], ['خِرَاف', '🐑'], ['دَجَاج', '🐔']] }];
    const build = (body, api) => {
      const d = pick(sets), vals = shuffle([2, 3, 4, 5, 6, 7]).slice(0, 3), rows = d.r.map((r, i) => ({ label: r[0], e: r[1], n: vals[i] })), cur = [0, 0, 0];
      api.setInst('مَثِّلِ الْبَيَانَاتِ بِالْأَعْمِدَةِ: اضْغَطْ عَلَى الْمُرَبَّعِ الْمُنَاسِبِ لِتَرْفَعَ كُلَّ عَمُودٍ إِلَى الْعَدَدِ الصَّحِيحِ.');
      const rowWrap = el(`<div class="gb-row">${MW.VIS.picto({ title: d.t, rows, key: 'الْمِفْتَاحُ: كُلُّ صُورَةٍ تُمَثِّلُ [[1]]' })}</div>`);
      const grid = el(`<div class="bargrid">${rows.map((r, c) => `<div class="bcol" data-c="${c}">${[8, 7, 6, 5, 4, 3, 2, 1].map(v => `<button data-v="${v}"><span>${toAr(v)}</span></button>`).join('')}<b>${MW.esc(r.label)}</b></div>`).join('')}</div>`);
      const draw = () => grid.querySelectorAll('.bcol').forEach((col, c) => col.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.v <= cur[c])));
      grid.onclick = e => { const b = e.target.closest('button'); if (!b) return; const c = +b.closest('.bcol').dataset.c; cur[c] = +b.dataset.v === cur[c] ? cur[c] - 1 : +b.dataset.v; MW.sfx('tap'); draw(); };
      const chk = el(`<button class="btn primary">تَحَقَّقْ ✓</button>`);
      chk.onclick = () => { const wrong = rows.findIndex((r, i) => r.n !== cur[i]); if (wrong < 0) ok(ctx, api, 'تَمْثِيلٌ صَحِيحٌ! كُلُّ عَمُودٍ يُطَابِقُ عَدَدَ الصُّوَرِ.'); else ctx.bad(`عُدَّ صُوَرَ «${rows[wrong].label}» مَرَّةً أُخْرَى.`); };
      rowWrap.appendChild(grid); body.append(rowWrap, chk);
    };
    const read = (body, api) => {
      const d = pick(sets), vals = shuffle([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3), rows = d.r.map((r, i) => ({ label: r[0], n: vals[i] }));
      const most = Math.random() < 0.5, ans = rows.reduce((x, y) => (most ? y.n > x.n : y.n < x.n) ? y : x);
      api.setInst(`اضْغَطْ عَلَى اسْمِ ${most ? 'الْأَكْثَرِ' : 'الْأَقَلِّ'} فِي التَّمْثِيلِ بِالْأَعْمِدَةِ.`);
      body.appendChild(el(MW.VIS.bar({ title: d.t, rows })));
      const ch = el(`<div class="choices">${rows.map(r => `<button class="choice" data-l="${MW.esc(r.label)}">${MW.esc(r.label)}</button>`).join('')}</div>`);
      ch.onclick = e => { const b = e.target.closest('.choice'); if (!b) return; if (b.dataset.l === ans.label) { b.classList.add('right'); ok(ctx, api, `«${ans.label}» عَمُودُهُ ${most ? 'الْأَطْوَلُ' : 'الْأَقْصَرُ'}.`); } else { b.classList.add('wrong'); ctx.bad(`ابْحَثْ عَنِ الْعَمُودِ ${most ? 'الْأَطْوَلِ' : 'الْأَقْصَرِ'}.`); } };
      body.appendChild(ch);
    };
    rounds(host, ctx, [build, read, build]);
  };

  /* ========== الجمع والطرح الرأسي ========== */
  function columnRound(op, digits, regroup) {
    return (body, api, ctx) => {
      let a, b; const lo = Math.pow(10, digits - 1), hi = Math.pow(10, digits) - 1;
      for (;;) {
        a = ri(lo + 1, hi - 1); b = ri(lo, op === '+' ? hi - a : a - 1);
        if (op === '+' && (a + b > hi || b < lo)) continue;
        if (op === '-' && (b < lo || b >= a)) continue;
        const ao = a % 10, bo = b % 10, rg = op === '+' ? ao + bo >= 10 : bo > ao;
        if (rg === regroup) break;
      }
      const r = op === '+' ? a + b : a - b, rs = String(r), w = Math.max(String(a).length, rs.length);
      api.setInst(`اكْتُبْ نَاتِجَ ${op === '+' ? 'الْجَمْعِ' : 'الطَّرْحِ'} رَقْمًا رَقْمًا، وَابْدَأْ بِالْآحَادِ.${regroup ? (op === '+' ? ' لَا تَنْسَ إِعَادَةَ التَّجْمِيعِ!' : ' قَدْ تَحْتَاجُ إِلَى إِعَادَةِ التَّجْمِيعِ.') : ''}`);
      const pad = s => s.padStart(w, ' ');
      const box = el(`<div class="v-vert m col-act" style="--w:${w}"><div class="vrow">${pad(String(a)).split('').map(c => `<span>${c === ' ' ? '' : toAr(c)}</span>`).join('')}<span class="opc"></span></div><div class="vrow">${pad(String(b)).split('').map(c => `<span>${c === ' ' ? '' : toAr(c)}</span>`).join('')}<span class="opc">${op === '-' ? '−' : '+'}</span></div><div class="vline"></div><div class="vrow ans">${pad(rs).split('').map((c, i) => `<button class="cell" data-i="${i}">${''}</button>`).join('')}<span class="opc"></span></div></div>`);
      const cells = [...box.querySelectorAll('.cell')]; const need = pad(rs).split('');
      let cur = w - 1; const focus = () => cells.forEach((c, i) => c.classList.toggle('cur', i === cur));
      cells.forEach((c, i) => c.onclick = () => { cur = i; focus(); });
      const pad2 = el(`<div class="keypad mini"><div class="kp-keys">${[7, 8, 9, 4, 5, 6, 1, 2, 3].map(d => `<button data-d="${d}">${toAr(d)}</button>`).join('')}<button data-a="del">⌫</button><button data-d="0">${toAr(0)}</button><button data-a="ok" class="kp-ok">تَحَقَّقْ</button></div></div>`);
      pad2.onclick = e => {
        const k = e.target.closest('button'); if (!k) return; MW.sfx('tap');
        if (k.dataset.d != null) { cells[cur].textContent = toAr(k.dataset.d); cells[cur].dataset.v = k.dataset.d; if (cur > 0) cur--; focus(); }
        else if (k.dataset.a === 'del') { cells[cur].textContent = ''; delete cells[cur].dataset.v; }
        else {
          const got = cells.map(c => c.dataset.v || ' ').join('').replace(/^ +/, '');
          if (+got === r && got.trim() !== '' && !/ /.test(got)) { cells.forEach(c => c.classList.add('ok')); ok(ctx, api, `[[${a} ${op === '+' ? '+' : '-'} ${b} = ${r}]]`); }
          else { const bad = cells.findIndex((c, i) => need[i] !== ' ' && (c.dataset.v || '') !== need[i]); const order = ['الْآحَادُ', 'الْعَشَرَاتُ', 'الْمِئَاتُ'][w - 1 - Math.max(0, bad)] || ''; ctx.bad(`رَاجِعْ مَنْزِلَةَ ${order}.${regroup ? (op === '+' ? ' هَلْ حَمَلْتَ ١ إِلَى الْمَنْزِلَةِ التَّالِيَةِ؟' : ' هَلْ أَخَذْتَ عَشَرَةً مِنَ الْمَنْزِلَةِ التَّالِيَةِ؟') : ''}`); }
        }
      };
      focus(); body.append(box, pad2); body.classList.add('has-kp');
    };
  }
  A.column = function (host, ctx) {
    A._ctx = ctx; const dg = ctx.skill.grade === 'g3' ? 3 : 2;
    rounds(host, ctx, [wrap3(columnRound('+', dg, false)), wrap3(columnRound('+', dg, !ctx.easy)), wrap3(columnRound('-', dg, false)), wrap3(columnRound('-', dg, !ctx.easy))]);
  };

  /* ========== مطابقة صيغ العدد ========== */
  A.match = function (host, ctx) {
    const mk = kind => (body, api) => {
      const nums = new Set(); while (nums.size < 3) { let s = '' + ri(1, 9); const len = ctx.easy ? 4 : 5; for (let i = 1; i < len; i++) s += Math.random() < 0.25 ? '0' : ri(1, 9); nums.add(+s); }
      const list = [...nums];
      api.setInst(kind === 'w' ? 'طَابِقْ كُلَّ عَدَدٍ بِصِيغَتِهِ اللَّفْظِيَّةِ: اضْغَطْ عَلَى الْعَدَدِ ثُمَّ عَلَى صِيغَتِهِ.' : 'طَابِقْ كُلَّ عَدَدٍ بِصِيغَتِهِ التَّحْلِيلِيَّةِ: اضْغَطْ عَلَى الْعَدَدِ ثُمَّ عَلَى صِيغَتِهِ.');
      const wrap = el(`<div class="match wide"><div class="match-col"></div><div class="match-col"></div></div>`), [L, R] = wrap.children;
      list.forEach(n => L.appendChild(el(`<button class="mcard num m" data-v="${n}">${N(n)}</button>`)));
      shuffle(list).forEach(n => R.appendChild(el(`<button class="mcard txt ${kind === 'e' ? 'm' : ''}" data-v="${n}">${kind === 'w' ? MW.esc(MW.words(n)) : toAr(MW.expanded(n))}</button>`)));
      let sel = null, done = 0;
      wrap.onclick = ev => {
        const b = ev.target.closest('.mcard'); if (!b || b.classList.contains('paired')) return;
        if (b.parentElement === L) { L.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); sel = b; b.classList.add('sel'); return; }
        if (!sel) { shake(L); return; }
        if (sel.dataset.v === b.dataset.v) { [sel, b].forEach(x => { x.classList.remove('sel'); x.classList.add('paired', 'c' + done); }); done++; MW.sfx('good'); sel = null; if (done === 3) ok(ctx, api, 'طَابَقْتَ كُلَّ الصِّيَغِ!'); }
        else { shake(b); ctx.bad('اقْرَأِ الْعَدَدَ مَنْزِلَةً مَنْزِلَةً، وَانْتَبِهْ لِلْأَصْفَارِ.'); }
      };
      body.appendChild(wrap);
    };
    const write = (body, api) => {
      let s = '' + ri(1, 9); const len = ctx.easy ? 4 : 5; for (let i = 1; i < len; i++) s += Math.random() < 0.3 ? '0' : ri(1, 9); const n = +s;
      api.setInst(`اكْتُبْ بِالصِّيغَةِ الْقِيَاسِيَّةِ: «${MW.words(n)}»`);
      const disp = el(`<div class="v-text">«${MW.esc(MW.words(n))}»</div>`); body.appendChild(disp);
      keypad(body, { max: 5, onSubmit: (v, clear) => { if (v === n) ok(ctx, api, `[[${F(n)}]]`); else { ctx.bad('اكْتُبِ الْأُلُوفَ أَوَّلًا، ثُمَّ الْمِئَاتِ وَالْعَشَرَاتِ وَالْآحَادَ، وَضَعْ صِفْرًا فِي الْمَنْزِلَةِ الْفَارِغَةِ.'); clear(); } } });
    };
    rounds(host, ctx, [mk('w'), mk('e'), write]);
  };

  /* ========== المصفوفات (الضرب) ========== */
  A.array = function (host, ctx) {
    const build = (body, api) => {
      const r = ri(2, ctx.easy ? 5 : 6), c = ri(2, ctx.easy ? 5 : 8), p = r * c;
      api.setInst(`كَوِّنْ شَبَكَةً تُمَثِّلُ [[${r} × ${c}]]: ${toAr(r)} صُفُوفٍ، فِي كُلِّ صَفٍّ ${toAr(c)}، ثُمَّ اكْتُبْ نَاتِجَ الضَّرْبِ.`);
      let R = 1, C = 1;
      const vis = el(`<div class="arr-box"></div>`), lbl = el(`<div class="v-eq small m"></div>`);
      const draw = () => { vis.innerHTML = MW.VIS.array({ r: R, c: C, e: '🟦' }); lbl.innerHTML = `${toAr(R)} × ${toAr(C)}`; };
      const ctl = el(`<div class="steppers"><div class="stp"><span>الصُّفُوفُ</span><button>−</button><button>+</button></div><div class="stp"><span>فِي كُلِّ صَفٍّ</span><button>−</button><button>+</button></div></div>`);
      const [s1, s2] = ctl.querySelectorAll('.stp');
      s1.children[1].onclick = () => { if (R > 1) { R--; draw(); } }; s1.children[2].onclick = () => { if (R < 10) { R++; MW.sfx('tap'); draw(); } };
      s2.children[1].onclick = () => { if (C > 1) { C--; draw(); } }; s2.children[2].onclick = () => { if (C < 10) { C++; MW.sfx('tap'); draw(); } };
      draw(); body.append(vis, lbl, ctl);
      keypad(body, { max: 3, onSubmit: (v, clear) => {
        if (R !== r || C !== c) { ctx.bad(`كَوِّنْ ${toAr(r)} صُفُوفٍ، وَفِي كُلِّ صَفٍّ ${toAr(c)}.`); return; }
        if (v === p) ok(ctx, api, `[[${r} × ${c} = ${p}]]`); else { ctx.bad('عُدَّ بِالْقَفْزِ صَفًّا صَفًّا.'); clear(); }
      } });
    };
    const fact = (body, api) => {
      const a = ri(0, 10), b = ri(ctx.easy ? 1 : 0, ctx.easy ? 5 : 10), p = a * b;
      api.setInst(`أَوْجِدِ النَّاتِجَ: [[${a} × ${b} = □]]`);
      body.appendChild(el(MW.VIS.eq({ s: `${a} × ${b} = □` })));
      keypad(body, { max: 3, onSubmit: (v, clear) => { if (v === p) ok(ctx, api, `[[${a} × ${b} = ${p}]]`); else { ctx.bad(a === 0 || b === 0 ? 'أَيُّ عَدَدٍ مَضْرُوبٍ فِي صِفْرٍ = صِفْرٌ.' : a === 1 || b === 1 ? 'أَيُّ عَدَدٍ مَضْرُوبٍ فِي وَاحِدٍ = الْعَدَدُ نَفْسُهُ.' : 'اسْتَعْمِلْ حَقِيقَةً تَعْرِفُهَا أَوِ ارْسُمْ شَبَكَةً.'); clear(); } } });
    };
    rounds(host, ctx, [build, fact, build, fact]);
  };

  /* أسماء الأنشطة للعرض */
  MW.ACT_NAMES = { pattern: 'أَكْمِلِ النَّمَطَ وَرَتِّبْ وَأَنْشِئْ', count: 'عُدَّ وَطَابِقْ وَاكْتُبْ', compare: 'قَارِنْ وَرَتِّبْ', order: 'قَارِنْ وَرَتِّبِ الْأَعْدَادَ الْكَبِيرَةَ', addGroups: 'اجْمَعِ الْمَجْمُوعَاتِ', steps4: 'حُلَّ الْمَسْأَلَةَ بِالْخُطُوَاتِ الْأَرْبَعِ', placeValue: 'كَوِّنِ الْعَدَدَ بِالْعِصِيِّ وَالْمُكَعَّبَاتِ', hundredChart: 'الْعَدُّ الْقَفْزِيُّ عَلَى لَوْحَةِ الْمِئَةِ', graph: 'مَثِّلِ الْبَيَانَاتِ وَاقْرَأْهَا', column: 'الْجَمْعُ وَالطَّرْحُ الرَّأْسِيُّ', match: 'طَابِقْ صِيَغَ الْعَدَدِ', array: 'كَوِّنِ الشَّبَكَاتِ وَاضْرِبْ' };
})(typeof window !== 'undefined' ? window : globalThis);
