/* عالم الرياضيات الذكي — التطبيق: التنقل، الصفحات، الاختبارات، التغذية الراجعة، المسار العلاجي، العرض الجماعي */
(function (root) {
  'use strict';
  const MW = root.MW;
  const { tx, toAr, esc } = MW;
  const $ = s => document.querySelector(s);
  const main = () => $('#main');
  let cleanup = null, lastSkill = null;
  const state = { classMode: false };
  try { state.classMode = localStorage.getItem('mw_class') === '1'; MW.speech.muted = localStorage.getItem('mw_mute') === '1'; } catch (e) { }

  /* ---------- التغذية الراجعة ---------- */
  const PRAISE = ['أَحْسَنْتَ! إِجَابَةٌ رَائِعَةٌ', 'مُمْتَازٌ! أَنْتَ مُبْدِعٌ', 'رَائِعٌ جِدًّا! اسْتَمِرَّ', 'أَحْسَنْتَ! تَفْكِيرٌ ذَكِيٌّ', 'عَمَلٌ رَائِعٌ! أَنَا فَخُورٌ بِكَ'];
  const ENCOURAGE = ['لَا بَأْسَ، حَاوِلْ مَرَّةً أُخْرَى!', 'اقْتَرَبْتَ! فَكِّرْ مَرَّةً أُخْرَى', 'مُحَاوَلَةٌ جَمِيلَةٌ، لِنُفَكِّرْ مَعًا', 'لَا تَسْتَسْلِمْ، أَنْتَ تَسْتَطِيعُ!'];
  function bubble(mood, title, msg, kind) {
    const b = $('#bubble');
    b.className = 'bubble show ' + kind;
    b.innerHTML = `${MW.abqour(mood, 'sm')}<div><b>${esc(title)}</b>${msg ? `<p>${tx(msg)}</p>` : ''}</div>`;
    clearTimeout(bubble.t); bubble.t = setTimeout(() => b.classList.remove('show'), kind === 'good' ? 2600 : 4200);
  }
  MW.good = function (msg) {
    const p = MW.pick(PRAISE); bubble('cheer', p, msg, 'good'); MW.sfx('good'); stars();
    MW.speech.say(p);
  };
  MW.bad = function (hint) {
    const e = MW.pick(ENCOURAGE); bubble('encourage', e, hint ? '💡 ' + hint : '', 'bad'); MW.sfx('bad');
    MW.speech.say(e + (hint ? '. ' + hint : ''));
  };
  function stars() {
    const host = $('#fx');
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('i');
      s.textContent = MW.pick(['⭐', '✨', '🌟', '🎉']);
      s.style.setProperty('--x', (Math.random() * 100) + 'vw'); s.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg'); s.style.setProperty('--d', (Math.random() * 0.4) + 's');
      host.appendChild(s); setTimeout(() => s.remove(), 1800);
    }
  }

  /* ---------- الهيكل العام ---------- */
  function shell() {
    document.body.classList.toggle('class-mode', state.classMode);
    $('#btn-class').classList.toggle('on', state.classMode);
    $('#btn-class').setAttribute('aria-pressed', state.classMode);
    $('#btn-sound').textContent = MW.speech.muted ? '🔇' : '🔊';
  }
  function setTitle(t) { document.title = t ? t + ' | عالم الرياضيات الذكي' : 'عالم الرياضيات الذكي'; }

  /* ---------- الصفحة الرئيسية ---------- */
  function home() {
    setTitle('');
    main().innerHTML = `
      <section class="home">
        <div class="hero">
          <div class="hero-abq">${MW.abqour('cheer', 'xl bob')}</div>
          <div class="hero-txt">
            <h1>عَالَمُ الرِّيَاضِيَّاتِ الذَّكِيُّ</h1>
            <p class="slogan">نَتَعَلَّمُ، نَكْتَشِفُ، نُبْدِعُ... وَنُحَقِّقُ التَّمَيُّزَ فِي عَالَمِ الْأَرْقَامِ</p>
            <p class="welcome">مَرْحَبًا يَا بَطَلُ! أَنَا <b>عَبْقُورٌ</b>، سَأُرَافِقُكَ فِي رِحْلَةٍ مُمْتِعَةٍ مَعَ الْأَرْقَامِ 🌟</p>
          </div>
        </div>
        <h2 class="pick-title">اخْتَرْ صَفَّكَ الدِّرَاسِيَّ</h2>
        <div class="grades">
          ${MW.GRADES.map(g => `<a class="grade-card" href="#/g/${g.id}" style="--c:${g.color};--l:${g.light}"><span class="gnum">${g.num}</span><span class="gicon">${g.icon}</span><b>${g.name}</b><small>${toAr(MW.skillsOf(g.id).length)} مَهَارَاتٍ أَسَاسِيَّةٍ</small></a>`).join('')}
        </div>
      </section>`;
  }

  /* ---------- صفحة الصف: المهارات ---------- */
  function gradePage(gid) {
    const g = MW.gradeById(gid); if (!g) return go('#/');
    setTitle(g.name); MW.Store.log('grade', gid);
    main().innerHTML = `
      <section class="grade-page" style="--c:${g.color};--l:${g.light}">
        <div class="page-head"><a class="back" href="#/">→ الرَّئِيسِيَّةُ</a><h1><span class="gbadge">${g.num}</span> ${g.name}</h1><div class="head-abq">${MW.abqour('happy', 'sm')}<span>اخْتَرِ الْمَهَارَةَ الَّتِي تُرِيدُ أَنْ تَتَعَلَّمَهَا</span></div></div>
        <div class="skills">
          ${MW.skillsOf(gid).map(s => `<a class="skill-card" href="#/s/${s.id}"><span class="sno">${toAr(s.no)}</span><span class="sicon">${s.icon}</span><b>${esc(s.title)}</b><small>${toAr(s.lessons.length)} ${s.lessons.length > 2 ? 'دُرُوسٍ' : 'دَرْسَانِ'} مُتَحَرِّكَةٌ • نَشَاطٌ • أَسْئِلَةٌ</small></a>`).join('')}
        </div>
      </section>`;
  }

  /* ---------- صفحة المهارة ---------- */
  const STEPS = [['pre', 'الْمَرْحَلَةُ الْأُولَى', '📝'], ['video', 'شَاهِدِ الدَّرْسَ', '🎬'], ['explain', 'افْهَمْ وَتَأَمَّلْ', '💡'], ['activity', 'نَشَاطٌ تَفَاعُلِيٌّ', '🎯'], ['post', 'الْمَرْحَلَةُ الْأَخِيرَةُ', '🏅']];
  function skillHead(s, step) {
    const g = MW.gradeById(s.grade);
    return `<div class="skill-head" style="--c:${g.color};--l:${g.light}">
      <a class="back" href="#/g/${g.id}">→ ${g.name}</a>
      <h1>${s.icon} ${esc(s.title)}</h1>
      ${step ? `<nav class="stepper">${STEPS.map(([k, t, i], n) => `<a href="#/s/${s.id}/${k}" class="${k === step ? 'on' : ''}"><b>${toAr(n + 1)}</b><span>${i} ${t}</span></a>`).join('')}</nav>` : ''}
    </div>`;
  }
  function skillOverview(sid) {
    const s = MW.skillById(sid); if (!s) return go('#/');
    const g = MW.gradeById(s.grade);
    setTitle(s.title);
    main().innerHTML = `
      <section class="skill-page" style="--c:${g.color};--l:${g.light}">
        ${skillHead(s)}
        <div class="overview">
          <div class="ov-card">
            ${MW.abqour('happy', 'md bob')}
            <div><h2>مَاذَا سَنَتَعَلَّمُ؟</h2><p class="goal">${tx(s.goal)}</p>
            <ol class="lesson-list">${s.lessons.map(l => `<li>🎬 ${esc(l.title)} <small>(${toAr(MW.lessonSeconds(l))} ثَانِيَةً)</small></li>`).join('')}</ol></div>
          </div>
          ${MW.BOOK[s.id] ? `<details class="book-obj"><summary>📘 أَهْدَافُ التَّعَلُّمِ مِنْ كِتَابِ الطَّالِبِ — ${esc(MW.BOOK[s.id].ch)}</summary><ul>${MW.BOOK[s.id].obj.map(o => `<li><b>${esc(o[0])}</b> ${esc(o[1])}: <span>${esc(o[2])}</span></li>`).join('')}</ul></details>` : ''}
          <div class="journey">${STEPS.map(([k, t, i], n) => `<a href="#/s/${s.id}/${k}"><span>${i}</span><b>${toAr(n + 1)}. ${t}</b></a>`).join('<i>←</i>')}</div>
          <a class="btn primary huge" href="#/s/${s.id}/pre">ابْدَأِ التَّعَلُّمَ 🚀</a>
        </div>
      </section>`;
  }

  /* ---------- الاختبار ---------- */
  function optHTML(o) { return typeof o === 'string' ? `<span>${tx(o)}</span>` : MW.VIS.render(o); }
  function speakQ(q) {
    let t = q.q;
    const plain = q.opts.map(o => typeof o === 'string' ? o : (o.items ? o.items.map(MW.shapeName).join(' ثم ') : '')).filter(Boolean);
    if (plain.length) t += '. الخيارات: ' + plain.join('، ');
    MW.speech.say(t);
  }
  function runQuiz(host, qs, mode, onDone) {
    let i = 0, score = 0;
    const show = () => {
      const q = qs[i]; let tries = 0, first = true, locked = false;
      host.innerHTML = `
        <div class="quiz ${mode}">
          <div class="qtop">
            <span class="qcount">السُّؤَالُ ${toAr(i + 1)} مِنْ ${toAr(qs.length)}</span>
            <div class="qbar"><i style="width:${(i / qs.length) * 100}%"></i></div>
            <span class="qlevel">${mode === 'pre' ? 'الْمَرْحَلَةُ الْأُولَى' : mode === 'remedial' ? 'تَدْرِيبٌ عِلَاجِيٌّ' : 'الْمَرْحَلَةُ الْأَخِيرَةُ'} • ${MW.LEVELS[q.level]}</span>
          </div>
          <div class="qbody">
            <div class="qtext"><button class="speak" aria-label="أعد سماع السؤال">🔈</button><h2>${tx(q.q)}</h2></div>
            ${q.v ? `<div class="qvis">${MW.VIS.render(q.v)}</div>` : ''}
            <div class="opts n${q.opts.length}">${q.opts.map((o, k) => `<button class="opt" data-k="${k}"><em>${'أبجد'[k]}</em>${optHTML(o)}</button>`).join('')}</div>
            <div class="qfoot"></div>
          </div>
        </div>`;
      host.querySelector('.speak').onclick = () => speakQ(q);
      const foot = host.querySelector('.qfoot'), opts = [...host.querySelectorAll('.opt')];
      const nextBtn = (label) => { const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = label || (i + 1 < qs.length ? 'السُّؤَالُ التَّالِي ←' : 'النَّتِيجَةُ ←'); b.onclick = () => { i++; i < qs.length ? show() : onDone(score); }; foot.appendChild(b); };
      const reveal = (withExplain) => {
        opts[q.ans].classList.add('right'); opts.forEach(o => o.disabled = true); locked = true;
        if (withExplain) foot.innerHTML = `<div class="explain">${MW.abqour('happy', 'xs')}<p>${tx(q.explain)}</p></div>`;
        nextBtn();
      };
      if (state.classMode && mode !== 'pre') {
        /* العرض الجماعي: يفكر الجميع ثم يكشف المعلم الإجابة */
        foot.innerHTML = `<div class="class-ctl"><button class="btn ghost think">⏱️ وَقْتُ التَّفْكِيرِ</button><button class="btn ghost hintb">💡 تَلْمِيحٌ</button><button class="btn primary rev">اكْشِفِ الْإِجَابَةَ</button></div>`;
        opts.forEach(o => o.onclick = () => { if (locked) return; opts.forEach(x => x.classList.remove('picked')); o.classList.add('picked'); MW.sfx('tap'); });
        foot.querySelector('.hintb').onclick = () => bubble('think', 'تَلْمِيحٌ مِنْ عَبْقُورٍ', q.hint, 'hint');
        foot.querySelector('.think').onclick = e => { let t = 15; const b = e.currentTarget; b.disabled = true; const tick = () => { b.textContent = `⏱️ ${toAr(t)}`; if (t-- <= 0) { b.textContent = '⏱️ انْتَهَى الْوَقْتُ'; b.disabled = false; return; } b._t = setTimeout(tick, 1000); }; tick(); };
        foot.querySelector('.rev').onclick = () => { const p = host.querySelector('.picked'); if (p && +p.dataset.k === q.ans) { MW.good(); score++; } else if (p) opts[+p.dataset.k].classList.add('wrong'); foot.innerHTML = ''; reveal(true); };
        return;
      }
      opts.forEach(o => o.onclick = () => {
        if (locked || o.disabled) return;
        const k = +o.dataset.k;
        if (mode === 'pre') {
          o.classList.add('picked'); if (k === q.ans) score++;
          opts.forEach(x => x.disabled = true); locked = true; MW.sfx('tap');
          foot.innerHTML = '<p class="note">تَمَّ تَسْجِيلُ إِجَابَتِكَ، وَسَنَعْرِفُ الْإِجَابَاتِ أَثْنَاءَ التَّعَلُّمِ.</p>'; nextBtn();
          return;
        }
        tries++;
        if (k === q.ans) { if (first) score++; o.classList.add('right'); MW.good(); reveal(true); }
        else {
          first = false; o.classList.add('wrong'); o.disabled = true;
          if (tries === 1) { MW.bad(q.hint); foot.innerHTML = `<div class="explain hint">${MW.abqour('think', 'xs')}<p>💡 ${tx(q.hint)}</p></div>`; }
          else { bubble('encourage', 'لِنَتَعَلَّمْ مِنَ الْخَطَأِ', 'هَذِهِ هِيَ الْإِجَابَةُ الصَّحِيحَةُ مَعَ شَرْحِهَا.', 'bad'); MW.sfx('bad'); reveal(true); }
        }
      });
    };
    show();
  }
  function resultCard(host, s, score, mode) {
    const total = 3, starsN = score;
    const pass = score >= 2;
    const msg = mode === 'pre' ? (score === 3 ? 'رَائِعٌ! تَعْرِفُ الْكَثِيرَ، هَيَّا نَتَعَلَّمُ الْمَزِيدَ.' : 'هَيَّا نَتَعَلَّمُ مَعًا! بَعْدَ الدَّرْسِ سَتُجِيبُ بِثِقَةٍ.')
      : pass ? (score === 3 ? 'مُمْتَازٌ! أَتْقَنْتَ الْمَهَارَةَ 🏆' : 'أَحْسَنْتَ! أَدَاءٌ جَمِيلٌ، وَيُمْكِنُكَ التَّدَرُّبُ أَكْثَرَ.') : 'لَا بَأْسَ! لِنَتَعَلَّمْ بِطَرِيقَةٍ أُخْرَى ثُمَّ نُحَاوِلُ مِنْ جَدِيدٍ.';
    host.innerHTML = `
      <div class="result">
        ${MW.abqour(pass || mode === 'pre' ? 'cheer' : 'encourage', 'lg bob')}
        <div class="rstars">${[0, 1, 2].map(k => `<span class="${k < starsN ? 'on' : ''}">★</span>`).join('')}</div>
        <h2>${mode === 'pre' ? 'أَنْهَيْتَ الْمَرْحَلَةَ الْأُولَى' : 'أَنْهَيْتَ الْمَرْحَلَةَ الْأَخِيرَةَ'}</h2>
        <p class="rscore">أَجَبْتَ إِجَابَةً صَحِيحَةً عَنْ ${toAr(score)} مِنْ ${toAr(total)} ${mode === 'pre' ? '' : 'مِنَ الْمُحَاوَلَةِ الْأُولَى'}</p>
        <p>${msg}</p>
        <div class="rbtns">
          ${mode === 'pre' ? `<a class="btn primary huge" href="#/s/${s.id}/video">شَاهِدِ الدَّرْسَ 🎬</a>` :
            `${!pass ? `<a class="btn primary" href="#/s/${s.id}/remedial">مَسَارُ التَّعَلُّمِ الْعِلَاجِيِّ 🌱</a>` : ''}
             <button class="btn ${pass ? 'primary' : 'ghost'}" id="retry">أَعِدِ الْمَرْحَلَةَ بِأَسْئِلَةٍ جَدِيدَةٍ 🔁</button>
             ${pass ? `<a class="btn ghost" href="#/s/${s.id}/remedial">تَدَرَّبْ أَكْثَرَ</a>` : ''}
             <a class="btn ghost" href="#/g/${s.grade}">مَهَارَةٌ أُخْرَى</a>`}
        </div>
        <p class="tiny">لَا يُحْفَظُ اسْمُكَ وَلَا دَرَجَتُكَ؛ يُسَجَّلُ فَقَطْ عَدَدُ مَرَّاتِ إِتْقَانِ الْمَهَارَةِ بِشَكْلٍ عَامٍّ.</p>
      </div>`;
    if (pass && mode === 'post') stars();
    if (mode === 'post') MW.Store.result(s.grade, s.id, pass);
    const r = host.querySelector('#retry'); if (r) r.onclick = () => stepPage(s.id, 'post', true);
  }

  /* ---------- خطوات التعلم ---------- */
  function stepPage(sid, step, force) {
    const s = MW.skillById(sid); if (!s) return go('#/');
    const g = MW.gradeById(s.grade);
    setTitle(s.title);
    main().innerHTML = `<section class="skill-page step-${step}" style="--c:${g.color};--l:${g.light}">${skillHead(s, step === 'remedial' ? 'post' : step)}<div class="step-host"></div></section>`;
    const host = main().querySelector('.step-host');
    if (step === 'pre') runQuiz(host, MW.makeQuiz(s), 'pre', sc => resultCard(host, s, sc, 'pre'));
    else if (step === 'post') runQuiz(host, MW.makeQuiz(s), 'post', sc => resultCard(host, s, sc, 'post'));
    else if (step === 'video') videoStep(host, s, 0);
    else if (step === 'explain') explainStep(host, s);
    else if (step === 'activity') activityStep(host, s, false);
    else if (step === 'remedial') remedialStep(host, s);
  }
  function videoStep(host, s, li) {
    const lesson = s.lessons[li];
    host.innerHTML = `<div class="video-step">
      ${s.lessons.length > 1 ? `<div class="ltabs">${s.lessons.map((l, k) => `<button class="${k === li ? 'on' : ''}" data-k="${k}"><b>${toAr(k + 1)}</b>${esc(l.title)}</button>`).join('')}</div>` : ''}
      <h2 class="vtitle">🎬 ${esc(lesson.title)}</h2>
      <div class="phost"></div></div>`;
    host.querySelectorAll('.ltabs button').forEach(b => b.onclick = () => { stopAll(); videoStep(host, s, +b.dataset.k); });
    const endButtons = li + 1 < s.lessons.length
      ? [{ label: 'الدَّرْسُ التَّالِي ←', go: () => { stopAll(); videoStep(host, s, li + 1); } }, { label: 'إِلَى الشَّرْحِ', go: () => go(`#/s/${s.id}/explain`) }]
      : [{ label: 'إِلَى الشَّرْحِ وَالْأَمْثِلَةِ ←', go: () => go(`#/s/${s.id}/explain`) }];
    const p = MW.Player(host.querySelector('.phost'), lesson, { endButtons });
    cleanup = () => p.destroy();
  }
  function explainStep(host, s) {
    host.innerHTML = `<div class="explain-step">
      <div class="ex-main">
        <div class="ex-abq">${MW.abqour('happy', 'md')}<button class="btn ghost listen">🔈 اسْتَمِعْ إِلَى عَبْقُورٍ</button></div>
        <ul class="ex-points">${s.explain.map(p => `<li>${tx(p)}</li>`).join('')}</ul>
      </div>
      <div class="ex-examples">
        <h3>أَمْثِلَةٌ مَحْلُولَةٌ</h3>
        ${s.examples.map((e, k) => `<div class="example"><p><b>مِثَالٌ ${toAr(k + 1)}:</b> ${tx(e.q)}</p>${e.v ? MW.VIS.render(e.v) : ''}${e.a ? `<button class="btn ghost reveal" data-k="${k}">فَكِّرْ أَوَّلًا... ثُمَّ أَظْهِرِ الْحَلَّ 👀</button><p class="ans hidden">✔ ${tx(e.a)}</p>` : ''}</div>`).join('')}
      </div>
      <a class="btn primary next" href="#/s/${s.id}/activity">إِلَى النَّشَاطِ التَّفَاعُلِيِّ 🎯</a>
    </div>`;
    host.querySelector('.listen').onclick = () => MW.speech.say(s.explain.join('. '));
    host.querySelectorAll('.reveal').forEach(b => b.onclick = () => { b.nextElementSibling.classList.remove('hidden'); b.remove(); MW.sfx('good'); });
  }
  function activityStep(host, s, easy) {
    host.innerHTML = `<div class="activity-step"><h2 class="atitle">🎯 ${MW.ACT_NAMES[s.activity]}</h2><div class="ahost"></div></div>`;
    const ah = host.querySelector('.ahost');
    MW.ACT[s.activity](ah, {
      skill: s, easy, good: MW.good, bad: MW.bad,
      done() {
        stars(); MW.speech.say('رَائِعٌ! أَنْهَيْتَ النَّشَاطَ بِنَجَاحٍ');
        ah.innerHTML = `<div class="result">${MW.abqour('cheer', 'lg bob')}<h2>رَائِعٌ! أَنْهَيْتَ النَّشَاطَ بِنَجَاحٍ 🎉</h2><div class="rbtns"><a class="btn primary huge" href="#/s/${s.id}/post">إِلَى الْمَرْحَلَةِ الْأَخِيرَةِ 🏅</a><button class="btn ghost again">أَعِدِ النَّشَاطَ بِبَيَانَاتٍ جَدِيدَةٍ 🔁</button></div></div>`;
        ah.querySelector('.again').onclick = () => activityStep(host, s, easy);
      }
    });
  }
  function remedialStep(host, s) {
    const r = s.remedial;
    host.innerHTML = `<div class="remedial">
      <div class="rem-head">${MW.abqour('encourage', 'md')}<div><h2>🌱 مَسَارُ التَّعَلُّمِ الْعِلَاجِيِّ</h2><p>لِنَتَعَلَّمْ بِطَرِيقَةٍ أُخْرَى، خُطْوَةً خُطْوَةً.</p></div></div>
      <div class="rem-body">
        <div class="rem-card"><h3>١. شَرْحٌ بِطَرِيقَةٍ أُخْرَى <button class="speak" aria-label="استمع">🔈</button></h3><p>${tx(r.text)}</p><div class="rem-vis">${MW.VIS.render(r.v)}</div></div>
        <div class="rem-card"><h3>٢. جَرِّبْ بِيَدَيْكَ</h3><p>✋ ${tx(r.concrete)}</p><a class="btn ghost" href="#/s/${s.id}/video">🎬 شَاهِدِ الدَّرْسَ مَرَّةً أُخْرَى</a></div>
        <div class="rem-card"><h3>٣. تَدَرَّبْ بِأَسْئِلَةٍ أَسْهَلَ</h3><p>ثَلَاثَةُ أَسْئِلَةٍ جَدِيدَةٍ مَعَ تَلْمِيحَاتٍ، ثُمَّ نُعِيدُ الْمَرْحَلَةَ الْأَخِيرَةَ.</p><button class="btn primary start">ابْدَأِ التَّدْرِيبَ ✏️</button><button class="btn ghost act">نَشَاطٌ مُبَسَّطٌ 🎯</button></div>
      </div></div>`;
    host.querySelector('.speak').onclick = () => MW.speech.say(r.text);
    host.querySelector('.act').onclick = () => activityStep(host, s, true);
    host.querySelector('.start').onclick = () => runQuiz(host, MW.makeQuiz(s, true), 'remedial', sc => {
      host.innerHTML = `<div class="result">${MW.abqour('cheer', 'lg bob')}<h2>أَحْسَنْتَ التَّدْرِيبَ!</h2><p class="rscore">أَجَبْتَ عَنْ ${toAr(sc)} مِنْ ${toAr(3)} مِنَ الْمُحَاوَلَةِ الْأُولَى</p><div class="rbtns"><a class="btn primary huge" href="#/s/${s.id}/post">أَعِدِ الْمَرْحَلَةَ الْأَخِيرَةَ بِأَسْئِلَةٍ جَدِيدَةٍ 🏅</a><button class="btn ghost more">تَدَرَّبْ أَكْثَرَ 🔁</button></div></div>`;
      host.querySelector('.more').onclick = () => remedialStep(host, s);
    });
  }

  /* ---------- مكتبة الفيديو ---------- */
  function library(gid, lid) {
    gid = gid || 'g1';
    setTitle('مَكْتَبَةُ الدُّرُوسِ الْمُتَحَرِّكَةِ');
    main().innerHTML = `<section class="library">
      <div class="page-head"><a class="back" href="#/">→ الرَّئِيسِيَّةُ</a><h1>🎬 مَكْتَبَةُ الدُّرُوسِ الْمُتَحَرِّكَةِ</h1></div>
      <div class="lib-tabs">${MW.GRADES.map(g => `<a href="#/videos/${g.id}" class="${g.id === gid ? 'on' : ''}" style="--c:${g.color}">${g.name}</a>`).join('')}</div>
      <div class="lib-body${lid ? ' has-video' : ''}"><div class="lib-list">${MW.skillsOf(gid).map(s => `<div class="lib-skill"><h3>${s.icon} ${esc(s.title)}</h3>${s.lessons.map(l => `<a href="#/videos/${gid}/${l.id}" class="${l.id === lid ? 'on' : ''}">▶ ${esc(l.title)} <small>${toAr(MW.lessonSeconds(l))} ث</small></a>`).join('')}</div>`).join('')}</div>
      <div class="lib-player">${lid ? '' : `<div class="lib-empty">${MW.abqour('happy', 'md')}<p>اخْتَرْ دَرْسًا مِنَ الْقَائِمَةِ لِمُشَاهَدَتِهِ</p></div>`}</div></div></section>`;
    if (lid) {
      const s = MW.SKILLS.find(x => x.lessons.some(l => l.id === lid)); if (!s) return;
      const l = s.lessons.find(x => x.id === lid);
      const ph = main().querySelector('.lib-player'); ph.innerHTML = `<h2 class="vtitle">${esc(l.title)}</h2><div class="phost"></div>`;
      const p = MW.Player(ph.querySelector('.phost'), l, { endButtons: [{ label: 'ابْدَأْ تَعَلُّمَ الْمَهَارَةِ', go: () => go('#/s/' + s.id) }] });
      cleanup = () => p.destroy();
    }
  }

  function privacy() {
    setTitle('الخصوصية');
    main().innerHTML = `<section class="page-text"><div class="page-head"><a class="back" href="#/">→ الرئيسية</a><h1>🔒 الخصوصية وطريقة العمل</h1></div>
    <div class="ptext"><p>الموقع مفتوح للجميع دون تسجيل دخول أو كلمة مرور، ولا يطلب اسم الطالب أو اسم المدرسة أو أي بيانات شخصية.</p>
    <p>يسجّل الموقع عدد الزيارات فقط: زيارة الموقع، واختيار الصف، والدخول إلى المهارة، مع التاريخ ومعرّف جلسة عشوائي لا يدل على أي شخص (لمنع احتساب الزيارة نفسها مرتين بالخطأ).</p>
    <p>عند إنهاء المرحلة الأخيرة يُسجَّل للمهارة عدّاد عام واحد فقط: «أتقن» أو «لم يتقن»، دون اسم أو درجة أو أي ربط بالطالب أو الجهاز، لتعرف المعلمة المهارات المتقنة وغير المتقنة إجمالًا. لا تُحفظ إجابات الطلاب ولا درجاتهم.</p>
    <p>الدروس المصوّرة دروس متحركة صمّمها الذكاء الاصطناعي (Claude) داخل الموقع، بنصوص مشكولة بالحركات، وصوتها العربي الفصيح مولّد آليًا ومسجّل داخل الفيديو. أما الأسئلة والأنشطة فيقرؤها القارئ العربي في جهاز المستخدم.</p></div></section>`;
  }

  /* ---------- إعدادات الصوت ---------- */
  function voicePanel() {
    const S = MW.speech, p = $('#voice-panel');
    const opts = S.voices.map(v => `<option value="${esc(v.name)}" ${S.voice && v.name === S.voice.name ? 'selected' : ''}>${esc(v.name.replace(/^Microsoft |^Google /, ''))}${/natural|neural|online|premium|enhanced/i.test(v.name) ? ' ⭐ طبيعي' : ''}</option>`).join('');
    p.innerHTML = `<h3>🗣️ صوت عبقور</h3>
      ${S.cloud ? '<p class="ok">✔ يُستعمل الصوت الطبيعي الواضح.</p>' : S.voices.length ? `<label>الصوت<select id="vp-voice">${opts}</select></label>` : '<p class="warn">لا يوجد صوت عربي في هذا الجهاز.</p>'}
      <label>سرعة الكلام <input type="range" id="vp-rate" min="0.7" max="1.2" step="0.05" value="${S.rate}"><span id="vp-rv">${toAr(Math.round(S.rate * 100))}٪</span></label>
      <div class="vp-btns"><button class="btn primary" id="vp-test">🔈 استمع للتجربة</button><button class="btn ghost" id="vp-close">إغلاق</button></div>
      ${S.isNatural() ? '' : '<p class="tip">💡 لأوضح صوت طبيعي: افتحي الموقع في متصفح <b>Microsoft Edge</b> واختاري صوت «Hamed» أو «Zariyah» (Online Natural)، أو استعملي جهاز iPad / Android.</p>'}`;
    const vs = p.querySelector('#vp-voice'); if (vs) vs.onchange = () => S.setVoice(vs.value);
    const r = p.querySelector('#vp-rate'); r.oninput = () => { S.setRate(+r.value); p.querySelector('#vp-rv').textContent = toAr(Math.round(S.rate * 100)) + '٪'; };
    p.querySelector('#vp-test').onclick = () => S.say('مَرْحَبًا يَا أَصْدِقَائِي! أَنَا عَبْقُورٌ. [[3 + 4 = 7]]. هَيَّا نَتَعَلَّمُ الرِّيَاضِيَّاتِ مَعًا.');
    p.querySelector('#vp-close').onclick = () => p.classList.add('hidden');
  }

  /* ---------- التنقل ---------- */
  function stopAll() { MW.speech.stop(); if (cleanup) { try { cleanup(); } catch (e) { } cleanup = null; } }
  function go(h) { if (location.hash === h) route(); else location.hash = h; }
  MW.go = go;
  function route() {
    stopAll();
    const parts = (location.hash || '#/').replace(/^#\/?/, '').split('/').filter(Boolean);
    $('#bubble').classList.remove('show');
    main().scrollTop = 0; window.scrollTo(0, 0);
    document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', ('#/' + parts.join('/')).indexOf(a.getAttribute('href')) === 0 && a.getAttribute('href') !== '#/' || (a.getAttribute('href') === '#/' && !parts.length)));
    const sk = parts[0] === 's' ? parts[1] : null;
    if (sk && sk !== lastSkill && MW.skillById(sk)) MW.Store.log('skill', MW.skillById(sk).grade, sk); // دخول المهارة مرة واحدة مهما تنقل بين خطواتها
    lastSkill = sk;
    if (!parts.length) home();
    else if (parts[0] === 'g') gradePage(parts[1]);
    else if (parts[0] === 's' && parts.length === 2) skillOverview(parts[1]);
    else if (parts[0] === 's') stepPage(parts[1], parts[2]);
    else if (parts[0] === 'videos') library(parts[1], parts[2]);
    else if (parts[0] === 'dashboard') MW.Dashboard(main());
    else if (parts[0] === 'privacy') privacy();
    else home();
    main().focus({ preventScroll: true });
  }

  function init() {
    shell();
    $('#btn-class').onclick = () => { state.classMode = !state.classMode; try { localStorage.setItem('mw_class', state.classMode ? '1' : '0'); } catch (e) { } shell(); bubble('happy', state.classMode ? 'وضع العرض الجماعي مفعّل' : 'وضع التعلم الفردي', state.classMode ? 'الأسئلة تُعرض للصف كله، ويكشف المعلم الإجابة بعد المشاركة.' : 'كل طالب يجيب ويحصل على تغذية راجعة فورية.', 'hint'); if (/^#\/s\/.+\/(post|remedial)/.test(location.hash)) route(); };
    $('#btn-sound').onclick = () => { MW.speech.muted = !MW.speech.muted; if (MW.speech.muted) MW.speech.stop(); try { localStorage.setItem('mw_mute', MW.speech.muted ? '1' : '0'); } catch (e) { } shell(); };
    $('#btn-voice').onclick = () => { const p = $('#voice-panel'); if (p.classList.contains('hidden')) { voicePanel(); p.classList.remove('hidden'); } else p.classList.add('hidden'); };
    if (!document.documentElement.requestFullscreen) $('#btn-full').classList.add('hidden'); // آيفون لا يدعم ملء الشاشة للصفحات
    $('#btn-full').onclick = () => { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => { }); else document.exitFullscreen && document.exitFullscreen(); };
    window.addEventListener('hashchange', route);
    MW.Store.init(); MW.Store.log('home');
    route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
