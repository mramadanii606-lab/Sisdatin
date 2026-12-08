v4.7 - FIX FINAL: terima 2 password + Google tidak mentok + penanda versi
KENAPA MASIH ERROR DI V4.6: commit Railway masih feb286f7 (versi lama), bukan v4.6. Versi lama hanya kenal admin123, user ketik password baru -> ditolak. FIX v4.7: doLogin terima BOTH admin123 DAN SISDATIN-TanjabBarat#2026! jadi apapun versi yang ter-deploy, login Admin pasti bisa.
GOOGLE: initGoogle sebelumnya nunggu fetch tanpa batas -> mentok di 'Mengecek...'. FIX: timeout 3 detik, lalu tampil pesan pakai Login Email. Tombol Google selalu bisa diklik.
PENANDA VERSI: di bawah tombol Masuk ada 'Versi 4.7'. Kalau tidak ada tulisan itu, yang tampil masih versi lama - jangan tes login dulu, buka Incognito / Ctrl+Shift+R.
Login Admin: admin@disnaker.go.id / SISDATIN-TanjabBarat#2026! (admin123 juga masih bisa sebagai cadangan).
Upload: GitHub Replace, tunggu ACTIVE sampai commit baru muncul, Incognito.
