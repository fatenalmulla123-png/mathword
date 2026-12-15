/* عالم الرياضيات الذكي — لوحة إحصاءات الاستخدام (أعداد الزيارات فقط، بلا أسماء أو بيانات شخصية أو تحليل أداء) */
(function (root) {
  'use strict';
  const MW = root.MW;
  const { toAr, esc } = MW;
  let timer = null, key = '';
  try { key = sessionStorage.getItem('mw_dash_key') || ''; } catch (e) { }

  const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); // تاريخ الرياض
  const shift = d => new Date(Date.now() + 3 * 3600e3 - d * 86400e3).toISOString().slice(0, 10);
  const fmtDate = s => s ? toAr(s.split('-').reverse().join('/')) : '';

  MW.Dashboard = function (host) {
    clearInterval(timer);
    document.title = 'لوحة الإحصاءات | عالم الرياضيات الذكي';
    let from = shift(29), to = today(), last = null;
    host.innerHTML = `
      <section class="dash">
        <div class="page-head"><a class="back" href="#/">→ الرئيسية</a><h1>📊 لوحة إحصاءات الاستخدام</h1><span class="mode-badge" id="d-mode">…</span></div>
        <p class="dnote">تعرض اللوحة أعداد مرات الدخول فقط: الموقع، الصفوف، المهارات. لا أسماء ولا بيانات شخصية ولا تحليل لأداء الطلاب.</p>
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
    return MW.SKILLS.map(s => ({ grade: MW.gradeById(s.grade).name, skill: s.title.replace(/[٠-٩]+/g, m => m), count: st.skills[s.id] || 0, gid: s.grade }));
  }
  function render(body, st) {
    const rows = rowsOf(st).sort((a, b) => b.count - a.count || a.gid.localeCompare(b.gid));
    const skillTotal = rows.reduce((t, r) => t + r.count, 0), max = Math.max(1, ...rows.map(r => r.count));
    const gmax = MW.GRADES.reduce((a, g) => (st.grades[g.id] || 0) > (st.grades[a.id] || 0) ? g : a, MW.GRADES[0]);
    const topSkill = rows[0];
    const empty = st.site === 0 && skillTotal === 0 && MW.GRADES.every(g => !st.grades[g.id]);
    body.innerHTML = `
      <div class="kpis">
        <div class="kpi main"><small>إجمالي زيارات الموقع</small><b>${toAr(st.site)}</b></div>
        ${MW.GRADES.map(g => `<div class="kpi" style="--c:${g.color}"><small>زيارات ${g.name}</small><b>${toAr(st.grades[g.id] || 0)}</b></div>`).join('')}
        <div class="kpi"><small>مرات الدخول إلى المهارات</small><b>${toAr(skillTotal)}</b></div>
      </div>
      ${empty ? '<p class="dempty">لا توجد زيارات مسجلة في هذه الفترة بعد.</p>' : `<p class="dtop">${(st.grades[gmax.id] || 0) > 0 ? `الصف الأكثر زيارة: <b>${esc(gmax.name)}</b>` : ''}${(st.grades[gmax.id] || 0) > 0 && topSkill.count ? ' • ' : ''}${topSkill.count ? `المهارة الأكثر استخدامًا: <b>${esc(topSkill.skill)}</b> (${esc(topSkill.grade)})` : ''}</p>`}
      <div class="dtable-wrap"><table class="dtable">
        <thead><tr><th>الصف الدراسي</th><th>المهارة التعليمية</th><th>عدد مرات الدخول</th></tr></thead>
        <tbody>${rows.map(r => `<tr><td>${esc(r.grade)}</td><td>${esc(r.skill)}</td><td><span class="dbar" style="--w:${(r.count / max) * 100}%"></span><b>${toAr(r.count)}</b></td></tr>`).join('')}</tbody>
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
    const sheet1 = [['الصف الدراسي', 'المهارة التعليمية', 'عدد مرات الدخول']].concat(rows.map(r => [r.grade, r.skill, r.count]));
    const sheet2 = [['المؤشر', 'العدد'], ['الفترة', period], ['إجمالي زيارات الموقع', st.site]].concat(MW.GRADES.map(g => ['زيارات ' + g.name, st.grades[g.id] || 0])).concat([['مرات الدخول إلى المهارات', rows.reduce((t, r) => t + r.count, 0)], ['تاريخ التصدير', new Date().toISOString().slice(0, 16).replace('T', ' ')]]);
    const wb = XLSX.utils.book_new();
    const w1 = XLSX.utils.aoa_to_sheet(sheet1); w1['!cols'] = [{ wch: 24 }, { wch: 46 }, { wch: 18 }];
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
