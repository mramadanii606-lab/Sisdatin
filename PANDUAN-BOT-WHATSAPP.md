# Panduan Bot WhatsApp Admin Disnaker (v9.1)

Bot hanya aktif kalau **5 variabel WA_ di Railway terisi semua**. Kalau ada yang kosong, bot mati dan web tetap jalan seperti biasa.

## A. Siapkan akun Meta (sekali saja)

1. Buka **business.facebook.com** → buat akun bisnis atas nama Disnaker.
2. Buka **developers.facebook.com** → My Apps → **Create App** → pilih jenis **Business** → tambahkan produk **WhatsApp**.
3. Menu **WhatsApp → API Setup** → **Add phone number**. Pakai nomor HP khusus bot yang **belum terpasang di aplikasi WhatsApp/WA Business**. Verifikasi dengan kode SMS.
   - Salin **Phone number ID** → nanti jadi `WA_PHONE_ID`.
4. **Business Settings → Users → System users** → Add (peran Admin) → **Assign assets**: pilih app ini + akun WhatsApp, beri Full control.
   - **Generate new token** → pilih app → izin `whatsapp_business_messaging` dan `whatsapp_business_management` → masa berlaku **Never**. Salin → `WA_TOKEN`.
5. **App settings → Basic** → **App Secret** (klik Show) → `WA_APP_SECRET`.
6. **WhatsApp Manager → Payment settings**: tambahkan metode bayar (wajib untuk pesan template; 1.000 pesan layanan/bulan tetap gratis).
7. **App settings → Basic**: isi Privacy Policy URL (boleh alamat situs ini), lalu ubah app ke mode **Live**.

## B. Isi variabel di Railway

| Nama | Isi |
|---|---|
| `WA_TOKEN` | token permanen langkah A4 |
| `WA_PHONE_ID` | Phone number ID langkah A3 |
| `WA_APP_SECRET` | App Secret langkah A5 |
| `WA_VERIFY_TOKEN` | kata rahasia bebas buatan Anda, contoh `disnaker-wa-2026-xyz` |
| `WA_ADMIN_NUMBERS` | nomor HP admin, pisah koma. Boleh `0812...` atau `62812...` |

Opsional: `WA_TEMPLATE` (default `dokumen_baru_disnaker`), `WA_TEMPLATE_LANG` (default `id`), `WA_API_VERSION` (default `v24.0`).

Simpan → Railway deploy ulang. Cek `https://domain-anda/api/wa/status` harus `{"aktif":true}`.

## C. Daftarkan webhook

1. developers.facebook.com → app → **WhatsApp → Configuration** → Webhook → **Edit**.
2. Callback URL: `https://domain-anda/api/wa/webhook`
3. Verify token: sama persis dengan `WA_VERIFY_TOKEN`.
4. **Verify and save** → di daftar Webhook fields, **Subscribe** baris `messages`.

## D. Buat template notifikasi

WhatsApp Manager → **Message templates → Create template**:

- Kategori: **Utility**
- Nama: `dokumen_baru_disnaker`
- Bahasa: **Indonesian**
- Body:
  ```
  Ada dokumen baru di aplikasi Disnaker dari {{1}}: {{2}}. Total menunggu verifikasi: {{3}} dokumen. Tekan tombol di bawah untuk membuka antrian.
  ```
  Contoh isi saat diajukan: `PT Sinar Tungkal` · `PP, BPJS` · `5`
- Tombol: **Quick reply** → teks `Lihat antrian`

Tunggu status **Approved** (biasanya menit sampai 1 hari).

## E. Coba

1. Dari HP admin, kirim **menu** ke nomor bot.
2. Muncul tombol Antrian / Rekap / Bantuan.
3. Upload dokumen dari akun perusahaan → sekitar 2 menit kemudian admin dapat notifikasi.

## Cara kerja notifikasi

- Upload beberapa dokumen dari 1 perusahaan digabung jadi 1 pesan (jeda 2 menit).
- Kalau admin chat ke bot dalam 24 jam terakhir: pesan biasa dengan tombol (masuk kuota gratis).
- Kalau belum: dikirim lewat template (aturan WhatsApp, ada biaya kecil per pesan).
- Tips: admin kirim "menu" ke bot tiap pagi agar notifikasi seharian lewat pesan biasa.

## Perintah

| Ketik / tekan | Hasil |
|---|---|
| MENU | menu utama |
| ANTRIAN | 10 dokumen menunggu verifikasi, terlama dulu |
| CARI nama | status 6 dokumen satu perusahaan |
| REKAP | ringkasan angka + file Excel |
| Lihat file | bot kirim file dokumen |
| Terima | status jadi Terverifikasi |
| Tolak | bot minta alasan → status Ditolak + alasan |
| BATAL | batalkan penolakan yang belum diberi alasan |

## Keamanan

- Hanya nomor di `WA_ADMIN_NUMBERS` yang dilayani. Nomor lain diabaikan tanpa balasan.
- Setiap pesan masuk dicek tanda tangan Meta. Pesan palsu ditolak.
- Tombol lama tidak berlaku kalau dokumen sudah diganti perusahaan atau sudah diputuskan.
- Semua aksi tercatat di `data/wa-log.json` (nomor, waktu, dokumen, keputusan).
