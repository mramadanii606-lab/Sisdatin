DATA PENERAPAN - v3.2 Google Login Benar-benar Jalan
FIX: Tombol Google tidak lagi alert. Kalau GOOGLE_CLIENT_ID belum diisi, tampil tulisan kecil di bawah tombol Google, bukan popup. Kalau sudah diisi, tombol Google asli dari Google muncul dan bisa klik pilih akun Gmail.

CARA AKTIFKAN GOOGLE (5 menit, sekali saja):
1. Buka console.cloud.google.com (login Gmail kamu) > Create Project > Nama: SISDATIN > Create
2. Menu kiri: APIs & Services > OAuth consent screen > User Type: External > Create > isi App name: DATA PENERAPAN TATA KELOLA, User support email: email kamu, Developer email: email kamu > Save and Continue sampai selesai (tidak perlu isi scope/test user)
3. Menu: APIs & Services > Credentials > Create Credentials > OAuth client ID > Application type: Web application > Name: SISDATIN Web
4. Authorized JavaScript origins > ADD URI: https://web-production-66c048b3.up.railway.app
5. Authorized redirect URIs > ADD URI: https://web-production-66c048b3.up.railway.app/auth/google/callback
6. Create > Copy Client ID (yang panjang, berakhir .apps.googleusercontent.com)
7. Buka Railway > project > service web > Variables > New Variable > Name: GOOGLE_CLIENT_ID, Value: paste Client ID > Deploy / Redeploy
8. Buka web lagi > Refresh > tombol Google asli muncul > klik > pilih akun Gmail > langsung masuk.

Sambil menunggu itu, Daftar / Login Email langsung jalan. Akun demo: Admin admin@disnaker.go.id / admin123, Perusahaan perusahaan@contoh.com / perusahaan123.
Upload: GitHub mramadanii606-lab/Sisdatin > Upload semua file di ZIP ini > Commit Replace > tunggu ACTIVE.
