/* عالم الرياضيات الذكي — تسجيل الزيارات وقراءة الإحصاءات.
   يعمل بثلاث طرق حسب مكان التشغيل:
   1) api      : الخادم الخاص بالموقع (Node + SQLite) عند النشر على Render.
   1ب) firebase: قاعدة بيانات Firestore عند النشر على GitHub Pages (الإعداد في config.js).
   2) artifact : قاعدة بيانات صفحة Claude (للمعاينة فقط؛ تعمل لمن سجّل الدخول إلى Claude).
   3) local    : تخزين المتصفح على هذا الجهاز فقط (عند تعذّر الاتصال)، ويُوضَّح ذلك في لوحة الإحصاءات.
   لا يُسجَّل أي اسم أو بيانات شخصية: فقط نوع الزيارة، الصف، المهارة، الوقت، ومعرّف جلسة عشوائي،
   ونتيجة المرحلة الأخيرة لكل مهارة مجمّعة (متقن / غير متقن) دون ربطها بأي طالب. */
(function (root) {
  'use strict';
  const MW = root.MW = root.MW || {};
  const SKEY = 'mw_session_id', LKEY = 'mw_local_visits';
  const DEDUPE_MS = { home: 6 * 3600e3, grade: 10 * 60e3, skill: 10 * 60e3 };

  function sessionId() {
    try { let v = sessionStorage.getItem(SKEY); if (!v) { v = MW.uid(20); sessionStorage.setItem(SKEY, v); } return v; }
    catch (e) { return MW._sid || (MW._sid = MW.uid(20)); }
  }
  const recent = {};
  const St = MW.Store = { mode: 'pending', db: null, queue: [], listeners: [] };

  St.onMode = fn => { St.listeners.push(fn); if (St.mode !== 'pending') fn(St.mode); };
  function setMode(m) { St.mode = m; St.listeners.forEach(f => { try { f(m); } catch (e) { } }); St.queue.splice(0).forEach(send); }

  St.init = async function () {
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 4000);
      const r = await fetch('api/health', { cache: 'no-store', signal: ctl.signal }); clearTimeout(t);
      if (r.ok && r.headers.get('content-type') && r.headers.get('content-type').indexOf('json') >= 0) { const j = await r.json(); if (j && j.ok && j.app === 'mathworld') return setMode('api'); }
    } catch (e) { /* لا يوجد خادم */ }
    if (MW.FIREBASE && MW.FIREBASE.apiKey && MW.FIREBASE.projectId) {
      try { await fbList(); return setMode('firebase'); } catch (e) { /* لا يمكن الوصول إلى Firebase من هنا */ }
    }
    if (root.claude && typeof root.claude.use === 'function') {
      try {
        const db = await Promise.race([root.claude.use('db'), new Promise(res => setTimeout(() => res(null), 12000))]);
        if (db) { St.db = db; return setMode('artifact'); }
      } catch (e) { }
    }
    setMode('local');
  };

  /* ---------- Firebase (Firestore عبر REST): مستند لكل يوم، وحقل لكل عدّاد ---------- */
  const FB = () => `https://firestore.googleapis.com/v1/projects/${MW.FIREBASE.projectId}/databases/(default)/documents`;
  const riyadhDay = d => new Date(d.getTime() + 3 * 3600e3).toISOString().slice(0, 10);
  async function fbList() {
    let out = [], token = '';
    for (let i = 0; i < 20; i++) {
      const r = await fetch(`${FB()}/days?pageSize=300&key=${MW.FIREBASE.apiKey}${token ? '&pageToken=' + encodeURIComponent(token) : ''}`, { cache: 'no-store' });
      if (!r.ok) throw new Error('firebase ' + r.status);
      const j = await r.json();
      (j.documents || []).forEach(d => out.push(d));
      if (!j.nextPageToken) break; token = j.nextPageToken;
    }
    return out;
  }
  async function fbIncrement(field) {
    const name = `projects/${MW.FIREBASE.projectId}/databases/(default)/documents/days/${riyadhDay(new Date())}`;
    const r = await fetch(`${FB()}:commit?key=${MW.FIREBASE.apiKey}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
      body: JSON.stringify({ writes: [{ transform: { document: name, fieldTransforms: [{ fieldPath: field, increment: { integerValue: '1' } }] } }] })
    });
    if (!r.ok) throw new Error('firebase ' + r.status);
  }

  /* type: home | grade | skill */
  St.log = function (type, grade, skill) {
    const k = type + '|' + (grade || '') + '|' + (skill || ''), now = Date.now();
    if (recent[k] && now - recent[k] < DEDUPE_MS[type]) return; // منع التكرار التقني غير المقصود
    recent[k] = now;
    try { const ss = JSON.parse(sessionStorage.getItem('mw_recent') || '{}'); if (ss[k] && now - ss[k] < DEDUPE_MS[type]) return; ss[k] = now; sessionStorage.setItem('mw_recent', JSON.stringify(ss)); } catch (e) { }
    const ev = { type, grade: grade || null, skill: skill || null, vid: sessionId(), at: new Date().toISOString() };
    if (St.mode === 'pending') St.queue.push(ev); else send(ev);
  };

  /* نتيجة المرحلة الأخيرة لمهارة: متقن أو غير متقن (بلا اسم ولا درجة ولا هوية) */
  St.result = function (grade, skill, mastered) {
    const k = 'result|' + skill + '|' + mastered, now = Date.now();
    if (recent[k] && now - recent[k] < 20e3) return; recent[k] = now;
    const ev = { type: 'result', grade, skill, mastered: !!mastered, vid: sessionId(), at: new Date().toISOString() };
    if (St.mode === 'pending') St.queue.push(ev); else send(ev);
  };

  async function send(ev) {
    try {
      if (ev.type === 'result') {
        if (St.mode === 'firebase') await fbIncrement(ev.skill + (ev.mastered ? 'm' : 'n'));
        else if (St.mode === 'api') await fetch('api/result', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ skill: ev.skill, mastered: ev.mastered }), keepalive: true });
        else if (St.mode === 'artifact') await St.db.collection('visits').add({ type: 'result', grade: ev.grade || '', skill: ev.skill, mastered: ev.mastered, vid: ev.vid, at: ev.at });
        else { const arr = JSON.parse(localStorage.getItem(LKEY) || '[]'); arr.push(ev); localStorage.setItem(LKEY, JSON.stringify(arr.slice(-20000))); }
        return;
      }
      if (St.mode === 'firebase') {
        await fbIncrement(ev.type === 'home' ? 'site' : ev.type === 'grade' ? ev.grade : ev.skill);
      } else if (St.mode === 'api') {
        await fetch('api/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: ev.type, grade: ev.grade, skill: ev.skill, vid: ev.vid }), keepalive: true });
      } else if (St.mode === 'artifact') {
        await St.db.collection('visits').add({ type: ev.type, grade: ev.grade || '', skill: ev.skill || '', vid: ev.vid, at: ev.at });
      } else {
        const arr = JSON.parse(localStorage.getItem(LKEY) || '[]'); arr.push(ev); localStorage.setItem(LKEY, JSON.stringify(arr.slice(-20000)));
      }
    } catch (e) { /* التسجيل لا يعطّل التعلم */ }
  }

  /* حدود الفترة بتوقيت الرياض (UTC+3) */
  St.range = function (from, to) {
    const f = from ? new Date(from + 'T00:00:00+03:00').toISOString() : '0000';
    const t = to ? new Date(new Date(to + 'T00:00:00+03:00').getTime() + 86400e3).toISOString() : '9999';
    return [f, t];
  };

  function aggregate(events) {
    const out = { site: 0, grades: {}, skills: {}, results: {} };
    MW.GRADES.forEach(g => out.grades[g.id] = 0);
    MW.SKILLS.forEach(s => { out.skills[s.id] = 0; out.results[s.id] = { m: 0, n: 0 }; });
    events.forEach(e => {
      if (e.type === 'result') { if (out.results[e.skill]) out.results[e.skill][e.mastered ? 'm' : 'n']++; return; }
      if (e.type === 'home') out.site++;
      else if (e.type === 'grade' && out.grades[e.grade] != null) out.grades[e.grade]++;
      else if (e.type === 'skill' && out.skills[e.skill] != null && MW.skillById(e.skill).grade === e.grade) out.skills[e.skill]++;
    });
    return out;
  }

  /* يعيد: { site, grades:{g1:n}, skills:{g1s1:n}, updatedAt } */
  St.stats = async function (from, to, key) {
    if (St.mode === 'api') {
      const q = new URLSearchParams(); if (from) q.set('from', from); if (to) q.set('to', to);
      const r = await fetch('api/stats?' + q, { cache: 'no-store', headers: key ? { 'X-Dashboard-Key': key } : {} });
      if (r.status === 401) { const e = new Error('key'); e.code = 401; throw e; }
      if (!r.ok) throw new Error('stats');
      return r.json();
    }
    if (St.mode === 'firebase') {
      const out = { site: 0, grades: {}, skills: {}, results: {}, updatedAt: new Date().toISOString() };
      MW.GRADES.forEach(g => out.grades[g.id] = 0); MW.SKILLS.forEach(sk => { out.skills[sk.id] = 0; out.results[sk.id] = { m: 0, n: 0 }; });
      (await fbList()).forEach(d => {
        const day = d.name.split('/').pop();
        if ((from && day < from) || (to && day > to)) return;
        const f = d.fields || {}, n = k => f[k] ? +(f[k].integerValue || f[k].doubleValue || 0) : 0;
        out.site += n('site');
        MW.GRADES.forEach(g => out.grades[g.id] += n(g.id));
        MW.SKILLS.forEach(sk => { out.skills[sk.id] += n(sk.id); out.results[sk.id].m += n(sk.id + 'm'); out.results[sk.id].n += n(sk.id + 'n'); });
      });
      return out;
    }
    const [f, t] = St.range(from, to);
    let events = [];
    if (St.mode === 'artifact') {
      const snap = await St.db.collection('visits').where('at', '>=', f).where('at', '<', t).get();
      events = snap.docs.map(d => d.data());
    } else {
      try { events = JSON.parse(localStorage.getItem(LKEY) || '[]').filter(e => e.at >= f && e.at < t); } catch (e) { events = []; }
    }
    const a = aggregate(events); a.updatedAt = new Date().toISOString(); return a;
  };
})(typeof window !== 'undefined' ? window : globalThis);
