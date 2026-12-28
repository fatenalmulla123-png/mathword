/* عالم الرياضيات الذكي — الأدوات المشتركة: الأرقام العربية، الرسوم، شخصية عبقور، الصوت */
(function (root) {
  'use strict';
  const MW = root.MW = root.MW || {};

  /* ---------- أدوات عامة ---------- */
  const AR_DIG = '٠١٢٣٤٥٦٧٨٩';
  MW.toAr = s => String(s).replace(/(\d),(?=\d{3})/g, '$1٬').replace(/\d/g, d => AR_DIG[d]);
  MW.bare = s => String(s).replace(/[\u064B-\u0652\u0670]/g, ''); // النص دون حركات (لحساب المدد)
  MW.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  MW.F = n => Number(n).toLocaleString('en-US'); // 45326 → "45,326" ثم تُحوَّل للعربية عند العرض
  MW.ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  MW.pick = arr => arr[Math.floor(Math.random() * arr.length)];
  MW.shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  MW.uid = (len = 16) => { let s = ''; const c = 'abcdefghijklmnopqrstuvwxyz0123456789'; const r = (root.crypto && root.crypto.getRandomValues) ? root.crypto.getRandomValues(new Uint8Array(len)) : Array.from({ length: len }, () => Math.floor(Math.random() * 256)); for (let i = 0; i < len; i++) s += c[r[i] % c.length]; return s; };

  /* رمزا أكبر من وأصغر من يُرسمان شكلًا ثابتًا كما في الكتاب: المعادلة تُقرأ من اليمين، والفتحة الواسعة جهة العدد الأكبر.
     «أكبر من» رأسه إلى اليسار (فتحته إلى اليمين حيث العدد الأول الأكبر)، و«أصغر من» رأسه إلى اليمين. */
  MW.symHTML = sym => sym === '>' || sym === '&gt;' ? '<svg class="cmp-sym" viewBox="0 0 20 20" role="img" aria-label="أكبر من"><polyline points="15,3 4,10 15,17"/></svg>'
    : sym === '<' || sym === '&lt;' ? '<svg class="cmp-sym" viewBox="0 0 20 20" role="img" aria-label="أصغر من"><polyline points="5,3 16,10 5,17"/></svg>' : MW.esc(sym);
  const fixSyms = h => h.replace(/&gt;|&lt;/g, MW.symHTML);
  /* نص مع رياضيات: ما بين [[ ]] يُعرض من اليسار لليمين كما في كتب الرياضيات */
  MW.tx = s => fixSyms(MW.toAr(MW.esc(s))).replace(/\[\[(.+?)\]\]/g, '<span class="m">$1</span>').replace(/\{\{(.+?)\}\}/g, '<span class="mr">$1</span>');

  /* ---------- كتابة الأعداد بالحروف (حتى ٩٩٬٩٩٩) ---------- */
  const ONES = ['صِفْرٌ', 'وَاحِدٌ', 'اثْنَانِ', 'ثَلَاثَةٌ', 'أَرْبَعَةٌ', 'خَمْسَةٌ', 'سِتَّةٌ', 'سَبْعَةٌ', 'ثَمَانِيَةٌ', 'تِسْعَةٌ', 'عَشَرَةٌ'];
  const ONES_T = ['', '', '', 'ثَلَاثَةَ', 'أَرْبَعَةَ', 'خَمْسَةَ', 'سِتَّةَ', 'سَبْعَةَ', 'ثَمَانِيَةَ', 'تِسْعَةَ']; // قبل «عَشَرَ»
  const ONES_A = ['', '', '', 'ثَلَاثَةُ', 'أَرْبَعَةُ', 'خَمْسَةُ', 'سِتَّةُ', 'سَبْعَةُ', 'ثَمَانِيَةُ', 'تِسْعَةُ', 'عَشَرَةُ']; // قبل «آلَافٍ»
  const TEENS = { 11: 'أَحَدَ عَشَرَ', 12: 'اثْنَا عَشَرَ' };
  const TENS = ['', '', 'عِشْرُونَ', 'ثَلَاثُونَ', 'أَرْبَعُونَ', 'خَمْسُونَ', 'سِتُّونَ', 'سَبْعُونَ', 'ثَمَانُونَ', 'تِسْعُونَ'];
  const HUND = ['', 'مِئَةٌ', 'مِئَتَانِ', 'ثَلَاثُمِئَةٍ', 'أَرْبَعُمِئَةٍ', 'خَمْسُمِئَةٍ', 'سِتُّمِئَةٍ', 'سَبْعُمِئَةٍ', 'ثَمَانِمِئَةٍ', 'تِسْعُمِئَةٍ'];
  function under100(n) {
    if (n <= 10) return ONES[n];
    if (n < 20) return TEENS[n] || (ONES_T[n - 10] + ' عَشَرَ');
    const t = Math.floor(n / 10), o = n % 10;
    return o ? ONES[o] + ' وَ' + TENS[t] : TENS[t];
  }
  function under1000(n) {
    const h = Math.floor(n / 100), r = n % 100;
    if (!h) return under100(r);
    return r ? HUND[h] + ' وَ' + under100(r) : HUND[h];
  }
  MW.words = function (n) {
    n = Math.floor(n);
    if (n < 1000) return under1000(n);
    const th = Math.floor(n / 1000), r = n % 1000;
    let a;
    if (th === 1) a = 'أَلْفٌ';
    else if (th === 2) a = 'أَلْفَانِ';
    else if (th <= 10) a = ONES_A[th] + ' آلَافٍ';
    else a = under100(th) + ' أَلْفًا';
    return r ? a + ' وَ' + under1000(r) : a;
  };
  MW.expanded = n => { const s = String(n), out = []; for (let i = 0; i < s.length; i++) { const d = +s[i]; if (d) out.push(MW.F(d * Math.pow(10, s.length - 1 - i))); } return out.join(' + '); };

  /* نص منطوق واضح: الأرقام تُنطق كلمات عربية، والرموز كلمات، والمعادلة تُقرأ من اليسار إلى اليمين كما تُكتب */
  const AR2EN = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٬/g, ',');
  const numWords = s => s.replace(/\d{1,3}(?:,\d{3})+|\d+/g, m => { const n = +m.replace(/,/g, ''); return n <= 99999 ? MW.words(n) : m; });
  const mathWords = m => numWords(AR2EN(m)
    .replace(/[□?]/g, ' كم ').replace(/\+/g, ' زائد ').replace(/[−-]/g, ' ناقص ').replace(/×/g, ' في ')
    .replace(/≈/g, ' تقريبًا ').replace(/=/g, ' يساوي ').replace(/>/g, ' أكبر من ').replace(/</g, ' أصغر من ').replace(/\|/g, ' و '));
  MW.spoken = s => numWords(AR2EN(String(s))
    .replace(/\[\[(.+?)\]\]/g, (_, m) => ' ' + mathWords(m) + ' ')
    .replace(/\{\{(.+?)\}\}/g, (_, m) => ' ' + m.replace(/□/g, 'كم').replace(/\s{2,}/g, '، ') + ' ')
    .replace(/[👏🦘✍️🎨✏️🔢🧠✨🏆⭐✅📊👀💡🌱🎯🎬🏅🔁🚀✔←↔↕➕⬆⬇]/gu, ' '))
    .replace(/\s+([،.؟!])/g, '$1').replace(/\s+/g, ' ').trim();

  /* ---------- الأشكال الهندسية للأنماط ---------- */
  const COLORS = { r: '#FF5A5F', b: '#3A86FF', g: '#2BB673', y: '#FFBE0B', p: '#C77DFF', o: '#FB8500' };
  const COLOR_NAMES = { r: 'أَحْمَرُ', b: 'أَزْرَقُ', g: 'أَخْضَرُ', y: 'أَصْفَرُ', p: 'بَنَفْسَجِيٌّ', o: 'بُرْتُقَالِيٌّ' };
  const SHAPE_NAMES = { c: 'دَائِرَةٌ', s: 'مُرَبَّعٌ', t: 'مُثَلَّثٌ', st: 'نَجْمَةٌ', h: 'قَلْبٌ', d: 'مُعَيَّنٌ' };
  const FEM = { r: 'حَمْرَاءُ', b: 'زَرْقَاءُ', g: 'خَضْرَاءُ', y: 'صَفْرَاءُ', p: 'بَنَفْسَجِيَّةٌ', o: 'بُرْتُقَالِيَّةٌ' };
  MW.shapeName = tok => { const [s, c] = tok.split('-'); return SHAPE_NAMES[s] + ' ' + ((s === 'c' || s === 'st') ? FEM[c] : COLOR_NAMES[c]); };
  MW.shapeSVG = function (tok, size) {
    const [s, c] = tok.split('-'); const col = COLORS[c] || '#999'; const sz = size || 56;
    let body;
    switch (s) {
      case 'c': body = `<circle cx="50" cy="50" r="40" fill="${col}"/>`; break;
      case 's': body = `<rect x="12" y="12" width="76" height="76" rx="10" fill="${col}"/>`; break;
      case 't': body = `<path d="M50 8 L94 88 L6 88 Z" fill="${col}" stroke-linejoin="round"/>`; break;
      case 'st': body = `<path d="M50 6 L62 38 L96 38 L68 58 L79 92 L50 71 L21 92 L32 58 L4 38 L38 38 Z" fill="${col}"/>`; break;
      case 'h': body = `<path d="M50 88 C10 60 4 34 22 20 C36 10 48 18 50 28 C52 18 64 10 78 20 C96 34 90 60 50 88 Z" fill="${col}"/>`; break;
      case 'd': body = `<path d="M50 6 L90 50 L50 94 L10 50 Z" fill="${col}"/>`; break;
      default: body = '';
    }
    return `<svg class="shape" viewBox="0 0 100 100" width="${sz}" height="${sz}" aria-label="${MW.esc(MW.shapeName(tok))}">${body}</svg>`;
  };

  /* ---------- شخصية عبقور (بومة حكيمة أصلية) ---------- */
  MW.abqour = function (mood, cls) {
    mood = mood || 'happy';
    const eyes = (mood === 'cheer' || mood === 'happy-closed')
      ? `<path d="M56 108 Q72 92 88 108" stroke="#1D2D50" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M112 108 Q128 92 144 108" stroke="#1D2D50" stroke-width="7" fill="none" stroke-linecap="round"/>`
      : `<g class="abq-eyes"><circle cx="72" cy="104" r="25" fill="#fff"/><circle cx="128" cy="104" r="25" fill="#fff"/>
         <circle cx="${mood === 'think' ? 76 : 74}" cy="${mood === 'think' ? 96 : 106}" r="12" fill="#1D2D50"/><circle cx="${mood === 'think' ? 132 : 126}" cy="${mood === 'think' ? 96 : 106}" r="12" fill="#1D2D50"/>
         <circle cx="${mood === 'think' ? 80 : 78}" cy="${mood === 'think' ? 92 : 101}" r="4" fill="#fff"/><circle cx="${mood === 'think' ? 136 : 130}" cy="${mood === 'think' ? 92 : 101}" r="4" fill="#fff"/></g>`;
    const wingL = mood === 'cheer' ? 'rotate(-55 40 140)' : mood === 'think' ? 'rotate(-20 40 140)' : 'rotate(8 40 140)';
    const wingR = mood === 'cheer' ? 'rotate(55 160 140)' : mood === 'think' ? 'rotate(-75 160 140) translate(-6 -10)' : 'rotate(-8 160 140)';
    const brow = mood === 'encourage' ? `<path d="M52 74 Q70 66 88 76" stroke="#1D2D50" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M112 76 Q130 66 148 74" stroke="#1D2D50" stroke-width="5" fill="none" stroke-linecap="round"/>` : '';
    const mouth = (mood === 'cheer') ? `<path d="M88 140 Q100 158 112 140 Z" fill="#E85D75"/>` : '';
    return `<svg class="abqour ${cls || ''} mood-${mood}" viewBox="0 0 200 230" role="img" aria-label="عبقور">
      <ellipse cx="100" cy="222" rx="52" ry="7" fill="rgba(0,0,0,.10)"/>
      <path d="M48 70 L40 30 L78 56 Z" fill="#1FA79A"/><path d="M152 70 L160 30 L122 56 Z" fill="#1FA79A"/>
      <g class="abq-wing"><ellipse cx="40" cy="150" rx="20" ry="40" fill="#1FA79A" transform="${wingL}"/></g>
      <g class="abq-wing"><ellipse cx="160" cy="150" rx="20" ry="40" fill="#1FA79A" transform="${wingR}"/></g>
      <ellipse cx="100" cy="135" rx="70" ry="80" fill="#2EC4B6"/>
      <ellipse cx="100" cy="160" rx="44" ry="50" fill="#CBF3F0"/>
      <path d="M80 160 q10 8 20 0 q10 8 20 0 M76 180 q12 8 24 0 q12 8 24 0" stroke="#9DDCD6" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${brow}${eyes}
      <path d="M90 124 L110 124 L100 140 Z" fill="#FF9F1C"/>${mouth}
      <circle cx="52" cy="132" r="9" fill="#FFB4C2" opacity=".8"/><circle cx="148" cy="132" r="9" fill="#FFB4C2" opacity=".8"/>
      <ellipse cx="82" cy="214" rx="14" ry="7" fill="#FF9F1C"/><ellipse cx="118" cy="214" rx="14" ry="7" fill="#FF9F1C"/>
      <g class="abq-cap"><path d="M52 50 L100 28 L148 50 L100 70 Z" fill="#1D2D50"/><rect x="78" y="52" width="44" height="16" rx="4" fill="#1D2D50"/>
      <path d="M146 50 L150 82" stroke="#FFBE0B" stroke-width="4" stroke-linecap="round"/><circle cx="150" cy="86" r="6" fill="#FFBE0B"/></g>
    </svg>`;
  };

  /* ---------- مكوّنات العرض البصري ---------- */
  const V = MW.VIS = {};
  const N = n => MW.toAr(MW.F(n));
  V.render = function (sp) {
    if (!sp) return '';
    const f = V[sp.t];
    return f ? f(sp) : '';
  };
  V.text = sp => `<div class="v-text ${sp.big ? 'big' : ''}">${MW.tx(sp.s)}</div>`;
  V.multi = sp => `<div class="v-multi">${sp.items.map(V.render).join('')}</div>`;
  V.pattern = sp => `<div class="v-pattern">${sp.seq.map((tok, i) => {
    const miss = sp.missing && sp.missing.indexOf(i) >= 0;
    const unit = sp.unit && i % sp.unit === sp.unit - 1 && i < sp.seq.length - 1 ? ' unit-end' : '';
    const hl = sp.hl && sp.hl.indexOf(i) >= 0 ? ' hl' : '';
    return `<span class="pcell${miss ? ' miss' : ''}${unit}${hl}" style="--d:${i * 0.12}s">${miss ? '<b>؟</b>' : MW.shapeSVG(tok)}</span>`;
  }).join('')}</div>`;
  V.objs = function (sp) {
    const n = sp.n, e = sp.e || '🍎';
    if (sp.frame) {
      let html = '<div class="v-frames">';
      const frames = Math.max(1, Math.ceil(n / 10));
      for (let f = 0; f < frames; f++) {
        html += '<div class="tenframe">';
        for (let k = 0; k < 10; k++) { const idx = f * 10 + k; html += `<span class="tf-cell">${idx < n ? `<i style="--d:${idx * 0.08}s">${e}</i>` : ''}</span>`; }
        html += '</div>';
      }
      return html + '</div>';
    }
    let html = `<div class="v-objs${sp.count ? ' counting' : ''}">`;
    for (let i = 0; i < n; i++) html += `<span class="obj" style="--d:${i * (sp.count ? 0.55 : 0.08)}s">${e}${sp.count ? `<em>${MW.toAr(i + 1)}</em>` : ''}</span>`;
    return html + '</div>';
  };
  V.groups = sp => `<div class="v-groups m">${V.objs({ e: sp.a.e, n: sp.a.n })}<b class="op">+</b>${V.objs({ e: (sp.b.e || sp.a.e), n: sp.b.n })}${sp.total != null ? `<b class="op">=</b><b class="num">${N(sp.total)}</b>` : ''}</div>`;
  V.eq = sp => `<div class="v-eq${sp.small ? ' small' : ''}">${MW.tx('[[' + sp.s + ']]')}</div>`;
  V.vert = function (sp) {
    const a = String(sp.a), b = String(sp.b), w = Math.max(a.length, b.length, sp.ans != null ? String(sp.ans).length : 0);
    const pad = s => Array(w - s.length + 1).join(' ') + s;
    const row = s => pad(s).split('').map(ch => `<span>${ch === ' ' ? '' : MW.toAr(ch)}</span>`).join('');
    const carry = sp.carry ? `<div class="vrow carry">${pad(sp.carry).split('').map(ch => `<span>${ch === ' ' || ch === '0' ? '' : MW.toAr(ch)}</span>`).join('')}<span class="opc"></span></div>` : '';
    return `<div class="v-vert m" style="--w:${w}">${carry}<div class="vrow">${row(a)}<span class="opc"></span></div><div class="vrow">${row(b)}<span class="opc">${sp.op === '-' ? '−' : sp.op}</span></div><div class="vline"></div><div class="vrow ans">${sp.ans != null ? row(String(sp.ans)) : pad('').split('').map(() => '<span class="q">؟</span>').join('')}<span class="opc"></span></div></div>`;
  };
  V.nl = function (sp) {
    const from = sp.from, to = sp.to, step = sp.step || 1, W = 1000, H = 150, pad = 44;
    const cnt = (to - from) / step, dx = (W - pad * 2) / cnt;
    const x = v => pad + (v - from) / step * dx;
    let s = `<svg class="v-nl" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet"><defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#1D2D50"/></marker></defs>`;
    s += `<line x1="${pad - 30}" y1="90" x2="${W - pad + 30}" y2="90" stroke="#1D2D50" stroke-width="4" marker-start="url(#ah)" marker-end="url(#ah)"/>`;
    (sp.jumps || []).forEach(([a, b], i) => { const x1 = x(a), x2 = x(b), mid = (x1 + x2) / 2; s += `<path class="jump" style="--d:${i * 0.5}s" d="M${x1} 82 Q${mid} 20 ${x2} 82" stroke="#FB8500" stroke-width="4" fill="none" stroke-dasharray="6 5"/>`; });
    for (let v = from; v <= to; v += step) {
      const hl = sp.hl && sp.hl.indexOf(v) >= 0, hidden = sp.hide && sp.hide.indexOf(v) >= 0;
      s += `<line x1="${x(v)}" y1="78" x2="${x(v)}" y2="102" stroke="#1D2D50" stroke-width="3"/>`;
      if (hl) s += `<circle cx="${x(v)}" cy="90" r="13" fill="#FF5A5F"/>`;
      s += `<text x="${x(v)}" y="134" text-anchor="middle" font-size="${cnt > 20 ? 20 : 28}" font-weight="700" fill="${hl ? '#FF5A5F' : '#1D2D50'}">${hidden ? '؟' : MW.toAr(v)}</text>`;
    }
    return s + '</svg>';
  };
  V.cmp = sp => `<div class="v-cmp m"><span class="cn">${N(sp.a)}</span><span class="cs">${sp.sym ? MW.symHTML(sp.sym) : '○'}</span><span class="cn">${N(sp.b)}</span></div>`;
  V.blocks = function (sp) {
    let s = '<div class="v-blocks">';
    for (let i = 0; i < sp.tens; i++) s += `<span class="rod" style="--d:${i * 0.1}s">${'<i></i>'.repeat(10)}</span>`;
    s += '<span class="ones">';
    for (let i = 0; i < sp.ones; i++) s += `<i style="--d:${(sp.tens + i) * 0.1}s"></i>`;
    return s + '</span></div>';
  };
  const PLACES = ['عَشَرَاتُ الْأُلُوفِ', 'الْأُلُوفُ', 'الْمِئَاتُ', 'الْعَشَرَاتُ', 'الْآحَادُ'];
  V.pv = function (sp) {
    const s = String(sp.n), k = Math.max(s.length, sp.cols || 0), names = PLACES.slice(5 - k), digs = s.padStart(k, ' ');
    return `<table class="v-pv m"><tr>${names.map((p, i) => `<th class="${sp.hl === i - (k - s.length) ? 'hl' : ''}">${p}</th>`).join('')}</tr><tr>${digs.split('').map((d, i) => `<td class="${sp.hl === i - (k - s.length) ? 'hl' : ''}">${d === ' ' ? '' : MW.toAr(d)}</td>`).join('')}</tr></table>`;
  };
  V.h100 = function (sp) {
    const hl = new Set(sp.hl || []), q = new Set(sp.q || []);
    let s = '<div class="v-h100">';
    for (let i = 1; i <= 100; i++) s += `<span class="${hl.has(i) ? 'hl' : ''}${q.has(i) ? ' q' : ''}">${q.has(i) ? '؟' : MW.toAr(i)}</span>`;
    return s + '</div>';
  };
  V.picto = sp => `<div class="v-picto"><div class="vt">${MW.tx(sp.title)}</div>${sp.rows.map(r => `<div class="prow"><span class="pl">${MW.esc(r.label)}</span><span class="pi">${Array.from({ length: r.n }, () => `<i>${r.e || '⭐'}</i>`).join('')}</span></div>`).join('')}<div class="key">${MW.tx(sp.key || '')}</div></div>`;
  V.bar = function (sp) {
    const max = sp.max || Math.max(...sp.rows.map(r => r.n)), W = 620, H = 330, l = 60, b = 60, top = 20;
    const bw = (W - l - 20) / sp.rows.length, sy = (H - b - top) / max;
    const cols = ['#3A86FF', '#FF5A5F', '#2BB673', '#FFBE0B', '#C77DFF'];
    let s = `<div class="v-bar"><div class="vt">${MW.tx(sp.title)}</div><svg viewBox="0 0 ${W} ${H}">`;
    for (let v = 0; v <= max; v++) { const y = H - b - v * sy; s += `<line x1="${l}" x2="${W - 10}" y1="${y}" y2="${y}" stroke="#E3E8F0" stroke-width="2"/><text x="${l - 12}" y="${y + 7}" text-anchor="end" font-size="20" fill="#5B6B8C">${MW.toAr(v)}</text>`; }
    sp.rows.forEach((r, i) => { const x = l + i * bw + bw * 0.18, h = r.n * sy; s += `<rect class="bar" style="--d:${i * 0.15}s" x="${x}" y="${H - b - h}" width="${bw * 0.64}" height="${h}" rx="6" fill="${cols[i % 5]}"/><text x="${x + bw * 0.32}" y="${H - b + 34}" text-anchor="middle" font-size="22" font-weight="700" fill="#1D2D50">${MW.esc(r.label)}</text>`; });
    return s + `<line x1="${l}" x2="${l}" y1="${top}" y2="${H - b}" stroke="#1D2D50" stroke-width="3"/><line x1="${l}" x2="${W - 10}" y1="${H - b}" y2="${H - b}" stroke="#1D2D50" stroke-width="3"/></svg></div>`;
  };
  V.array = function (sp) {
    let s = `<div class="v-array" style="--c:${sp.c}">`;
    for (let i = 0; i < sp.r * sp.c; i++) s += `<i style="--d:${Math.floor(i / sp.c) * 0.25}s">${sp.e || '●'}</i>`;
    return s + '</div>';
  };
  V.forms = sp => `<div class="v-forms"><div class="fc"><small>الصِّيغَةُ الْقِيَاسِيَّةُ</small><b class="m">${N(sp.n)}</b></div><div class="fc"><small>الصِّيغَةُ اللَّفْظِيَّةُ</small><b>${MW.esc(MW.words(sp.n))}</b></div><div class="fc"><small>الصِّيغَةُ التَّحْلِيلِيَّةُ</small><b class="m">${MW.toAr(MW.expanded(sp.n))}</b></div></div>`;
  const STEPS = ['أَفْهَمُ', 'أُخَطِّطُ', 'أَحُلُّ', 'أَتَحَقَّقُ'];
  V.steps = sp => `<div class="v-steps">${STEPS.map((s, i) => `<span class="${sp.active === i + 1 ? 'on' : ''}${sp.active > i + 1 ? ' done' : ''}"><b>${MW.toAr(i + 1)}</b>${s}</span>`).join('')}</div>`;
  V.problem = sp => `<div class="v-problem">${sp.e ? `<span class="pe">${sp.e}</span>` : ''}<p>${MW.tx(sp.s)}</p></div>`;
  V.shapes = sp => `<div class="v-pattern">${sp.items.map(t => `<span class="pcell">${MW.shapeSVG(t)}</span>`).join('')}</div>`;

  /* ---------- الصوت: صوت Claude الطبيعي إن توفر، وإلا أفضل صوت عربي في الجهاز ---------- */
  const S = MW.speech = { muted: false, volume: 1, rate: 0.95, pitch: 1, voice: null, voices: [], ready: false, cloud: null };
  const NATURAL = /natural|neural|online|premium|enhanced|wavenet|google/i;
  let prefName = ''; try { prefName = root.localStorage.getItem('mw_voice') || ''; const r = parseFloat(root.localStorage.getItem('mw_rate')); if (r >= 0.6 && r <= 1.3) S.rate = r; } catch (e) { }
  function rank(v) {
    const pref = ['ar-SA', 'ar-AE', 'ar-KW', 'ar-QA', 'ar-BH', 'ar-OM', 'ar-JO', 'ar-EG', 'ar'];
    const li = pref.findIndex(p => v.lang.replace('_', '-').indexOf(p) === 0);
    return (NATURAL.test(v.name) ? 0 : 100) + (li < 0 ? 50 : li); // الأصوات الطبيعية (Natural/Neural) أولًا ثم اللهجة الخليجية
  }
  function pickVoice() {
    if (!root.speechSynthesis) return;
    S.voices = root.speechSynthesis.getVoices().filter(v => /^ar/i.test(v.lang)).sort((a, b) => rank(a) - rank(b));
    S.voice = S.voices.find(v => v.name === prefName) || S.voices[0] || null; S.ready = true;
  }
  if (root.speechSynthesis) { pickVoice(); root.speechSynthesis.onvoiceschanged = pickVoice; }
  S.setVoice = name => { prefName = name; try { root.localStorage.setItem('mw_voice', name); } catch (e) { } pickVoice(); };
  S.setRate = r => { S.rate = r; try { root.localStorage.setItem('mw_rate', String(r)); } catch (e) { } };
  S.isNatural = () => !!S.cloud || !!(S.voice && NATURAL.test(S.voice.name));
  S.available = () => !!S.cloud || !!(root.speechSynthesis && S.voice);
  let token = 0;
  S.stop = () => { token++; if (root.speechSynthesis) root.speechSynthesis.cancel(); if (S.cloud) try { S.cloud.stop(); } catch (e) { } };
  /* يقسم النص إلى جمل قصيرة: نطق أوضح، ووقفات طبيعية، ويتجنب انقطاع الجمل الطويلة في بعض المتصفحات */
  const chunks = t => (t.match(/[^.!؟?:]+[.!؟?:]*/g) || [t]).map(x => x.trim()).filter(Boolean);
  S.say = function (text, done, opts) {
    opts = opts || {};
    const plain = MW.spoken(text);
    const est = Math.max(2500, MW.bare(plain).length * 85 / S.rate);
    let finished = false, timer;
    const fin = () => { if (finished) return; finished = true; clearTimeout(timer); done && done(); };
    S.stop(); const my = token;
    const silent = () => { timer = setTimeout(fin, est); };
    const handle = { cancel() { finished = true; clearTimeout(timer); S.stop(); } };
    if (S.muted || opts.silent || !S.available()) { silent(); return handle; }
    timer = setTimeout(fin, est * 2.5 + 5000); // أمان إن لم يصل حدث النهاية
    if (S.cloud) {
      S.cloud.speak(plain, { language: 'ar', rate: Math.min(1.5, Math.max(0.7, S.rate)) }).then(() => { if (my === token) fin(); }).catch(e => {
        if (my !== token) return;
        if (e && (e.code === 'not_granted' || e.code === 'unavailable')) S.cloud = null;
        if (root.speechSynthesis && S.voice) browserSpeak(chunks(plain), my, fin); else { clearTimeout(timer); silent(); }
      });
      return handle;
    }
    browserSpeak(chunks(plain), my, fin);
    return handle;
  };
  function browserSpeak(parts, my, fin) {
    let i = 0;
    const next = () => {
      if (my !== token) return;
      if (i >= parts.length) return fin();
      const u = new SpeechSynthesisUtterance(parts[i++]);
      u.lang = S.voice.lang; u.voice = S.voice; u.rate = S.rate; u.pitch = S.pitch; u.volume = S.volume;
      u.onend = () => setTimeout(next, 180); u.onerror = () => setTimeout(next, 50);
      root.speechSynthesis.speak(u);
    };
    next();
  }
  /* صوت Claude الطبيعي (في معاينة Claude فقط) */
  if (root.claude && typeof root.claude.use === 'function') {
    Promise.resolve(root.claude.use('tts')).then(t => { if (t) S.cloud = t; }).catch(() => { });
  }

  let actx = null;
  MW.sfx = function (kind) {
    if (S.muted) return;
    try {
      actx = actx || new (root.AudioContext || root.webkitAudioContext)();
      const notes = kind === 'good' ? [523, 659, 784, 1047] : kind === 'tap' ? [660] : [392, 330];
      notes.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = kind === 'good' ? 'triangle' : 'sine'; o.frequency.value = f;
        const t = actx.currentTime + i * (kind === 'good' ? 0.09 : 0.16);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18 * S.volume, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'tap' ? 0.08 : 0.25));
        o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.3);
      });
    } catch (e) { /* لا صوت */ }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = MW;
})(typeof window !== 'undefined' ? window : globalThis);
