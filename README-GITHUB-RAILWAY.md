v6.2 - PERBAIKAN GOOGLE LOGIN + ANIMASI TIKTOK + UI v6.0
Penyebab v6.1: server.js TIDAK punya rute /api/config, padahal web memanggilnya untuk minta GOOGLE_CLIENT_ID. Server menjawab HTML/404, web menganggap Client ID kosong -> pesan merah. Variabel di Railway sudah benar, bukan salah kamu.
Perbaikan v6.2: server.js ditambah /api/config + /api/debug-google. loginGoogle diperkuat.
Cara cek setelah upload: buka https://datapenerapan-tatakelolakerja.up.railway.app/api/config - harus muncul JSON {"googleClientId":"...apps.googleusercontent.com","hasGoogleClientId":true}. Kalau masih muncul halaman Login/HTML, Deploy Railway belum selesai - tunggu sampai Deploy Sukses, lalu refresh (Incognito).
Upload: ekstrak ZIP, upload SEMUA file termasuk server.js + public/index.html + public/logo_D_A.png ke GitHub Replace, tunggu Railway Deploy selesai, buka Incognito. Cek Versi 6.2 di bawah tombol Masuk.
