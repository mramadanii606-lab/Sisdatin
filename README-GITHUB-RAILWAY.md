v4.3 - FIX WEB TIDAK BISA DIKLIK + MATA PASSWORD BERFUNGSI
PENYEBAB: #loginOverlay (layar 'Memuat Dashboard...') menutupi seluruh layar dan tidak hilang kalau script Google lambat/gagal. Semua klik tertahan di bawahnya.
FIX: Overlay DIHAPUS TOTAL + pengaman otomatis buang overlay dalam 1 detik + CSS pointer-events:auto untuk semua tombol.
MATA PASSWORD: toggleEye dipindah ke PALING ATAS <body> jadi selalu ada walau script lain gagal. Klik mata: password jadi teks biasa (mata jadi 🙈), klik lagi: balik jadi titik-titik (mata jadi 👁️). Berlaku di Login (Password) + Daftar (Password & Buat Password).
Tetap ada: History API tombol <- -> Chrome, tombol Kembali di dalam web, 1 login tanpa peran, Admin otomatis, NPP hapus dari Daftar, Google tanpa popup.
Upload: GitHub Replace, tunggu ACTIVE, Incognito / Ctrl+Shift+R.
