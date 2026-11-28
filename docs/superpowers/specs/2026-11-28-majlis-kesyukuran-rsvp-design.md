# Majlis Kesyukuran — RSVP Page (Design)

## Intent
Tetamu (keluarga + kawan-kawan) dijemput ke majlis kesyukuran. Mereka buka satu link, isi RSVP, dan jawapan terus masuk ke Google Sheet dalam Google Drive tuan rumah. Rasa macam Google Form, tapi reka bentuk cantik ("wow"). Tarikh majlis dekat (5 Dis 2026), jadi mesti siap dan dihebah cepat.

## Event facts (from user)
- Tajuk: **Majlis Kesyukuran**
- Tarikh: Sabtu, 5 Disember 2026
- Masa: 11:00 pagi – 5:00 petang (MYT, UTC+8)
- Lokasi: 19, Jalan Elektron U16/96A, Denai Alam, 40160 Shah Alam, Selangor
- Fokus kenduri kesyukuran sahaja. **Jangan sebut "akikah" di mana-mana** (sembelihan dibuat di luar negara; tiada kambing dalam menu).

## Goals
- Satu halaman, bahasa Melayu, mobile-first (kebanyakan tetamu buka dari WhatsApp).
- Seksyen: hero (tajuk, tarikh, countdown) → butiran (masa, lokasi) → peta → borang RSVP → mesej terima kasih.
- Peta: pin tepat rumah baharu (pautan Google Maps/Waze daripada pengguna; jika belum ada, guna carian alamat dan beri amaran bahawa pin belum disahkan) — Google Maps embed (tanpa API key) + butang "Buka di Google Maps" dan "Waze".
- Butang "Tambah ke Kalendar" (Google Calendar link + fail .ics).
- Borang: nama, no. telefon, hadir/tidak hadir, bilangan dewasa, bilangan kanak-kanak (hanya jika hadir), ucapan/doa (pilihan).
- **Notis "Rumah Baru" (tambahan pengguna):** tuan rumah baru berpindah. Ramai tetamu pernah ke rumah lama di taman yang sama (Denai Alam), jadi laman mesti jelas memberitahu bahawa majlis di **rumah baharu**, bukan rumah lama. Notis ditunjuk di hero (jalur menonjol), di seksyen lokasi (alamat penuh, no. 19 ditebalkan), di sebelah peta, dan dalam panel terima kasih. Teks rujukan: "Kami sudah berpindah! Majlis ini di rumah baharu kami, BUKAN rumah lama. Walaupun masih dalam Denai Alam, sila pastikan anda ikut alamat dan pin di bawah." Alamat rumah lama tidak ditulis.
- Setiap hantaran jadi satu baris dalam Google Sheet (cap masa, nama, telefon, status, dewasa, kanak-kanak, jumlah, ucapan).
- Sheet ada baris ringkasan (jumlah hadir) supaya tuan rumah nampak kiraan kepala.

## Non-goals / anti-goals
- Tiada login, tiada pangkalan data lain, tiada bayaran.
- Tiada perkataan "akikah"; tiada menu/kambing disebut.
- Bukan sistem pengurusan tetamu penuh (tiada edit selepas hantar, tiada email automatik).
- Gagal senyap = kegagalan: tetamu mesti nampak mesej jelas jika hantaran gagal.

## Approaches considered
- **A. Laman custom + Google Sheet + Apps Script web app — DIPILIH oleh pengguna.** Paling fleksibel dan kemas; kos: pengguna paste skrip dan Deploy sekali (~3 minit).
- B. Laman custom hantar ke Google Form tersembunyi — tiada skrip tapi rapuh, kurang kawalan.
- C. Embed Google Form — mudah tapi tak capai rupa "wow".

## Design decisions
- Output: `kenduri/index.html` (satu fail, CSS + JS inline, tiada build step) dalam repo ini, berasingan daripada `index.html` SWJ sedia ada. Skrip: `kenduri/apps-script/Code.gs`, plus `kenduri/README.md` langkah deploy.
- Hantaran: `fetch` POST (`text/plain`, mode `no-cors`) ke URL Apps Script; ada honeypot anti-spam dan butang dilumpuhkan semasa menghantar. URL skrip disimpan sebagai satu pemalar di atas fail JS (diisi selepas deploy).
- Gaya (call saya): krim hangat + hijau sage/zaitun + aksen emas; tajuk fon serif elegan, badan sans bersih; corak geometri Islamik halus; animasi masuk lembut; countdown ke 5 Dis 2026 11:00 MYT. Semua boleh diubah selepas pengguna nampak hasil.
- Nama tuan rumah: tidak diberi, jadi tidak dipaparkan dahulu (satu pemalar `HOST_NAME` untuk diisi kemudian).
- Google Sheet dicipta dalam Drive pengguna melalui penyambung Drive/Sheets; kod skrip disediakan untuk pengguna paste dan Deploy (Execute as: Me, Access: Anyone).
- Hosting: Netlify (percuma), URL dikongsi melalui WhatsApp.

## Left to the builder
- Palet dan fon tepat, copywriting jemputan (BM, nada mesra-formal), susun atur butang, kes tepi borang (nombor telefon Malaysia, had bilangan), ujian pada skrin telefon, dan memastikan peta serta kalendar berfungsi.
