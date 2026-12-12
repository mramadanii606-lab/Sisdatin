// Shared page logic for the 3D city landings: sections, scroll stage, pointer, loader, toast, steps
(function () {
  const steps = [['Masuk dengan Google', 'Pakai email perusahaan, akun dibuat otomatis.'], ['Lengkapi Profil', 'Nama, alamat, bidang usaha, jumlah tenaga kerja.'], ['Unggah Dokumen', 'PP/PKB, LKS Bipartit, Skala Upah, BPJS, WLKP.'], ['Pantau Status', 'Ikuti verifikasi sampai LAYAK.']];
  const st = document.getElementById('steps'); if (st) st.innerHTML = steps.map((s, k) => '<div class="st"><b>0' + (k + 1) + '</b><div>' + s[0] + '<span>' + s[1] + '</span></div></div>').join('');
  const secs = [...document.querySelectorAll('section')];
  const io = new IntersectionObserver(es => es.forEach(e => { const on = e.isIntersecting && e.intersectionRatio > .4; e.target.classList.toggle('in-sec', on);
    if (on) document.querySelectorAll('nav .lk a').forEach(a => { const h = a.getAttribute('href'), id = e.target.id; a.classList.toggle('on', h === '#' + id || (h === '#s1' && /s[123]/.test(id))); }); }), { threshold: [0, .4, .7] });
  secs.forEach(s => io.observe(s));
  document.querySelectorAll('nav .lk a').forEach(a => a.onclick = e => { e.preventDefault(); document.querySelector(a.getAttribute('href')).scrollIntoView({ behavior: 'smooth' }); });
  const UI = window.UI = { mx: 0, my: 0, ease: x => x * x * (3 - 2 * x) };
  let tx = 0, ty = 0;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; });
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; tx = Math.max(-.5, Math.min(.5, e.gamma / 40)); ty = Math.max(-.5, Math.min(.5, (e.beta - 45) / 60)); });
  (function f() { UI.mx += (tx - UI.mx) * .05; UI.my += (ty - UI.my) * .05; requestAnimationFrame(f); })();
  UI.stage = () => { const y = scrollY + innerHeight * .5; let s = 0; secs.forEach((el, i) => { if (i) s += Math.min(1, Math.max(0, (y - el.offsetTop + innerHeight * .35) / (innerHeight * .7))); }); return s; };
  addEventListener('scroll', () => { const h = document.getElementById('hint'); if (h) h.style.opacity = scrollY > 40 ? 0 : 1; }, { passive: true });
  const lb = document.getElementById('lb');
  UI.loader = { step: p => { if (lb) lb.style.width = p + '%'; }, done: () => { const L = document.getElementById('load'); if (L) { L.style.opacity = 0; setTimeout(() => L.remove(), 800); } } };
  setTimeout(UI.loader.done, 20000);
  addEventListener('error', e => { if (/WebGL|import|module/i.test(String(e.message))) { const L = document.getElementById('load'); if (L) L.textContent = 'Tampilan 3D tidak bisa dimuat di perangkat ini.'; } });
  let tt; UI.toast = m => { let el = document.querySelector('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); } el.textContent = m; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2200); };
  // Sisdatin: tombol masuk membuka halaman login di halaman induk
  const toLogin = () => { try { if (parent !== window) parent.postMessage({ s90: 'login' }, location.origin); else location.href = '/login'; } catch (e) { location.href = '/login'; } };
  document.querySelectorAll('[data-login],.ms').forEach(b => b.onclick = e => { e.preventDefault(); toLogin(); });
  document.querySelectorAll('[data-go]').forEach(b => b.onclick = e => { e.preventDefault(); const t = document.querySelector(b.getAttribute('data-go')); if (t) t.scrollIntoView({ behavior: 'smooth' }); });
})();
