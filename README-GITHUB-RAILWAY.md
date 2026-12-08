v4.6 - FIX PASSWORD MASUK URL + POPUP BREACH CHROME - FINAL
PENYEBAB: <form> + name= bikin browser kirim login lewat GET, password masuk URL (?sisdatin-...=admin123), halaman reload, login batal. Chrome baca admin123 di URL -> popup 'password found in data breach' karena admin123 password bocor.
FIX: <form> DIHAPUS TOTAL, name= DIHAPUS, tombol type=button, pengaman cegah submit + bersihkan URL lama. Password TIDAK PERNAH masuk URL lagi.
PASSWORD ADMIN BARU (kuat, tidak bocor): SISDATIN-TanjabBarat#2026! - Email tetap admin@disnaker.go.id. Password lama admin123 SUDAH TIDAK BERLAKU.
PENTING: Hapus riwayat browser yang ada URL berisi admin123 (Ctrl+Shift+Del) karena password lama sempat terekam di URL.
Upload: GitHub Replace, tunggu ACTIVE, Incognito / Ctrl+Shift+R. Ini upload terakhir untuk masalah login.
