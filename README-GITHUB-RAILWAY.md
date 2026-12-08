# DATA PENERAPAN TATA KELOLA KERJA YANG LAYAK - v3 GitHub + Railway

## Perubahan v3
- Nama baru: DATA PENERAPAN TATA KELOLA KERJA YANG LAYAK PADA PERUSAHAAN - Dinas Tenaga Kerja Kab. Tanjung Jabung Barat. Tahun dihapus, tulisan Railway dihapus.
- Login split kiri biru gradient + logo D, kanan form. Daftar dulu baru bisa masuk. Login Google + Email.
- Dashboard Admin: Verifikasi, Rekap, Pengguna Terdaftar (lihat siapa saja yang sudah buat akun, cari, filter Google/Email, Nonaktifkan/Aktifkan).
- Dashboard Perusahaan: Status Kepatuhan %, dokumen sendiri saja, catatan admin.
- Mode Gelap / Terang: tombol di kanan atas, tersimpan di localStorage.
- PP dan PKB dipisah: PP = Nomor SK Pengesahan + Tanggal SK Pengesahan. PKB = Nomor SK Pendaftaran + Tanggal SK Pendaftaran. Isi salah satu cukup.
- Struktur Skala Upah: Nomor SK Penetapan + Tanggal SK Penerapan.
- BPJS: NPP + program JKK/JKM/JHT/JP/JKP + jumlah orang per program, validasi total pekerja, rekap Excel 6 kolom baru.
- Efek gaya video Figma: sidebar, kartu muncul satu per satu (fade-up), grafik batang tumbuh dari bawah, donut, count-up, font Plus Jakarta Sans.

## Akun Demo
Admin: admin@disnaker.go.id / admin123
Perusahaan: perusahaan@contoh.com / perusahaan123

## Google Login - Setup (wajib dari akun Google kamu)
1. console.cloud.google.com > Buat Project SISDATIN
2. APIs & Services > Credentials > Create OAuth Client ID
3. Authorized JavaScript origins: https://web-production-66c048b3.up.railway.app
4. Authorized redirect URIs: https://web-production-66c048b3.up.railway.app/auth/google/callback
5. Copy Client ID > Railway > Variables > GOOGLE_CLIENT_ID = ... > Redeploy
Tanpa ini, tombol Google tampil tapi belum aktif. Login Email langsung jalan.

## Cara Upload ke GitHub
1. Ekstrak ZIP ini
2. Buka github.com/mramadanii606-lab/Sisdatin > Add file > Upload files > drag semua file > Commit (Replace)
3. Railway auto-deploy 1-2 menit, tunggu ACTIVE.

## Volume Railway
Mount Path: /app/uploads - sudah dibuat di v1, jangan hapus, jangan klik Wipe volume.
