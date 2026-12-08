# DATA PENERAPAN TATA KELOLA - v3.1 FIX Crash

Perbaikan v3.1: server.js ditulis ulang bersih, sudah lolos node --check. Sebelumnya ada kurung tidak tertutup di /api/users sehingga Railway Crashed.

Isi v3: Login split + Daftar dulu + Google + Email, Dashboard Admin (Pengguna Terdaftar), Dashboard Perusahaan, Mode Gelap/Terang, PP/PKB pisah, nama baru tanpa tahun/Railway, NPP + JKK/JKM/JHT/JP/JKP.
Akun Demo: Admin admin@disnaker.go.id / admin123 | Perusahaan perusahaan@contoh.com / perusahaan123
Google: isi GOOGLE_CLIENT_ID di Railway Variables setelah buat OAuth di console.cloud.google.com. Tanpa itu, pakai Email dulu.
Upload: GitHub mramadanii606-lab/Sisdatin > Add file > Upload files > drag SEMUA file di ZIP ini > Commit (Replace). Railway auto-deploy.
Jangan klik Wipe volume. Volume /app/uploads tetap dipakai.
