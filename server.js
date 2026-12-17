'use strict';
/* Data Penerapan Tata Kelola Kerja v9.1 — server dengan login & hak akses yang dicek di server.
   Variabel Railway:
     ADMIN_PASSWORD   (wajib, minimal 10 karakter) password admin
     ADMIN_EMAIL      (opsional, default admin@disnaker.go.id)
     GOOGLE_CLIENT_ID (wajib untuk login Google)
     ADMIN_GOOGLE_EMAILS (opsional) email Google yang boleh jadi admin, pisahkan dengan koma
     SESSION_SECRET   (opsional) kalau kosong dibuat otomatis dan disimpan di folder data
     KONTAK_TELP, KONTAK_EMAIL, KONTAK_ALAMAT, KONTAK_WA (opsional) kontak Disnaker untuk tombol "Hubungi Kami"
     WA_TOKEN, WA_PHONE_ID, WA_APP_SECRET, WA_VERIFY_TOKEN, WA_ADMIN_NUMBERS (opsional) bot WhatsApp admin, lihat wa.js
   TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_IDS (opsional) bot Telegram admin, lihat telegram.js */
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const zlib = require('zlib');

const app = express();
const PORT = process.env.PORT || 3000;
app.disable('x-powered-by');
app.set('trust proxy', 1);

/* ---------- Penyimpanan (sama seperti sebelumnya: Volume /app/uploads kalau ada) ---------- */
const UPLOAD_DIR = path.join(__dirname, 'uploads');
const HAS_VOLUME = fs.existsSync(UPLOAD_DIR);
const DATA_DIR = HAS_VOLUME ? path.join(UPLOAD_DIR, 'data') : path.join(__dirname, 'data');
const DB = path.join(DATA_DIR, 'perusahaan.json');
const USERS_DB = path.join(DATA_DIR, 'users.json');
const FILES_DB = path.join(DATA_DIR, 'files.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
// Data lama di ./data ikut dipindah ke Volume bila Volume masih kosong
if (HAS_VOLUME) ['perusahaan.json', 'users.json', 'files.json', '.session-secret'].forEach(n => {
  try { const src = path.join(__dirname, 'data', n), dst = path.join(DATA_DIR, n); if (!fs.existsSync(dst) && fs.existsSync(src)) fs.copyFileSync(src, dst); } catch (e) {}
});

function readJSON(f, def) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return def; } }
function writeJSON(f, d) { const tmp = f + '.' + process.pid + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(d, null, 2)); fs.renameSync(tmp, f); }
const readDB = () => { const d = readJSON(DB, []); return Array.isArray(d) ? d : []; };
const writeDB = d => writeJSON(DB, d);
const readUsers = () => { const d = readJSON(USERS_DB, []); return Array.isArray(d) ? d : []; };
const writeUsers = d => writeJSON(USERS_DB, d);
const readFiles = () => { const d = readJSON(FILES_DB, {}); return (d && typeof d === 'object') ? d : {}; };
const writeFiles = d => writeJSON(FILES_DB, d);

const norm = e => String(e || '').trim().toLowerCase();
const num = v => { const n = Number(v); return isFinite(n) ? n : 0; };
const txt = v => (v === undefined || v === null) ? '' : String(v);
const isEmail = e => /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(String(e || ''));
/* v8.12.2: teks dari pengguna dibersihkan agar tidak bisa menyisipkan kode (XSS) */
const clean = v => String(v).replace(/[<>`]/g, '').replace(/"/g, '\u201D').replace(/'/g, '\u2019').slice(0, 2000);
function deep(v, d) {
  if (d > 6) return undefined;
  if (typeof v === 'string') return clean(v);
  if (Array.isArray(v)) return v.slice(0, 50).map(x => deep(x, d + 1));
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).slice(0, 80).forEach(k => { if (/^[A-Za-z0-9_]{1,40}$/.test(k)) o[k] = deep(v[k], d + 1); }); return o; }
  return v;
}
const DOCNAMES = { pp: 'Peraturan Perusahaan (PP)', pkb: 'Perjanjian Kerja Bersama (PKB)', lks: 'LKS Bipartit', upah: 'Struktur Skala Upah', bpjs: 'BPJS', wlkp: 'Wajib Lapor Ketenagakerjaan (WLKP)' };
const SAFE_FILE = /^[0-9]{10,16}-[0-9a-f]{16}\.(pdf|jpg|jpeg|png|doc|docx|xls|xlsx)$/i;
function safeRec(r) { // dipakai saat membaca: data lama yang belum bersih tetap aman ditampilkan
  if (!r || typeof r !== 'object') return r;
  const o = deep(r, 0) || {};
  o.email = txt(r.email);
  o.docs = (Array.isArray(r.docs) ? r.docs : []).filter(dc => dc && Object.prototype.hasOwnProperty.call(DOCNAMES, dc.key)).map(dc => {
    const x = deep(dc, 0) || {}; x.jenis = DOCNAMES[dc.key];
    if (dc.file && typeof dc.file === 'object') { const fn = fileNameOf(dc); x.file = Object.assign({}, x.file, { serverFile: fn, url: fn ? '/uploads/' + fn : '#' }); if (!fn) { delete x.file.serverFile; } }
    return x;
  });
  return o;
}
const ADMIN_EMAIL = norm(process.env.ADMIN_EMAIL || 'admin@disnaker.go.id');
const ADMIN_GOOGLE = String(process.env.ADMIN_GOOGLE_EMAILS || '').split(',').map(norm).filter(Boolean);
const GOOGLE_CLIENT_ID = String(process.env.GOOGLE_CLIENT_ID || '').trim();
const gClient = new OAuth2Client(GOOGLE_CLIENT_ID || undefined);

/* ---------- Kunci sesi ---------- */
const SECRET = (() => {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) return process.env.SESSION_SECRET;
  const f = path.join(DATA_DIR, '.session-secret');
  try { const s = fs.readFileSync(f, 'utf8').trim(); if (s.length >= 32) return s; } catch (e) {}
  const s = crypto.randomBytes(48).toString('hex');
  try { fs.writeFileSync(f, s, { mode: 0o600 }); } catch (e) {}
  return s;
})();
const COOKIE = 'datapenerapan_sid';
const b64u = b => Buffer.from(b).toString('base64').replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
function sign(payload) { const body = b64u(JSON.stringify(payload)); const mac = b64u(crypto.createHmac('sha256', SECRET).update(body).digest()); return body + '.' + mac; }
function verify(tok) {
  try {
    const [body, mac] = String(tok || '').split('.');
    if (!body || !mac) return null;
    const exp = b64u(crypto.createHmac('sha256', SECRET).update(body).digest());
    const a = Buffer.from(mac), b = Buffer.from(exp);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const p = JSON.parse(Buffer.from(body.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (!p || !p.e || !p.r || !p.exp || Date.now() > p.exp) return null;
    return p;
  } catch (e) { return null; }
}
function getCookie(req, name) {
  const h = req.headers.cookie || '';
  for (const part of h.split(';')) { const i = part.indexOf('='); if (i > 0 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim()); }
  return '';
}
function setSession(req, res, user, remember) {
  const ttl = remember ? 30 * 864e5 : 12 * 3600e3;
  const tok = sign({ e: user.email, r: user.peran, n: user.nama, exp: Date.now() + ttl, iat: Date.now() });
  const parts = [COOKIE + '=' + tok, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=' + Math.floor(ttl / 1000)];
  if (req.secure) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}
function clearSession(req, res) { res.setHeader('Set-Cookie', COOKIE + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' + (req.secure ? '; Secure' : '')); }

/* v9.1: kompres teks/JS/model 3D agar halaman lebih cepat terbuka */
app.use(require('compression')({ threshold: 1024 }));

/* ---------- Header keamanan & cache ---------- */
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups'); // popup Google tetap bisa
  if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  next();
});

/* ---------- Batas permintaan sederhana ---------- */
const buckets = new Map();
function limiter(name, max, windowMs) {
  return (req, res, next) => {
    const k = name + '|' + (req.ip || '');
    const now = Date.now(); let b = buckets.get(k);
    if (!b || now > b.reset) { b = { n: 0, reset: now + windowMs }; buckets.set(k, b); }
    b.n++;
    if (b.n > max) { res.setHeader('Retry-After', Math.ceil((b.reset - now) / 1000)); return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.' }); }
    next();
  };
}
setInterval(() => { const now = Date.now(); for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k); }, 60e3).unref();

/* ---------- Tolak permintaan ubah-data dari situs lain (CSRF) ---------- */
app.use('/api', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const o = req.headers.origin;
  if (o) { try { if (new URL(o).host !== req.headers.host) return res.status(403).json({ error: 'Asal permintaan tidak diizinkan' }); } catch (e) { return res.status(403).json({ error: 'Asal permintaan tidak diizinkan' }); } }
  next();
});
app.use('/api', limiter('api', 600, 60e3));
/* v8.13: Bot WhatsApp admin (route /api/wa/webhook butuh body mentah, jadi dipasang sebelum express.json) */
const WA = require('./wa')(app, { readDB: () => readDB(), writeDB: d => writeDB(d), DOCNAMES, fileNameOf: d => fileNameOf(d), UPLOAD_DIR, DATA_DIR, clean: v => clean(v), buildRekap: q => buildRekap(q), statusOf: p => statusOf(p) });
/* v9.6: Bot Telegram admin (TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_IDS) */
const TG = require('./telegram')(app, { readDB: () => readDB(), writeDB: d => writeDB(d), DOCNAMES, fileNameOf: d => fileNameOf(d), UPLOAD_DIR, DATA_DIR, clean: v => clean(v), buildRekap: q => buildRekap(q), statusOf: p => statusOf(p) });
app.use(express.json({ limit: '8mb' }));

/* ---------- Siapa yang sedang login ---------- */
function currentUser(req) {
  const p = verify(getCookie(req, COOKIE)); if (!p) return null;
  const email = norm(p.e);
  if (p.r === 'admin') {
    if (email === ADMIN_EMAIL || ADMIN_GOOGLE.includes(email)) return { email, peran: 'admin', nama: p.n || 'Admin Disnaker' };
    return null;
  }
  const u = readUsers().find(x => norm(x.email) === email);
  if (!u || u.status === 'Nonaktif') return null; // akun dihapus/nonaktif = sesi langsung tidak berlaku
  return { email, peran: 'perusahaan', nama: clean(u.nama || p.n || email) };
}
const auth = (req, res, next) => { const u = currentUser(req); if (!u) return res.status(401).json({ error: 'Silakan login terlebih dahulu' }); req.user = u; next(); };
const adminOnly = (req, res, next) => { const u = currentUser(req); if (!u) return res.status(401).json({ error: 'Silakan login terlebih dahulu' }); if (u.peran !== 'admin') return res.status(403).json({ error: 'Khusus admin' }); req.user = u; next(); };

/* ---------- Login ---------- */
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
app.post('/api/auth/login', limiter('login', 10, 15 * 60e3), (req, res) => {
  const email = norm(req.body && req.body.email), pw = String((req.body && req.body.password) || '');
  const remember = !!(req.body && req.body.remember);
  if (!email || !pw) return res.status(400).json({ error: 'Isi email dan password.' });
  if (email !== ADMIN_EMAIL) return res.status(403).json({ error: 'Akun perusahaan masuk dengan tombol Google. Email dan password hanya untuk Admin.' });
  const ADMIN_PASSWORD = String(process.env.ADMIN_PASSWORD || '');
  if (ADMIN_PASSWORD.length < 10) return res.status(503).json({ error: 'Password admin belum diatur di server. Tambahkan variabel ADMIN_PASSWORD (minimal 10 karakter) di Railway.' });
  if (!crypto.timingSafeEqual(sha(pw), sha(ADMIN_PASSWORD))) return res.status(401).json({ error: 'Email atau password salah.' });
  const user = { email, peran: 'admin', nama: 'Admin Disnaker' };
  setSession(req, res, user, remember);
  res.json({ ok: true, user });
});
app.post('/api/auth/google', limiter('google', 30, 15 * 60e3), async (req, res) => {
  try {
    if (!GOOGLE_CLIENT_ID) return res.status(503).json({ error: 'Login Google belum aktif (GOOGLE_CLIENT_ID kosong di Railway).' });
    const cred = String((req.body && req.body.credential) || '');
    if (!cred || cred.length > 4096) return res.status(400).json({ error: 'Data Google tidak valid.' });
    const ticket = await gClient.verifyIdToken({ idToken: cred, audience: GOOGLE_CLIENT_ID });
    const p = ticket.getPayload() || {};
    const email = norm(p.email);
    if (!email || !p.email_verified) return res.status(401).json({ error: 'Email Google belum terverifikasi.' });
    if (email === ADMIN_EMAIL || ADMIN_GOOGLE.includes(email)) {
      const user = { email, peran: 'admin', nama: 'Admin Disnaker' };
      setSession(req, res, user, true); return res.json({ ok: true, user });
    }
    const users = readUsers();
    let u = users.find(x => norm(x.email) === email);
    if (u && u.status === 'Nonaktif') return res.status(403).json({ error: 'Akun ini dinonaktifkan Admin. Hubungi Disnaker.' });
    const nama = clean(String(p.name || email).slice(0, 120));
    if (!u) { u = { id: crypto.randomUUID(), nama, email, npp: '', peran: 'perusahaan', metode: 'Google', tanggal: new Date().toLocaleDateString('id-ID'), createdAt: new Date().toISOString(), status: 'Aktif' }; users.push(u); }
    u.lastLogin = new Date().toISOString(); if (!u.nama) u.nama = nama;
    writeUsers(users);
    const user = { email, peran: 'perusahaan', nama: clean(u.nama) };
    setSession(req, res, user, true);
    res.json({ ok: true, user });
  } catch (e) { res.status(401).json({ error: 'Login Google gagal diverifikasi. Coba lagi.' }); }
});
app.get('/api/auth/me', (req, res) => { const u = currentUser(req); if (!u) return res.status(401).json({ error: 'Belum login' }); res.json({ ok: true, user: u }); });
app.post('/api/auth/logout', (req, res) => { clearSession(req, res); res.json({ ok: true }); });

/* ---------- Data perusahaan ---------- */
const PROTECTED = ['id', 'email', 'createdAt', 'updatedAt', 'docs', 'docsRemoved', 'deletedDocs', 'status', 'verifiedBy'];
const fileNameOf = d => { if (!d || !d.file) return ''; const f = d.file.serverFile || d.file.filename || ''; if (f) return path.basename(String(f)); const u = String(d.file.url || ''); return u.startsWith('/uploads/') ? path.basename(u) : ''; };
function cleanDoc(nd) {
  const o = {};
  ['key', 'jenis', 'nama', 'nomor', 'tanggal', 'status', 'alasan', 'uploadedAt', 'ts', 'catatan', 'isi', 'ringkasan'].forEach(k => { if (nd[k] !== undefined) o[k] = nd[k]; });
  if (nd.file && typeof nd.file === 'object') { o.file = {}; ['originalName', 'size', 'url', 'serverFile', 'filename', 'mimetype'].forEach(k => { if (nd.file[k] !== undefined) o.file[k] = nd.file[k]; }); }
  return Object.assign({}, nd, o);
}
function mergeRecord(oldR, incoming, isAdmin) {
  incoming = deep(incoming || {}, 0) || {};
  const owner = norm((oldR && oldR.email) || '');
  const filesMap = readFiles();
  const out = Object.assign({}, oldR || {});
  Object.keys(incoming || {}).forEach(k => {
    if (PROTECTED.includes(k) && !(isAdmin && k === 'status')) return;
    const v = incoming[k];
    if (v !== '' && v !== null && v !== undefined) out[k] = v;
  });
  let docs = Array.isArray(out.docs) ? out.docs.slice() : [];
  const tomb = out.deletedDocs || {};
  (Array.isArray(incoming.docs) ? incoming.docs : []).forEach(raw => {
    if (!raw || !raw.key || typeof raw.key !== 'string' || !Object.prototype.hasOwnProperty.call(DOCNAMES, raw.key)) return; // hanya 6 jenis dokumen resmi
    const nd = cleanDoc(raw);
    nd.jenis = DOCNAMES[nd.key];
    if (nd.file) { // file hanya boleh milik perusahaan ini (bukan file perusahaan lain)
      const fn = fileNameOf(nd);
      const exFn = fileNameOf(docs.find(d => d.key === nd.key));
      if (fn && (!SAFE_FILE.test(fn) || (fn !== exFn && norm(filesMap[fn]) !== owner))) { delete nd.file.serverFile; delete nd.file.filename; nd.file.url = '#'; }
      else if (fn) { nd.file.serverFile = fn; nd.file.url = '/uploads/' + fn; }
    }
    const t = tomb[nd.key];
    if (t) { // dokumen pernah dihapus admin: tolak salinan lama
      const fn = fileNameOf(nd);
      if ((fn && t.file && fn === t.file) || ((nd.uploadedAt || nd.ts || 0) <= t.at)) return;
      delete tomb[nd.key];
    }
    const ex = docs.find(d => d.key === nd.key);
    if (ex) {
      const fileChanged = fileNameOf(nd) && fileNameOf(nd) !== fileNameOf(ex);
      const metaChanged = (nd.nomor && nd.nomor !== ex.nomor) || (nd.tanggal && nd.tanggal !== ex.tanggal);
      if (nd.nomor) ex.nomor = nd.nomor; if (nd.tanggal) ex.tanggal = nd.tanggal;
      if (nd.file && (nd.file.originalName || nd.file.url)) {
        // jangan timpa alamat file asli dengan '#' dari salinan lokal yang belum tahu alamatnya
        // v8.12.7: file yang sudah ada di server TIDAK PERNAH diganti salinan tanpa file (url '#')
        const keep = fileNameOf(ex) && !fileNameOf(nd);
        if (!keep) ex.file = nd.file;
      }
      if (nd.uploadedAt) ex.uploadedAt = nd.uploadedAt;
      if (isAdmin) {
        if (nd.alasan !== undefined) ex.alasan = nd.alasan;
        if (!((ex.status === 'Terverifikasi' || ex.status === 'Ditolak') && nd.status === 'Menunggu Verifikasi')) ex.status = nd.status || ex.status;
      } else if (fileChanged || metaChanged) { ex.status = 'Menunggu Verifikasi'; } // perusahaan tidak bisa memverifikasi dirinya sendiri
    } else {
      if (!isAdmin) { nd.status = 'Menunggu Verifikasi'; delete nd.alasan; }
      docs.push(nd);
    }
  });
  if (Array.isArray(incoming.docsRemoved)) {
    incoming.docsRemoved.forEach(k => {
      const d = docs.find(x => x.key === k); if (!d) return;
      if (!isAdmin && d.status === 'Terverifikasi') return;
      tomb[k] = { at: Date.now(), file: fileNameOf(d) };
      const fn = fileNameOf(d); if (fn && (!filesMap[fn] || norm(filesMap[fn]) === owner)) removeFile(fn); // tidak pernah menghapus file milik perusahaan lain
    });
    docs = docs.filter(d => !incoming.docsRemoved.includes(d.key) || (!isAdmin && d.status === 'Terverifikasi'));
  }
  out.docs = docs; out.deletedDocs = tomb; out.updatedAt = new Date().toISOString();
  return out;
}
function upsertHandler(req, res) {
  const isAdmin = req.user.peran === 'admin';
  const body = (req.body && typeof req.body === 'object') ? req.body : {};
  const em = isAdmin ? norm(body.email) : req.user.email; // perusahaan hanya bisa menulis datanya sendiri
  if (!em) return res.status(400).json({ error: 'Email wajib' });
  if (!isAdmin && body.email && norm(body.email) !== em) return res.status(403).json({ error: 'Tidak boleh mengubah data perusahaan lain' });
  const d = readDB();
  const idx = d.findIndex(x => norm(x.email) === em);
  let item;
  if (idx >= 0) { item = mergeRecord(d[idx], body, isAdmin); d[idx] = item; }
  else {
    if (!isEmail(em)) return res.status(400).json({ error: 'Email tidak valid' });
    item = mergeRecord({ id: crypto.randomUUID(), email: em, createdAt: new Date().toISOString(), docs: [] }, body, isAdmin);
    d.push(item);
  }
  writeDB(d); res.json({ ok: true, item: safeRec(item) });
}
app.get('/api/perusahaan', auth, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const d = readDB().map(safeRec);
  if (req.user.peran === 'admin') return res.json(d);
  res.json(d.filter(x => norm(x.email) === req.user.email));
});
app.post('/api/perusahaan/upsert', auth, upsertHandler);
app.post('/api/perusahaan', auth, upsertHandler);
app.put('/api/perusahaan/:id', auth, (req, res) => {
  const d = readDB(); const i = d.findIndex(x => String(x.id) === String(req.params.id));
  if (i < 0) return res.status(404).json({ error: 'Data tidak ditemukan' });
  if (req.user.peran !== 'admin' && norm(d[i].email) !== req.user.email) return res.status(403).json({ error: 'Tidak boleh mengubah data perusahaan lain' });
  d[i] = mergeRecord(d[i], req.body || {}, req.user.peran === 'admin'); writeDB(d); res.json({ ok: true, item: safeRec(d[i]) });
});
function removeRecordFiles(rec) { const m = readFiles(); (rec && rec.docs || []).forEach(dc => { const fn = fileNameOf(dc); if (fn && (!m[fn] || norm(m[fn]) === norm(rec.email))) removeFile(fn); }); }
app.delete('/api/perusahaan/:id', adminOnly, (req, res) => {
  const d = readDB(); const rec = d.find(x => String(x.id) === String(req.params.id));
  if (!rec) return res.status(404).json({ error: 'Data tidak ditemukan' });
  removeRecordFiles(rec); writeDB(d.filter(x => x !== rec)); res.json({ ok: true });
});
// Hapus satu dokumen (admin). Dicari dengan id record, kalau tidak ada dengan email.
app.delete('/api/admin/dokumen', adminOnly, (req, res) => {
  const key = String(req.query.key || ''); const id = String(req.query.id || ''); const em = norm(req.query.email);
  if (!key) return res.status(400).json({ error: 'Jenis dokumen wajib' });
  const d = readDB();
  const rec = d.find(x => id && String(x.id) === id) || d.find(x => em && norm(x.email) === em);
  if (!rec) return res.status(404).json({ error: 'Data perusahaan tidak ditemukan' });
  const doc = (rec.docs || []).find(x => x.key === key);
  rec.deletedDocs = rec.deletedDocs || {};
  rec.deletedDocs[key] = { at: Date.now(), file: fileNameOf(doc) };
  if (doc) { const fn = fileNameOf(doc), m = readFiles(); if (fn && (!m[fn] || norm(m[fn]) === norm(rec.email))) removeFile(fn); }
  rec.docs = (rec.docs || []).filter(x => x.key !== key);
  rec.updatedAt = new Date().toISOString();
  let out = d;
  if (!isEmail(rec.email) && rec.docs.length === 0) out = d.filter(x => x !== rec); // record tanpa pemilik jelas & kosong: dibuang
  writeDB(out); res.json({ ok: true, removedRecord: out !== d });
});

/* ---------- File dokumen (hanya pemilik & admin) ---------- */
function removeFile(name) {
  name = path.basename(String(name || '')); if (!name) return;
  const fp = path.join(UPLOAD_DIR, name);
  try { if (fp.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(fp) && fs.statSync(fp).isFile()) fs.unlinkSync(fp); } catch (e) {}
  try { const f = readFiles(); if (f[name]) { delete f[name]; writeFiles(f); } } catch (e) {}
}
function fileOwner(name) {
  const m = readFiles(); if (m[name]) return norm(m[name]);
  const rec = readDB().find(r => (r.docs || []).some(dc => fileNameOf(dc) === name));
  return rec ? norm(rec.email) : '';
}
const ALLOWED = /\.(pdf|jpg|jpeg|png|doc|docx|xls|xlsx)$/i;
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => { try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); cb(null, UPLOAD_DIR); } catch (e) { cb(e); } },
    filename: (req, file, cb) => cb(null, Date.now() + '-' + crypto.randomBytes(8).toString('hex') + path.extname(file.originalname).toLowerCase())
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => { const ok = ALLOWED.test(file.originalname); cb(ok ? null : new Error('Hanya PDF/JPG/PNG/DOC/DOCX/XLS/XLSX'), ok); }
});
app.post('/api/upload', auth, limiter('upload', 60, 10 * 60e3), (req, res) => {
  upload.single('file')(req, res, err => {
    if (err) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file maksimal 10 MB' : (err.message || 'Upload gagal') });
    if (!req.file) return res.status(400).json({ error: 'Tidak ada file' });
    const m = readFiles(); m[req.file.filename] = req.user.email; writeFiles(m);
    const fn = req.file.filename, url = '/uploads/' + fn;
    const info = { originalName: clean(String(req.file.originalname || 'dokumen').slice(0, 200)), size: req.file.size, url, serverFile: fn, mimetype: req.file.mimetype };
    // v8.12.7: file langsung ditempel ke dokumen perusahaan di server (tidak menunggu sinkron dari browser)
    const key = String((req.body && req.body.key) || '');
    let attached = false;
    if (req.user.peran !== 'admin' && Object.prototype.hasOwnProperty.call(DOCNAMES, key)) {
      try {
        const d = readDB(); const em = req.user.email;
        let rec = d.find(x => norm(x.email) === em);
        if (!rec) { rec = { id: crypto.randomUUID(), email: em, nama: clean(req.user.nama || ''), createdAt: new Date().toISOString(), docs: [] }; d.push(rec); }
        rec.docs = Array.isArray(rec.docs) ? rec.docs : [];
        let dc = rec.docs.find(x => x && x.key === key);
        const oldFn = fileNameOf(dc);
        if (!dc) { dc = { key, jenis: DOCNAMES[key], nomor: '', tanggal: '' }; rec.docs.push(dc); }
        dc.jenis = DOCNAMES[key]; dc.file = info; dc.uploadedAt = Date.now(); dc.status = 'Menunggu Verifikasi'; delete dc.alasan;
        if (rec.deletedDocs) delete rec.deletedDocs[key];
        rec.updatedAt = new Date().toISOString();
        writeDB(d); attached = true;
        try { WA.notifyUpload(rec.id); } catch (e) {} // v8.13: kabari admin lewat WhatsApp
        try { TG.notifyUpload(rec.id); } catch (e) {} // v9.6: kabari admin lewat Telegram
        if (oldFn && oldFn !== fn && norm(readFiles()[oldFn] || em) === em) removeFile(oldFn); // file lama milik sendiri dibuang
      } catch (e) { console.error('attach upload gagal', e); }
    }
    res.json({ ok: true, attached, key: attached ? key : '', filename: fn, originalName: info.originalName, size: info.size, mimetype: info.mimetype, url });
  });
});
app.delete('/api/upload/:filename', auth, (req, res) => {
  const name = path.basename(String(req.params.filename || ''));
  if (!name || name.startsWith('.')) return res.status(400).json({ error: 'Nama file tidak valid' });
  if (req.user.peran !== 'admin' && fileOwner(name) !== req.user.email) return res.status(403).json({ error: 'Bukan file Anda' });
  removeFile(name); res.json({ ok: true });
});
app.get('/uploads/:filename', (req, res) => {
  const u = currentUser(req); if (!u) return res.status(401).send('Silakan login terlebih dahulu');
  const name = path.basename(String(req.params.filename || ''));
  if (!name || name.startsWith('.') || !ALLOWED.test(name)) return res.status(404).send('Tidak ditemukan');
  if (u.peran !== 'admin' && fileOwner(name) !== u.email) return res.status(403).send('Tidak diizinkan');
  const fp = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(fp)) return res.status(404).send('Tidak ditemukan');
  res.setHeader('Cache-Control', 'private, no-store');
  if (!/\.(pdf|jpg|jpeg|png)$/i.test(name)) res.setHeader('Content-Disposition', 'attachment');
  res.sendFile(fp);
});
app.use('/uploads', (req, res) => res.status(404).send('Tidak ditemukan'));

/* ---------- Pengguna terdaftar (admin) ---------- */
app.get('/api/users', adminOnly, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const recs = readDB();
  const users = readUsers();
  const out = users.map(u => { const r = recs.find(x => norm(x.email) === norm(u.email)); return Object.assign({}, u, { npp: (r && r.npp) || u.npp || '', namaPerusahaan: (r && r.nama) || '' }); });
  // Data perusahaan lama yang belum punya akun di server tetap ditampilkan agar bisa dihapus
  recs.forEach(r => { if (!users.some(u => norm(u.email) === norm(r.email))) out.push({ id: 'rec:' + r.id, nama: txt(r.nama || r.namaPerusahaan), namaPerusahaan: txt(r.nama || r.namaPerusahaan), email: txt(r.email) || '(tanpa email)', npp: txt(r.npp), peran: 'perusahaan', metode: 'Data lama', tanggal: r.createdAt ? new Date(r.createdAt).toLocaleDateString('id-ID') : '-', status: 'Aktif' }); });
  res.json(out.map(u => deep(u, 0)));
});
app.patch('/api/users/:id', adminOnly, (req, res) => {
  const users = readUsers(); let u = users.find(x => String(x.id) === String(req.params.id));
  if (!u && String(req.params.id).startsWith('rec:')) {
    const r = readDB().find(x => 'rec:' + x.id === String(req.params.id));
    if (r && isEmail(r.email)) { u = { id: crypto.randomUUID(), nama: txt(r.nama), email: norm(r.email), npp: txt(r.npp), peran: 'perusahaan', metode: 'Google', tanggal: new Date().toLocaleDateString('id-ID'), createdAt: new Date().toISOString(), status: 'Aktif' }; users.push(u); }
  }
  if (!u) return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
  const st = req.body && req.body.status; if (st !== 'Aktif' && st !== 'Nonaktif') return res.status(400).json({ error: 'Status tidak valid' });
  u.status = st; writeUsers(users); res.json({ ok: true, item: u });
});
app.delete('/api/users/:id', adminOnly, (req, res) => {
  if (String(req.params.id).startsWith('rec:')) {
    const d = readDB(); const r = d.find(x => 'rec:' + x.id === String(req.params.id));
    if (!r) return res.status(404).json({ error: 'Data tidak ditemukan' });
    removeRecordFiles(r); writeDB(d.filter(x => x !== r)); return res.json({ ok: true });
  }
  const users = readUsers(); const u = users.find(x => String(x.id) === String(req.params.id));
  if (!u) return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
  const em = norm(u.email);
  const d = readDB(); d.filter(x => norm(x.email) === em).forEach(removeRecordFiles);
  writeDB(d.filter(x => norm(x.email) !== em));
  const m = readFiles(); Object.keys(m).forEach(k => { if (norm(m[k]) === em) removeFile(k); });
  writeUsers(users.filter(x => x !== u));
  res.json({ ok: true });
});

/* ---------- Rekap Laporan (Excel .xlsx, admin) ---------- */
const DOCKEYS = ['pp', 'pkb', 'lks', 'upah', 'bpjs', 'wlkp'];
/* v8.12.2: LAYAK = 5 syarat terverifikasi: PP atau PKB (cukup salah satu), LKS, Skala Upah, BPJS, WLKP */
function syaratOf(p) {
  const d = p.docs || [], v = k => d.some(x => x.key === k && x.status === 'Terverifikasi');
  return (v('pp') || v('pkb') ? 1 : 0) + ['lks', 'upah', 'bpjs', 'wlkp'].filter(v).length;
}
function statusOf(p) {
  if (syaratOf(p) === 5) return 'LAYAK';
  const d = p.docs || [];
  if (d.some(x => x.status === 'Ditolak' || x.status === 'Perlu Perbaikan')) return 'DITOLAK - PERLU REVISI';
  return 'BELUM LENGKAP';
}
/* Pembuat file .xlsx kecil tanpa library tambahan (zip + XML standar Office Open XML) */
const CRC_T = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
function crc32(buf) { let c = -1; for (let i = 0; i < buf.length; i++) c = CRC_T[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function zip(files) {
  const parts = [], central = []; let off = 0;
  files.forEach(f => {
    const name = Buffer.from(f.name, 'utf8'), raw = Buffer.from(f.data, 'utf8'), comp = zlib.deflateRawSync(raw), crc = crc32(raw);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8); h.writeUInt32LE(0, 10);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(comp.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(name.length, 26); h.writeUInt16LE(0, 28);
    parts.push(h, name, comp);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10); c.writeUInt32LE(0, 12);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(comp.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(off, 42);
    central.push(c, name); off += 30 + name.length + comp.length;
  });
  const cd = Buffer.concat(central), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat(parts.concat([cd, e]));
}
const xesc = v => String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const colName = n => { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
function buildXlsx(o) { // o: {cols:[w], rows:[{h, cells:[{v,s}]}], merges:['A1:B1'], freeze, filter}
  const sheetRows = o.rows.map((r, ri) => '<row r="' + (ri + 1) + '"' + (r.h ? ' ht="' + r.h + '" customHeight="1"' : '') + '>' + (r.cells || []).map((c, ci) => {
    if (!c) return ''; const ref = colName(ci) + (ri + 1), st = c.s ? ' s="' + c.s + '"' : '';
    if (c.v === '' || c.v === undefined || c.v === null) return '<c r="' + ref + '"' + st + '/>';
    if (typeof c.v === 'number' && isFinite(c.v)) return '<c r="' + ref + '"' + st + '><v>' + c.v + '</v></c>';
    return '<c r="' + ref + '"' + st + ' t="inlineStr"><is><t xml:space="preserve">' + xesc(c.v) + '</t></is></c>';
  }).join('') + '</row>').join('');
  const sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>'
    + '<sheetViews><sheetView workbookViewId="0"' + (o.freeze ? '><pane ySplit="' + o.freeze + '" topLeftCell="A' + (o.freeze + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView>' : '/>') + '</sheetViews>'
    + '<sheetFormatPr defaultRowHeight="15"/><cols>' + o.cols.map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join('') + '</cols>'
    + '<sheetData>' + sheetRows + '</sheetData>' + (o.filter ? '<autoFilter ref="' + o.filter + '"/>' : '')
    + (o.merges.length ? '<mergeCells count="' + o.merges.length + '">' + o.merges.map(m => '<mergeCell ref="' + m + '"/>').join('') + '</mergeCells>' : '')
    + '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
  const B = '<left style="thin"><color rgb="FFCDB6EE"/></left><right style="thin"><color rgb="FFCDB6EE"/></right><top style="thin"><color rgb="FFCDB6EE"/></top><bottom style="thin"><color rgb="FFCDB6EE"/></bottom><diagonal/>';
  const styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts>'
    + '<fonts count="8"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="13"/><color rgb="FF1C1030"/><name val="Arial"/></font><font><b/><sz val="11"/><color rgb="FF1C1030"/><name val="Arial"/></font><font><sz val="9"/><color rgb="FF555555"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FF176B3A"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFA12A2A"/><name val="Arial"/></font></fonts>'
    + '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF5B2A86"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7DBF7"/><bgColor indexed="64"/></patternFill></fill></fills>'
    + '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border>' + B + '</border></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="12">'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>'
    + '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="top"/></xf>'
    + '<xf numFmtId="164" fontId="5" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>'
    + '<xf numFmtId="0" fontId="6" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="7" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>'
    + '<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
    + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  return zip([
    { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
    { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Rekap" sheetId="1" r:id="rId1"/></sheets>' + (o.filter ? '<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">Rekap!$' + o.filter.replace(':', ':$').replace(/([A-Z]+)(\d+)/g, '$1$$$2') + '</definedName></definedNames>' : '') + '</workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
    { name: 'xl/styles.xml', data: styles },
    { name: 'xl/worksheets/sheet1.xml', data: sheet }
  ]);
}
function buildRekap(q) { // v8.13: dipakai web (/api/rekap.xlsx) dan bot WhatsApp
    q = q || {};
    const f = (v, x) => !q[v] || txt(x).toLowerCase() === String(q[v]).toLowerCase();
    let list = readDB().filter(p => f('prov', p.provinsi) && f('kab', p.kabupaten) && f('kec', p.kecamatan) && f('desa', p.desa));
    if (q.cari) { const c = String(q.cari).toLowerCase(); list = list.filter(p => (txt(p.nama) + ' ' + txt(p.jalan)).toLowerCase().includes(c)); }
    if (q.status) list = list.filter(p => statusOf(p).startsWith(String(q.status)));
    const head = ['No.', 'Nama Perusahaan', 'Alamat', 'Kecamatan', 'TKI L', 'TKI P', 'TKA L', 'TKA P', 'Bidang Usaha', 'PP SK Pengesahan', 'PP Tgl SK', 'PKB SK Pendaftaran', 'PKB Tgl SK', 'LKS Nomor', 'LKS Tanggal', 'SK Penetapan Upah', 'Tgl SK Penerapan', 'Upah Min (Rp)', 'Upah Maks (Rp)', 'NPP', 'JKK', 'JKM', 'JHT', 'JP', 'JKP', 'Total BPJS', 'WLKP Nomor', 'WLKP Tanggal', 'Syarat Terpenuhi', 'Status'];
    const W = [5, 30, 40, 16, 8, 8, 8, 8, 22, 22, 12, 22, 12, 18, 12, 22, 12, 15, 15, 14, 7, 7, 7, 7, 7, 11, 20, 12, 13, 24];
    const last = colName(head.length - 1);
    const filt = ['prov', 'kab', 'kec', 'desa', 'status', 'cari'].filter(k => q[k]).map(k => ({ prov: 'Provinsi', kab: 'Kabupaten', kec: 'Kecamatan', desa: 'Desa', status: 'Status', cari: 'Cari' }[k] + ': ' + String(q[k]).slice(0, 60))).join(' • ');
    const rows = [
      { h: 34, cells: [{ v: 'RINCIAN JUMLAH PERUSAHAAN YANG MENERAPKAN TATA KELOLA KERJA YANG LAYAK DAN JUMLAH KESELURUHAN PERUSAHAAN YANG TERDAFTAR', s: 1 }] },
      { h: 20, cells: [{ v: 'DINAS TENAGA KERJA KABUPATEN TANJUNG JABUNG BARAT', s: 2 }] },
      { cells: [{ v: 'Dicetak: ' + new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB' + (filt ? '   |   Filter: ' + filt : ''), s: 3 }] },
      { cells: [] },
      { h: 36, cells: head.map(v => ({ v, s: 4 })) }
    ];
    const tot = { tkiL: 0, tkiP: 0, tkaL: 0, tkaP: 0, layak: 0 };
    list.forEach((p, i) => {
      const doc = k => (p.docs || []).find(x => x.key === k) || {};
      const b = p.bpjsPrograms || {};
      const ok = syaratOf(p);
      const alamat = [p.jalan, p.desa, p.kecamatan ? 'Kec. ' + p.kecamatan : '', p.kabupaten ? 'Kab. ' + p.kabupaten : '', p.provinsi].map(txt).filter(Boolean).join(', ');
      const st = statusOf(p); if (st === 'LAYAK') tot.layak++;
      ['tkiL', 'tkiP', 'tkaL', 'tkaP'].forEach(k => { tot[k] += num(p[k]); });
      const T = v => ({ v: txt(v), s: 5 }), C = v => ({ v, s: 6 }), N = v => ({ v: (v === '' || v === undefined || v === null) ? '' : num(v), s: 7 });
      rows.push({ cells: [C(i + 1), T(p.nama || p.namaPerusahaan), T(alamat), T(p.kecamatan), C(num(p.tkiL)), C(num(p.tkiP)), C(num(p.tkaL)), C(num(p.tkaP)), T(p.bidang),
        T(doc('pp').nomor), C(txt(doc('pp').tanggal)), T(doc('pkb').nomor), C(txt(doc('pkb').tanggal)), T(doc('lks').nomor), C(txt(doc('lks').tanggal)), T(doc('upah').nomor), C(txt(doc('upah').tanggal)),
        N(p.upahMin || ''), N(p.upahMax || ''), T(p.npp), C(b.JKK ?? ''), C(b.JKM ?? ''), C(b.JHT ?? ''), C(b.JP ?? ''), C(b.JKP ?? ''), C((b.JKK || b.JKM) ? Math.max(num(b.JKK), num(b.JKM)) : ''), T(doc('wlkp').nomor), C(txt(doc('wlkp').tanggal)), C(ok + '/5'),
        { v: st, s: st === 'LAYAK' ? 9 : (st.startsWith('DITOLAK') ? 10 : 6) }] });
    });
    rows.push({ h: 20, cells: [{ v: '', s: 8 }, { v: 'JUMLAH', s: 8 }, { v: list.length + ' perusahaan', s: 8 }, { v: '', s: 8 }, { v: tot.tkiL, s: 8 }, { v: tot.tkiP, s: 8 }, { v: tot.tkaL, s: 8 }, { v: tot.tkaP, s: 8 }] });
    rows.push({ cells: [] });
    rows.push({ cells: [null, { v: 'Total perusahaan terdaftar', s: 11 }, { v: list.length, s: 11 }] });
    rows.push({ cells: [null, { v: 'Perusahaan LAYAK (5 syarat terverifikasi: PP/PKB, LKS, Skala Upah, BPJS, WLKP)', s: 11 }, { v: tot.layak, s: 11 }] });
    rows.push({ cells: [null, { v: 'Total TKI (L + P)', s: 11 }, { v: tot.tkiL + tot.tkiP, s: 11 }] });
    rows.push({ cells: [null, { v: 'Total TKA (L + P)', s: 11 }, { v: tot.tkaL + tot.tkaP, s: 11 }] });
    const buf = buildXlsx({ cols: W, rows, merges: ['A1:' + last + '1', 'A2:' + last + '2', 'A3:' + last + '3'], freeze: 5, filter: 'A5:' + last + (5 + list.length) });
    const fn = 'Rekap-Laporan-Disnaker-Tanjab-Barat-' + new Date().toISOString().slice(0, 10) + '.xlsx';
    return { buf, fn };
}
app.get('/api/rekap.xlsx', adminOnly, (req, res) => {
  try {
    const { buf, fn } = buildRekap(req.query);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="' + fn + '"');
    res.setHeader('Cache-Control', 'no-store');
    res.send(buf);
  } catch (e) { res.status(500).json({ error: 'Gagal membuat file Excel' }); }
});

/* ---------- Data publik untuk Beranda: hanya angka per kecamatan, tanpa nama/email ---------- */
app.get('/api/publik/kecamatan', limiter('publik', 120, 60e3), (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60');
  res.json(readDB().map(r => ({ kecamatan: txt(r.kecamatan), docs: (r.docs || []).map(d => ({ status: d && d.status === 'Terverifikasi' ? 'Terverifikasi' : 'Lainnya' })) })));
});

/* ---------- Lainnya ---------- */
app.get('/api/config', (req, res) => { res.setHeader('Cache-Control', 'no-store'); res.json({ googleClientId: GOOGLE_CLIENT_ID, kontak: { telp: clean(process.env.KONTAK_TELP || ''), wa: clean(process.env.KONTAK_WA || ''), email: clean(process.env.KONTAK_EMAIL || ''), alamat: clean(process.env.KONTAK_ALAMAT || '') } }); });
app.get('/api/health', (req, res) => res.json({ ok: true, app: 'DATA PENERAPAN TATA KELOLA', versi: '8.13.0' }));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

/* ---------- Halaman lama (versi sebelum login server) tidak boleh dibuka lagi ---------- */
app.get(/^\/(index_\d+|index-v\d+)\.html$/i, (req, res) => res.status(404).send('Tidak ditemukan'));

/* ---------- Halaman (index.html tidak di-cache: versi baru langsung tampil) ---------- */
app.use(express.static(path.join(__dirname, 'public'), {
  index: false,
  setHeaders: (res, fp) => { if (/\.html$/i.test(fp)) res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate'); else res.setHeader('Cache-Control', 'public, max-age=604800'); }
}));
app.get('*', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Data terlalu besar' });
  if (err instanceof SyntaxError) return res.status(400).json({ error: 'Format data tidak valid' });
  res.status(500).json({ error: 'Terjadi kesalahan di server' });
});
app.listen(PORT, () => console.log('Data Penerapan v9.1 jalan di port ' + PORT));
