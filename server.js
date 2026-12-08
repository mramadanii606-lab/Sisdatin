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
const DB = path.join(__dirname, 'data', 'perusahaan.json');
function readDB() { try { return JSON.parse(fs.readFileSync(DB, 'utf8')); } catch (e) { return []; } }
function writeDB(d) { fs.mkdirSync(path.dirname(DB), { recursive: true }); fs.writeFileSync(DB, JSON.stringify(d, null, 2)); }
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, 'uploads')),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_'))
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /\.(pdf|jpg|jpeg|png|doc|docx)$/i.test(file.originalname);
    cb(ok ? null : new Error('Hanya PDF/JPG/PNG/DOC/DOCX'), ok);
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
app.get('/api/users', (req, res) => { try { res.json(JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'data','users.json'),'utf8')) } catch(e){ res.json([]) } });
app.post('/api/users', (req,res)=>{ const f=require('path').join(__dirname,'data','users.json'); let d=[]; try{ d=JSON.parse(require('fs').readFileSync(f,'utf8')) }catch(e){} const u={id:Date.now().toString(),createdAt:new Date().toISOString(),...req.body}; d.push(u); require('fs').mkdirSync(require('path').dirname(f),{recursive:true}); require('fs').writeFileSync(f, JSON.stringify(d,null,2)); res.json({ok:true,item:u}) });
app.get('/api/health', (req, res) => res.json({ ok: true, app: 'SISDATIN', upload: 'aktif 100% - Railway' }));
app.listen(PORT, () => console.log('SISDATIN jalan di port ' + PORT));
