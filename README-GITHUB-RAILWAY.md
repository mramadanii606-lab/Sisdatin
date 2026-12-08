v4.5 - FIX LOGIN BERHASIL TAPI TETAP DI LOGIN + HILANGKAN BAYANGAN & PW OTOMATIS
PENYEBAB 1 (fatal): v4.4 pakai #app{display:none !important}. !important mengalahkan JS, jadi login berhasil tapi Dashboard tetap sembunyi. FIX: !important DIHAPUS untuk display #auth/#app.
PENYEBAB 2: Placeholder 'admin@disnaker.go.id' dan 'Masukkan password Anda' dikira isi beneran, padahal kosong. + Chrome autofill isi otomatis + bayangan fokus hitam. FIX: Placeholder diganti 'Tulis email di sini' / 'Tulis password di sini', autocomplete OFF, value dikosongkan saat load, autofill kuning dimatikan, semua box-shadow dihapus, ikon mata tetap 👁️ (tidak jadi 🙈/monyet).
Login Admin: KETIK manual admin@disnaker.go.id / admin123 (jangan andalkan yang abu-abu).
Upload: GitHub Replace, tunggu ACTIVE, Incognito / Ctrl+Shift+R.
