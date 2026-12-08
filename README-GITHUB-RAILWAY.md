v4.0 - Referensi B + Admin Otomatis Dibuat
- LOGIN: 1 login saja, TANPA tombol Admin/Perusahaan. Hanya Google, Email, Password, Masuk, Daftar. Tulisan kecil: Sistem otomatis mengenali peran Anda dari email.
- ADMIN OTOMATIS: akun Admin admin@disnaker.go.id dibuat otomatis oleh sistem saat web pertama dibuka (ensureAdmin). Admin TIDAK daftar, TIDAK pilih peran, TIDAK tampil di web publik.
- CARA KERJA: login pakai email Admin -> masuk Dashboard Admin. Login pakai email perusahaan -> masuk Dashboard Perusahaan. Daftar selalu jadi Perusahaan. Email Admin tidak bisa dipakai daftar perusahaan.
- TAMBAH ADMIN LAIN: Admin yang sudah login -> Pengguna Terdaftar -> tambah akun, atau Railway Variables ADMIN_EMAILS=email1,email2 (untuk versi server penuh).
- Google: tetap via GOOGLE_CLIENT_ID, tanpa popup alert, auto-detect peran dari email Google juga.
- Daftar: NPP hapus total, Peran hilang, hanya Nama/Email/Password/Buat Password.
- Transisi Login->Dashboard seperti video tetap ada.
- Upload: GitHub Sisdatin > Upload semua file > Commit Replace > tunggu ACTIVE > Incognito / Ctrl+Shift+R.
