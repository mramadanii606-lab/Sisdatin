// Shared helpers for all 3D reference concepts
window.RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Real 3D extruded text: N copies stacked along Z, gradient front face
window.make3D = function (el, depth, col) {
  depth = depth || 14;
  const t = el.textContent.trim();
  el.textContent = '';
  el.classList.add('t3d');
  const sh = document.createElement('span'); sh.className = 'sh'; sh.textContent = t; el.appendChild(sh);
  for (let i = depth; i > 0; i--) {
    const s = document.createElement('span'); s.className = 'ly'; s.textContent = t;
    const k = i / depth;
    s.style.transform = 'translateZ(' + (-i * 1.6) + 'px)';
    s.style.color = col ? col(k) : 'hsl(258,' + (45 - k * 10) + '%,' + (34 - k * 18) + '%)';
    el.appendChild(s);
  }
  const f = document.createElement('span'); f.className = 'fr'; f.textContent = t; el.appendChild(f);
};

// Smooth mouse tilt with lerp; returns updater
window.tilt = function (el, max, glareEl) {
  let tx = 0, ty = 0, cx = 0, cy = 0;
  const host = el.parentElement;
  addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    tx = ((e.clientX - (r.left + r.width / 2)) / innerWidth) * 2;
    ty = ((e.clientY - (r.top + r.height / 2)) / innerHeight) * 2;
    if (glareEl) { glareEl.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100) + '%'); glareEl.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100) + '%'); }
  });
  (function loop() {
    cx += (tx - cx) * .07; cy += (ty - cy) * .07;
    el.style.transform = 'rotateY(' + (cx * max) + 'deg) rotateX(' + (-cy * max) + 'deg)';
    if (!RM) requestAnimationFrame(loop);
  })();
};

window.toast = function (m) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = m; t.classList.add('on');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2200);
};

const P = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
window.ICON = {
  beranda: P('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
  profil: P('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M10 21v-4h4v4"/>'),
  dokumen: P('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>'),
  verifikasi: P('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5L16 9.5"/>'),
  status: P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  statistik: P('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  panduan: P('<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3"/><path d="M20 4v14h-7"/>'),
  pengaturan: P('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.6 15H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 9.7 4.4V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.3z"/>')
};

// Feature menus (company role), descriptions shown in the feature panels
window.MENU = [
  { k: 'beranda', n: 'Beranda', d: 'Ringkasan status perusahaan Anda.' },
  { k: 'profil', n: 'Profil Perusahaan', d: 'Data identitas, alamat, NPP, jumlah tenaga kerja.' },
  { k: 'dokumen', n: 'Dokumen', d: 'Unggah PP/PKB, LKS Bipartit, Skala Upah, BPJS.' },
  { k: 'verifikasi', n: 'Verifikasi', d: 'Pantau pemeriksaan dokumen oleh Dinas.' },
  { k: 'status', n: 'Status Saya', d: 'Progres kelayakan penerapan tata kelola kerja.' },
  { k: 'statistik', n: 'Statistik', d: 'Grafik per kecamatan dan bidang usaha.' },
  { k: 'panduan', n: 'Panduan', d: 'Buku panduan langkah demi langkah.' },
  { k: 'pengaturan', n: 'Pengaturan', d: 'Akun, tema gelap/terang, notifikasi.' }
];

window.sidebar = function (host, onPick) {
  host.innerHTML = '<div class="brand"><img src="img/logo.png" alt=""><div><b>SISDATIN</b><small>Disnaker Tanjab Barat</small></div></div>' +
    '<div class="grp">Menu</div>' +
    MENU.map((m, i) => '<button data-k="' + m.k + '"' + (i ? '' : ' class="on"') + '>' + ICON[m.k] + m.n + '</button>').join('') +
    '<div class="me"><i>PT</i><div><b style="font-size:13px">PT Contoh Sejahtera</b><small>Akun perusahaan</small></div></div>';
  host.querySelectorAll('button').forEach(b => b.onclick = () => {
    host.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    onPick(b.dataset.k);
  });
  return k => host.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.k === k));
};

window.loginCard = function () {
  return '<div class="glare"></div>' +
    '<div class="brand"><img src="img/logo.png" alt=""><b>DINAS TENAGA KERJA • TANJAB BARAT</b></div>' +
    '<div class="ava"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.8-4.6 4.2-7 8.5-7s7.7 2.4 8.5 7z"/></svg></div>' +
    '<h2>SELAMAT DATANG</h2><p>Silakan masuk untuk mengakses dashboard Anda.</p>' +
    '<button class="gbtn" type="button"><svg viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>Masuk dengan Google (Perusahaan)</button>' +
    '<div class="or">atau Admin</div>' +
    '<label class="fld"><svg viewBox="0 0 24 24"><path d="M3 5h18v14H3zm2 2v.5l7 4.5 7-4.5V7z"/></svg><input type="email" placeholder="Email" autocomplete="off"></label>' +
    '<label class="fld"><svg viewBox="0 0 24 24"><path d="M6 10V8a6 6 0 1 1 12 0v2h1v11H5V10zm2 0h8V8a4 4 0 1 0-8 0z"/></svg><input type="password" placeholder="Password"></label>' +
    '<div class="row"><label><input type="checkbox" checked> Ingat saya</label><a href="#" onclick="return false">Lupa password?</a></div>' +
    '<button class="masuk" type="button">MASUK</button>' +
    '<div class="foot">Belum memiliki akun? <a href="#" onclick="return false">Hubungi Admin</a></div>';
};

// if 3D cannot start (no WebGL, blocked file), never leave the loading screen up
(function () {
  const fail = () => { const L = document.getElementById('load'); if (L) { L.innerHTML = 'Tampilan 3D tidak bisa dimuat di perangkat ini. Coba buka di Chrome atau Edge terbaru.'; setTimeout(() => { L.style.opacity = 0; setTimeout(() => L.remove(), 900); }, 2500); } };
  addEventListener('error', e => { if (/WebGL|import|module/i.test(String(e.message))) fail(); });
  addEventListener('unhandledrejection', fail);
})();
