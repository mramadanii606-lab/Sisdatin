'use strict';
/* Data Penerapan Tata Kelola Kerja — Bot Telegram untuk Admin Disnaker (Bot API resmi, tanpa paket tambahan)
   Variabel Railway (bot mati kalau kosong; web tetap normal):
     TELEGRAM_BOT_TOKEN   token dari @BotFather
     TELEGRAM_ADMIN_IDS   user ID Telegram admin, pisahkan koma. Contoh: 123456789,987654321
   Otomatis: saat server jalan, webhook didaftarkan ke https://<domain Railway>/api/tg/webhook
   (domain dibaca dari RAILWAY_PUBLIC_DOMAIN). Tidak perlu daftar manual.
   Perintah admin: ANTRIAN, CARI nama, REKAP, MENU, BATAL. Tombol: Lihat file, Terima, Tolak (+ alasan). */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');

module.exports = function setupTG(app, h) {
  const E = process.env;
  const TOKEN = String(E.TELEGRAM_BOT_TOKEN || '').trim();
  const ADMINS = String(E.TELEGRAM_ADMIN_IDS || '').split(/[,\s]+/).map(s => s.trim()).filter(s => /^-?\d{5,}$/.test(s));
  const ON = !!(TOKEN && ADMINS.length);
  const API = String(E.TELEGRAM_API_BASE || 'https://api.telegram.org').replace(/\/$/, '') + '/bot' + TOKEN + '/';
  // rahasia webhook diturunkan dari token, jadi tidak perlu variabel tambahan
  const SECRET = TOKEN ? crypto.createHash('sha256').update('tg-hook|' + TOKEN).digest('hex').slice(0, 40) : '';
  const { readDB, writeDB, DOCNAMES, fileNameOf, UPLOAD_DIR, DATA_DIR, clean, buildRekap, statusOf } = h;
  const LOG = path.join(DATA_DIR, 'tg-log.json');
  const T = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const namaOf = r => r.nama || r.namaPerusahaan || r.email || 'Tanpa nama';
  const tgl = ms => ms ? new Date(ms).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';
  const umur = ms => { if (!ms) return ''; const d = Math.floor((Date.now() - ms) / 864e5); return d <= 0 ? 'hari ini' : d + ' hari'; };
  const pendek = k => ({ pp: 'PP', pkb: 'PKB', lks: 'LKS Bipartit', upah: 'Skala Upah', bpjs: 'BPJS', wlkp: 'WLKP' }[k] || k);

  app.get('/api/tg/status', (req, res) => res.json({ aktif: ON }));
  if (!ON) { console.log('Bot Telegram: nonaktif (TELEGRAM_BOT_TOKEN / TELEGRAM_ADMIN_IDS belum diisi)'); return { notifyUpload() {} }; }
  console.log('Bot Telegram: aktif untuk ' + ADMINS.length + ' admin');

  function log(chat, aksi, info) {
    try { const l = JSON.parse(fs.readFileSync(LOG, 'utf8')); l.push({ at: new Date().toISOString(), chat, aksi, info }); fs.writeFileSync(LOG, JSON.stringify(l.slice(-2000), null, 1)); }
    catch (e) { try { fs.writeFileSync(LOG, JSON.stringify([{ at: new Date().toISOString(), chat, aksi, info }])); } catch (e2) {} }
  }

  /* ---------- Kirim ke Telegram ---------- */
  async function call(method, body, isForm) {
    const r = await fetch(API + method, { method: 'POST', headers: isForm ? {} : { 'Content-Type': 'application/json' }, body: isForm ? body : JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.ok === false) throw new Error((j && j.description) || ('HTTP ' + r.status));
    return j.result;
  }
  // tombol: callback_data maksimal 64 byte, jadi referensi dokumen disimpan dengan kode pendek
  const refs = new Map();
  const kode = (rid, key, ts) => { const k = crypto.randomBytes(4).toString('hex'); refs.set(k, { rid: String(rid), key, ts: String(ts || 0), exp: Date.now() + 7 * 864e5 }); return k; };
  const cariRef = k => { const v = refs.get(k); return v && v.exp > Date.now() ? v : null; };
  const kb = rows => ({ inline_keyboard: rows.map(r => r.map(b => ({ text: T(b.t, 30), callback_data: b.d.slice(0, 64) }))) });
  const text = (chat, body, rows) => call('sendMessage', Object.assign({ chat_id: chat, text: String(body || '-').slice(0, 4000), disable_web_page_preview: true }, rows ? { reply_markup: kb(rows) } : {}));
  // tombol menu tetap di bawah layar Telegram (tidak hilang setelah dipencet)
  const KEYB = { keyboard: [[{ text: '📋 Antrian' }, { text: '📊 Rekap Excel' }], [{ text: '🔍 Cari perusahaan' }, { text: '❓ Bantuan' }]], resize_keyboard: true, is_persistent: true };
  const menu = chat => call('sendMessage', { chat_id: chat, text: '🏠 MENU ADMIN DISNAKER\n\nTekan tombol di bawah:\n\n📋 Antrian — dokumen yang menunggu diperiksa\n🔍 Cari perusahaan — lihat status satu perusahaan\n📊 Rekap Excel — ringkasan dan file Excel\n❓ Bantuan — cara pakai', reply_markup: KEYB });
  async function sendFile(chat, buf, filename, mime, caption) {
    const fd = new FormData();
    fd.append('chat_id', String(chat)); if (caption) fd.append('caption', T(caption, 1000));
    fd.append('document', new Blob([buf], { type: mime }), filename);
    return call('sendDocument', fd, true);
  }
  const MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };

  /* ---------- Data ---------- */
  const pending = new Map(); // chat -> { ref, exp } menunggu alasan tolak
  const seen = new Map();    // update_id yang sudah diproses (Telegram bisa kirim ulang)
  function findDoc(rid, key) { const db = readDB(); const r = db.find(x => String(x.id) === String(rid)); const d = r && (r.docs || []).find(x => x && x.key === key); return { db, r, d }; }
  function antrian() {
    const out = [];
    readDB().forEach(r => (r.docs || []).forEach(d => { if (d && d.status === 'Menunggu Verifikasi' && fileNameOf(d) && DOCNAMES[d.key]) out.push({ r, d }); }));
    return out.sort((a, b) => (a.d.uploadedAt || 0) - (b.d.uploadedAt || 0));
  }

  /* ---------- Tampilan ---------- */
  function kartuDok(chat, r, d) {
    const k = kode(r.id, d.key, d.uploadedAt);
    const body = 'Perusahaan: ' + namaOf(r) + '\nDokumen: ' + DOCNAMES[d.key] + (d.nomor ? '\nNomor: ' + d.nomor : '') + (d.tanggal ? '\nTanggal: ' + d.tanggal : '') + '\nKecamatan: ' + (r.kecamatan || '-') + '\nDiunggah: ' + tgl(d.uploadedAt) + '\nStatus: ' + (d.status || '-') + (d.alasan ? '\nAlasan: ' + d.alasan : '');
    if (d.status !== 'Menunggu Verifikasi') return text(chat, body, [[{ t: '📄 Lihat file', d: 'f:' + k }, { t: '🏠 Menu', d: 'm' }]]);
    return text(chat, body, [[{ t: '📄 Lihat file', d: 'f:' + k }], [{ t: '✅ Terima', d: 't:' + k }, { t: '❌ Tolak', d: 'x:' + k }], [{ t: '⬅️ Kembali ke antrian', d: 'a' }]]);
  }
  async function kirimAntrian(chat) {
    const a = antrian();
    if (!a.length) return text(chat, '✅ Tidak ada dokumen yang menunggu diperiksa.', [[{ t: '📊 Rekap', d: 'r' }, { t: '🏠 Menu', d: 'm' }]]);
    const rows = a.slice(0, 10).map(({ r, d }) => [{ t: T(namaOf(r) + ' · ' + pendek(d.key) + ' · ' + umur(d.uploadedAt), 60), d: 'd:' + kode(r.id, d.key, d.uploadedAt) }]);
    return text(chat, '📋 ANTRIAN VERIFIKASI\n\nMenunggu diperiksa: ' + a.length + ' dokumen' + (a.length > 10 ? '\n(tampil 10 yang paling lama)' : '') + '\n\nPilih perusahaan di bawah untuk memeriksa.', rows);
  }
  async function kirimCari(chat, q) {
    q = String(q || '').trim().toLowerCase();
    if (q.length < 2) return text(chat, 'Ketik CARI lalu nama perusahaan. Contoh: CARI sinar');
    const hit = readDB().filter(r => (String(r.nama || '') + ' ' + String(r.namaPerusahaan || '') + ' ' + String(r.email || '')).toLowerCase().includes(q));
    if (!hit.length) return text(chat, 'Tidak ada perusahaan dengan kata "' + T(q, 40) + '".');
    if (hit.length === 1) return kirimPerusahaan(chat, hit[0].id);
    return text(chat, hit.length + ' perusahaan cocok' + (hit.length > 10 ? ' (tampil 10, perjelas kata kunci)' : '') + '.', hit.slice(0, 10).map(r => [{ t: T(namaOf(r) + ' · ' + statusOf(r), 60), d: 'p:' + kode(r.id, '', 0) }]));
  }
  async function kirimPerusahaan(chat, rid) {
    const r = readDB().find(x => String(x.id) === String(rid));
    if (!r) return text(chat, 'Data perusahaan tidak ditemukan (mungkin sudah dihapus).');
    const ic = s => s === 'Terverifikasi' ? '✅' : s === 'Ditolak' || s === 'Perlu Perbaikan' ? '❌' : s === 'Menunggu Verifikasi' ? '⏳' : '▫️';
    const baris = Object.keys(DOCNAMES).map(k => { const d = (r.docs || []).find(x => x && x.key === k); return ic(d && fileNameOf(d) ? d.status : '') + ' ' + pendek(k) + (d && fileNameOf(d) ? ' — ' + (d.status || '-') : ' — belum diunggah'); });
    const body = namaOf(r) + '\n' + (r.kecamatan ? 'Kec. ' + r.kecamatan + '\n' : '') + 'Status: ' + statusOf(r) + '\n\n' + baris.join('\n');
    const ada = (r.docs || []).filter(d => d && fileNameOf(d) && DOCNAMES[d.key]);
    if (!ada.length) return text(chat, body);
    return text(chat, body, ada.map(d => [{ t: 'Buka ' + pendek(d.key) + ' (' + (d.status || '-') + ')', d: 'd:' + kode(r.id, d.key, d.uploadedAt) }]));
  }
  async function kirimRekap(chat) {
    const db = readDB(); let tunggu = 0, tolak = 0; const kec = {};
    db.forEach(r => (r.docs || []).forEach(d => { if (!d) return; if (d.status === 'Menunggu Verifikasi' && fileNameOf(d)) tunggu++; if (d.status === 'Ditolak' || d.status === 'Perlu Perbaikan') tolak++; }));
    const layak = db.filter(r => statusOf(r) === 'LAYAK').length;
    db.filter(r => statusOf(r) !== 'LAYAK').forEach(r => { const k = r.kecamatan || 'Tanpa kecamatan'; kec[k] = (kec[k] || 0) + 1; });
    const top = Object.entries(kec).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => '• ' + k + ': ' + n).join('\n');
    await text(chat, 'Rekap ' + new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' }) + '\nPerusahaan terdaftar: ' + db.length + '\nLAYAK (5 syarat): ' + layak + '\nDokumen menunggu verifikasi: ' + tunggu + '\nDokumen ditolak: ' + tolak + (top ? '\n\nBelum lengkap terbanyak:\n' + top : ''));
    const { buf, fn } = buildRekap({});
    await sendFile(chat, buf, fn, MIME.xlsx, 'Rekap lengkap (Excel)');
  }

  /* ---------- Aksi dokumen ---------- */
  function cekRef(k) {
    const v = cariRef(k); if (!v) return { err: 'Tombol ini sudah kedaluwarsa. Buka ANTRIAN lagi.' };
    const x = findDoc(v.rid, v.key);
    if (!x.r || !x.d) return { err: 'Dokumen tidak ditemukan (mungkin sudah dihapus).' };
    if (v.key && String(x.d.uploadedAt || 0) !== String(v.ts)) return { err: 'Dokumen ini sudah diganti perusahaan. Buka ANTRIAN untuk versi terbaru.' };
    return Object.assign(x, { ref: k });
  }
  async function aksiFile(chat, k) {
    const x = cekRef(k); if (x.err) return text(chat, x.err);
    const fn = fileNameOf(x.d); const fp = path.join(UPLOAD_DIR, path.basename(fn || ''));
    if (!fn || !fs.existsSync(fp)) return text(chat, 'File tidak ada di server. Minta perusahaan mengunggah ulang.');
    const ext = (fn.split('.').pop() || '').toLowerCase();
    const nama = (x.d.file && x.d.file.originalName) || (pendek(x.d.key) + '.' + ext);
    log(chat, 'lihat', namaOf(x.r) + ' / ' + x.d.key);
    await sendFile(chat, fs.readFileSync(fp), nama, MIME[ext] || 'application/octet-stream', namaOf(x.r) + ' — ' + DOCNAMES[x.d.key]);
    if (x.d.status === 'Menunggu Verifikasi') return text(chat, 'Keputusan untuk ' + pendek(x.d.key) + ' ' + namaOf(x.r) + '?', [[{ t: '✅ Terima', d: 't:' + k }, { t: '❌ Tolak', d: 'x:' + k }], [{ t: '⬅️ Kembali ke antrian', d: 'a' }]]);
  }
  function setStatus(chat, k, status, alasan) {
    const x = cekRef(k); if (x.err) return { err: x.err };
    if (x.d.status !== 'Menunggu Verifikasi') return { err: 'Dokumen ini sudah berstatus "' + x.d.status + '". Tidak diubah.' };
    x.d.status = status;
    if (alasan) x.d.alasan = clean(alasan).slice(0, 500); else delete x.d.alasan;
    x.d.verifiedAt = Date.now(); x.d.verifiedVia = 'Telegram ' + chat;
    x.r.updatedAt = new Date().toISOString();
    writeDB(x.db);
    log(chat, status, namaOf(x.r) + ' / ' + x.d.key + (alasan ? ' / ' + alasan : ''));
    return x;
  }
  async function lanjut(chat, pesan) {
    const sisa = antrian().length;
    return text(chat, pesan + '\nSisa antrian: ' + sisa + ' dokumen', sisa ? [[{ t: '➡️ Berikutnya', d: 'n' }, { t: '📋 Antrian', d: 'a' }], [{ t: '🏠 Menu', d: 'm' }]] : [[{ t: '📊 Rekap', d: 'r' }, { t: '🏠 Menu', d: 'm' }]]);
  }
  async function aksiTolak(chat, k) {
    const x = cekRef(k); if (x.err) return text(chat, x.err);
    if (x.d.status !== 'Menunggu Verifikasi') return text(chat, 'Dokumen ini sudah berstatus "' + x.d.status + '". Tidak diubah.');
    pending.set(String(chat), { ref: k, exp: Date.now() + 15 * 60e3 });
    return text(chat, 'Tulis alasan penolakan untuk ' + pendek(x.d.key) + ' ' + namaOf(x.r) + '.\nAlasan ini tampil di akun perusahaan.\n\nKetik BATAL untuk membatalkan.');
  }
  async function berikutnya(chat) { const a = antrian(); if (!a.length) return kirimAntrian(chat); return kartuDok(chat, a[0].r, a[0].d); }

  /* ---------- Pesan & tombol masuk ---------- */
  async function handleCallback(chat, data) {
    const c = data.indexOf(':') >= 0 ? data.slice(0, data.indexOf(':')) : data, ref = data.slice(c.length + 1);
    if (data === 'm') return menu(chat);
    if (data === 'a') return kirimAntrian(chat);
    if (data === 'r') return kirimRekap(chat);
    if (data === 'n') return berikutnya(chat);
    if (data === 'h') return kirimBantuan(chat);
    if (c === 'd') { const x = cekRef(ref); if (x.err) return text(chat, x.err); return kartuDok(chat, x.r, x.d); }
    if (c === 'p') { const v = cariRef(ref); if (!v) return text(chat, 'Tombol ini sudah kedaluwarsa. Ketik CARI lagi.'); return kirimPerusahaan(chat, v.rid); }
    if (c === 'f') return aksiFile(chat, ref);
    if (c === 't') { const x = setStatus(chat, ref, 'Terverifikasi'); if (x.err) return text(chat, x.err); return lanjut(chat, '✅ ' + pendek(x.d.key) + ' ' + namaOf(x.r) + ': Terverifikasi'); }
    if (c === 'x') return aksiTolak(chat, ref);
    return menu(chat);
  }
  const kirimBantuan = chat => call('sendMessage', { chat_id: chat, reply_markup: KEYB, text: '❓ CARA PAKAI\n\n1. Saat ada dokumen baru, bot mengirim pesan.\n2. Tekan 📋 Antrian, lalu pilih perusahaan.\n3. Tekan 📄 Lihat file untuk memeriksa dokumen.\n4. Tekan ✅ Terima, atau ❌ Tolak lalu tulis alasannya.\n\nPerubahan langsung tampil di web Disnaker.\n\n🔍 Cari perusahaan: ketik CARI lalu nama.\nContoh: CARI sinar\n\nKetik BATAL untuk membatalkan penolakan.' });
  async function handleText(chat, body) {
    const p = pending.get(String(chat));
    const up = body.trim().toUpperCase();
    if (p && /^(MENU|ANTRIAN|ANTRI|REKAP|CARI)\b/.test(up)) pending.delete(String(chat)); // pindah menu = tolak dibatalkan
    else if (p) {
      pending.delete(String(chat));
      if (/^batal$/i.test(body.trim())) return text(chat, 'Penolakan dibatalkan. Status dokumen tidak berubah.');
      if (Date.now() > p.exp) return text(chat, 'Waktu menulis alasan habis (15 menit). Tekan Tolak lagi.');
      if (body.trim().length < 5) { pending.set(String(chat), p); return text(chat, 'Alasan terlalu pendek. Tulis minimal 5 huruf, atau ketik BATAL.'); }
      const x = setStatus(chat, p.ref, 'Ditolak', body.trim()); if (x.err) return text(chat, x.err);
      return lanjut(chat, '❌ ' + pendek(x.d.key) + ' ' + namaOf(x.r) + ': Ditolak\nAlasan: ' + x.d.alasan);
    }
    // tombol menu mengirim teks dengan emoji di depan, jadi emoji dibuang dulu
    const bersih = body.trim().replace(/^[^A-Za-z0-9]+/, '').trim(), U = bersih.toUpperCase();
    if (/^(ANTRIAN|ANTRI|LIHAT ANTRIAN)\b/.test(U)) return kirimAntrian(chat);
    if (/^REKAP\b/.test(U)) return kirimRekap(chat);
    if (U === 'CARI PERUSAHAAN') return text(chat, 'Ketik CARI lalu nama perusahaan.\nContoh: CARI sinar');
    if (/^CARI\b/.test(U)) return kirimCari(chat, bersih.slice(4));
    if (/^BANTUAN\b/.test(U)) return kirimBantuan(chat);
    if (/^BATAL\b/.test(U)) return text(chat, 'Tidak ada yang sedang dibatalkan.');
    return menu(chat);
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
    for (const chat of ADMINS) {
      try {
        if (docs.length === 1) await kartuDok(chat, r, docs[0]).then(() => text(chat, '📄 Dokumen baru masuk: ' + namaOf(r) + ' (' + jenis + ')'));
        else await text(chat, '📄 Dokumen baru masuk\n' + namaOf(r) + '\n' + docs.length + ' dokumen: ' + jenis + '\nTotal antrian: ' + total, docs.map(d => [{ t: pendek(d.key) + ' · ' + tgl(d.uploadedAt), d: 'd:' + kode(r.id, d.key, d.uploadedAt) }]));
      } catch (e) { console.error('TG notifikasi gagal ke ' + chat + ':', e.message); }
    }
  }
  function notifyUpload(rid) {
    if (!rid) return;
    clearTimeout(antre.get(rid));
    antre.set(rid, setTimeout(() => notifySend(rid).catch(e => console.error('TG notifikasi:', e.message)), 120e3));
  }

  /* ---------- Webhook Telegram ---------- */
  app.post('/api/tg/webhook', express.json({ limit: '1mb' }), (req, res) => {
    if (String(req.headers['x-telegram-bot-api-secret-token'] || '') !== SECRET) return res.sendStatus(401);
    res.sendStatus(200); // balas cepat, proses di belakang
    const u = req.body || {};
    if (u.update_id != null) { if (seen.has(u.update_id)) return; seen.set(u.update_id, Date.now()); }
    const msg = u.message, cb = u.callback_query;
    const from = cb ? cb.from : msg && msg.from, chat = cb ? (cb.message && cb.message.chat.id) : msg && msg.chat.id;
    if (!from || chat == null) return;
    if (!ADMINS.includes(String(from.id))) { log(String(from.id), 'ditolak', 'bukan admin'); return; } // selain admin diabaikan tanpa balasan
    if (cb) {
      fetch(API + 'answerCallbackQuery', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ callback_query_id: cb.id }) }).catch(() => {});
      return handleCallback(chat, String(cb.data || '')).catch(e => { console.error('TG aksi gagal:', e.message); text(chat, 'Maaf, terjadi kesalahan. Coba lagi atau ketik MENU.').catch(() => {}); });
    }
    if (msg && typeof msg.text === 'string') return handleText(chat, msg.text).catch(e => { console.error('TG balas gagal:', e.message); text(chat, 'Maaf, terjadi kesalahan. Coba lagi atau ketik MENU.').catch(() => {}); });
    if (msg) return text(chat, 'Pesan jenis ini belum didukung. Ketik MENU.').catch(() => {});
  });

  /* ---------- Daftarkan webhook otomatis (butuh domain publik Railway) ---------- */
  const domain = String(E.RAILWAY_PUBLIC_DOMAIN || E.PUBLIC_URL || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (domain) {
    setTimeout(() => call('setWebhook', { url: 'https://' + domain + '/api/tg/webhook', secret_token: SECRET, allowed_updates: ['message', 'callback_query'], drop_pending_updates: false })
      .then(() => console.log('Bot Telegram: webhook terdaftar di ' + domain))
      .catch(e => console.error('Bot Telegram: gagal daftar webhook:', e.message)), 3000);
  } else console.log('Bot Telegram: RAILWAY_PUBLIC_DOMAIN kosong, webhook tidak didaftar otomatis');
  setInterval(() => { const t = Date.now() - 864e5; for (const [k, v] of seen) if (v < t) seen.delete(k); for (const [k, v] of pending) if (v.exp < Date.now()) pending.delete(k); for (const [k, v] of refs) if (v.exp < Date.now()) refs.delete(k); }, 3600e3).unref();

  return { notifyUpload };
};
