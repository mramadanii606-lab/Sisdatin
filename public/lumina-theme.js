/* Lumina presentation enhancements. Does not replace existing application handlers or data. */
(function(){
  'use strict';
  var icons={
    dashAdmin:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    dashPerusahaan:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    users:'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>',
    rekap:'<path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 6-7"/>',
    verif:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    form:'<path d="M4 21V5l8-2 8 2v16"/><path d="M8 9h8M8 13h8M8 17h5M2 21h20"/>',
    status:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    default:'<circle cx="12" cy="12" r="9"/><path d="M12 7v10M7 12h10"/>'
  };
  function iconify(){document.querySelectorAll('#sideMenu button').forEach(function(b){var s=b.querySelector('.ico');if(!s||s.dataset.lumina==='1')return;var key=b.getAttribute('data-page')||'default';s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(icons[key]||icons.default)+'</svg>';s.dataset.lumina='1';});}
  function addHero(page){if(!page||page.querySelector(':scope > .lumina-hero'))return;var hero=document.createElement('section');hero.className='lumina-hero';hero.innerHTML='<div class="eyebrow">Sistem Informasi Terpadu</div><h2>Ruang kerja digital yang lebih cerdas.</h2><p>Pantau kelengkapan dokumen, aktivitas perusahaan, dan proses verifikasi dalam satu tampilan terpadu.</p><a href="#" onclick="showPage(\'form\');return false">Mulai Bekerja <span aria-hidden="true">→</span></a>';page.insertBefore(hero,page.firstChild);}
  function enhance(){iconify();var admin=document.getElementById('dashAdmin'),company=document.getElementById('dashPerusahaan');if(admin&&getComputedStyle(admin).display!=='none')addHero(admin);if(company&&getComputedStyle(company).display!=='none')addHero(company);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enhance);else enhance();
  var mo=new MutationObserver(function(){enhance();});mo.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['style','class']});
  window.addEventListener('load',enhance);setTimeout(enhance,700);setTimeout(enhance,1800);
})();
