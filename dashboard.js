/* عالم الرياضيات الذكي — لوحة الإحصاءات: أعداد الزيارات، وإتقان المهارات مجمّعًا (بلا أسماء أو بيانات شخصية أو تقارير فردية) */
(function (root) {
  'use strict';
  const MW = root.MW;
  const { toAr, esc } = MW;
  let timer = null, key = '';
  try { key = sessionStorage.getItem('mw_dash_key') || ''; } catch (e) { }

  const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); // تاريخ الرياض
  const shift = d => new Date(Date.now() + 3 * 3600e3 - d * 86400e3).toISOString().slice(0, 10);
  const RATE = 0.7; // تُعدّ المهارة «متقنة» إذا بلغت نسبة نتائج المرحلة الأخيرة المتقنة ٧٠٪ فأكثر
  const pct = x => toAr(Math.round(x * 100)) + '٪';
  const fmtDate = s => s ? toAr(s.split('-').reverse().join('/')) : '';

  MW.Dashboard = function (host) {
    clearInterval(timer);
    document.title = 'لوحة الإحصاءات | عالم الرياضيات الذكي';
    let from = shift(29), to = today(), last = null;
    host.innerHTML = `
      <section class="dash">
        <div class="page-head"><a class="back" href="#/">→ الرئيسية</a><h1>📊 لوحة إحصاءات الاستخدام</h1><span class="mode-badge" id="d-mode">…</span></div>
        <p class="dnote">تعرض اللوحة أعداد مرات الدخول، وإتقان كل مهارة من نتائج المرحلة الأخيرة مجمّعة. لا أسماء ولا بيانات شخصية ولا تقارير فردية.</p>
        <div class="dfilters">
          <div class="quick">${[['اليوم', 0], ['آخر ٧ أيام', 6], ['آخر ٣٠ يومًا', 29], ['كل الفترات', -1]].map(([t, d]) => `<button data-d="${d}" class="${d === 29 ? 'on' : ''}">${t}</button>`).join('')}</div>
          <label>من <input type="date" id="d-from"></label><label>إلى <input type="date" id="d-to"></label>
          <button class="btn ghost" id="d-apply">عرض</button>
          <button class="btn primary" id="d-xlsx">⬇ تصدير إلى Excel</button>
        </div>
        <div class="dbody"><div class="dloading">جارٍ التحميل…</div></div>
        <p class="dfoot" id="d-upd"></p>
      </section>`;
    const fi = host.querySelector('#d-from'), ti = host.querySelector('#d-to');
    fi.value = from; ti.value = to;
    host.querySelectorAll('.quick button').forEach(b => b.onclick = () => {
      host.querySelectorAll('.quick button').forEach(x => x.classList.remove('on')); b.classList.add('on');
      const d = +b.dataset.d; if (d < 0) { from = ''; to = ''; } else { from = shift(d); to = today(); }
      fi.value = from; ti.value = to; load();
    });
    host.querySelector('#d-apply').onclick = () => { from = fi.value; to = ti.value; if (from && to && from > to) [from, to] = [to, from]; host.querySelectorAll('.quick button').forEach(x => x.classList.remove('on')); load(); };
    host.querySelector('#d-xlsx').onclick = () => last && exportXlsx(last, from, to);

    MW.Store.onMode(m => {
      const b = host.querySelector('#d-mode'); if (!b) return;
      b.textContent = m === 'api' || m === 'firebase' ? '● متصل بقاعدة بيانات الموقع' : m === 'artifact' ? '● معاينة: قاعدة بيانات صفحة Claude' : '● غير متصل بالخادم: بيانات هذا الجهاز فقط';
      b.className = 'mode-badge ' + (m === 'firebase' ? 'api' : m); load();
    });

    async function load() {
      if (MW.Store.mode === 'pending') return;
      const body = host.querySelector('.dbody'); if (!body) return;
      try {
        const st = await MW.Store.stats(from, to, key);
        last = st; render(body, st);
        host.querySelector('#d-upd').textContent = 'آخر تحديث: ' + toAr(new Date().toLocaleTimeString('ar-SA-u-nu-latn', { hour: '2-digit', minute: '2-digit' })) + ' — تتحدث اللوحة تلقائيًا كل ٣٠ ثانية.';
      } catch (e) {
        if (e.code === 401) {
          body.innerHTML = `<div class="dkey"><p>هذه اللوحة محمية برمز وصول إداري (ليس للطلاب).</p><input type="password" id="d-key" placeholder="رمز لوحة الإحصاءات" autocomplete="off"><button class="btn primary" id="d-key-ok">دخول</button></div>`;
          body.querySelector('#d-key-ok').onclick = () => { key = body.querySelector('#d-key').value.trim(); try { sessionStorage.setItem('mw_dash_key', key); } catch (x) { } load(); };
        } else body.innerHTML = '<div class="dloading">تعذّر تحميل الإحصاءات الآن. ستحاول اللوحة مرة أخرى تلقائيًا.</div>';
      }
    }
    timer = setInterval(() => { if (!document.body.contains(host.querySelector('.dash'))) { clearInterval(timer); return; } load(); }, 30000);
  };

  function rowsOf(st) {
    return MW.SKILLS.map(s => {
      const r = (st.results && st.results[s.id]) || { m: 0, n: 0 }, tot = r.m + r.n, rate = tot ? r.m / tot : null;
      return { grade: MW.gradeById(s.grade).name, skill: s.title, count: st.skills[s.id] || 0, gid: s.grade, m: r.m, n: r.n, tot, rate,
        status: rate == null ? 'none' : rate >= RATE ? 'ok' : 'weak' };
    });
  }
  function render(body, st) {
    const rows = rowsOf(st).sort((a, b) => b.count - a.count || a.gid.localeCompare(b.gid));
    const skillTotal = rows.reduce((t, r) => t + r.count, 0), max = Math.max(1, ...rows.map(r => r.count));
    const gmax = MW.GRADES.reduce((a, g) => (st.grades[g.id] || 0) > (st.grades[a.id] || 0) ? g : a, MW.GRADES[0]);
    const topSkill = rows[0];
    const byRate = (a, b) => b.rate - a.rate || b.tot - a.tot;
    const mOk = rows.filter(r => r.status === 'ok').sort(byRate), mWeak = rows.filter(r => r.status === 'weak').sort((a, b) => a.rate - b.rate || b.tot - a.tot), mNone = rows.filter(r => r.status === 'none').length;
    const resTot = rows.reduce((t, r) => t + r.tot, 0), resM = rows.reduce((t, r) => t + r.m, 0);
    const empty = st.site === 0 && skillTotal === 0 && MW.GRADES.every(g => !st.grades[g.id]) && !rows.some(r => r.tot);
    body.innerHTML = `
      <div class="kpis">
        <div class="kpi main"><small>إجمالي زيارات الموقع</small><b>${toAr(st.site)}</b></div>
        ${MW.GRADES.map(g => `<div class="kpi" style="--c:${g.color}"><small>زيارات ${g.name}</small><b>${toAr(st.grades[g.id] || 0)}</b></div>`).join('')}
        <div class="kpi"><small>مرات الدخول إلى المهارات</small><b>${toAr(skillTotal)}</b></div>
        <div class="kpi"><small>مرات إكمال المرحلة الأخيرة</small><b>${toAr(resTot)}</b></div>
        <div class="kpi" style="--c:#2EA66B"><small>نسبة الإتقان العامة</small><b>${resTot ? pct(resM / resTot) : '—'}</b></div>
      </div>
      ${empty ? '<p class="dempty">لا توجد زيارات مسجلة في هذه الفترة بعد.</p>' : `<p class="dtop">${(st.grades[gmax.id] || 0) > 0 ? `الصف الأكثر زيارة: <b>${esc(gmax.name)}</b>` : ''}${(st.grades[gmax.id] || 0) > 0 && topSkill.count ? ' • ' : ''}${topSkill.count ? `المهارة الأكثر استخدامًا: <b>${esc(topSkill.skill)}</b> (${esc(topSkill.grade)})` : ''}</p>`}
      <h2 class="dsec">🎯 إتقان المهارات <small>(من نتائج المرحلة الأخيرة؛ المهارة متقنة إذا بلغت نسبة الإتقان ${pct(RATE)} فأكثر)</small></h2>
      <div class="mastery">
        <div class="mcol ok"><h3>✅ المهارات المتقنة <span>${toAr(mOk.length)}</span></h3>${mOk.length ? `<ul>${mOk.map(r => `<li><b>${esc(r.skill)}</b><small>${esc(r.grade)} • ${pct(r.rate)}</small></li>`).join('')}</ul>` : '<p class="mnone">لا توجد بعد.</p>'}</div>
        <div class="mcol weak"><h3>⚠️ المهارات غير المتقنة <span>${toAr(mWeak.length)}</span></h3>${mWeak.length ? `<ul>${mWeak.map(r => `<li><b>${esc(r.skill)}</b><small>${esc(r.grade)} • ${pct(r.rate)}</small></li>`).join('')}</ul>` : '<p class="mnone">لا توجد بعد.</p>'}</div>
      </div>
      ${mNone ? `<p class="dnote">${toAr(mNone)} مهارة لم تُنجَز فيها المرحلة الأخيرة في هذه الفترة.</p>` : ''}
      <div class="dtable-wrap"><table class="dtable">
        <thead><tr><th>الصف الدراسي</th><th>المهارة التعليمية</th><th>عدد مرات الدخول</th><th>أتقن</th><th>لم يتقن</th><th>نسبة الإتقان</th><th>الحالة</th></tr></thead>
        <tbody>${rows.map(r => `<tr><td>${esc(r.grade)}</td><td>${esc(r.skill)}</td><td class="dcount"><span class="dbar" style="--w:${(r.count / max) * 100}%"></span><b>${toAr(r.count)}</b></td><td>${toAr(r.m)}</td><td>${toAr(r.n)}</td><td>${r.rate == null ? '—' : pct(r.rate)}</td><td><span class="mst ${r.status}">${r.status === 'ok' ? 'متقنة' : r.status === 'weak' ? 'غير متقنة' : 'لا توجد نتائج'}</span></td></tr>`).join('')}</tbody>
      </table></div>`;
  }

  function loadXLSX() {
    return new Promise((res, rej) => {
      if (root.XLSX) return res(root.XLSX);
      const add = (src, next) => { const s = document.createElement('script'); s.src = src; s.onload = () => res(root.XLSX); s.onerror = next; document.head.appendChild(s); };
      add('xlsx.full.min.js', () => add('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js', rej));
    });
  }
  async function exportXlsx(st, from, to) {
    const XLSX = await loadXLSX();
    const period = from || to ? `من ${from || 'البداية'} إلى ${to || 'اليوم'}` : 'كل الفترات';
    const rows = rowsOf(st).sort((a, b) => a.gid.localeCompare(b.gid));
    const sheet1 = [['الصف الدراسي', 'المهارة التعليمية', 'عدد مرات الدخول', 'أتقن', 'لم يتقن', 'نسبة الإتقان', 'الحالة']].concat(rows.map(r => [r.grade, r.skill, r.count, r.m, r.n, r.rate == null ? '' : Math.round(r.rate * 100) + '%', r.status === 'ok' ? 'متقنة' : r.status === 'weak' ? 'غير متقنة' : 'لا توجد نتائج']));
    const sheet2 = [['المؤشر', 'العدد'], ['الفترة', period], ['إجمالي زيارات الموقع', st.site]].concat(MW.GRADES.map(g => ['زيارات ' + g.name, st.grades[g.id] || 0])).concat([['مرات الدخول إلى المهارات', rows.reduce((t, r) => t + r.count, 0)], ['مرات إكمال المرحلة الأخيرة', rows.reduce((t, r) => t + r.tot, 0)], ['المهارات المتقنة', rows.filter(r => r.status === 'ok').map(r => r.skill + ' (' + r.grade + ')').join('، ') || '—'], ['المهارات غير المتقنة', rows.filter(r => r.status === 'weak').map(r => r.skill + ' (' + r.grade + ')').join('، ') || '—'], ['تاريخ التصدير', new Date().toISOString().slice(0, 16).replace('T', ' ')]]);
    const wb = XLSX.utils.book_new();
    const w1 = XLSX.utils.aoa_to_sheet(sheet1); w1['!cols'] = [{ wch: 24 }, { wch: 46 }, { wch: 16 }, { wch: 10 }, { wch: 10 }, { wch: 14 }, { wch: 16 }];
    const w2 = XLSX.utils.aoa_to_sheet(sheet2); w2['!cols'] = [{ wch: 30 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, w1, 'إحصاءات المهارات');
    XLSX.utils.book_append_sheet(wb, w2, 'ملخص الزيارات');
    wb.Workbook = { Views: [{ RTL: true }] };
    const name = `احصاءات عالم الرياضيات الذكي ${from || 'الكل'}${to ? ' الى ' + to : ''}.xlsx`;
    const dl = root.claude && root.claude.use ? await Promise.race([root.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 1500))]).catch(() => null) : null;
    if (dl) {
      const data = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
      try { await dl.save({ filename: name, data: new Blob([data]) }); } catch (e) { if (e && e.code !== 'declined') XLSX.writeFile(wb, name); }
    } else XLSX.writeFile(wb, name);
  }
})(window);
