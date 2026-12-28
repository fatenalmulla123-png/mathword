/* عالم الرياضيات الذكي — الخادم: يقدّم الموقع، ويسجّل الزيارات في قاعدة بيانات SQLite، ويعرض الإحصاءات.
   لا يخزّن أي بيانات شخصية (لا أسماء، لا عناوين IP، لا إجابات). */
'use strict';
const path = require('path');
const fs = require('fs');
const express = require('express');
const Database = require('better-sqlite3');

/* المحتوى نفسه الذي يستعمله الموقع، لتعبئة جداول الصفوف والمهارات والدروس والأنشطة وبنك الأسئلة */
const MW = require('./core.js');
require('./content.js');
require('./gens.js');

const PORT = +process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DASHBOARD_KEY = process.env.DASHBOARD_KEY || ''; // اختياري: رمز يحمي لوحة الإحصاءات
const BACKUP_KEEP = +process.env.BACKUP_KEEP || 14;
fs.mkdirSync(path.join(DATA_DIR, 'backups'), { recursive: true });

const db = new Database(path.join(DATA_DIR, 'mathworld.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS grades (id TEXT PRIMARY KEY, name TEXT NOT NULL, sort INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS skills (id TEXT PRIMARY KEY, grade_id TEXT NOT NULL REFERENCES grades(id), sort INTEGER NOT NULL, title TEXT NOT NULL, goal TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS lessons (id TEXT PRIMARY KEY, skill_id TEXT NOT NULL REFERENCES skills(id), sort INTEGER NOT NULL, title TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS videos (id TEXT PRIMARY KEY, lesson_id TEXT NOT NULL REFERENCES lessons(id), kind TEXT NOT NULL CHECK (kind IN ('animated','file')), url TEXT, duration_sec INTEGER NOT NULL, scenes INTEGER NOT NULL, captions_json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS activities (id TEXT PRIMARY KEY, skill_id TEXT NOT NULL REFERENCES skills(id), engine TEXT NOT NULL, title TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS question_bank (id TEXT PRIMARY KEY, skill_id TEXT NOT NULL REFERENCES skills(id), level TEXT NOT NULL CHECK (level IN ('knowledge','reasoning','application')), generator TEXT NOT NULL, sample_json TEXT NOT NULL, note TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL CHECK (event_type IN ('home','grade','skill')),
  grade_id TEXT REFERENCES grades(id),
  skill_id TEXT REFERENCES skills(id),
  visit_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_visits_time ON visits(created_at);
CREATE INDEX IF NOT EXISTS idx_visits_dedupe ON visits(visit_id, event_type, grade_id, skill_id, created_at);
CREATE TABLE IF NOT EXISTS skill_usage (skill_id TEXT PRIMARY KEY REFERENCES skills(id), grade_id TEXT NOT NULL, total_visits INTEGER NOT NULL DEFAULT 0, last_visit TEXT);
CREATE TRIGGER IF NOT EXISTS trg_skill_usage AFTER INSERT ON visits WHEN NEW.event_type = 'skill'
BEGIN
  INSERT INTO skill_usage(skill_id, grade_id, total_visits, last_visit) VALUES (NEW.skill_id, NEW.grade_id, 1, NEW.created_at)
  ON CONFLICT(skill_id) DO UPDATE SET total_visits = total_visits + 1, last_visit = NEW.created_at;
END;
/* سجلات الزيارات لا تُعدَّل ولا تُحذف عبر الموقع */
/* نتائج المرحلة الأخيرة مجمّعة لكل مهارة: متقن/غير متقن فقط، بلا أي هوية */
CREATE TABLE IF NOT EXISTS skill_results (id INTEGER PRIMARY KEY AUTOINCREMENT, skill_id TEXT NOT NULL REFERENCES skills(id), mastered INTEGER NOT NULL CHECK (mastered IN (0,1)), created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_results_time ON skill_results(created_at);
CREATE TRIGGER IF NOT EXISTS trg_visits_no_update BEFORE UPDATE ON visits BEGIN SELECT RAISE(ABORT, 'visits are append-only'); END;
CREATE TRIGGER IF NOT EXISTS trg_visits_no_delete BEFORE DELETE ON visits BEGIN SELECT RAISE(ABORT, 'visits are append-only'); END;
`);

/* تعبئة/تحديث بيانات المنهج من ملف المحتوى */
(function seed() {
  const up = db.transaction(() => {
    const g = db.prepare('INSERT INTO grades(id,name,sort) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, sort=excluded.sort');
    const s = db.prepare('INSERT INTO skills(id,grade_id,sort,title,goal) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET grade_id=excluded.grade_id, sort=excluded.sort, title=excluded.title, goal=excluded.goal');
    const l = db.prepare('INSERT INTO lessons(id,skill_id,sort,title) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET skill_id=excluded.skill_id, sort=excluded.sort, title=excluded.title');
    const v = db.prepare('INSERT INTO videos(id,lesson_id,kind,url,duration_sec,scenes,captions_json) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, url=excluded.url, duration_sec=excluded.duration_sec, scenes=excluded.scenes, captions_json=excluded.captions_json');
    const a = db.prepare('INSERT INTO activities(id,skill_id,engine,title) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET engine=excluded.engine, title=excluded.title');
    const q = db.prepare('INSERT INTO question_bank(id,skill_id,level,generator,sample_json,note) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET generator=excluded.generator, sample_json=excluded.sample_json, note=excluded.note');
    const ACT_NAMES = { pattern: 'أكمل النمط ورتّب وأنشئ', count: 'عدّ وطابق واكتب', compare: 'قارن ورتّب', order: 'قارن ورتّب الأعداد الكبيرة', addGroups: 'اجمع المجموعات', steps4: 'حل المسألة بالخطوات الأربع', placeValue: 'كوّن العدد بالعصي والمكعبات', hundredChart: 'العد القفزي على لوحة المئة', graph: 'مثّل البيانات واقرأها', column: 'الجمع والطرح الرأسي', match: 'طابق صيغ العدد', array: 'كوّن المصفوفات واضرب' };
    MW.GRADES.forEach((x, i) => g.run(x.id, x.name, i + 1));
    MW.SKILLS.forEach(x => {
      s.run(x.id, x.grade, x.no, x.title, x.goal);
      x.lessons.forEach((les, i) => {
        l.run(les.id, x.id, i + 1, les.title);
        const file = MW.VIDEO_FILES[les.id];
        const secs = Math.round(les.scenes.reduce((t, sc) => t + Math.max(2.5, MW.spoken(sc.say).length * 0.085) + 0.8, 0));
        v.run('v_' + les.id, les.id, file ? 'file' : 'animated', file ? file.src : null, secs, les.scenes.length, JSON.stringify(les.scenes.map(sc => sc.say)));
      });
      a.run('a_' + x.id, x.id, x.activity, ACT_NAMES[x.activity] || x.activity);
      ['knowledge', 'reasoning', 'application'].forEach(lv => q.run(`q_${x.id}_${lv}`, x.id, lv, x.gen, JSON.stringify(MW.GEN[x.gen](lv, false)), 'قالب توليد: تُنشأ أسئلة جديدة في كل محاولة وتُحسب الإجابة برمجيًا'));
    });
  });
  up();
})();

const SKILL_GRADE = Object.fromEntries(MW.SKILLS.map(s => [s.id, s.grade]));
const GRADE_IDS = new Set(MW.GRADES.map(g => g.id));
const DEDUPE_SEC = { home: 6 * 3600, grade: 600, skill: 600 };

const insertVisit = db.prepare('INSERT INTO visits(event_type, grade_id, skill_id, visit_id, created_at) VALUES (?,?,?,?,?)');
const recentVisit = db.prepare(`SELECT 1 FROM visits WHERE visit_id = ? AND event_type = ? AND IFNULL(grade_id,'') = ? AND IFNULL(skill_id,'') = ? AND created_at >= ? LIMIT 1`);

/* نسخ احتياطي يومي مع الاحتفاظ بآخر BACKUP_KEEP نسخة */
async function backup() {
  try {
    const dir = path.join(DATA_DIR, 'backups'), name = 'mathworld-' + new Date().toISOString().slice(0, 10) + '.db';
    await db.backup(path.join(dir, name));
    const files = fs.readdirSync(dir).filter(f => /^mathworld-.*\.db$/.test(f)).sort();
    files.slice(0, Math.max(0, files.length - BACKUP_KEEP)).forEach(f => fs.unlinkSync(path.join(dir, f)));
  } catch (e) { console.error('backup failed:', e.message); }
}
setTimeout(backup, 10 * 1000);
setInterval(backup, 24 * 3600 * 1000).unref();

/* حدّ بسيط لعدد الطلبات لكل عنوان (في الذاكرة فقط، لا يُحفظ العنوان) */
const hits = new Map();
function rateLimit(max, windowMs) {
  return (req, res, next) => {
    const k = req.ip + '|' + req.path, now = Date.now();
    const h = hits.get(k) || { n: 0, t: now };
    if (now - h.t > windowMs) { h.n = 0; h.t = now; }
    h.n++; hits.set(k, h);
    if (h.n > max) return res.status(429).json({ ok: false, error: 'too_many_requests' });
    next();
  };
}
setInterval(() => { const now = Date.now(); for (const [k, h] of hits) if (now - h.t > 120000) hits.delete(k); }, 60000).unref();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'SAMEORIGIN',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' https://cdn.jsdelivr.net; font-src 'self' https://cdn.jsdelivr.net; media-src 'self' https:; connect-src 'self' https://firestore.googleapis.com; frame-ancestors 'self'; base-uri 'self'; form-action 'none'"
  });
  next();
});
app.use(express.json({ limit: '2kb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, app: 'mathworld' }));

app.post('/api/visit', rateLimit(120, 60000), (req, res) => {
  const b = req.body || {};
  const type = b.type, grade = b.grade || null, skill = b.skill || null, vid = String(b.vid || '');
  if (!['home', 'grade', 'skill'].includes(type)) return res.status(400).json({ ok: false });
  if (!/^[a-z0-9]{8,40}$/.test(vid)) return res.status(400).json({ ok: false });
  if (type === 'home' && (grade || skill)) return res.status(400).json({ ok: false });
  if (type === 'grade' && (!GRADE_IDS.has(grade) || skill)) return res.status(400).json({ ok: false });
  if (type === 'skill' && (SKILL_GRADE[skill] !== grade)) return res.status(400).json({ ok: false });
  const now = new Date(), since = new Date(now.getTime() - DEDUPE_SEC[type] * 1000).toISOString();
  if (recentVisit.get(vid, type, grade || '', skill || '', since)) return res.json({ ok: true, counted: false });
  insertVisit.run(type, grade, skill, vid, now.toISOString());
  res.json({ ok: true, counted: true });
});

const insertResult = db.prepare('INSERT INTO skill_results(skill_id, mastered, created_at) VALUES (?, ?, ?)');
app.post('/api/result', rateLimit(60, 60000), (req, res) => {
  const b = req.body || {};
  if (!SKILL_GRADE[b.skill] || typeof b.mastered !== 'boolean') return res.status(400).json({ ok: false });
  insertResult.run(b.skill, b.mastered ? 1 : 0, new Date().toISOString());
  res.json({ ok: true });
});

function checkKey(req, res, next) {
  if (!DASHBOARD_KEY) return next();
  if (req.get('X-Dashboard-Key') === DASHBOARD_KEY) return next();
  res.status(401).json({ ok: false, error: 'key_required' });
}
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
/* حدود اليوم بتوقيت الرياض (UTC+3) */
function rangeOf(q) {
  const from = isDate(q.from) ? new Date(q.from + 'T00:00:00+03:00').toISOString() : '0000';
  const to = isDate(q.to) ? new Date(new Date(q.to + 'T00:00:00+03:00').getTime() + 86400e3).toISOString() : '9999';
  return [from, to];
}
const qSite = db.prepare(`SELECT COUNT(*) n FROM visits WHERE event_type='home' AND created_at >= ? AND created_at < ?`);
const qGrades = db.prepare(`SELECT grade_id g, COUNT(*) n FROM visits WHERE event_type='grade' AND created_at >= ? AND created_at < ? GROUP BY grade_id`);
const qSkills = db.prepare(`SELECT skill_id s, COUNT(*) n FROM visits WHERE event_type='skill' AND created_at >= ? AND created_at < ? GROUP BY skill_id`);

const qResults = db.prepare(`SELECT skill_id s, SUM(mastered) m, SUM(1 - mastered) n FROM skill_results WHERE created_at >= ? AND created_at < ? GROUP BY skill_id`);
app.get('/api/stats', rateLimit(120, 60000), checkKey, (req, res) => {
  const [f, t] = rangeOf(req.query);
  const out = { site: qSite.get(f, t).n, grades: {}, skills: {}, updatedAt: new Date().toISOString() };
  MW.GRADES.forEach(g => out.grades[g.id] = 0);
  MW.SKILLS.forEach(s => out.skills[s.id] = 0);
  qGrades.all(f, t).forEach(r => { if (r.g in out.grades) out.grades[r.g] = r.n; });
  qSkills.all(f, t).forEach(r => { if (r.s in out.skills) out.skills[r.s] = r.n; });
  out.results = {}; MW.SKILLS.forEach(s => out.results[s.id] = { m: 0, n: 0 });
  qResults.all(f, t).forEach(r => { if (r.s in out.results) out.results[r.s] = { m: r.m || 0, n: r.n || 0 }; });
  res.set('Cache-Control', 'no-store').json(out);
});

app.use('/api', (req, res) => res.status(404).json({ ok: false }));
/* كل ملفات الموقع في مجلد واحد: يُقدَّم للمتصفح فقط ما يحتاجه الموقع (لا تُقدَّم ملفات الخادم أو قاعدة البيانات) */
const PUBLIC_FILES = new Set(['index.html', 'app.css', 'core.js', 'content.js', 'lessons-video.js', 'gens.js', 'player.js', 'activities.js', 'config.js', 'store.js', 'dashboard.js', 'app.js', 'boot.js', 'xlsx.full.min.js'].concat(fs.readdirSync(__dirname).filter(f => f.endsWith('.woff2'))));
app.get('/:file', (req, res, next) => {
  const f = req.params.file;
  if (!PUBLIC_FILES.has(f)) return next();
  res.set('Cache-Control', f === 'index.html' ? 'no-cache' : 'public, max-age=3600');
  res.sendFile(path.join(__dirname, f));
});
app.use('/videos', express.static(path.join(__dirname, 'videos'), { maxAge: '7d', index: false }));
app.use((req, res) => res.status(req.path === '/' ? 200 : 404).sendFile(path.join(__dirname, 'index.html')));

const server = app.listen(PORT, () => console.log(`عالم الرياضيات الذكي يعمل على المنفذ ${PORT}`));
function shutdown() { server.close(() => { db.close(); process.exit(0); }); }
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
module.exports = { app, db };
