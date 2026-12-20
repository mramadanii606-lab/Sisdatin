const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// v7.9: data perusahaan ikut Volume /app/uploads/data supaya tidak hilang saat Railway redeploy/restart.
const DATA_DIR = fs.existsSync(path.join(__dirname, 'uploads')) ? path.join(__dirname, 'uploads', 'data') : path.join(__dirname, 'data');
const DB = path.join(DATA_DIR, 'perusahaan.json');
const USERS_DB = path.join(DATA_DIR, 'users.json');
function readDB() { try { return JSON.parse(fs.readFileSync(DB, 'utf8')); } catch (e) { return []; } }
function writeDB(d) { fs.mkdirSync(path.dirname(DB), { recursive: true }); fs.writeFileSync(DB, JSON.stringify(d, null, 2)); }
function readUsers() { try { return JSON.parse(fs.readFileSync(USERS_DB, 'utf8')); } catch (e) { return []; } }
function writeUsers(d) { fs.mkdirSync(path.dirname(USERS_DB), { recursive: true }); fs.writeFileSync(USERS_DB, JSON.stringify(d, null, 2)); }
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_'))
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /\.(pdf|jpg|jpeg|png|doc|docx|xls|xlsx)$/i.test(file.originalname);
    cb(ok ? null : new Error('Hanya PDF/JPG/PNG/DOC/DOCX/XLS/XLSX'), ok);
  }
});
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Tidak ada file' });
  res.json({ ok: true, filename: req.file.filename, originalName: req.file.originalname, size: req.file.size, mimetype: req.file.mimetype, url: '/uploads/' + req.file.filename });
});

// v8.3 UPSERT per email: 1 perusahaan = 1 record. Dipanggil tombol Simpan & Kirim.
// Merge: field kosong TIDAK menimpa field lama; dokumen digabung per key;
// status Terverifikasi/Ditolak admin TIDAK ditimpa status Menunggu dari perusahaan.
function mergePerusahaan83(oldR, incoming){
  var out = Object.assign({}, oldR||{}, {email: (oldR&&oldR.email)||incoming.email});
  Object.keys(incoming||{}).forEach(function(k){
    if(k==='docs' || k==='id' || k==='email' || k==='docsRemoved') return;
    var v = incoming[k];
    if(v!=='' && v!==null && v!==undefined) out[k]=v;
  });
  var docs = (oldR&&oldR.docs)||[];
  (incoming.docs||[]).forEach(function(nd){
    if(!nd || !nd.key) return;
    var ex = docs.find(function(d){ return d.key===nd.key; });
    if(ex){
      if(nd.nomor) ex.nomor=nd.nomor; if(nd.tanggal) ex.tanggal=nd.tanggal;
      if(nd.file && nd.file.originalName) ex.file=nd.file;
      if(nd.uploadedAt) ex.uploadedAt=nd.uploadedAt;
      if(nd.alasan) ex.alasan=nd.alasan;
      // Jangan turunkan status admin: Terverifikasi/Ditolak lebih berwibawa dari Menunggu
      if(!((ex.status==='Terverifikasi'||ex.status==='Ditolak') && nd.status==='Menunggu Verifikasi')) ex.status=nd.status||ex.status;
    } else docs.push(nd);
  });
  // v8.5: docsRemoved — hapus dokumen yang dihapus admin (kalau tidak ada ini, load berikutnya menggabungnya kembali)
  if(Array.isArray(incoming.docsRemoved)) docs = docs.filter(function(d){ return incoming.docsRemoved.indexOf(d.key)<0; });
  out.docs = docs; out.updatedAt = new Date().toISOString();
  return out;
}
app.post('/api/perusahaan/upsert', (req, res) => {
  const d = readDB(); const em = String((req.body&&req.body.email)||'').trim().toLowerCase();
  if(!em) return res.status(400).json({ error: 'Email wajib' });
  const idx = d.findIndex(function(x){ return String(x.email||'').trim().toLowerCase()===em; });
  let item;
  if(idx>=0){ item = mergePerusahaan83(d[idx], req.body); d[idx]=item; }
  else { item = Object.assign({ id: Date.now().toString(), createdAt: new Date().toISOString() }, req.body, { email: em }); d.push(item); }
  writeDB(d); res.json({ ok: true, item });
});

// v8.5: hapus file fisik dari Volume (dipakai tombol Hapus admin). Nama file disanitasi agar tidak bisa keluar dari folder uploads.
app.delete('/api/upload/:filename', (req, res) => {
  try{
    var name = String(req.params.filename||'').split('/').pop().split('\\').pop();
    if(!name || name.indexOf('..')>=0) return res.status(400).json({ error: 'Nama file tidak valid' });
    var fp = path.join(__dirname, 'uploads', name);
    if(fs.existsSync(fp)) fs.unlinkSync(fp);
    res.json({ ok: true });
  }catch(e){ res.status(500).json({ error: 'Gagal menghapus file' }); }
});
app.get('/api/perusahaan', (req, res) => res.json(readDB()));
app.post('/api/perusahaan', (req, res) => {
  const d = readDB(); const em = String((req.body&&req.body.email)||'').trim().toLowerCase();
  if(em){
    const idx = d.findIndex(function(x){ return String(x.email||'').trim().toLowerCase()===em; });
    let item;
    if(idx>=0){ item = mergePerusahaan83(d[idx], req.body); d[idx]=item; } else { item = Object.assign({ id: Date.now().toString(), createdAt: new Date().toISOString() }, req.body, { email: em }); d.push(item); }
    writeDB(d); return res.json({ ok: true, item });
  }
  const item = { id: Date.now().toString(), createdAt: new Date().toISOString(), ...req.body }; d.push(item); writeDB(d); res.json({ ok: true, item });
});
app.put('/api/perusahaan/:id', (req, res) => { let d = readDB(); d = d.map(x => x.id === req.params.id ? { ...x, ...req.body, updatedAt: new Date().toISOString() } : x); writeDB(d); res.json({ ok: true }); });
app.delete('/api/perusahaan/:id', (req, res) => { writeDB(readDB().filter(x => x.id !== req.params.id)); res.json({ ok: true }); });
app.get('/api/users', (req, res) => res.json(readUsers()));
app.post('/api/users', (req, res) => { const d = readUsers(); const u = { id: Date.now().toString(), createdAt: new Date().toISOString(), ...req.body }; d.push(u); writeUsers(d); res.json({ ok: true, item: u }); });
app.get('/api/config', (req, res) => res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || '' }));
app.get('/api/health', (req, res) => res.json({ ok: true, app: 'DATA PENERAPAN TATA KELOLA' }));
// v7.9 SPA fallback: refresh di /form, /dashboard, /login, /verifikasi tetap membuka aplikasi, bukan 404.
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) return res.status(404).json({ error: 'Not found' });
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
app.listen(PORT, () => console.log('SISDATIN jalan di port ' + PORT));
