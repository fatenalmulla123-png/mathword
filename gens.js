/* عالم الرياضيات الذكي — مولّدات الأسئلة: كل محاولة تنتج أسئلة جديدة، والإجابة تُحسب برمجيًا فتكون صحيحة دائمًا.
   المستويات: knowledge (المعرفة)، reasoning (الاستدلال)، application (التطبيق) */
(function (root) {
  'use strict';
  const MW = root.MW = root.MW || {};
  const { ri, pick, shuffle, F } = MW;

  /* ---------- أدوات بناء الخيارات ---------- */
  const key = o => typeof o === 'string' ? o : JSON.stringify(o);
  function mc(correct, distractors, want) {
    want = want || 4;
    const seen = new Set([key(correct)]), d = [];
    for (const x of distractors) { if (x == null) continue; const k = key(x); if (!seen.has(k)) { seen.add(k); d.push(x); } }
    const opts = shuffle([correct].concat(shuffle(d).slice(0, want - 1)));
    return { opts, ans: opts.findIndex(o => key(o) === key(correct)) };
  }
  /* خيارات عددية: تُستبعد القيم خارج المدى والمكررة؛ وتُكمل تلقائيًا إن نقصت */
  function mcNum(ans, cands, lo, hi, fmt) {
    lo = lo == null ? 0 : lo; hi = hi == null ? 1e9 : hi; fmt = fmt || (n => '[[' + F(n) + ']]');
    const pool = cands.filter(n => Number.isInteger(n) && n >= lo && n <= hi && n !== ans);
    let k = 1; while (new Set(pool).size < 3 && k < 50) { [ans + k, ans - k].forEach(n => { if (n >= lo && n <= hi && n !== ans) pool.push(n); }); k++; }
    return mc(fmt(ans), pool.map(fmt));
  }
  const Q = (level, q, v, m, hint, explain) => ({ level, q, v: v || null, opts: m.opts, ans: m.ans, hint, explain });

  /* ---------- مفردات القصص ---------- */
  const BOYS = ['سعد', 'فهد', 'خالد', 'علي', 'محمد', 'عمر', 'يوسف', 'سلمان', 'ماجد'];
  const GIRLS = ['ريم', 'سارة', 'هند', 'نورة', 'لمى', 'جنى', 'مها', 'رزان', 'جود'];
  const ITEMS = [
    { s: 'تفاحة', p: 'تفاحات', e: '🍎' }, { s: 'قلمًا', p: 'أقلام', e: '✏️' }, { s: 'كرة', p: 'كرات', e: '⚽' },
    { s: 'وردة', p: 'وردات', e: '🌸' }, { s: 'كتابًا', p: 'كتب', e: '📚' }, { s: 'بالونًا', p: 'بالونات', e: '🎈' },
    { s: 'سمكة', p: 'سمكات', e: '🐟' }, { s: 'كعكة', p: 'كعكات', e: '🧁' }, { s: 'ملصقًا', p: 'ملصقات', e: '⭐' }, { s: 'سيارة', p: 'سيارات', e: '🚗' }
  ];
  const cnt = (n, it) => { const r = n % 100; return '[[' + F(n) + ']] ' + (n >= 3 && n <= 10 || (n > 100 && r >= 3 && r <= 10) ? it.p : it.s); };
  function story(a, b, big) {
    const it = pick(ITEMS), boy = Math.random() < 0.5, n = pick(boy ? BOYS : GIRLS);
    const t = boy ? [
      `مع ${n} ${cnt(a, it)}، واشترى ${cnt(b, it)}. كم ${it.s} مع ${n} الآن؟`,
      `جمع ${n} ${cnt(a, it)} في الصباح، و${cnt(b, it)} في المساء. كم ${it.s} جمع ${n} في اليوم كله؟`,
      `عند ${n} ${cnt(a, it)}، وأعطاه أبوه ${cnt(b, it)}. كم ${it.s} عند ${n} الآن؟`
    ] : [
      `مع ${n} ${cnt(a, it)}، واشترت ${cnt(b, it)}. كم ${it.s} مع ${n} الآن؟`,
      `جمعت ${n} ${cnt(a, it)} يوم الأحد، و${cnt(b, it)} يوم الاثنين. كم ${it.s} جمعت ${n} في اليومين؟`,
      `عند ${n} ${cnt(a, it)}، وأهدتها جدتها ${cnt(b, it)}. كم ${it.s} عند ${n} الآن؟`
    ];
    if (big) t.push(`على الرف الأول ${cnt(a, it)}، وعلى الرف الثاني ${cnt(b, it)}. كم ${it.s} على الرفين معًا؟`);
    return { text: pick(t), it, name: n };
  }

  /* ---------- أسئلة حل المسائل (مشتركة بين الصفوف) ---------- */
  function problemQ(level, a, b, lo, hi) {
    const s = a + b, st = story(a, b, s > 20), V = { t: 'problem', e: st.it.e, s: st.text };
    if (level === 'knowledge') {
      const m = mc(`[[${F(a)}]] و [[${F(b)}]]`, [`[[${F(a)}]] و [[${F(s)}]]`, `[[${F(b)}]] و [[${F(s)}]]`, `[[${F(a)}]] فقط`]);
      return Q(level, 'أفهم: ما المعطيات (الأعداد المعروفة) في المسألة؟', V, m, 'ابحث عن العددين المكتوبين في المسألة.', `المعطيات هي العددان المذكوران: ${F(a)} و ${F(b)}. والمطلوب هو المجموع.`);
    }
    if (level === 'reasoning') {
      const m = mc(`[[${F(a)} + ${F(b)}]]`, [`[[${F(Math.max(a, b))} - ${F(Math.min(a, b))}]]`, `[[${F(a)} + ${F(a)}]]`, `[[${F(b)} + ${F(b)}]]`, `[[${F(s)} + ${F(a)}]]`]);
      return Q(level, 'أخطط: أي جملة عددية تحل المسألة؟', V, m, 'هل يزيد العدد أم ينقص؟ عندما نضم شيئين نجمع.', `الكمية زادت، إذن نجمع: [[${F(a)} + ${F(b)} = ${F(s)}]].`);
    }
    const m = mcNum(s, [s + 1, s - 1, s + 10, s - 10, Math.abs(a - b), a, s + 2], lo, hi);
    return Q(level, 'أحل: ما الإجابة؟', V, m, 'اجمع العددين، وابدأ بالآحاد.', `[[${F(a)} + ${F(b)} = ${F(s)}]]. أتحقق: الناتج أكبر من كل عدد من العددين، وهذا منطقي.`);
  }

  const G = MW.GEN = {};

  /* ===== الصف الأول ===== */
  const TOKS = ['c-r', 'c-b', 's-y', 's-g', 't-p', 't-o', 'st-y', 'h-r', 'd-b', 'c-g', 's-p', 'h-p'];
  function unitPattern(easy) {
    const pool = shuffle(TOKS.filter((t, i, a) => a.findIndex(x => x.split('-')[0] === t.split('-')[0] && x.split('-')[1] === t.split('-')[1]) === i));
    const [A, B, C] = pool;
    const forms = easy ? [[A, B]] : [[A, B], [A, A, B], [A, B, B], [A, B, C]];
    return { unit: pick(forms), extra: pool[3] };
  }
  const shapeOpt = tok => ({ t: 'shapes', items: [tok] });
  G.g1_patterns = function (level, easy) {
    const { unit, extra } = unitPattern(easy);
    const L = unit.length;
    if (level === 'knowledge') {
      const len = L * (L === 2 ? 3 : 2) + (L === 2 ? 0 : 1);
      const seq = []; for (let i = 0; i < len + 1; i++) seq.push(unit[i % L]);
      const ans = seq[len];
      const m = mc(shapeOpt(ans), [...new Set(unit)].map(shapeOpt).concat([shapeOpt(extra)]));
      return Q(level, 'ما الشكل التالي في النمط؟', { t: 'pattern', seq, missing: [len] }, m, 'ابحث عن الجزء الذي يتكرر، ثم كرره.', `وحدة النمط تتكرر، لذلك الشكل التالي هو: ${MW.shapeName(ans)}.`);
    }
    if (level === 'reasoning') {
      const seq = []; for (let i = 0; i < L * 3; i++) seq.push(unit[i % L]);
      const wrong = [unit.slice(0, L - 1), unit.concat([unit[0]]), unit.slice(0, L - 1).concat([extra])];
      if (L === 2) wrong.push([unit[0], unit[0], unit[1]]);
      const m = mc({ t: 'shapes', items: unit }, wrong.filter(w => w.length).map(w => ({ t: 'shapes', items: w })));
      return Q(level, 'ما وحدة النمط (الجزء الذي يتكرر)؟', { t: 'pattern', seq }, m, 'غطِّ النمط بيدك وافتح شكلًا شكلًا حتى تجد أين يبدأ التكرار.', 'الوحدة هي أصغر جزء يتكرر بالترتيب نفسه من بداية النمط.');
    }
    const len = L * 3 + (L === 2 ? 2 : 0), seq = []; for (let i = 0; i < len; i++) seq.push(unit[i % L]);
    const mi = ri(L, len - 2);
    const m = mc(shapeOpt(seq[mi]), [...new Set(unit)].map(shapeOpt).concat([shapeOpt(extra)]));
    const n = pick(GIRLS);
    return Q(level, `رتّبت ${n} الخرز على شكل نمط، فسقطت خرزة. ما الخرزة الناقصة؟`, { t: 'pattern', seq, missing: [mi] }, m, 'انظر إلى الأشكال قبل الخرزة الناقصة وبعدها.', `الخرزة الناقصة: ${MW.shapeName(seq[mi])}، لأن الوحدة تتكرر بالترتيب نفسه.`);
  };

  const OBJ = ['🍎', '⭐', '🌸', '⚽', '🐟', '🎈', '🍓', '🚗', '🧁', '🟦'];
  G.g1_numbers = function (level, easy) {
    if (level === 'knowledge') {
      const n = easy ? ri(3, 10) : ri(6, 20), e = pick(OBJ);
      const m = mcNum(n, [n + 1, n - 1, n + 2, n - 2, n + 10, n - 10], 0, 20);
      return Q(level, 'كم عدد الأشياء في الصورة؟', { t: 'objs', e, n, frame: n > 10 || Math.random() < 0.4 }, m, 'عدّ كل شيء مرة واحدة. الإطار العشري الممتلئ = ١٠.', `العدد ${MW.toAr(n)}${n > 10 ? ` (عشرة و ${MW.toAr(n - 10)})` : ''}.`);
    }
    if (level === 'reasoning') {
      if (!easy && Math.random() < 0.5) {
        const o = ri(1, 9), n = 10 + o;
        const m = mcNum(n, [o, 10 + o + 1, 10 + o - 1, o * 10 > 20 ? null : o * 10, 20 + o], 0, 30);
        return Q(level, `إطار عشري ممتلئ و [[${o}]] من الآحاد. ما العدد؟`, { t: 'objs', e: '🔵', n, frame: true }, m, 'الإطار الممتلئ = ١٠، ثم أكمل العد.', `[[10 + ${o} = ${n}]]`);
      }
      const after = Math.random() < 0.5, x = after ? ri(easy ? 1 : 5, 19) : ri(easy ? 2 : 6, 20), n = after ? x + 1 : x - 1;
      const m = mcNum(n, [x, after ? x - 1 : x + 1, n + 2, n - 2, n + 10], 0, 20);
      return Q(level, `ما العدد الذي يأتي ${after ? 'بعد' : 'قبل'} العدد [[${x}]] مباشرة؟`, { t: 'nl', from: Math.max(0, x - 4), to: Math.min(20, Math.max(0, x - 4) + 8), step: 1, hl: [x] }, m, after ? 'العدد الذي بعده أكبر بواحد.' : 'العدد الذي قبله أصغر بواحد.', `${after ? 'بعد' : 'قبل'} ${MW.toAr(x)} يأتي ${MW.toAr(n)}.`);
    }
    const n = easy ? ri(3, 10) : ri(11, 20);
    if (Math.random() < 0.5) {
      const rev = n >= 10 ? +String(n).split('').reverse().join('') : null;
      const m = mcNum(n, [rev, n + 1, n - 1, n - 10 > 0 ? n - 10 : null, n + 10], 0, 99);
      return Q(level, `أي عدد يُقرأ «${MW.words(n)}»؟`, null, m, 'العشرة رقمها ١ في الأعداد من ١١ إلى ١٩.', `«${MW.words(n)}» يُكتب [[${n}]].`);
    }
    const m = mc(MW.words(n), [n + 1, n - 1, n + 2, n >= 11 ? n - 10 : n + 10].filter(x => x >= 0 && x <= 20 && x !== n).map(MW.words));
    return Q(level, `كيف نقرأ العدد [[${n}]]؟`, { t: 'objs', e: pick(OBJ), n, frame: n > 10 }, m, 'عدّ الصور لتتأكد من العدد.', `[[${n}]] يُقرأ «${MW.words(n)}».`);
  };

  const SYMS = { '>': '[[>]] أكبر من', '<': '[[<]] أصغر من', '=': '[[=]] يساوي' };
  function threeDistinct(lo, hi, k) { const s = new Set(); while (s.size < k) s.add(ri(lo, hi)); return [...s]; }
  function symQ(level, a, b, fmtV, hint) {
    const sym = a > b ? '>' : a < b ? '<' : '=';
    const m = mc(SYMS[sym], Object.values(SYMS).filter(x => x !== SYMS[sym]), 3);
    return Q(level, 'اختر الرمز المناسب لوضعه في ○', { t: 'cmp', a, b }, m, hint, `[[${F(a)} ${sym} ${F(b)}]]: ${MW.toAr(F(a))} ${sym === '>' ? 'أكبر من' : sym === '<' ? 'أصغر من' : 'يساوي'} ${MW.toAr(F(b))}.`);
  }
  function orderQ(level, nums, hint, intro, ascOnly) {
    const asc = ascOnly || Math.random() < 0.6, sorted = nums.slice().sort((x, y) => asc ? x - y : y - x);
    const f = arr => '{{' + arr.map(F).join('، ') + '}}';
    const wrongs = [nums.slice().sort((x, y) => asc ? y - x : x - y), shuffle(nums), shuffle(nums), [sorted[1], sorted[0]].concat(sorted.slice(2))];
    const m = mc(f(sorted), wrongs.map(f));
    return Q(level, (intro || '') + `رتّب الأعداد ${asc ? 'تصاعديًا (من الأصغر إلى الأكبر)' : 'تنازليًا (من الأكبر إلى الأصغر)'}:`, { t: 'text', s: '{{' + nums.map(F).join('   ') + '}}', big: true }, m, hint, `الترتيب ال${asc ? 'تصاعدي' : 'تنازلي'}: ${f(sorted)}.`);
  }
  G.g1_compare = function (level, easy) {
    const hi = easy ? 10 : 20;
    if (level === 'knowledge') {
      const big = Math.random() < 0.5, nums = threeDistinct(0, hi, 3), ans = big ? Math.max(...nums) : Math.min(...nums);
      const m = mc(`[[${ans}]]`, nums.filter(x => x !== ans).map(x => `[[${x}]]`), 3);
      return Q(level, `أي عدد هو ${big ? 'الأكبر' : 'الأصغر'}؟`, { t: 'nl', from: 0, to: hi, step: 1 }, m, `استعمل خط الأعداد: ${big ? 'العدد الذي يأتي بعد يكون أكبر' : 'العدد الذي يأتي قبل يكون أصغر'}.`, `${MW.toAr(ans)} هو ${big ? 'الأكبر' : 'الأصغر'}.`);
    }
    if (level === 'reasoning') {
      const a = ri(1, hi), b = Math.random() < 0.2 ? a : ri(1, hi), e = pick(OBJ);
      const W = a > b ? 'أكثر من' : a < b ? 'أقل من' : 'يساوي';
      const m = mc(W, ['أكثر من', 'أقل من', 'يساوي'].filter(x => x !== W), 3);
      return Q(level, `قارن: {{${a}}} ○ {{${b}}}. ما الكلمة المناسبة؟`, { t: 'multi', items: [{ t: 'objs', e, n: a, frame: a > 10 }, { t: 'objs', e, n: b, frame: b > 10 }] }, m, 'صل كل شيء بما يقابله: المجموعة التي يبقى منها أشياء بلا مقابل هي الأكثر.', `${MW.toAr(a)} ${W} ${MW.toAr(b)}.`);
    }
    if (Math.random() < 0.5) return orderQ(level, threeDistinct(0, hi, 3), 'حدد مكان كل عدد على خط الأعداد.', '', true);
    const a = ri(0, hi - 2), mid = a + 1;
    const m = mcNum(mid, [a, a + 2, a + 3, a - 1], 0, hi);
    return Q(level, `أي عدد يقع بين [[${a}]] و [[${a + 2}]] على خط الأعداد؟`, { t: 'nl', from: Math.max(0, a - 3), to: Math.max(0, a - 3) + 8, step: 1, hl: [a, a + 2], hide: [mid] }, m, 'العدد الذي بينهما أكبر من الأول بواحد.', `[[${mid}]] يقع بين ${MW.toAr(a)} و ${MW.toAr(a + 2)}.`);
  };

  G.g1_addfacts = function (level, easy) {
    const max = easy ? 8 : 12;
    let a = ri(1, max - 1), b = ri(1, max - a); const s = a + b;
    if (level === 'knowledge') {
      const e = pick(OBJ), eq = (x, y, z) => `[[${x} + ${y} = ${z}]]`;
      const m = mc(eq(a, b, s), [eq(a, b, s + 1), eq(a + 1, b, s + 1), a > 1 ? eq(a - 1, b, s - 1) : eq(a, b + 1, s + 1), eq(a, b, s - 1)]);
      return Q(level, 'أي جملة جمع تناسب الصورة؟', { t: 'groups', a: { e, n: a }, b: { e, n: b } }, m, 'عدّ المجموعة الأولى، ثم الثانية، ثم الكل.', `${MW.toAr(a)} و ${MW.toAr(b)} معًا ${MW.toAr(s)}: [[${a} + ${b} = ${s}]].`);
    }
    if (level === 'reasoning') {
      const m = mcNum(b, [s, b + 1, b - 1, a, b + 2], 0, 12);
      return Q(level, `ما العدد المفقود؟ [[${a} + □ = ${s}]]`, null, m, `ابدأ من ${MW.toAr(a)} وعدّ حتى تصل إلى ${MW.toAr(s)}.`, `[[${a} + ${b} = ${s}]].`);
    }
    if (Math.random() < 0.5) {
      const m = mcNum(s, [s + 1, s - 1, a, s + 2, Math.abs(a - b)], 0, 12);
      return Q(level, 'أوجد ناتج حقيقة الجمع الرأسية:', { t: 'vert', a, b, op: '+' }, m, 'الحقيقة الرأسية مثل الأفقية تمامًا.', `[[${a} + ${b} = ${s}]] أفقيًا، وهو الناتج نفسه رأسيًا.`);
    }
    if (a === b) b = b < max - a ? b + 1 : b; const s2 = a + b;
    const m = mcNum(s2, [s2 + 1, s2 - 1, a, b, s2 + 2], 0, 13);
    return Q(level, `إذا كان [[${a} + ${b} = ${s2}]] فإن [[${b} + ${a} = □]]`, null, m, 'هل يتغير المجموع إذا غيرنا ترتيب العددين؟', `ترتيب العددين لا يغير المجموع: [[${b} + ${a} = ${s2}]].`);
  };

  G.g1_problems = function (level, easy) {
    const a = ri(3, easy ? 6 : 12), b = ri(3, Math.min(easy ? 4 : 9, 20 - a));
    return problemQ(level, a, b, 0, 30);
  };

  /* ===== الصف الثاني ===== */
  G.g2_placevalue = function (level, easy) {
    const t = ri(1, 9), o = ri(easy ? 1 : 0, 9), n = t * 10 + o;
    if (level === 'knowledge') {
      const m = mcNum(n, [o > 0 ? o * 10 + t : null, t + o, n + 10, n - 10, n + 1], 1, 100);
      return Q(level, 'ما العدد الذي تمثله القطع؟', { t: 'blocks', tens: t, ones: o }, m, 'كل عصا = ١٠، وكل مكعب = ١.', `${MW.toAr(t)} عشرات و ${MW.toAr(o)} آحاد = [[${n}]].`);
    }
    if (level === 'reasoning') {
      if (t === o) return G.g2_placevalue(level, easy); // رقمان متماثلان يجعلان السؤال غامضًا
      const tens = Math.random() < 0.6 || o === 0, d = tens ? t : o, val = tens ? t * 10 : o;
      const m = mcNum(val, [d === val ? d * 10 : d, n, tens ? o : t * 10, val + 10], 0, 100);
      return Q(level, `ما قيمة الرقم [[${d}]] في العدد [[${n}]]؟`, { t: 'pv', n }, m, 'حدد منزلة الرقم أولًا: آحاد أم عشرات؟', `الرقم ${MW.toAr(d)} في منزلة ${tens ? 'العشرات' : 'الآحاد'}، فقيمته ${MW.toAr(val)}.`);
    }
    if (Math.random() < 0.5) {
      const m = mcNum(n, [o > 0 ? o * 10 + t : null, t + o, t * 100 + o, n + 10], 0, 999);
      return Q(level, `عدد يتكون من [[${t}]] عشرات و [[${o}]] آحاد. ما هو؟`, null, m, 'اكتب رقم العشرات على اليسار ورقم الآحاد على اليمين.', `[[${t * 10} + ${o} = ${n}]].`);
    }
    const m = mcNum(n, [o > 0 ? o * 10 + t : null, t + o, n + 10, n - 1], 0, 100);
    return Q(level, `ما العدد؟ [[${t * 10} + ${o} = □]]`, null, m, 'العشرات أولًا ثم الآحاد.', `[[${t * 10} + ${o} = ${n}]].`);
  };

  G.g2_skip = function (level, easy) {
    const step = easy ? 10 : pick([2, 5, 10]);
    const start = step === 10 ? ri(1, 40) : step * ri(1, 8);
    const seq = [0, 1, 2, 3].map(i => start + i * step), next = start + 4 * step;
    const RULE = { 2: 'أضف [[2]] في كل مرة', 5: 'أضف [[5]] في كل مرة', 10: 'أضف [[10]] في كل مرة', 1: 'أضف [[1]] في كل مرة', 3: 'أضف [[3]] في كل مرة' };
    if (level === 'knowledge') {
      const m = mcNum(next, [next + step, next - 1, seq[3] + 1, next + 10, next + 2], 0, 100);
      return Q(level, `أكمل النمط: {{${seq.join('، ')}، □}}`, null, m, 'كم نضيف من عدد إلى العدد الذي يليه؟', `القاعدة: أضف ${MW.toAr(step)}. [[${seq[3]} + ${step} = ${next}]].`);
    }
    if (level === 'reasoning') {
      const m = mc(RULE[step], Object.keys(RULE).filter(k => +k !== step).map(k => RULE[k]));
      return Q(level, `ما قاعدة النمط: {{${seq.join('، ')}}}؟`, { t: 'h100', hl: seq }, m, 'اطرح العدد الأول من العدد الثاني.', `[[${seq[1]} - ${seq[0]} = ${step}]]، إذن القاعدة: أضف ${MW.toAr(step)}.`);
    }
    const m = mcNum(next, [next + step, next - step, next + 1, next - 1, next + 10], 0, 100);
    return Q(level, `لوّن ${pick(GIRLS)} أعدادًا على لوحة المئة بالعد القفزي. ما العدد المخفي التالي؟`, { t: 'h100', hl: seq, q: [next] }, m, 'تابع القفزات بالعدد نفسه.', `العد القفزي بـ ${MW.toAr(step)}: العدد التالي [[${next}]].`);
  };

  const DATA_SETS = [
    { title: 'الفاكهة المفضلة لطلاب الصف', unit: 'طالبًا', rows: [['تفاح', '🍎'], ['موز', '🍌'], ['برتقال', '🍊'], ['عنب', '🍇']] },
    { title: 'الرياضة المفضلة', unit: 'طالبًا', rows: [['كرة', '⚽'], ['سباحة', '🏊'], ['جري', '🏃'], ['دراجة', '🚲']] },
    { title: 'الطيور في الحديقة', unit: 'طائرًا', rows: [['حمام', '🕊️'], ['عصافير', '🐦'], ['بط', '🦆'], ['ببغاء', '🦜']] },
    { title: 'الكتب التي قرأها الأصدقاء', unit: 'كتابًا', rows: [['سعد', '📘'], ['فهد', '📗'], ['علي', '📙'], ['خالد', '📕']] }
  ];
  function dataset(k) {
    const d = pick(DATA_SETS), rows = shuffle(d.rows).slice(0, k), vals = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, k);
    return { d, rows: rows.map((r, i) => ({ label: r[0], e: r[1], n: vals[i] })) };
  }
  G.g2_data = function (level, easy) {
    const { d, rows } = dataset(easy ? 3 : pick([3, 4]));
    if (level === 'knowledge') {
      const r = pick(rows), m = mcNum(r.n, rows.filter(x => x !== r).map(x => x.n).concat([r.n + 1, r.n - 1]), 0, 10);
      return Q(level, `كم ${d.unit} في سطر «${r.label}»؟`, { t: 'picto', title: d.title, rows, key: 'المفتاح: كل صورة تمثل [[1]]' }, m, 'عدّ الصور في الصف المطلوب فقط.', `في سطر «${r.label}» ${MW.toAr(r.n)} من الصور، وكل صورة تمثل ١، إذن العدد ${MW.toAr(r.n)}.`);
    }
    if (level === 'reasoning') {
      const most = Math.random() < 0.5, r = rows.reduce((x, y) => (most ? y.n > x.n : y.n < x.n) ? y : x);
      const m = mc(r.label, rows.filter(x => x !== r).map(x => x.label));
      return Q(level, `أيها ${most ? 'الأكثر' : 'الأقل'} في التمثيل بالأعمدة؟`, { t: 'bar', title: d.title, rows }, m, `انظر إلى العمود ${most ? 'الأطول' : 'الأقصر'}.`, `«${r.label}» عموده ${most ? 'الأطول' : 'الأقصر'} (${MW.toAr(r.n)}).`);
    }
    const [x, y] = shuffle(rows).slice(0, 2), A = x.n > y.n ? x : y, B = A === x ? y : x;
    if (Math.random() < 0.5) {
      const diff = A.n - B.n, m = mcNum(diff, [A.n + B.n, A.n, B.n, diff + 1, diff - 1], 0, 20);
      return Q(level, `كم يزيد «${A.label}» على «${B.label}»؟`, { t: 'bar', title: d.title, rows }, m, 'اقرأ العمودين ثم اطرح الأصغر من الأكبر.', `[[${A.n} - ${B.n} = ${diff}]].`);
    }
    const sum = A.n + B.n, m = mcNum(sum, [A.n - B.n, sum + 1, sum - 1, A.n, sum + 2], 0, 20);
    return Q(level, `كم مجموع «${A.label}» و«${B.label}» معًا؟`, { t: 'picto', title: d.title, rows, key: 'المفتاح: كل صورة تمثل [[1]]' }, m, 'عدّ الصور في الصفين ثم اجمعهما.', `[[${A.n} + ${B.n} = ${sum}]].`);
  };

  function addNoCarry(lo, hi, digits) {
    for (;;) { const a = ri(lo, hi), b = ri(lo, hi); const as = String(a).padStart(digits, '0'), bs = String(b).padStart(digits, '0'); let ok = a + b <= Math.pow(10, digits) - 1; for (let i = 0; i < digits; i++) if (+as[i] + +bs[i] > 9) ok = false; if (ok) return [a, b]; }
  }
  function addCarry(lo, hi, digits) {
    for (;;) { const a = ri(lo, hi), b = ri(lo, hi); if (a + b > Math.pow(10, digits) - 1) continue; if ((a % 10) + (b % 10) >= 10) return [a, b]; }
  }
  const noCarrySum = (a, b) => { const as = String(a), bs = String(b).padStart(as.length, '0'); let r = ''; for (let i = 0; i < as.length; i++) r += (+as[i] + +bs[i]) % 10; return +r; };
  const naiveSub = (a, b) => { const as = String(a), bs = String(b).padStart(as.length, '0'); let r = ''; for (let i = 0; i < as.length; i++) r += Math.abs(+as[i] - +bs[i]); return +r; };
  function subBorrow(lo, hi) { for (;;) { const a = ri(lo, hi), b = ri(10, a - 1); if (b < a && (b % 10) > (a % 10)) return [a, b]; } }
  function subNoBorrow(lo, hi) { for (;;) { const a = ri(lo, hi), b = ri(10, a - 1); const as = String(a), bs = String(b).padStart(as.length, '0'); let ok = true; for (let i = 0; i < as.length; i++) if (+bs[i] > +as[i]) ok = false; if (ok && b < a) return [a, b]; } }

  G.g2_addsub = function (level, easy) {
    if (level === 'knowledge') {
      const [a, b] = addNoCarry(10, 60, 2), s = a + b, m = mcNum(s, [s + 10, s - 10, s + 1, s - 1, a - b > 0 ? a - b : null], 0, 99);
      return Q(level, 'أوجد ناتج الجمع:', { t: 'vert', a, b, op: '+' }, m, 'اجمع الآحاد أولًا ثم العشرات.', `[[${a} + ${b} = ${s}]].`);
    }
    if (level === 'reasoning') {
      const [a, b] = easy ? subNoBorrow(30, 99) : subBorrow(30, 99), d = a - b;
      const m = mcNum(d, [naiveSub(a, b), d + 10, d - 10, d + 1, a + b > 99 ? null : a + b], 0, 99);
      return Q(level, 'أوجد ناتج الطرح:', { t: 'vert', a, b, op: '-' }, m, easy ? 'اطرح الآحاد ثم العشرات.' : 'هل رقم الآحاد في الأعلى أصغر؟ إذن خذ عشرة من العشرات.', `[[${a} - ${b} = ${d}]]. أتحقق: [[${d} + ${b} = ${a}]].`);
    }
    const [a, b] = easy ? addNoCarry(10, 50, 2) : addCarry(12, 80, 2), s = a + b;
    const m = mcNum(s, [noCarrySum(a, b), s + 10, s - 1, s + 1, s - 10], 0, 99);
    const st = story(a, b, true);
    return Q(level, st.text, { t: 'vert', a, b, op: '+' }, m, 'إذا كان مجموع الآحاد ١٠ أو أكثر فاحمل ١ إلى العشرات.', `[[${a} + ${b} = ${s}]].`);
  };

  G.g2_problems = function (level, easy) {
    const [a, b] = easy ? addNoCarry(10, 50, 2) : (Math.random() < 0.5 ? addCarry(12, 70, 2) : addNoCarry(10, 60, 2));
    return problemQ(level, a, b, 0, 99);
  };

  /* ===== الصف الثالث ===== */
  function bigNum(easy) {
    const len = easy ? 4 : 5; let s = '' + ri(1, 9);
    for (let i = 1; i < len; i++) s += Math.random() < 0.25 ? '0' : ri(1, 9);
    return +s;
  }
  function swapVariants(n) {
    const s = String(n), out = new Set(), ok = x => x >= 1000 && x <= 99999 && x !== n;
    for (let i = 0; i < s.length - 1; i++) { const a = s.split(''); [a[i], a[i + 1]] = [a[i + 1], a[i]]; if (a[0] !== '0') out.add(+a.join('')); }
    const z = s.indexOf('0'); if (z > 0) out.add(+(s.slice(0, z) + s.slice(z + 1)));
    if (s.length < 5) out.add(+(s.slice(0, 1) + '0' + s.slice(1)));
    for (let i = 0; i < s.length; i++) { const a = s.split(''); a[i] = String((+a[i] + 1) % 10); if (a[0] !== '0') out.add(+a.join('')); }
    return [...out].filter(ok);
  }
  G.g3_readwrite = function (level, easy) {
    const n = bigNum(easy);
    if (level === 'knowledge') {
      const m = mcNum(n, swapVariants(n), 1000, 999999);
      return Q(level, `اكتب بالصيغة القياسية: «${MW.words(n)}»`, null, m, 'ابدأ بالجزء قبل كلمة «ألف»، ثم أكمل المئات والعشرات والآحاد، وضع صفرًا في المنزلة الفارغة.', `«${MW.words(n)}» = [[${F(n)}]].`);
    }
    if (level === 'reasoning') {
      const s = String(n); let idx; const cand = [];
      for (let i = 0; i < s.length; i++) if (s[i] !== '0' && s.indexOf(s[i]) === s.lastIndexOf(s[i])) cand.push(i);
      if (!cand.length) return G.g3_readwrite('knowledge', easy);
      idx = pick(cand); const d = +s[idx], p = Math.pow(10, s.length - 1 - idx), val = d * p;
      const m = mcNum(val, [d, val * 10, val / 10, val * 100, val / 100, val * 1000].filter(x => Number.isInteger(x) && x !== val), 0, 999999);
      return Q(level, `ما قيمة الرقم [[${d}]] في العدد [[${F(n)}]]؟`, { t: 'pv', n, hl: idx }, m, 'حدد منزلة الرقم في جدول المنازل.', `الرقم ${MW.toAr(d)} في منزلة ${['عشرات الألوف', 'الألوف', 'المئات', 'العشرات', 'الآحاد'].slice(5 - s.length)[idx]}، فقيمته [[${F(val)}]].`);
    }
    if (Math.random() < 0.5) {
      const f = x => '[[' + MW.expanded(x) + ']]';
      const m = mc(f(n), swapVariants(n).filter(x => MW.expanded(x) !== MW.expanded(n)).map(f));
      return Q(level, `ما الصيغة التحليلية للعدد [[${F(n)}]]؟`, null, m, 'اكتب قيمة كل رقم حسب منزلته، ولا تكتب الأصفار.', `${f(n)}.`);
    }
    const m = mc(MW.words(n), swapVariants(n).map(MW.words));
    return Q(level, `ما الصيغة اللفظية للعدد [[${F(n)}]]؟`, { t: 'pv', n }, m, 'اقرأ الأرقام قبل الفاصلة ثم قل «ألف»، ثم اقرأ ما بعدها.', `[[${F(n)}]] = «${MW.words(n)}».`);
  };

  function closeNums(k, easy) {
    const base = bigNum(easy), s = new Set([base]), len = String(base).length;
    while (s.size < k) { const p = Math.pow(10, ri(0, len - 2)); const v = base + ri(-9, 9) * p; if (v >= Math.pow(10, len - 1) && v < Math.pow(10, len)) s.add(v); }
    return [...s];
  }
  G.g3_compare = function (level, easy) {
    if (level === 'knowledge') {
      const big = Math.random() < 0.5, nums = closeNums(4, easy), ans = big ? Math.max(...nums) : Math.min(...nums);
      const m = mc(`[[${F(ans)}]]`, nums.filter(x => x !== ans).map(x => `[[${F(x)}]]`));
      return Q(level, `أي عدد هو ${big ? 'الأكبر' : 'الأصغر'}؟`, null, m, 'قارن من أكبر منزلة (من اليسار) حتى تجد رقمين مختلفين.', `[[${F(ans)}]] هو ${big ? 'الأكبر' : 'الأصغر'}.`);
    }
    if (level === 'reasoning') {
      const [a, b0] = closeNums(2, easy), b = Math.random() < 0.15 ? a : b0;
      return symQ(level, a, b, null, 'قارن الأرقام منزلة منزلة بدءًا من اليسار.');
    }
    return orderQ(level, closeNums(easy ? 3 : 4, easy), 'قارن كل عددين بدءًا من أكبر منزلة.', pick(['أعداد زوار المتاحف في أسبوع. ', 'أعداد الكتب في أربع مكتبات. ', '']));
  };

  G.g3_addsub = function (level, easy) {
    if (level === 'knowledge') {
      const [a, b] = easy ? addNoCarry(100, 450, 3) : addCarry(105, 560, 3), s = a + b;
      const m = mcNum(s, [noCarrySum(a, b), s + 10, s - 10, s + 100, s - 100], 0, 999);
      return Q(level, 'أوجد ناتج الجمع:', { t: 'vert', a, b, op: '+' }, m, 'ابدأ بالآحاد، وإذا كان المجموع ١٠ أو أكثر فاحمل ١.', `[[${a} + ${b} = ${s}]].`);
    }
    if (level === 'reasoning') {
      const [a, b] = easy ? subNoBorrow(300, 999) : subBorrow(300, 999), d = a - b;
      if (Math.random() < 0.5) {
        const m = mcNum(d, [naiveSub(a, b), d + 10, d - 10, d + 100, d - 100], 0, 999);
        return Q(level, 'أوجد ناتج الطرح:', { t: 'vert', a, b, op: '-' }, m, 'إذا كان الرقم العلوي أصغر فخذ ١ من المنزلة التالية.', `[[${a} - ${b} = ${d}]]. أتحقق: [[${d} + ${b} = ${a}]].`);
      }
      const m = mc(`[[${d} + ${b}]]`, [`[[${d} - ${b}]]`, `[[${a} + ${b}]]`, `[[${a} + ${d}]]`]);
      return Q(level, `أي عملية نتحقق بها من صحة [[${a} - ${b} = ${d}]]؟`, null, m, 'الجمع عكس الطرح: الناتج + العدد المطروح = ؟', `[[${d} + ${b} = ${a}]]، فالإجابة صحيحة.`);
    }
    const [a, b] = addCarry(120, 520, 3), s = a + b;
    const st = story(a, b, true);
    const m = mcNum(s, [noCarrySum(a, b), s + 10, s - 10, s + 100, s + 1], 0, 999);
    return Q(level, st.text, null, m, 'اكتب العددين رأسيًا، واجمع منزلة منزلة.', `[[${a} + ${b} = ${s}]].`);
  };

  const BOXES = [{ p: 'علب', d: 'علبتين', s: 'علبة' }, { p: 'صناديق', d: 'صندوقين', s: 'صندوق' }, { p: 'أكياس', d: 'كيسين', s: 'كيس' }, { p: 'سلال', d: 'سلتين', s: 'سلة' }];
  G.g3_mult = function (level, easy) {
    const a = easy ? ri(1, 5) : ri(0, 10), b = easy ? ri(1, 5) : ri(0, 10), p = a * b;
    const near = [p + a, p - a, p + b, p - b, a + b, p + 1, p + 10];
    if (level === 'knowledge') {
      const m = mcNum(p, near.concat(a === 0 || b === 0 ? [Math.max(a, b), 1] : []), 0, 100);
      return Q(level, `أوجد الناتج: [[${a} × ${b} = □]]`, null, m, a === 0 || b === 0 ? 'أي عدد مضروب في صفر = ؟' : 'استعمل حقيقة تعرفها، أو العد القفزي.', `[[${a} × ${b} = ${p}]].`);
    }
    if (level === 'reasoning') {
      if (Math.random() < 0.6) {
        const r = ri(2, easy ? 5 : 7), c = ri(2, easy ? 5 : 9), pr = r * c;
        const m = mc(`[[${r} × ${c} = ${pr}]]`, [`[[${r} + ${c} = ${r + c}]]`, `[[${r} × ${c + 1} = ${r * (c + 1)}]]`, `[[${r - 1} × ${c} = ${(r - 1) * c}]]`]);
        return Q(level, 'أي جملة ضرب تمثل الشبكة؟', { t: 'array', r, c, e: pick(['🔵', '⭐', '🍎', '🟩']) }, m, 'عدّ الصفوف، ثم عدّ ما في كل صف.', `${MW.toAr(r)} صفوف في كل صف ${MW.toAr(c)}: [[${r} × ${c} = ${pr}]].`);
      }
      const n = ri(2, 10), zero = Math.random() < 0.5;
      const m = mcNum(zero ? 0 : 1, zero ? [1, n, 10] : [0, n, 10], 0, 10);
      return Q(level, zero ? `ما العدد المفقود؟ [[${n} × □ = 0]]` : `ما العدد المفقود؟ [[${n} × □ = ${n}]]`, null, m, zero ? 'متى يكون ناتج الضرب صفرًا؟' : 'أي عدد نضرب فيه فلا يتغير العدد؟', zero ? `أي عدد في صفر يساوي صفرًا (خاصية الضرب في الصفر)، إذن [[${n} × 0 = 0]].` : `أي عدد في واحد يساوي العدد نفسه (خاصية العنصر المحايد): [[${n} × 1 = ${n}]].`);
    }
    const r = ri(2, 10), c = ri(3, easy ? 5 : 10), bx = pick(BOXES), it = pick(ITEMS), pr = r * c;
    const m = mcNum(pr, [r + c, pr + c, pr - c, r * (c + 1), pr + 10], 0, 110);
    return Q(level, `في ${r === 2 ? bx.d : '[[' + r + ']] ' + bx.p}، في كل ${bx.s} ${cnt(c, it)}. كم ${it.s} في ${r === 2 ? 'المجموعتين' : 'جميعها'}؟`, { t: 'array', r, c, e: it.e }, m, 'مجموعات متساوية = ضرب: عدد المجموعات × ما في كل مجموعة.', `[[${r} × ${c} = ${pr}]].`);
  };

  G.g3_problems = function (level, easy) {
    const [a, b] = easy ? addNoCarry(100, 450, 3) : addCarry(110, 520, 3);
    if (level === 'reasoning') {
      const r = x => Math.round(x / 100) * 100, est = r(a) + r(b), st = story(a, b, true);
      const m = mcNum(est, [est + 100, est - 100, est + 200, r(a), est + 10], 0, 2000);
      return Q(level, `أتحقق بالتقدير: قرّب العددين إلى أقرب مئة. ما الناتج التقريبي؟`, { t: 'problem', e: st.it.e, s: st.text }, m, 'قرّب كل عدد إلى أقرب مئة، ثم اجمع.', `[[${F(a)}]] ≈ [[${r(a)}]]، و [[${F(b)}]] ≈ [[${r(b)}]]، والتقدير [[${est}]].`);
    }
    return problemQ(level, a, b, 0, 999);
  };

  /* ---------- اختبار: ٣ أسئلة (معرفة، استدلال، تطبيق) ---------- */
  MW.LEVELS = { knowledge: 'المعرفة', reasoning: 'الاستدلال', application: 'التطبيق' };
  MW.makeQuiz = function (skill, easy) {
    const g = G[skill.gen];
    return ['knowledge', 'reasoning', 'application'].map(l => g(l, !!easy));
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = MW;
})(typeof window !== 'undefined' ? window : globalThis);
