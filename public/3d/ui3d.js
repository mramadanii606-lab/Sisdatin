// v9.1: kit 3D untuk elemen HTML landing (huruf timbul, slab tebal, miring ikut kursor, transisi huruf/kata)
(function () {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 900;
  // huruf timbul: n lapisan di belakang + muka depan dengan huruf terpisah untuk animasi
  function txt(el, n = 8, step = 1.1, d = 0) {
    const t = el.textContent.trim(); el.textContent = ''; el.setAttribute('aria-label', t);
    const w = document.createElement('span'); w.className = 'u3t'; w.setAttribute('aria-hidden', 'true'); w.style.setProperty('--d', d + 'ms');
    for (let i = n; i > 0; i--) { const s = document.createElement('span'); s.className = 'ly'; s.textContent = t; const k = i / n;
      s.style.transform = 'translateZ(' + (-i * step) + 'px)'; s.style.color = 'color-mix(in srgb, var(--ts1) ' + Math.round((1 - k) * 100) + '%, var(--ts2))'; w.appendChild(s); }
    const f = document.createElement('span'); f.className = 'fr';
    [...t].forEach((c, i) => { const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', i); s.textContent = c === ' ' ? ' ' : c; f.appendChild(s); });
    w.appendChild(f); el.appendChild(w); return w;
  }
  // slab: sisi tebal dari lapisan, muka berkilau, isi melayang di depan
  function slab(el, n = 9, step = 1.4, keepHTML) {
    el.classList.add('u3s', 'u3');
    const inner = document.createElement('span'); inner.className = 'tx';
    while (el.firstChild) inner.appendChild(el.firstChild);
    const sh = document.createElement('i'); sh.className = 'sh'; el.appendChild(sh);
    for (let i = n; i > 0; i--) { const s = document.createElement('i'); s.className = 'sd'; s.style.transform = 'translateZ(' + (-i * step) + 'px)'; s.style.filter = 'brightness(' + (0.55 + (1 - i / n) * .5) + ')'; el.appendChild(s); }
    const fc = document.createElement('i'); fc.className = 'fc'; el.appendChild(fc); el.appendChild(inner);
    return inner;
  }
  // miring mengikuti kursor; diam-diam bergoyang pelan agar sisi tebal terlihat
  const tilts = [];
  function tilt(el, max = 16, base = [8, -10]) { tilts.push({ el, max, base, hx: 0, hy: 0, on: false }); const o = tilts[tilts.length - 1];
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); o.hx = (e.clientX - r.left) / r.width - .5; o.hy = (e.clientY - r.top) / r.height - .5; o.on = true; });
    el.addEventListener('pointerleave', () => { o.on = false; }); }
  let gx = 0, gy = 0; addEventListener('pointermove', e => { gx = e.clientX / innerWidth - .5; gy = e.clientY / innerHeight - .5; });
  function loop(t) { tilts.forEach((o, i) => { const s = Math.sin(t / 1600 + i) * 3;
      const rx = o.on ? -o.hy * o.max : o.base[0] - gy * 6 + s * .5, ry = o.on ? o.hx * o.max : o.base[1] + gx * 10 + s;
      o.el.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)' + (o.on ? ' translateZ(10px)' : ''); });
    if (!RM) requestAnimationFrame(loop); }

  // menu atas
  document.querySelectorAll('nav .lk a').forEach((a, i) => { const w = txt(a, 6, 1, i * 60); a.classList.add('u3'); tilt(a, 22, [10, 0]); setTimeout(() => w.classList.add('in'), 400); });
  // tombol MASUK
  const ms = document.querySelector('nav .ms'); if (ms) { const t = slab(ms, 8, 1.3); txt(t, 0); tilt(ms, 20, [12, -12]); }
  // pil SISTEM DATA TENAGA KERJA
  const pill = document.querySelector('#s0 .pill'); if (pill) { const t = slab(pill, 6, 1.2); const w = txt(t, 4, .8); const d = document.createElement('span'); d.className = 'dot'; t.prepend(d); tilt(pill, 18, [10, -14]); setTimeout(() => w.classList.add('in'), 700); }
  // paragraf utama: tiap kata berputar masuk
  const lead = document.querySelector('#s0 .lead'); if (lead) { const words = lead.textContent.trim().split(/\s+/); lead.setAttribute('aria-label', lead.textContent.trim());
    lead.innerHTML = words.map((w, i) => '<span class="w" style="--i:' + i + '" aria-hidden="true">' + (/^(resmi|ketenagakerjaan|Transparan,|terintegrasi,|berdaya)$/.test(w) ? '<b class="hl">' + w + '</b>' : w) + '</span>').join(' ');
    slab(lead, 10, 1.6); tilt(lead, 10, [8, -12]); }
  // tombol MASUK DASHBOARD dan LIHAT PANDUAN (dan tombol masuk di bagian statistik)
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const book = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 1 2-2h13"/></svg>';
  document.querySelectorAll('.cta button').forEach((b, i) => { const t = slab(b, 10, 1.5); const w = txt(t, 0); t.insertAdjacentHTML('beforeend', b.classList.contains('a') ? arrow : book); tilt(b, 22, [12, i % 2 ? -6 : -14]); });
  // kartu bagian: judul besar timbul + ikon kotak 3D
  const IC = {
    s1: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V5l7-2v18M11 8h7v13M3 21h18M7 8h1M7 12h1M7 16h1M14 12h1M14 16h1"/></svg>',
    s2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9a2 2 0 0 1 4 0v2"/></svg>',
    s3: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="19" r="2"/><path d="M6 6l4 4M18 6l-4 4M6 18l4-4M18 18l-4-4"/></svg>',
    s4: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5c3-1 6-1 10 1v14c-4-2-7-2-10-1V5zM22 5c-3-1-6-1-10 1v14c4-2 7-2 10-1V5z"/></svg>',
    s5: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>' };
  const TT = { s1: 'Isi Sendiri, Kapan Saja', s2: 'Aman & Terlindungi', s3: 'Satu Sistem Terhubung', s4: 'Buku Panduan 3D', s5: 'Statistik Langsung' };
  document.querySelectorAll('section .card').forEach(c => { if (c.classList.contains('blk')) { const wr = document.createElement('div'); wr.className = 'blk'; c.classList.remove('blk'); c.before(wr); wr.appendChild(c); }
    const id = c.closest('section').id; const sm = c.querySelector('small');
    if (sm && TT[id]) { const h = document.createElement('b'); h.className = 'ttl'; h.textContent = TT[id]; sm.after(h); }
    if (IC[id]) c.insertAdjacentHTML('afterbegin', '<span class="ico3" aria-hidden="true">' + IC[id] + '</span>');
    slab(c, 12, 1.6); tilt(c, 8, [6, -10]);
    const h = c.querySelector('.ttl'); if (h) { const w = txt(h, 7, 1.1); new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { w.classList.remove('in'); void w.offsetWidth; w.classList.add('in'); } }), { threshold: .5 }).observe(c); } });
  document.querySelectorAll('.blk').forEach(b => b.classList.add('u3'));
  if (!RM) requestAnimationFrame(loop);
  window.UI3 = { txt, slab, tilt };
})();
