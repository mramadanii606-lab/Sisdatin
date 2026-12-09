v7.7 - BACA ISI FILE (TEKS+OCR) + WLKP + SINKRON + PANAH CHROME + LOGO 2 BARIS + EFEK SEMUA TOMBOL + HP v7.6
LOGO: Dinas Tenaga Kerja (baris atas) / Kabupaten Tanjung Jabung Barat (baris bawah). Tidak ada lagi 'Tanjab Barat'.
FILE: PDF, Word (.doc/.docx), Excel (.xls/.xlsx), JPG/PNG. Maks 10MB.
BACA ISI: Lapis 1 baca teks langsung (PDF via pdf.js, Word via mammoth, Excel via SheetJS). Lapis 2 kalau PDF hasil scan / JPG yang isinya gambar -> OCR via Tesseract (ind+eng) jadi teksnya tetap kebaca. Setelah dibaca: Nomor + Tanggal terisi otomatis ke kolomnya. Kalau isi terdeteksi beda kolom (misal file PKB di kolom PP) -> kotak merah PERINGATAN, TIDAK disimpan.
SIMPAN & SINKRON: tersimpan per akun di localStorage sisdatin-docs-v2 + sisdatin-data, tetap ada walau refresh. Langsung terbaca di Verifikasi (Menunggu Verifikasi), Status Saya (progress naik), Dashboard (ring + Dokumen Terbaru + Aktivitas Terbaru). Admin melihat upload perusahaan di Verifikasi dan mengubah status Terverifikasi / Perlu Perbaikan.
WLKP: kartu baru Wajib Lapor Ketenagakerjaan Di Perusahaan di Syarat Kelayakan, Kolom 1 Nomor Pelaporan, Kolom 2 Tanggal Wajib Lapor Kembali, ikut terhitung progress.
PANAH CHROME: setiap pindah menu pushState ke /dashboard, /form, /verifikasi, /status, /rekap - panah kiri/kanan Chrome kini berfungsi (kembali/maju). Refresh tidak menghilangkan data.
EFEK TOMBOL: semua tombol ada ripple saat diklik, Upload loading berputar + bar progres Membaca isi file..., Simpan pop sukses + bunyi, Hapus/salah goyang + bunyi error.
HP v7.6 tetap: sidebar laci.
Upload: ekstrak ZIP, upload SEMUA file termasuk public/landing-hero.webp + bg-login.webp + index.html + logo + server.js ke GitHub Replace, tunggu Railway Deploy selesai, buka Incognito. Cek Versi 7.7. Butuh internet untuk pustaka OCR/teks pertama kali (CDN).
