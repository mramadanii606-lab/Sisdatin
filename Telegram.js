\'use strict\';
// Bot Telegram untuk Data Penerapan Tata Kelola Kerja v9.1
// Pengganti wa.js (QR / Meta). Tidak perlu QR, tidak perlu Meta App.
// Variabel Railway:
//   TELEGRAM_BOT_TOKEN  token dari @BotFather
//   TELEGRAM_ADMIN_IDS  ID Telegram admin, pisah koma. Contoh: 123456789,987654321
// Cara dapat ID: buka @userinfobot di Telegram, kirim /start, salin angka Id.
// Cara dapat token: buka @BotFather -> /newbot -> isi nama + username -> salin token.
// Webhook tidak dipakai, bot pakai polling. Jadi tidak perlu setting webhook apa-apa.
const fs = require('fs');
const path = require('path');

module.exports = function setupTelegram(app, h) {
  const E = process.env;
  const TOKEN = String(E.TELEGRAM_BOT_TOKEN || '').trim();
  const ADMINS = String(E.TELEGRAM_ADMIN_IDS || '').split(',').map(s => String(s).trim()).filter(Boolean);
  const { readDB, writeDB, DOCNAMES, fileNameOf, UPLOAD_DIR, DATA_DIR, clean, buildRekap, statusOf } = h;
  const API = 'https://api.telegram.org/bot' + TOKEN + '/';

  if (app && app.get) app.get('/api/telegram/status', (req, res) => res.json({ aktif: !!(TOKEN && ADMINS.length), admins: ADMINS.length }));
  if (!TOKEN || !ADMINS.length) { console.log('Bot Telegram: nonaktif (TELEGRAM_BOT_TOKEN / TELEGRAM_ADMIN_IDS belum lengkap)'); return { notifyUpload() {} }; }
  console.log('Bot Telegram: aktif untuk ' + ADMINS.length + ' admin');

  const namaOf = r => r.nama || r.namaPerusahaan || r.email || 'Tanpa nama';
  const tgl = ms => ms ? new Date(ms).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-';
  const T = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const pendek = k => ({ pp: 'PP', pkb: 'PKB', lks: 'LKS Bipartit', upah: 'Skala Upah', bpjs: 'BPJS', wlkp: 'WLKP' }[k] || k);
  const docRef = (r, d) => r.id + '|' + d.key + '|' + (d.uploadedAt || 0);
  function findDoc(rid, key) { const db = readDB(); const r = db.find(x => String(x.id) === String(rid)); const d = r && (r.docs || []).find(x => x && x.key === key); return { db, r, d }; }
  function antrian() { const out = []; readDB().forEach(r => (r.docs || []).forEach(d => { if (d && d.status === 'Menunggu Verifikasi' && fileNameOf(d) && DOCNAMES[d.key]) out.push({ r, d }); })); return out.sort((a, b) => (a.d.uploadedAt || 0) - (b.d.uploadedAt || 0)); }
  function cekRef(ref) { const p = String(ref || '').split('|'); if (p.length < 2) return { err: 'Referensi dokumen tidak valid.' }; const x = findDoc(p[0], p[1]); if (!x.r) return { err: 'Perusahaan tidak ditemukan.' }; if (!x.d) return { err: 'Dokumen tidak ditemukan.' }; return x; }

  async function tg(method, body) {
    const r = await fetch(API + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!j.ok) throw new Error((j.description || 'Telegram error'));
    return j.result;
  }
  const send = (chatId, text, replyMarkup) => tg('sendMessage', { chat_id: chatId, text: String(text || '-').slice(0, 4000), reply_markup: replyMarkup || undefined });
  const btn = (t, cb) => ({ text: t, callback_data: String(cb).slice(0, 64) });
  const kb = rows => ({ inline_keyboard: rows });

  function kartuDok(r, d) {
    return 'Perusahaan: ' + namaOf(r) + '\nDokumen: ' + DOCNAMES[d.key] + (d.nomor ? '\nNomor: ' + d.nomor : '') + (d.tanggal ? '\nTanggal: ' + d.tanggal : '') + '\nKecamatan: ' + (r.kecamatan || '-') + '\nDiunggah: ' + tgl(d.uploadedAt) + '\nStatus: ' + (d.status || '-') + (d.alasan ? '\nAlasan: ' + d.alasan : '');
  }
  async function menu(chatId) {
    return send(chatId, 'MENU Disnaker - Tata Kelola Kerja\nPilih menu:', kb([
      [btn('📋 ANTRIAN', 'a')],
      [btn('📊 REKAP', 'r')],
      [btn('❓ CARA PAKAI', 'h')],
    ]));
  }
  async function kirimAntrian(chatId) {
    const a = antrian();
    if (!a.length) return send(chatId, 'Tidak ada dokumen menunggu verifikasi. ✅\nKetik MENU untuk kembali.');
    let teks = '📋 ANTRIAN (' + a.length + ' dokumen)\n\n';
    a.slice(0, 10).forEach((x, i) => { teks += (i + 1) + '. ' + pendek(x.d.key) + ' - ' + namaOf(x.r) + ' (' + tgl(x.d.uploadedAt) + ')\n'; });
    const rows = a.slice(0, 8).map(x => [btn('📄 ' + pendek(x.d.key) + ' | ' + T(namaOf(x.r), 18), 'd|' + docRef(x.r, x.d))]);
    rows.push([btn('⬅ MENU', 'm')]);
    return send(chatId, teks, kb(rows));
  }
  async function kirimRekap(chatId) {
    try { const s = buildRekap ? buildRekap() : null; return send(chatId, s ? String(s).slice(0, 4000) : 'Rekap belum tersedia.'); }
    catch (e) { return send(chatId, 'Rekap gagal: ' + e.message); }
  }
  async function aksiTerima(chatId, ref) {
    const x = cekRef(ref); if (x.err) return send(chatId, x.err);
    if (x.d.status !== 'Menunggu Verifikasi') return send(chatId, 'Dokumen ini sudah berstatus "' + x.d.status + '".');
    x.d.status = 'Diterima'; x.d.verifiedAt = Date.now(); writeDB(x.db);
    return send(chatId, '✅ ' + pendek(x.d.key) + ' ' + namaOf(x.r) + ': Diterima');
  }
  const pending = new Map();
  async function aksiTolak(chatId, ref) {
    const x = cekRef(ref); if (x.err) return send(chatId, x.err);
    if (x.d.status !== 'Menunggu Verifikasi') return send(chatId, 'Dokumen ini sudah berstatus "' + x.d.status + '".');
    pending.set(String(chatId), { ref, exp: Date.now() + 15 * 60e3 });
    return send(chatId, 'Tulis alasan penolakan untuk ' + pendek(x.d.key) + ' ' + namaOf(x.r) + '.\nKetik BATAL untuk membatalkan.');
  }
  async function kirimDok(chatId, ref) {
    const x = cekRef(ref); if (x.err) return send(chatId, x.err);
    const rows = [[btn('✅ Terima', 't|' + ref), btn('❌ Tolak', 'x|' + ref)], [btn('⬅ ANTRIAN', 'a'), btn('⬅ MENU', 'm')]];
    return send(chatId, kartuDok(x.r, x.d), kb(rows));
  }
  async function handle(chatId, textBody, callbackId, callbackData) {
    const from = String(chatId);
    if (callbackData) {
      const id = callbackData;
      if (id === 'm') return menu(chatId);
      if (id === 'a') return kirimAntrian(chatId);
      if (id === 'r') return kirimRekap(chatId);
      if (id === 'h') return send(chatId, 'Cara pakai:\n1. Saat ada dokumen baru, bot mengirim pesan.\n2. Buka ANTRIAN, pilih dokumen.\n3. Tekan Terima atau Tolak lalu tulis alasannya.\nPerubahan langsung tampil di web Disnaker.\nKetik CARI nama untuk melihat status satu perusahaan.');
      if (id.startsWith('d|')) return kirimDok(chatId, id.slice(2));
      if (id.startsWith('t|')) return aksiTerima(chatId, id.slice(2));
      if (id.startsWith('x|')) return aksiTolak(chatId, id.slice(2));
      return menu(chatId);
    }
    const s = String(textBody || '').trim(), up = s.toUpperCase();
    const p = pending.get(from);
    if (p && /^(MENU|ANTRIAN|ANTRI|REKAP|CARI)\b/i.test(s)) pending.delete(from);
    else if (s && p) {
      pending.delete(from);
      if (/^batal$/i.test(s)) return send(chatId, 'Penolakan dibatalkan.');
      if (Date.now() > p.exp) return send(chatId, 'Waktu menulis alasan habis (15 menit). Tekan Tolak lagi.');
      if (s.length < 5) { pending.set(from, p); return send(chatId, 'Alasan terlalu pendek. Tulis minimal 5 huruf, atau ketik BATAL.'); }
      const x = cekRef(p.ref); if (x.err) return send(chatId, x.err);
      x.d.status = 'Ditolak'; x.d.alasan = s; x.d.verifiedAt = Date.now(); writeDB(x.db);
      return send(chatId, '❌ ' + pendek(x.d.key) + ' ' + namaOf(x.r) + ': Ditolak\nAlasan: ' + s);
    }
    if (/^(MENU|START|\/START|\/MENU)\b/i.test(up)) return menu(chatId);
    if (/^(ANTRIAN|ANTRI)\b/.test(up)) return kirimAntrian(chatId);
    if (/^REKAP\b/.test(up)) return kirimRekap(chatId);
    if (/^CARI\b/.test(up)) {
      const q = s.slice(4).trim().toLowerCase(); if (!q) return send(chatId, 'Tulis: CARI nama perusahaan');
      const db = readDB(); const list = db.filter(r => namaOf(r).toLowerCase().includes(q)).slice(0, 5);
      if (!list.length) return send(chatId, 'Tidak ditemukan perusahaan: ' + q);
      let teks = 'Hasil CARI: ' + q + '\n\n';
      list.forEach(r => { teks += '• ' + namaOf(r) + '\n  Status: ' + statusOf(r) + '\n'; });
      return send(chatId, teks);
    }
    if (/^BATAL\b/.test(up)) return send(chatId, 'Tidak ada yang sedang dibatalkan.');
    return menu(chatId);
  }

  // Polling Telegram
  let offset = 0;
  async function poll() {
    try {
      const r = await fetch(API + 'getUpdates?timeout=30&offset=' + offset);
      const j = await r.json().catch(() => ({}));
      if (!j.ok) { console.log('Telegram poll:', j.description || 'error'); return; }
      for (const u of (j.result || [])) {
        offset = (u.update_id || 0) + 1;
        const msg = u.message;
        if (msg && msg.text) {
          const chatId = String(msg.chat.id);
          console.log('[TG] masuk dari ' + chatId + ' isi: ' + msg.text);
          if (!ADMINS.includes(chatId)) { console.log('[TG] DITOLAK bukan admin: ' + chatId); await send(chatId, 'Nomor ini bukan admin. ID Telegram kamu: ' + chatId + '\nMinta admin menambahkan ID ini ke TELEGRAM_ADMIN_IDS.').catch(() => {}); continue; }
          await handle(chatId, msg.text).catch(e => { console.error('TG balas gagal:', e.message); });
        }
        if (u.callback_query) {
          const chatId = String(u.callback_query.message.chat.id);
          if (!ADMINS.includes(chatId)) continue;
          try { await tg('answerCallbackQuery', { callback_query_id: u.callback_query.id }); } catch (e) {}
          await handle(chatId, '', '', u.callback_query.data).catch(e => { console.error('TG callback gagal:', e.message); });
        }
      }
    } catch (e) { console.log('Telegram poll error:', e.message); }
  }
  setInterval(poll, 2500); poll();

  const antre = new Map();
  async function notifySend(rid) {
    antre.delete(rid);
    const r = readDB().find(x => String(x.id) === String(rid)); if (!r) return;
    const docs = (r.docs || []).filter(d => d && d.status === 'Menunggu Verifikasi' && fileNameOf(d) && DOCNAMES[d.key]);
    if (!docs.length) return;
    for (const to of ADMINS) {
      try { await send(to, '📄 Dokumen baru masuk\n' + namaOf(r) + '\n' + docs.map(d => pendek(d.key)).join(', ') + '\nTotal antrian: ' + antrian().length); } catch (e) { console.error('TG notifikasi gagal:', e.message); }
    }
  }
  function notifyUpload(rid) { if (!rid) return; clearTimeout(antre.get(rid)); antre.set(rid, setTimeout(() => notifySend(rid).catch(e => console.error('TG notifikasi:', e.message)), 120e3)); }
  return { notifyUpload };
};
