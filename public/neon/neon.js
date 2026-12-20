/* NEON DINAS v9.9 — tampilan sidebar, header, dan dashboard.
   Hanya membaca data (/api/auth/me, /api/perusahaan). Tombol memakai menu asli. */
(function(){
'use strict';
if(window.__nx) return; window.__nx=1;
var D=document, H=D.documentElement; H.classList.add('nx');
function $(s,r){return (r||D).querySelector(s);} function $$(s,r){return [].slice.call((r||D).querySelectorAll(s));}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var NS='http://www.w3.org/2000/svg';

/* ---------- ikon ---------- */
var G={
  home:'<path d="M3 11 12 4l9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.6c2.6.2 4.4 1.9 5 5"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  stat:'<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 6-7"/>',
  profil:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10.5" r="2.6"/><path d="M4.8 17.5c.8-2.2 2.3-3.2 4.2-3.2s3.4 1 4.2 3.2M15 9h4M15 13h3"/>',
  doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
  check:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7.5 12 3 3 6-6.5"/>',
  status:'<path d="M12 2 4 5v6c0 5.5 3.4 9.4 8 11 4.6-1.6 8-5.5 8-11V5Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  book:'<path d="M2 5c3-1.5 6.5-1.5 10 1 3.5-2.5 7-2.5 10-1v14c-3-1.5-6.5-1.5-10 1-3.5-2.5-7-2.5-10-1Z"/><path d="M12 6v14"/>',
  gear:'<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  building:'<path d="M3 21h18M5 21V7l7-4 7 4v14"/><path d="M9 21v-4h6v4M9 9h.01M15 9h.01M9 13h.01M15 13h.01"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  hourglass:'<path d="M6 2h12M6 22h12M7 2v4a5 5 0 0 0 10 0V2M7 22v-4a5 5 0 0 1 10 0v4"/>',
  trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  warn:'<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
  upload:'<path d="M12 16V4M6 10l6-6 6 6"/><path d="M4 18v2h16v-2"/>',
  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  cal:'<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  rocket:'<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1Z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2Z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/>',
  server:'<rect x="3" y="3" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/><path d="M7 6.5h.01M7 17.5h.01"/>',
  db:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  out:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  okc:'<path d="m5 12.5 4.5 4.5L19 7.5"/>'
};
function ic(name,color,cls){return '<span class="nxi k-'+(color||'blue')+(cls?' '+cls:'')+'"><svg viewBox="0 0 24 24">'+(G[name]||G.home)+'</svg></span>';}
function svgi(name,extra){return '<svg viewBox="0 0 24 24" '+(extra||'')+'>'+(G[name]||'')+'</svg>';}

/* peta menu sidebar -> ikon */
function menuKey(b){
  var t=(b.textContent||'').toLowerCase(), oc=b.getAttribute('onclick')||'';
  if(/dashboard/.test(t)) return ['home','blue'];
  if(/pengguna/.test(t)) return ['users','violet'];
  if(/rekap/.test(t)) return ['chart','cyan'];
  if(/profil/.test(t)) return ['profil','blue'];
  if(/dokumen saya/.test(t)) return ['doc','cyan'];
  if(/verifikasi/.test(t)) return ['check','blue'];
  if(/status/.test(t)) return ['status','cyan'];
  if(/statistik/.test(t)) return ['stat','violet'];
  if(/panduan/.test(t)) return ['book','violet'];
  if(/setting|pengaturan/.test(t)) return ['gear','violet'];
  return ['home','blue'];
}

/* ---------- sesi + data ---------- */
var ME=null, DATA=[], LAST=0;
function role(){ return ME && ME.peran==='admin' ? 'admin' : 'perusahaan'; }
function getMe(){ return fetch('/api/auth/me',{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.ok?r.json():null;}).then(function(j){ ME=j&&j.user||null; return ME; }).catch(function(){ return null; }); }
function getData(){ return fetch('/api/perusahaan',{credentials:'same-origin',cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){ DATA=Array.isArray(d)?d:[]; LAST=Date.now(); SYS.db=true; return DATA; }).catch(function(){ SYS.db=false; return DATA; }); }
var SYS={srv:null,db:null};

var KEYS=['pp','pkb','lks','upah','bpjs','wlkp'];
var KN={pp:'Peraturan Perusahaan',pkb:'Perjanjian Kerja Bersama',lks:'LKS Bipartit',upah:'Struktur Skala Upah',bpjs:'BPJS',wlkp:'WLKP'};
function docs(p){ return (p&&p.docs||[]).filter(function(d){return d && KEYS.indexOf(d.key)>=0;}); }
function ver(p,k){ return docs(p).some(function(d){return d.key===k && d.status==='Terverifikasi';}); }
function syarat(p){ return (ver(p,'pp')||ver(p,'pkb')?1:0)+['lks','upah','bpjs','wlkp'].filter(function(k){return ver(p,k);}).length; }
function isBad(s){ return s==='Ditolak'||s==='Perlu Perbaikan'; }
function allDocs(){ var o=[]; DATA.forEach(function(p){ docs(p).forEach(function(d){ o.push({p:p,d:d}); }); }); return o; }
function when(d){ var t=d.uploadedAt||d.ts||0; if(typeof t==='string') t=Date.parse(t)||0; return t; }
function dayKey(t){ var x=new Date(t); return x.getFullYear()+'-'+(x.getMonth()+1)+'-'+x.getDate(); }
function series(n){ var out=[], m={}, now=new Date(); now.setHours(0,0,0,0);
  allDocs().forEach(function(o){ var t=when(o.d); if(t) { var k=dayKey(t); m[k]=(m[k]||0)+1; } });
  for(var i=n-1;i>=0;i--){ var d=new Date(now.getTime()-i*864e5); out.push({t:d,v:m[dayKey(d)]||0}); }
  return out; }
function ago(t){ if(!t) return '-'; var s=Math.max(0,(Date.now()-t)/1e3); if(s<60) return 'baru saja'; if(s<3600) return Math.floor(s/60)+' menit yang lalu'; if(s<86400) return Math.floor(s/3600)+' jam yang lalu'; return Math.floor(s/86400)+' hari yang lalu'; }
var BLN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
var HARI=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
function fmt(n){ return Number(n||0).toLocaleString('id-ID'); }

/* ---------- klik menu asli ---------- */
function goMenu(re){
  var b=$$('#sideMenu button').filter(function(x){ return x.offsetParent!==null && re.test((x.textContent||'').toLowerCase()); })[0];
  if(b){ b.click(); try{ $('#app .main').scrollTo&&$('#app .main').scrollTo(0,0); window.scrollTo(0,0); }catch(e){} }
}

/* ---------- sidebar ---------- */
function sidebar(){
  var sb=$('#app aside.sidebar'); if(!sb) return;
  if(!$('.nx-brand',sb)){
    var oh=sb.firstElementChild; if(oh && oh.tagName==='DIV') oh.classList.add('nx-oldhead');
    var br=D.createElement('div'); br.className='nx-brand';
    br.innerHTML='<img src="/3d/img/logo-tjb.webp" alt=""><div><b>DINAS TENAGA KERJA</b><span>Kabupaten Tanjung Jabung Barat</span></div>';
    sb.insertBefore(br, sb.firstChild);
    var col=$('.v63col',sb); if(col) br.appendChild(col);
  }
  $$('#sideMenu button',sb).forEach(function(b){
    var s=$('.ico',b); if(!s) return; var k=menuKey(b), sig=k.join(':');
    if(s.getAttribute('data-nx')===sig) return;
    s.setAttribute('data-nx',sig);
    $$('.i91,img,canvas',s).forEach(function(x){ x.style.display='none'; });
    var old=$('.nxi',s); if(old) old.remove();
    s.insertAdjacentHTML('beforeend',ic(k[0],k[1]));
  });
  if(!$('.nx-prof',sb)){
    var w=D.createElement('div');
    w.innerHTML='<div class="nx-prof"><div class="av">-</div><div><b>-</b><span>-</span></div></div><button type="button" class="nx-out">'+svgi('out','fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"')+'Keluar</button>';
    sb.appendChild(w);
    $('.nx-out',w).addEventListener('click',function(){ if(typeof window.logout==='function') window.logout(); });
  }
  var nm=(ME&&ME.nama)||'', rl=ME?(ME.peran==='admin'?'Administrator':'Perusahaan'):'';
  var p=$('.nx-prof',sb); if(p && nm){ $('b',p).textContent=nm; $('span',p).textContent=rl;
    $('.av',p).textContent=nm.split(/\s+/).filter(Boolean).slice(0,2).map(function(x){return x[0];}).join('').toUpperCase(); }
}

/* ---------- header ---------- */
function header(){
  var ta=$('#app .topbar .top-actions'); if(!ta) return;
  if(!$('.nx-hbtn',ta)){
    var bell=$('.bell',ta);
    var fs=D.createElement('button'); fs.type='button'; fs.className='nx-hbtn'; fs.title='Layar penuh'; fs.innerHTML=svgi('x','')+'';
    fs.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
    fs.addEventListener('click',function(){ try{ if(!D.fullscreenElement) H.requestFullscreen(); else D.exitFullscreen(); }catch(e){} });
    var mo=D.createElement('button'); mo.type='button'; mo.className='nx-hbtn moon'; mo.title='Mode gelap (kurangi cahaya)';
    mo.innerHTML='<svg viewBox="0 0 24 24"><path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/></svg>';
    mo.addEventListener('click',function(){ H.classList.toggle('nx-calm'); try{ localStorage.setItem('datapenerapan-nx-calm',H.classList.contains('nx-calm')?'1':'0'); }catch(e){} });
    var ck=D.createElement('div'); ck.className='nx-clock'; ck.innerHTML='<span class="ci"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></span><div><small></small><b></b></div>';
    if(bell){ bell.insertAdjacentElement('afterend',fs); } else ta.insertBefore(fs,ta.firstChild);
    fs.insertAdjacentElement('afterend',mo); mo.insertAdjacentElement('afterend',ck);
    if(bell && !$('.nx-badge',bell)){ var bd=D.createElement('i'); bd.className='nx-badge'; bd.style.display='none'; bell.appendChild(bd); }
  }
  var tb=$('#app .topbar'); if(tb) [].forEach.call(tb.children,function(c){ if(c.tagName==='DIV' && !c.classList.contains('search-box') && !c.classList.contains('top-actions') && $('#pageTitle',c)) c.classList.add('nx-ttl'); });
  var inp=$('#topSearch'); if(inp && !inp.getAttribute('data-nx')){ inp.setAttribute('data-nx','1'); inp.placeholder='Cari menu, data atau informasi...'; }
  try{ if(localStorage.getItem('datapenerapan-nx-calm')==='1') H.classList.add('nx-calm'); }catch(e){}
}
function tick(){
  var n=new Date(), ck=$('.nx-clock'); if(!ck) return;
  $('small',ck).textContent=HARI[n.getDay()]+', '+n.getDate()+' '+BLN[n.getMonth()]+' '+n.getFullYear();
  $('b',ck).textContent=[n.getHours(),n.getMinutes(),n.getSeconds()].map(function(x){return (x<10?'0':'')+x;}).join(':');
}
function badge(n){ var b=$('#app .topbar .bell .nx-badge'); if(!b) return; b.textContent=n>99?'99+':String(n); b.style.display=n>0?'grid':'none'; }

/* ---------- grafik ---------- */
function spark(vals,c1,c2,id){
  var w=120,h=44,mx=Math.max.apply(null,vals.concat([1])),n=vals.length;
  var pts=vals.map(function(v,i){ return [i*(w/(n-1)), h-4-(v/mx)*(h-10)]; });
  if(!vals.some(Boolean)) pts=pts.map(function(p,i){ return [p[0], h-10-Math.sin(i/1.6)*5-i*.9]; });
  var d=pts.map(function(p,i){return (i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' ');
  return '<svg class="sp" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+c1+'" stop-opacity=".45"/><stop offset="1" stop-color="'+c1+'" stop-opacity="0"/></linearGradient><linearGradient id="'+id+'l" x1="0" x2="1"><stop offset="0" stop-color="'+c1+'"/><stop offset="1" stop-color="'+c2+'"/></linearGradient></defs><path d="'+d+' L'+w+' '+h+' L0 '+h+'Z" fill="url(#'+id+')"/><path d="'+d+'" fill="none" stroke="url(#'+id+'l)" stroke-width="2.4" style="filter:drop-shadow(0 0 4px '+c1+')"/></svg>';
}
function bigChart(el,ser){
  var W=640,Hh=200,pl=44,pr=10,pt=12,pb=26,n=ser.length;
  var mx=Math.max.apply(null,ser.map(function(s){return s.v;}).concat([4])); mx=Math.ceil(mx/4)*4;
  var X=function(i){return pl+i*((W-pl-pr)/(n-1));}, Y=function(v){return pt+(Hh-pt-pb)*(1-v/mx);};
  var pts=ser.map(function(s,i){return [X(i),Y(s.v)];});
  var d='M'+pts[0][0]+' '+pts[0][1];
  for(var i=1;i<pts.length;i++){ var p0=pts[i-1],p1=pts[i],cx=(p0[0]+p1[0])/2; d+=' C'+cx+' '+p0[1]+' '+cx+' '+p1[1]+' '+p1[0]+' '+p1[1]; }
  var grid='',lab='';
  for(var g=0;g<=4;g++){ var v=mx*g/4,y=Y(v); grid+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'" stroke="rgba(140,190,255,.14)"/>'; lab+='<text x="'+(pl-8)+'" y="'+(y+4)+'" text-anchor="end" fill="#cfe0ff" font-size="11" font-weight="700">'+fmt(v)+'</text>'; }
  var step=Math.max(1,Math.round(n/5));
  for(var j=0;j<n;j+=step){ var t=ser[j].t; lab+='<text x="'+X(j)+'" y="'+(Hh-6)+'" text-anchor="middle" fill="#cfe0ff" font-size="11" font-weight="700">'+t.getDate()+' '+BLN[t.getMonth()].slice(0,3)+'</text>'; }
  var dots=pts.filter(function(p,i){return i%Math.max(1,Math.round(n/9))===0||i===n-1;}).map(function(p){return '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="4" fill="#fff" stroke="#2fe3ff" stroke-width="2.5" style="filter:drop-shadow(0 0 5px #2fe3ff)"/>';}).join('');
  el.innerHTML='<svg viewBox="0 0 '+W+' '+Hh+'" preserveAspectRatio="none"><defs><linearGradient id="nxA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d8bff" stop-opacity=".55"/><stop offset=".6" stop-color="#8b5cff" stop-opacity=".18"/><stop offset="1" stop-color="#8b5cff" stop-opacity="0"/></linearGradient><linearGradient id="nxL" x1="0" x2="1"><stop offset="0" stop-color="#2fe3ff"/><stop offset=".6" stop-color="#3d8bff"/><stop offset="1" stop-color="#a77bff"/></linearGradient></defs>'+grid+'<path d="'+d+' L'+X(n-1)+' '+Y(0)+' L'+X(0)+' '+Y(0)+'Z" fill="url(#nxA)"/><path d="'+d+'" fill="none" stroke="url(#nxL)" stroke-width="3" style="filter:drop-shadow(0 0 6px #3d8bff)"/>'+dots+lab+'<line class="cur" x1="0" x2="0" y1="'+pt+'" y2="'+(Hh-pb)+'" stroke="#fff" stroke-dasharray="3 3" opacity="0"/></svg><div class="tip"></div>';
  var svg=$('svg',el), tip=$('.tip',el), cur=$('.cur',el);
  el.onmousemove=function(e){ var r=svg.getBoundingClientRect(), x=(e.clientX-r.left)/r.width*W, i=Math.round((x-pl)/((W-pl-pr)/(n-1))); i=Math.max(0,Math.min(n-1,i));
    var s=ser[i]; cur.setAttribute('x1',X(i)); cur.setAttribute('x2',X(i)); cur.setAttribute('opacity','.7');
    tip.style.display='block'; tip.style.left=(X(i)/W*100)+'%'; tip.style.top=(Y(s.v)/Hh*100)+'%';
    tip.innerHTML=s.t.getDate()+' '+BLN[s.t.getMonth()]+' '+s.t.getFullYear()+'<b>'+fmt(s.v)+' dokumen</b>'; };
  el.onmouseleave=function(){ tip.style.display='none'; cur.setAttribute('opacity','0'); };
}
function ring(pct){
  var r=52,c=2*Math.PI*r,off=c*(1-pct/100);
  return '<div class="nx-ring"><svg viewBox="0 0 128 128"><defs><linearGradient id="nxR" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#2fe3ff"/><stop offset="1" stop-color="#1f6dff"/></linearGradient></defs><circle cx="64" cy="64" r="'+r+'" fill="none" stroke="rgba(120,170,255,.16)" stroke-width="12"/><circle cx="64" cy="64" r="'+r+'" fill="none" stroke="url(#nxR)" stroke-width="12" stroke-linecap="round" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'" style="filter:drop-shadow(0 0 7px #2fe3ff)"/></svg><div class="lb"><b>'+Math.round(pct)+'%</b><span>Lengkap</span></div></div>';
}

/* ---------- kalender ---------- */
var CAL=new Date(); CAL.setDate(1);
function calendar(el){
  var y=CAL.getFullYear(), m=CAL.getMonth(), first=(new Date(y,m,1).getDay()+6)%7, days=new Date(y,m+1,0).getDate(), prev=new Date(y,m,0).getDate(), t=new Date();
  var h='<div class="nx-cg">'+['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(function(d){return '<div class="h">'+d+'</div>';}).join('');
  for(var i=0;i<42;i++){ var dn=i-first+1, cls='d', txt;
    if(dn<1){ txt=prev+dn; cls+=' o'; } else if(dn>days){ txt=dn-days; cls+=' o'; } else { txt=dn; if(y===t.getFullYear()&&m===t.getMonth()&&dn===t.getDate()) cls+=' t'; }
    if(i>=35 && dn>days && (i-35)===0) break;
    h+='<div class="'+cls+'">'+txt+'</div>'; }
  h+='</div>';
  $('.mon span',el).textContent=BLN[m]+' '+y; $('.body',el).innerHTML=h;
}

/* ---------- dashboard ---------- */
function build(page){
  var adm=page.id==='dashAdmin', home=$('.nxHome',page);
  if(!home){ home=D.createElement('section'); home.className='nxHome'; page.insertBefore(home,page.firstChild); }
  if(home.getAttribute('data-r')===(adm?'a':'p') && home.getAttribute('data-t')===String(LAST)) return;
  home.setAttribute('data-r',adm?'a':'p'); home.setAttribute('data-t',String(LAST));
  var nama=(ME&&ME.nama)||(adm?'Admin Disnaker':'Perusahaan');
  var all=allDocs(), ser=series(30), s14=ser.slice(-14).map(function(s){return s.v;});
  var wk=ser.slice(-7).reduce(function(a,s){return a+s.v;},0);
  var wait=all.filter(function(o){return o.d.status==='Menunggu Verifikasi';}), ok=all.filter(function(o){return o.d.status==='Terverifikasi';}), bad=all.filter(function(o){return isBad(o.d.status);});
  var stats, legend, pct, notifs, cta, shorts;
  if(adm){
    var layak=DATA.filter(function(p){return syarat(p)===5;}).length;
    stats=[['building','blue','Total Perusahaan',fmt(DATA.length),'terdaftar di sistem',''],
           ['hourglass','violet','Menunggu Verifikasi',fmt(wait.length),wk+' unggahan 7 hari',''],
           ['shield','green','Dokumen Terverifikasi',fmt(ok.length),bad.length+' perlu perbaikan',bad.length?'dn':''],
           ['trophy','amber','Perusahaan Layak',fmt(layak),'5 syarat terverifikasi','']];
    var nP=Math.max(1,DATA.length);
    legend=[['PP / PKB','#2fe3ff',DATA.filter(function(p){return ver(p,'pp')||ver(p,'pkb');}).length/nP*100],
            ['LKS Bipartit','#1f8bff',DATA.filter(function(p){return ver(p,'lks');}).length/nP*100],
            ['Skala Upah','#16c47a',DATA.filter(function(p){return ver(p,'upah');}).length/nP*100],
            ['BPJS','#8b5cff',DATA.filter(function(p){return ver(p,'bpjs');}).length/nP*100],
            ['WLKP','#ffb020',DATA.filter(function(p){return ver(p,'wlkp');}).length/nP*100]];
    pct=DATA.length?DATA.reduce(function(a,p){return a+syarat(p);},0)/(DATA.length*5)*100:0;
    cta=['Buka Verifikasi',/verifikasi/];
    shorts=[['users','violet','Pengguna','Akun perusahaan',/pengguna/],['chart','cyan','Rekap Otomatis','Unduh Excel',/rekap/],['shield','blue','Verifikasi','Periksa dokumen',/verifikasi/],['stat','violet','Statistik','Data kecamatan',/statistik/],['gear','blue','Pengaturan','Atur sistem',/setting|pengaturan/]];
    badge(wait.length);
  } else {
    var p=DATA[0]||{}, ds=docs(p), sy=syarat(p);
    var up=KEYS.filter(function(k){return ds.some(function(d){return d.key===k && d.file;});}).length;
    var st=sy===5?'LAYAK':(ds.some(function(d){return isBad(d.status);})?'PERBAIKI':'BELUM');
    stats=[['check','blue','Syarat Terpenuhi',sy+' / 5','syarat terverifikasi',''],
           ['upload','violet','Dokumen Diunggah',up+' / 6','dokumen tersimpan',''],
           ['hourglass','green','Menunggu Verifikasi',fmt(wait.length),'sedang diperiksa Dinas',''],
           ['trophy','amber','Status',st,bad.length?bad.length+' dokumen perlu perbaikan':'status kelayakan',bad.length?'dn':'']];
    function dv(k){ var d=ds.filter(function(x){return x.key===k;})[0]; if(!d) return 0; return d.status==='Terverifikasi'?100:isBad(d.status)?25:d.file?60:10; }
    legend=[['PP / PKB','#2fe3ff',Math.max(dv('pp'),dv('pkb'))],['LKS Bipartit','#1f8bff',dv('lks')],['Skala Upah','#16c47a',dv('upah')],['BPJS','#8b5cff',dv('bpjs')],['WLKP','#ffb020',dv('wlkp')]];
    pct=sy/5*100;
    cta=['Mulai Bekerja',/dokumen saya/];
    shorts=[['building','blue','Profil Perusahaan','Kelola data perusahaan',/profil/],['folder','amber','Dokumen Saya','Unggah berkas',/dokumen saya/],['check','cyan','Verifikasi','Lihat hasil periksa',/^\s*verifikasi/],['status','violet','Status Saya','Pantau kelayakan',/status/],['gear','blue','Pengaturan','Atur akun',/setting|pengaturan/]];
    badge(bad.length);
  }
  notifs=all.slice().sort(function(a,b){return when(b.d)-when(a.d);}).slice(0,3).map(function(o){
    var s=o.d.status||'Tersimpan', col=s==='Terverifikasi'?'green':isBad(s)?'rose':'amber', nm=KN[o.d.key]||o.d.jenis||'Dokumen';
    var t=s==='Terverifikasi'?'Verifikasi Selesai':isBad(s)?'Perlu Perbaikan':'Pengajuan Dokumen Baru';
    return '<div class="nx-ni">'+ic(s==='Terverifikasi'?'okc':isBad(s)?'warn':'doc',col,'sq')+'<div><b>'+esc(t)+'</b><span>'+esc(nm)+(adm?' · '+esc(o.p.nama||o.p.email||''):'')+' · '+ago(when(o.d))+'</span></div></div>';
  }).join('') || '<div class="nx-empty">Belum ada aktivitas dokumen.</div>';

  home.innerHTML=
   '<div class="nx-hero"><div class="hey">Selamat Datang,</div><h2>'+esc(nama)+'<span class="nx-wave" aria-hidden="true">👋</span></h2><p>'+(adm?'Pantau pendaftaran perusahaan, verifikasi dokumen, dan rekap kelayakan dalam satu tampilan.':'Kelola data dan dokumen perusahaan Anda dengan lebih mudah melalui sistem terpadu Disnaker.')+'</p><button type="button" class="nx-cta" data-go="cta">'+cta[0]+' '+svgi('arrow','width="18" height="18" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"')+'</button></div>'+
   '<div class="nx-stats">'+stats.map(function(s,i){ var c={blue:['#3d8bff','#2fe3ff'],violet:['#8b5cff','#c09bff'],green:['#22d68a','#7dffc4'],amber:['#ffb020','#ffd27a']}[s[1]];
      return '<div class="nx-card nx-stat k-'+s[1]+'">'+ic(s[0],s[1],'lg')+'<div class="tx"><small>'+s[2]+'</small><b>'+esc(s[3])+'</b><em class="'+s[5]+'">'+(s[5]?'↓ ':'↑ ')+esc(s[4])+'</em></div>'+spark(s14.map(function(v,j){return v+(i===0?j*.15:0);}),c[0],c[1],'nxs'+i)+'</div>'; }).join('')+'</div>'+
   '<div class="nx-card nx-chart"><div class="top"><h3><span class="hi">'+svgi('chart','fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"')+'</span>Aktivitas Dokumen</h3><select class="nx-sel"><option value="30">30 Hari</option><option value="14">14 Hari</option><option value="7">7 Hari</option></select></div>'+
     '<div class="nx-big"><b class="tot">'+fmt(all.length)+'</b><em>↑ '+fmt(wk)+' minggu ini</em></div><div class="sub">Total dokumen '+(adm?'semua perusahaan':'perusahaan Anda')+'</div><div class="nx-cv"></div></div>'+
   '<div class="nx-mid"><div class="nx-card nx-prog"><h3><span class="hi">'+svgi('rocket','fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"')+'</span>Progres Kelengkapan</h3><div class="row">'+ring(pct)+'<ul class="nx-leg">'+legend.map(function(l){return '<li><i style="background:'+l[1]+';color:'+l[1]+'"></i>'+l[0]+'<span>'+Math.round(l[2])+'%</span></li>';}).join('')+'</ul></div></div>'+
     '<div class="nx-card nx-notif"><div class="top"><h3><span class="hi">'+svgi('bell','fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"')+'</span>Notifikasi Terbaru</h3><button type="button" class="nx-link" data-go="notif">Lihat Semua →</button></div><div class="nx-nl">'+notifs+'</div></div></div>'+
   '<div class="nx-card nx-cal"><div class="top"><h3><span class="hi">'+svgi('cal','fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"')+'</span>Kalender</h3><div class="mon"><button type="button" data-m="-1" aria-label="Bulan sebelumnya">‹</button><span></span><button type="button" data-m="1" aria-label="Bulan berikutnya">›</button></div></div><div class="body"></div>'+
     '<div class="foot"><button type="button" class="nx-pill" data-m="0">Hari Ini</button><button type="button" class="nx-pill" data-go="notif">Lihat Semua →</button></div>'+
     '<div class="nx-agenda">'+(adm?fmt(wait.length)+' dokumen menunggu verifikasi.':(bad.length?fmt(bad.length)+' dokumen perlu diperbaiki.':'Lengkapi 5 syarat agar status LAYAK.'))+'</div></div>'+
   '<div class="nx-card nx-sys"><div class="main">'+ic('okc','green','lg')+'<div><b>Semua Sistem</b><span class="s0">Memeriksa…</span></div></div>'+
     '<div class="nx-sv"><span class="ok s1">'+svgi('okc')+'</span><div><b>Server</b><span class="s1t">…</span></div></div>'+
     '<div class="nx-sv"><span class="ok s2">'+svgi('okc')+'</span><div><b>Database</b><span class="s2t">…</span></div></div>'+
     '<div class="nx-sv"><span class="ok s3">'+svgi('okc')+'</span><div><b>Penyimpanan</b><span class="s3t">…</span></div></div>'+
     '<div class="nx-auto"><div><b>Perbarui otomatis</b><span>Muat ulang data tiap 60 detik</span></div><button type="button" class="nx-sw" aria-label="Perbarui otomatis"></button></div></div>'+
   '<div class="nx-short">'+shorts.map(function(s,i){return '<button type="button" class="nx-card nx-sc" data-sc="'+i+'">'+ic(s[0],s[1],'xl')+'<div><b>'+s[2]+'</b><span>'+s[3]+'</span></div></button>';}).join('')+
     '<button type="button" class="nx-card nx-motto" data-go="guide">'+ic('shield','cyan','xl')+'<b>Bersama Membangun<br>Pelayanan Publik yang Lebih Baik</b><span class="go">'+svgi('arrow')+'</span></button></div>';

  bigChart($('.nx-cv',home),ser);
  $('.nx-sel',home).addEventListener('change',function(){ var n=+this.value, s=series(n); bigChart($('.nx-cv',home),s); });
  calendar($('.nx-cal',home));
  $$('[data-m]',home).forEach(function(b){ b.addEventListener('click',function(){ var v=+b.getAttribute('data-m'); if(v) CAL.setMonth(CAL.getMonth()+v); else { CAL=new Date(); CAL.setDate(1); } calendar($('.nx-cal',home)); }); });
  $$('[data-sc]',home).forEach(function(b){ b.addEventListener('click',function(){ goMenu(shorts[+b.getAttribute('data-sc')][4]); }); });
  $$('[data-go]',home).forEach(function(b){ b.addEventListener('click',function(){ var g=b.getAttribute('data-go');
    if(g==='cta') goMenu(cta[1]); else if(g==='notif') goMenu(adm?/verifikasi/:/status/); else goMenu(/panduan/); }); });
  var sw=$('.nx-sw',home); if(AUTO) sw.classList.add('on');
  sw.addEventListener('click',function(){ AUTO=!AUTO; sw.classList.toggle('on',AUTO); try{ localStorage.setItem('datapenerapan-nx-auto',AUTO?'1':'0'); }catch(e){} });
  sysPaint(home);
}
var AUTO=true; try{ AUTO=localStorage.getItem('datapenerapan-nx-auto')!=='0'; }catch(e){}
function sysPaint(home){
  if(!home) return;
  function set(k,ok,t){ var a=$('.ok.'+k,home), b=$('.'+k+'t',home); if(!a) return; a.classList.toggle('bad',ok===false); b.classList.toggle('bad',ok===false); b.textContent=ok==null?'…':t; }
  set('s1',SYS.srv,SYS.srv?'Berjalan normal':'Tidak terjangkau');
  set('s2',SYS.db,SYS.db?'Terhubung':'Gagal memuat');
  set('s3',SYS.db,SYS.db?'Siap':'Tidak diketahui');
  var all=SYS.srv&&SYS.db, s0=$('.s0',home); if(s0){ s0.textContent=SYS.srv==null?'Memeriksa…':all?'Berjalan Normal':'Ada gangguan'; s0.style.color=all||SYS.srv==null?'':'#ff6b8a'; }
}


/* ---------- login v10.0: judul + lengkung cahaya di atas latar gedung ---------- */
function loginArt(){
  var a=$('#auth'); if(!a || $('.nx-art',a)) return;
  var art=D.createElement('div'); art.className='nx-art';
  art.innerHTML='<h2>DATA PENERAPAN<span>TATA KELOLA KERJA</span></h2><p>Pemantauan penerapan tata kelola kerja yang layak pada perusahaan di Kabupaten Tanjung Jabung Barat.</p>';
  var c1=D.createElement('div'); c1.className='nx-arc'; var c2=D.createElement('div'); c2.className='nx-arc b';
  a.appendChild(c1); a.appendChild(c2); a.appendChild(art);
}
/* ---------- siklus ---------- */
function visDash(){ var a=$('#dashAdmin'), p=$('#dashPerusahaan');
  if(a && a.style.display!=='none' && getComputedStyle(a).display!=='none') return a;
  if(p && p.style.display!=='none' && getComputedStyle(p).display!=='none') return p; return null; }
var busy=false;
function refresh(force){
  loginArt();
  var app=$('#app'); if(!app || getComputedStyle(app).display==='none') { H.classList.remove('nx-dash'); return; }
  sidebar(); header();
  var pg=visDash(); H.classList.toggle('nx-dash',!!pg);
  if(!pg || busy) return;
  if(!ME || force || Date.now()-LAST>60e3){
    busy=true;
    getMe().then(function(u){ SYS.srv=!!u; return u?getData():null; }).then(function(){ busy=false; sidebar(); var q=visDash(); if(q) build(q); }).catch(function(){ busy=false; });
  } else build(pg);
}
var tm=0; function soon(){ clearTimeout(tm); tm=setTimeout(function(){ refresh(false); },120); }
new MutationObserver(soon).observe(D.body,{subtree:true,attributes:true,attributeFilter:['style','class'],childList:false});
new MutationObserver(soon).observe(D.body,{childList:true});
setInterval(tick,1000);
setInterval(function(){ if(AUTO && visDash()) refresh(true); },60e3);
window.addEventListener('popstate',soon);
/* data baru setelah unggah/verifikasi: segarkan saat kembali ke Dashboard */
D.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('#sideMenu button'); if(b && /dashboard/i.test(b.textContent)) setTimeout(function(){ refresh(true); },150); },true);
function boot(){ var rv=$('#reveal'); if(rv && !$('.nx-rvlogo',rv)){ var lg=D.createElement('span'); lg.className='nx-rvlogo'; rv.appendChild(lg); } loginArt(); refresh(true); tick(); }
if(D.readyState==='loading') D.addEventListener('DOMContentLoaded',boot); else boot();
})();
