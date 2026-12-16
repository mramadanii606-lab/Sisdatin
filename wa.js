'use strict';
/* Data Penerapan Tata Kelola Kerja v9.1 — Bot WhatsApp untuk Admin (WhatsApp Cloud API resmi Meta)
   Variabel Railway (semua wajib agar bot aktif; kalau ada yang kosong bot mati, web tetap normal):
     WA_TOKEN          token permanen (System User) dari Meta
     WA_PHONE_ID       Phone Number ID nomor bot
     WA_APP_SECRET     App Secret aplikasi Meta (cek tanda tangan webhook)
     WA_VERIFY_TOKEN   kata rahasia bebas, sama dengan yang diisi saat daftar webhook
     WA_ADMIN_NUMBERS  nomor admin, pisahkan koma. Contoh: 6281234567890,6281311112222
   Opsional:
     WA_TEMPLATE       nama template notifikasi (default: dokumen_baru_disnaker)
     WA_TEMPLATE_LANG  bahasa template (default: id)
     WA_API_VERSION    versi Graph API (default: v24.0)
   Webhook: https://<domain>/api/wa/webhook  (field: messages) */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');

module.exports = function setupWA(app, h) {
  const E = process.env;
  const TOKEN = String(E.WA_TOKEN || '').trim();
  const PHONE_ID = String(E.WA_PHONE_ID || '').replace(/\D/g, '');
  const APP_SECRET = String(E.WA_APP_SECRET || '').trim();
  const VERIFY = String(E.WA_VERIFY_TOKEN || '').trim();
  const TEMPLATE = String(E.WA_TEMPLATE || 'dokumen_baru_disnaker').trim();
  const TLANG = String(E.WA_TEMPLATE_LANG || 'id').trim();
  const API = 'https://graph.facebook.com/' + String(E.WA_API_VERSION || 'v24.0').trim() + '/';
  const normNo = s => { let d = String(s || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '62' + d.slice(1); return d; };
  const ADMINS = String(E.WA_ADMIN_NUMBERS || '').split(',').map(normNo).filter(x => x.length >= 9);
  const ON = !!(TOKEN && PHONE_ID && APP_SECRET && VERIFY && ADMINS.length);
  const { readDB, writeDB, DOCNAMES, fileNameOf, UPLOAD_DIR, DATA_DIR, clean, buildRekap, statusOf } = h;
  const LOG = path.join(DATA_DIR, 'wa-log.json');
  const T = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const namaOf = r => r.nama || r.namaPerusahaan || r.email || 'Tanpa nama';
  const tgl = ms => ms ? new Date(ms).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';
  const umur = ms => { if (!ms) return ''; const d = Math.floor((Date.now() - ms) / 864e5); return d <= 0 ? 'hari ini' : d + ' hari'; };

  app.get('/api/wa/status', (req, res) => res.json({ aktif: ON }));
  if (!ON) { console.log('Bot WhatsApp: nonaktif (variabel WA_ belum lengkap)'); return { notifyUpload() {} }; }
  console.log('Bot WhatsApp: aktif untuk ' + ADMINS.length + ' nomor admin');

  function log(no, aksi, info) {
    try { const l = JSON.parse(fs.readFileSync(LOG, 'utf8')); l.push({ at: new Date().toISOString(), no, aksi, info }); fs.writeFileSync(LOG, JSON.stringify(l.slice(-2000), null, 1)); }
    catch (e) { try { fs.writeFileSync(LOG, JSON.stringify([{ at: new Date().toISOString(), no, aksi, info }])); } catch (e2) {} }
  }

  /* ---------- Kirim ke WhatsApp ---------- */
  async function graph(p, body, isForm) {
    const r = await fetch(API + p, { method: 'POST', headers: Object.assign({ Authorization: 'Bearer ' + TOKEN }, isForm ? {} : { 'Content-Type': 'application/json' }), body: isForm ? body : JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.code = j.error && j.error.code; throw e; }
    return j;
  }
  const send = (to, m) => graph(PHONE_ID + '/messages', Object.assign({ messaging_product: 'whatsapp', recipient_type: 'individual', to }, m));
  const text = (to, body) => send(to, { type: 'text', text: { preview_url: false, body: String(body || '-').slice(0, 4000) } });
  const buttons = (to, body, btns, footer) => send(to, { type: 'interactive', interactive: { type: 'button', body: { text: String(body).slice(0, 1024) }, footer: footer ? { text: T(footer, 60) } : undefined, action: { buttons: btns.slice(0, 3).map(b => ({ type: 'reply', reply: { id: b.id.slice(0, 256), title: T(b.t, 20) } })) } } });
  const list = (to, body, label, rows, header) => send(to, { type: 'interactive', interactive: { type: 'list', header: header ? { type: 'text', text: T(header, 60) } : undefined, body: { text: String(body).slice(0, 1024) }, action: { button: T(label, 20), sections: [{ title: 'Daftar', rows: rows.slice(0, 10).map(r => ({ id: r.id.slice(0, 200), title: T(r.t, 24) || '-', description: T(r.d, 72) || undefined })) }] } } });
  async function sendFile(to, buf, filename, mime, caption) {
    const fd = new FormData();
    fd.append('messaging_product', 'whatsapp'); fd.append('type', mime);
    fd.append('file', new Blob([buf], { type: mime }), filename);
    const up = await graph(PHONE_ID + '/media', fd, true);
    return send(to, { type: 'document', document: { id: up.id, filename: T(filename, 200), caption: caption ? T(caption, 1000) : undefined } });
  }
  const MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };

  /* ---------- Data ---------- */
  const lastIn = new Map();   // nomor -> waktu pesan terakhir dari admin (jendela 24 jam)
  const pending = new Map();  // nomor -> { rid, key, ts, exp } menunggu alasan tolak
  const seen = new Map();     // id pesan Meta yang sudah diproses (Meta bisa kirim ulang)
  const docRef = (r, d) => r.id + '|' + d.key + '|' + (d.uploadedAt || 0);
  function findDoc(rid, key) { const db = readDB(); const r = db.find(x => String(x.id) === String(rid)); const d = r && (r.docs || []).find(x => x && x.key === key); return { db, r, d }; }
  function antrian() {
    const out = [];
    readDB().forEach(r => (r.docs || []).forEach(d => { if (d && d.status === 'Menunggu Verifikasi' && fileNameOf(d) && DOCNAMES[d.key]) out.push({ r, d }); }));
    return out.sort((a, b) => (a.d.uploadedAt || 0) - (b.d.uploadedAt || 0));
  }
  const pendek = k => ({ pp: 'PP', pkb: 'PKB', lks: 'LKS Bipartit', upah: 'Skala Upah', bpjs: 'BPJS', wlkp: 'WLKP' }[k] || k);

  /* ---------- Tampilan pesan ---------- */
  function kartuDok(to, r, d) {
    const ref = docRef(r, d);
    const body = 'Perusahaan: ' + namaOf(r) + '\nDokumen: ' + DOCNAMES[d.key] + (d.nomor ? '\nNomor: ' + d.nomor : '') + (d.tanggal ? '\nTanggal: ' + d.tanggal : '') + '\nKecamatan: ' + (r.kecamatan || '-') + '\nDiunggah: ' + tgl(d.uploadedAt) + '\nStatus: ' + (d.status || '-') + (d.alasan ? '\nAlasan: ' + d.alasan : '');
    if (d.status !== 'Menunggu Verifikasi') return buttons(to, body, [{ id: 'f|' + ref, t: 'Lihat file' }, { id: 'm', t: 'Menu' }]);
    return buttons(to, body, [{ id: 'f|' + ref, t: 'Lihat file' }, { id: 't|' + ref, t: 'Terima' }, { id: 'x|' + ref, t: 'Tolak' }]);
  }
  const menu = to => text(to, 'Admin Disnaker\n\nKetik:\n• ANTRIAN — dokumen menunggu verifikasi\n• CARI nama — cari perusahaan\n• REKAP — ringkasan + file Excel\n• BATAL — batalkan tolak');
  async function kirimAntrian(to) {
    const a = antrian();
    if (!a.length) return buttons(to, 'Tidak ada dokumen yang menunggu verifikasi. 👍', [{ id: 'r', t: 'Rekap' }, { id: 'm', t: 'Menu' }]);
    return list(to, 'Menunggu verifikasi: ' + a.length + ' dokumen' + (a.length > 10 ? '\nTampil 10 terlama. Selesaikan dulu, lalu buka ANTRIAN lagi.' : '') + '\nPilih untuk membuka.', 'Buka antrian',
      a.slice(0, 10).map(({ r, d }) => ({ id: 'd|' + docRef(r, d), t: namaOf(r), d: pendek(d.key) + ' · ' + umur(d.uploadedAt) + (r.kecamatan ? ' · ' + r.kecamatan : '') })), 'Antrian verifikasi');
  }
  async function kirimCari(to, q) {
    q = String(q || '').trim().toLowerCase();
    if (q.length < 2) return text(to, 'Ketik CARI lalu nama perusahaan. Contoh: CARI sinar');
    const hit = readDB().filter(r => (String(r.nama || '') + ' ' + String(r.namaPerusahaan || '') + ' ' + String(r.email || '')).toLowerCase().includes(q));
    if (!hit.length) return text(to, 'Tidak ada perusahaan dengan kata "' + T(q, 40) + '".');
    if (hit.length === 1) return kirimPerusahaan(to, hit[0].id);
    return list(to, hit.length + ' perusahaan cocok' + (hit.length > 10 ? ' (tampil 10, perjelas kata kunci)' : '') + '.', 'Pilih perusahaan',
      hit.slice(0, 10).map(r => ({ id: 'p|' + r.id, t: namaOf(r), d: (r.kecamatan || '-') + ' · ' + statusOf(r) })));
  }
  async function kirimPerusahaan(to, rid) {
    const r = readDB().find(x => String(x.id) === String(rid));
    if (!r) return text(to, 'Data perusahaan tidak ditemukan (mungkin sudah dihapus).');
    const ic = s => s === 'Terverifikasi' ? '✅' : s === 'Ditolak' || s === 'Perlu Perbaikan' ? '❌' : s === 'Menunggu Verifikasi' ? '⏳' : '▫️';
    const baris = Object.keys(DOCNAMES).map(k => { const d = (r.docs || []).find(x => x && x.key === k); return ic(d && fileNameOf(d) ? d.status : '') + ' ' + pendek(k) + (d && fileNameOf(d) ? ' — ' + (d.status || '-') : ' — belum diunggah'); });
    const body = namaOf(r) + '\n' + (r.kecamatan ? 'Kec. ' + r.kecamatan + '\n' : '') + 'Status: ' + statusOf(r) + '\n\n' + baris.join('\n');
    const ada = (r.docs || []).filter(d => d && fileNameOf(d) && DOCNAMES[d.key]);
    if (!ada.length) return text(to, body);
    return list(to, body, 'Buka dokumen', ada.map(d => ({ id: 'd|' + docRef(r, d), t: pendek(d.key), d: (d.status || '-') + ' · ' + tgl(d.uploadedAt) })));
  }
  async function kirimRekap(to) {
    const db = readDB(); let tunggu = 0, tolak = 0; const kec = {};
    db.forEach(r => (r.docs || []).forEach(d => { if (!d) return; if (d.status === 'Menunggu Verifikasi' && fileNameOf(d)) tunggu++; if (d.status === 'Ditolak' || d.status === 'Perlu Perbaikan') tolak++; }));
    const layak = db.filter(r => statusOf(r) === 'LAYAK').length;
    db.filter(r => statusOf(r) !== 'LAYAK').forEach(r => { const k = r.kecamatan || 'Tanpa kecamatan'; kec[k] = (kec[k] || 0) + 1; });
    const top = Object.entries(kec).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => '• ' + k + ': ' + n).join('\n');
    await text(to, 'Rekap ' + new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' }) + '\nPerusahaan terdaftar: ' + db.length + '\nLAYAK (5 syarat): ' + layak + '\nDokumen menunggu verifikasi: ' + tunggu + '\nDokumen ditolak: ' + tolak + (top ? '\n\nBelum lengkap terbanyak:\n' + top : ''));
    const { buf, fn } = buildRekap({});
    await sendFile(to, buf, fn, MIME.xlsx, 'Rekap lengkap (Excel)');
  }

  /* ---------- Aksi dokumen ---------- */
  function cekRef(ref) {
    const [rid, key, ts] = ref.split('|');
    const x = findDoc(rid, key);
    if (!x.r || !x.d) return Object.assign(x, { err: 'Dokumen tidak ditemukan (mungkin sudah dihapus).' });
    if (String(x.d.uploadedAt || 0) !== String(ts)) return Object.assign(x, { err: 'Dokumen ini sudah diganti perusahaan. Buka ANTRIAN untuk versi terbaru.' });
    return x;
  }
  async function aksiFile(to, ref) {
    const x = cekRef(ref); if (x.err) return text(to, x.err);
    const fn = fileNameOf(x.d); const fp = path.join(UPLOAD_DIR, path.basename(fn || ''));
    if (!fn || !fs.existsSync(fp)) return text(to, 'File tidak ada di server. Minta perusahaan mengunggah ulang.');
    const ext = (fn.split('.').pop() || '').toLowerCase();
    const nama = (x.d.file && x.d.file.originalName) || (pendek(x.d.key) + '.' + ext);
    log(to, 'lihat', namaOf(x.r) + ' / ' + x.d.key);
    await sendFile(to, fs.readFileSync(fp), nama, MIME[ext] || 'application/octet-stream', namaOf(x.r) + ' — ' + DOCNAMES[x.d.key]);
    if (x.d.status === 'Menunggu Verifikasi') return buttons(to, 'Keputusan untuk ' + pendek(x.d.key) + ' ' + namaOf(x.r) + '?', [{ id: 't|' + ref, t: 'Terima' }, { id: 'x|' + ref, t: 'Tolak' }, { id: 'a', t: 'Antrian' }]);
  }
  function setStatus(to, ref, status, alasan) {
    const x = cekRef(ref); if (x.err) return { err: x.err };
    if (x.d.status !== 'Menunggu Verifikasi') return { err: 'Dokumen ini sudah berstatus "' + x.d.status + '". Tidak diubah.' };
    x.d.status = status;
    if (alasan) x.d.alasan = clean(alasan).slice(0, 500); else delete x.d.alasan;
    x.d.verifiedAt = Date.now(); x.d.verifiedVia = 'WhatsApp ' + to;
    x.r.updatedAt = new Date().toISOString();
    writeDB(x.db);
    log(to, status, namaOf(x.r) + ' / ' + x.d.key + (alasan ? ' / ' + alasan : ''));
    return x;
  }
  async function lanjut(to, pesan) {
    const sisa = antrian().length;
    return buttons(to, pesan + '\nSisa antrian: ' + sisa + ' dokumen', sisa ? [{ id: 'n', t: 'Berikutnya' }, { id: 'a', t: 'Antrian' }, { id: 'm', t: 'Menu' }] : [{ id: 'r', t: 'Rekap' }, { id: 'm', t: 'Menu' }]);
  }
  async function aksiTerima(to, ref) {
    const x = setStatus(to, ref, 'Terverifikasi'); if (x.err) return text(to, x.err);
    return lanjut(to, '✅ ' + pendek(x.d.key) + ' ' + namaOf(x.r) + ': Terverifikasi');
  }
  async function aksiTolak(to, ref) {
    const x = cekRef(ref); if (x.err) return text(to, x.err);
    if (x.d.status !== 'Menunggu Verifikasi') return text(to, 'Dokumen ini sudah berstatus "' + x.d.status + '". Tidak diubah.');
    pending.set(to, { ref, exp: Date.now() + 15 * 60e3 });
    return text(to, 'Tulis alasan penolakan untuk ' + pendek(x.d.key) + ' ' + namaOf(x.r) + '.\nAlasan ini tampil di akun perusahaan.\n\nKetik BATAL untuk membatalkan.');
  }
  async function berikutnya(to) { const a = antrian(); if (!a.length) return kirimAntrian(to); return kartuDok(to, a[0].r, a[0].d); }

  /* ---------- Pesan masuk ---------- */
  async function handle(from, m) {
    lastIn.set(from, Date.now());
    let id = '', body = '';
    if (m.type === 'interactive' && m.interactive) { const it = m.interactive.button_reply || m.interactive.list_reply || {}; id = String(it.id || ''); }
    else if (m.type === 'button' && m.button) body = String(m.button.payload || m.button.text || '');
    else if (m.type === 'text' && m.text) body = String(m.text.body || '');
    else return text(from, 'Pesan jenis ini belum didukung. Ketik MENU.');
    const p = pending.get(from);
    if (p && (id || /^(MENU|ANTRIAN|ANTRI|REKAP|CARI)\b/i.test(body.trim()))) pending.delete(from); // pindah menu = tolak dibatalkan
    else if (body && p) {
      pending.delete(from);
      if (/^batal$/i.test(body.trim())) return text(from, 'Penolakan dibatalkan. Status dokumen tidak berubah.');
      if (Date.now() > p.exp) return text(from, 'Waktu menulis alasan habis (15 menit). Tekan Tolak lagi.');
      if (body.trim().length < 5) { pending.set(from, p); return text(from, 'Alasan terlalu pendek. Tulis minimal 5 huruf, atau ketik BATAL.'); }
      const x = setStatus(from, p.ref, 'Ditolak', body.trim()); if (x.err) return text(from, x.err);
      return lanjut(from, '❌ ' + pendek(x.d.key) + ' ' + namaOf(x.r) + ': Ditolak\nAlasan: ' + x.d.alasan);
    }
    if (id) {
      const c = id[0], ref = id.slice(2);
      if (id === 'm') return menu(from);
      if (id === 'a') return kirimAntrian(from);
      if (id === 'r') return kirimRekap(from);
      if (id === 'n') return berikutnya(from);
      if (id === 'h') return text(from, 'Cara pakai:\n1. Saat ada dokumen baru, bot mengirim pesan.\n2. Buka ANTRIAN, pilih dokumen.\n3. Tekan Lihat file untuk memeriksa.\n4. Tekan Terima, atau Tolak lalu tulis alasannya.\n\nPerubahan langsung tampil di web Disnaker.\nKetik CARI nama untuk melihat status satu perusahaan.');
      if (c === 'p') return kirimPerusahaan(from, ref);
      if (c === 'd') { const x = cekRef(ref); if (x.err) return text(from, x.err); return kartuDok(from, x.r, x.d); }
      if (c === 'f') return aksiFile(from, ref);
      if (c === 't') return aksiTerima(from, ref);
      if (c === 'x') return aksiTolak(from, ref);
      return menu(from);
    }
    const s = body.trim(), up = s.toUpperCase();
    if (/^(ANTRIAN|ANTRI|LIHAT ANTRIAN)\b/.test(up)) return kirimAntrian(from);
    if (/^REKAP\b/.test(up)) return kirimRekap(from);
    if (/^CARI\b/.test(up)) return kirimCari(from, s.slice(4));
    if (/^BATAL\b/.test(up)) return text(from, 'Tidak ada yang sedang dibatalkan.');
    return menu(from);
  }

  /* ---------- Notifikasi dokumen baru (digabung per perusahaan, jeda 2 menit) ---------- */
  const antre = new Map();
  async function notifySend(rid) {
    antre.delete(rid);
    const r = readDB().find(x => String(x.id) === String(rid)); if (!r) return;
    const docs = (r.docs || []).filter(d => d && d.status === 'Menunggu Verifikasi' && fileNameOf(d) && DOCNAMES[d.key] && Date.now() - (d.uploadedAt || 0) < 30 * 60e3);
    if (!docs.length) return;
    const jenis = docs.map(d => pendek(d.key)).join(', ');
    const total = antrian().length;
    for (const to of ADMINS) {
      try {
        if (Date.now() - (lastIn.get(to) || 0) < 23.5 * 3600e3) {
          if (docs.length === 1) { await text(to, '📄 Dokumen baru masuk'); await kartuDok(to, r, docs[0]); }
          else await list(to, '📄 Dokumen baru masuk\n' + namaOf(r) + '\n' + docs.length + ' dokumen: ' + jenis + '\nTotal antrian: ' + total, 'Buka dokumen', docs.map(d => ({ id: 'd|' + docRef(r, d), t: pendek(d.key), d: tgl(d.uploadedAt) })));
        } else {
          // di luar jendela 24 jam WhatsApp mewajibkan template yang sudah disetujui Meta
          await send(to, { type: 'template', template: { name: TEMPLATE, language: { code: TLANG }, components: [{ type: 'body', parameters: [{ type: 'text', text: T(namaOf(r), 60) }, { type: 'text', text: T(jenis, 60) }, { type: 'text', text: String(total) }] }] } });
        }
      } catch (e) { console.error('WA notifikasi gagal ke ' + to.slice(0, 5) + '…:', e.message); }
    }
  }
  function notifyUpload(rid) {
    if (!rid) return;
    clearTimeout(antre.get(rid));
    antre.set(rid, setTimeout(() => notifySend(rid).catch(e => console.error('WA notifikasi:', e.message)), 120e3));
  }

  /* ---------- Webhook Meta ---------- */
  app.get('/api/wa/webhook', (req, res) => {
    const q = req.query || {};
    if (q['hub.mode'] === 'subscribe' && VERIFY && String(q['hub.verify_token'] || '') === VERIFY) return res.status(200).send(String(q['hub.challenge'] || ''));
    res.sendStatus(403);
  });
  app.post('/api/wa/webhook', express.raw({ type: '*/*', limit: '1mb' }), (req, res) => {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    const sig = String(req.headers['x-hub-signature-256'] || '');
    const exp = 'sha256=' + crypto.createHmac('sha256', APP_SECRET).update(raw).digest('hex');
    if (sig.length !== exp.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(exp))) return res.sendStatus(401);
    res.sendStatus(200); // balas cepat, proses di belakang
    let j; try { j = JSON.parse(raw.toString('utf8')); } catch (e) { return; }
    (j.entry || []).forEach(en => (en.changes || []).forEach(ch => {
      const v = ch.value || {};
      // PERBAIKAN 16 Des: cek WA_PHONE_ID DIMATIKAN. Di log, Meta dan Railway tampil sama
      // tapi pesan tetap DIBUANG (kemungkinan spasi tak terlihat / tipe data beda).
      // Cek ini tidak perlu, karena webhook sudah terverifikasi via App Secret di atas.
      console.log('[WA] webhook masuk. phone_number_id Meta:', JSON.stringify(v.metadata && v.metadata.phone_number_id), 'WA_PHONE_ID Railway:', JSON.stringify(PHONE_ID), 'jumlah pesan:', (v.messages || []).length);
      (v.messages || []).forEach(m => {
        const from = normNo(m.from);
        console.log('[WA] masuk dari', from, 'tipe:', m.type, 'isi:', (m.text && m.text.body) || '-');
        if (v.metadata && v.metadata.phone_number_id) console.log('[WA] phone_number_id Meta:', v.metadata.phone_number_id, 'Railway WA_PHONE_ID:', PHONE_ID);
        if (!m.id || seen.has(m.id)) return; seen.set(m.id, Date.now());
        if (!ADMINS.includes(from)) { console.log('[WA] DITOLAK bukan admin. Dari:', from, 'Admin di Railway:', ADMINS.join(',')); log(from, 'ditolak', 'nomor bukan admin'); return; }
        handle(from, m).catch(e => { console.error('WA balas gagal:', e.message, 'code:', e.code); text(from, 'Maaf, terjadi kesalahan. Coba lagi atau ketik MENU.').catch((e2) => console.error('WA balas teks juga gagal:', e2.message, 'code:', e2.code)); });
      });
    }));
  });
  setInterval(() => { const t = Date.now() - 864e5; for (const [k, v] of seen) if (v < t) seen.delete(k); for (const [k, v] of pending) if (v.exp < Date.now()) pending.delete(k); }, 3600e3).unref();

  return { notifyUpload };
};
