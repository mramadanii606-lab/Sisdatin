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
app.get('/api/perusahaan', (req, res) => res.json(readDB()));
app.post('/api/perusahaan', (req, res) => { const d = readDB(); const item = { id: Date.now().toString(), createdAt: new Date().toISOString(), ...req.body }; d.push(item); writeDB(d); res.json({ ok: true, item }); });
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
