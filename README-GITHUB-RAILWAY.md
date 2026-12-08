# SISDATIN v2 - GitHub + Railway

PERUBAHAN v2:
- Hapus kolom No BPJS di Form Perusahaan (BPJS hanya di Syarat Kelayakan)
- Struktur Skala Upah: Nomor Dokumen -> Nomor SK Penetapan, Tanggal Dokumen -> Tanggal SK Penerapan
- BPJS: Input NPP (Nomor Pendaftaran Perusahaan) -> otomatis tampil program JKK/JKM/JHT/JP/JKP + jumlah orang per program + validasi total pekerja
- Rekap Excel: kolom baru NPP, JKK, JKM, JHT, JP, JKP, Total BPJS + total per program di bawah tabel

# SISDATIN - GitHub + Railway

## 1. Upload ke GitHub
1. Buka github.com > New repository > Nama: sisdatin > Public > Create
2. Di komputer: download ZIP ini, ekstrak
3. Terminal di folder sisdatin:
   git init
   git add .
   git commit -m "SISDATIN v1 - upload aktif"
   git branch -M main
   git remote add origin https://github.com/USERNAME-KAMU/sisdatin.git
   git push -u origin main
   (Ganti USERNAME-KAMU dengan username GitHub kamu)

Cara tanpa terminal: di halaman repo GitHub > Add file > Upload files > drag semua file di ZIP ini > Commit.

## 2. Deploy ke Railway (VPS-nya Railway)
1. Buka railway.app > Login dengan GitHub
2. New Project > Deploy from GitHub repo > Pilih repo sisdatin
3. Railway otomatis deteksi Node.js (dari package.json + railway.json), jalankan npm start
4. Tunggu status Active. Klik project > Settings > Generate Domain (atau Add Custom Domain)
5. Buka domain itu -> SISDATIN jalan. Cek /api/health harus tampil {ok:true}

## 3. Cek Upload 100%
1. Form > Klik Upload Dokumen di kartu PP/PKB > Pilih PDF dari HP/laptop
2. Harus muncul Terupload + Lihat File
3. Kirim > Rekap > Lihat Dokumen > Lihat File Asli -> PDF kebuka
4. File tersimpan di folder /uploads di Railway (lihat di Deploy Logs / Volume)

## Penting - Railway + File Upload
Railway tanpa Volume: file di /uploads bisa hilang saat redeploy. Agar file awet:
- Railway project > + New > Volume > Mount Path: /app/uploads (atau /app/data sesuai Dockerfile) > Attach ke service sisdatin
- Atau untuk jangka panjang pakai S3 / Cloudflare R2 untuk file, dan Railway hanya untuk app + database.
- Untuk tahap awal / demo dinas, Volume sudah cukup.

## File penting
- server.js = backend Express + Multer (max 5MB, PDF/JPG/PNG/DOC/DOCX)
- public/index.html = frontend SISDATIN (form, alamat berjenjang, 4 upload/kolom, rekap, filter, verifikasi)
- railway.json = config deploy Railway
- data/perusahaan.json = database JSON awal (kosong)
