/* عالم الرياضيات الذكي — مشغل الدروس المتحركة (مشاهد + صوت عربي + ترجمة نصية) */
(function (root) {
  'use strict';
  const MW = root.MW = root.MW || {};

  MW.lessonSeconds = lesson => (MW.YT && MW.YT[lesson.id]) ? MW.YT[lesson.id].reduce((t, c) => t + c[1], 0) : Math.round(lesson.scenes.reduce((t, s) => t + Math.max(2.5, MW.spoken(s.say).length * 0.085) + 0.8, 0));

  MW.Player = function (host, lesson, opts) {
    opts = opts || {};
    const yt = MW.YT && MW.YT[lesson.id];
    if (yt && !opts.animated) {
      let ci = 0;
      const dur = s => `${MW.toAr(s)} ث`;
      host.innerHTML = `<div class="player yt">
          ${yt.length > 1 ? `<div class="yt-tabs">${yt.map((c, k) => `<button data-k="${k}"><b>${MW.toAr(k + 1)}</b>${MW.esc(c[2])} <small>${dur(c[1])}</small></button>`).join('')}</div>` : ''}
          <div class="yt-frame"></div>
          <div class="yt-meta"></div>
          <div class="yt-btns">${(opts.endButtons || []).map((b, k) => `<button class="btn ${k === 0 ? 'primary' : 'ghost'}" data-e="${k}">${MW.esc(b.label)}</button>`).join('')}</div>
          <div class="pnote">مقطع من يوتيوب. إذا كان يوتيوب محجوبًا في المدرسة: <button class="linkbtn" data-a="anim">اعرض الشرح المتحرك داخل الموقع</button></div>
        </div>`;
      const frame = host.querySelector('.yt-frame'), meta = host.querySelector('.yt-meta');
      const load = k => {
        ci = k; const c = yt[k];
        frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(c[0])}?rel=0&modestbranding=1&playsinline=1&hl=ar" title="${MW.esc(c[2])}" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="lazy"></iframe>`;
        meta.innerHTML = `🎬 ${MW.esc(c[2])} — <b>${MW.esc(c[3])}</b> · المدة ${dur(c[1])} · <a href="https://www.youtube.com/watch?v=${encodeURIComponent(c[0])}" target="_blank" rel="noopener">فتح في يوتيوب ↗</a>`;
        host.querySelectorAll('.yt-tabs button').forEach(b => b.classList.toggle('on', +b.dataset.k === k));
      };
      host.querySelectorAll('.yt-tabs button').forEach(b => b.onclick = () => load(+b.dataset.k));
      host.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { frame.innerHTML = ''; opts.endButtons[+b.dataset.e].go(); });
      host.querySelector('[data-a=anim]').onclick = () => { frame.innerHTML = ''; const o = Object.assign({}, opts, { animated: true }); inner = MW.Player(host, lesson, o); };
      let inner = null;
      load(0);
      return { destroy() { frame.innerHTML = ''; inner && inner.destroy(); } };
    }
    const file = MW.VIDEO_FILES[lesson.id];
    if (file) {
      host.innerHTML = `<div class="player file"><video controls playsinline preload="metadata" src="${MW.esc(file.src)}">${file.captions ? `<track kind="captions" srclang="ar" label="العربية" src="${MW.esc(file.captions)}" default>` : ''}</video></div>`;
      const v = host.querySelector('video'); v.addEventListener('ended', () => opts.onEnd && opts.onEnd());
      return { destroy() { v.pause(); } };
    }
    const S = MW.speech, N = lesson.scenes.length;
    let idx = 0, playing = false, handle = null, timer = null, captions = true, started = false;
    host.innerHTML = `
      <div class="player">
        <div class="stage">
          <div class="scene"></div>
          <div class="abq-corner"></div>
          <div class="caption" aria-live="polite"></div>
          <button class="big-play" aria-label="تشغيل"><span>▶</span><b>شاهد الدرس</b></button>
          <div class="end-card hidden"></div>
        </div>
        <div class="pcontrols">
          <button class="pc-play" aria-label="تشغيل/إيقاف">▶</button>
          <button class="pc-replay" aria-label="إعادة">⟲</button>
          <div class="pc-prog">${lesson.scenes.map((_, i) => `<button class="seg" data-i="${i}" aria-label="المشهد ${MW.toAr(i + 1)}"><i></i></button>`).join('')}</div>
          <span class="pc-time">${MW.toAr(Math.floor(MW.lessonSeconds(lesson)))} ث</span>
          <button class="pc-cc on" aria-label="الترجمة النصية">ت</button>
          <label class="pc-vol" aria-label="مستوى الصوت">🔊<input type="range" min="0" max="1" step="0.1" value="${S.volume}"></label>
        </div>
        <div class="pnote">${!S.available() ? 'لا يتوفر صوت عربي في هذا المتصفح؛ تُعرض الترجمة النصية. (للصوت: افتح الموقع في Microsoft Edge أو على iPad / Android)' : S.isNatural() ? 'درس متحرك مبني داخل الموقع بصوت عربي طبيعي.' : 'درس متحرك مبني داخل الموقع. لصوت أوضح وأكثر طبيعية اضغط 🗣️ أعلى الصفحة.'}</div>
      </div>`;
    const $ = s => host.querySelector(s);
    const scene = $('.scene'), cap = $('.caption'), corner = $('.abq-corner'), playBtn = $('.pc-play'), big = $('.big-play'), endCard = $('.end-card');
    const segs = [...host.querySelectorAll('.seg')];

    function show(i) {
      const s = lesson.scenes[i];
      scene.classList.remove('enter'); void scene.offsetWidth;
      scene.innerHTML = MW.VIS.render(s.v);
      scene.classList.add('enter');
      corner.innerHTML = MW.abqour(s.mood, 'talk');
      cap.innerHTML = MW.tx(s.say); cap.classList.toggle('hidden', !captions);
      segs.forEach((g, k) => { g.classList.toggle('done', k < i); g.classList.toggle('cur', k === i); });
    }
    function stopAudio() { if (handle) handle.cancel(); handle = null; clearTimeout(timer); }
    function playFrom(i) {
      stopAudio(); idx = i; playing = true; playBtn.textContent = '⏸'; big.classList.add('hidden'); endCard.classList.add('hidden');
      show(i);
      corner.classList.add('speaking');
      handle = S.say(lesson.scenes[i].say, () => {
        corner.classList.remove('speaking');
        timer = setTimeout(() => { if (!playing) return; if (idx + 1 < N) playFrom(idx + 1); else finish(); }, 800);
      });
    }
    function pause() { playing = false; stopAudio(); corner.classList.remove('speaking'); playBtn.textContent = '▶'; }
    function finish() {
      playing = false; playBtn.textContent = '▶'; segs.forEach(g => { g.classList.add('done'); g.classList.remove('cur'); });
      corner.innerHTML = MW.abqour('cheer');
      endCard.innerHTML = `<div class="end-in">${MW.abqour('cheer', 'sm')}<h3>أحسنت! انتهى الدرس</h3><div class="end-btns"><button class="btn ghost" data-a="replay">⟲ إعادة الدرس</button>${(opts.endButtons || []).map((b, k) => `<button class="btn ${k === 0 ? 'primary' : 'ghost'}" data-k="${k}">${MW.esc(b.label)}</button>`).join('')}</div></div>`;
      endCard.classList.remove('hidden');
      endCard.querySelector('[data-a=replay]').onclick = () => playFrom(0);
      endCard.querySelectorAll('[data-k]').forEach(b => b.onclick = () => opts.endButtons[+b.dataset.k].go());
      opts.onEnd && opts.onEnd();
    }
    big.onclick = () => { started = true; playFrom(0); };
    playBtn.onclick = () => { if (playing) pause(); else { started = true; playFrom(endCard.classList.contains('hidden') ? idx : 0); } };
    $('.pc-replay').onclick = () => { started = true; playFrom(0); };
    segs.forEach(g => g.onclick = () => { started = true; playFrom(+g.dataset.i); });
    $('.pc-cc').onclick = e => { captions = !captions; e.currentTarget.classList.toggle('on', captions); cap.classList.toggle('hidden', !captions); };
    $('.pc-vol input').oninput = e => { S.volume = +e.target.value; };
    show(0);
    if (opts.autoplay) playFrom(0);
    return { destroy() { playing = false; stopAudio(); } };
  };
})(typeof window !== 'undefined' ? window : globalThis);
