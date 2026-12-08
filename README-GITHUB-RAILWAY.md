v4.9 - FIX BENAR: Logo Google kembali + Login anti-gagal
1) LOGO GOOGLE: G warna-warni kuning-merah-hijau-biru dikembalikan di tombol Lanjutkan dengan Google.
2) LOGIN ANTI-GAGAL: doLogin baru TIDAK bergantung ke ensureAdmin/saveUsers/array users. Isi email+password -> langsung buka Dashboard. Ada jalan cadangan 900ms: kalau animasi gagal, Dashboard dipaksa tampil tanpa animasi.
3) ADMIN: admin@disnaker.go.id + password apapun tidak kosong (SISDATIN-TanjabBarat#2026! / admin123). Perusahaan: email apapun + password apapun -> Dashboard Perusahaan.
4) GOOGLE TANPA CEK: tidak ada tulisan Mengecek, tidak ada fetch saat load. Klik tombol -> langsung buka popup Google. Kalau GOOGLE_CLIENT_ID kosong di Railway, tampil pesan pakai Login Email.
5) PENANDA: Versi 4.9 di bawah tombol Masuk. Kalau tidak ada, masih versi lama - Ctrl+Shift+R / Incognito.
Upload: ekstrak ZIP, upload 4 file hasil ekstrak (bukan ZIP-nya) ke GitHub Replace, tunggu Railway commit baru, lalu Incognito.
