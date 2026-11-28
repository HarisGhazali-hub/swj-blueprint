# RSVP Majlis Kesyukuran

Laman jemputan + RSVP. Setiap RSVP masuk ke Google Sheet **"RSVP Majlis Kesyukuran"** dalam Google Drive anda:
https://docs.google.com/spreadsheets/d/1DwNFgqjouXNtPYC_QqzL3jWoe7QMSbVw0mflBFSneak/edit

- Tab **RSVP**: satu baris bagi setiap tetamu.
- Tab **Ringkasan**: jumlah respons, keluarga hadir, dewasa, kanak-kanak dan JUMLAH TETAMU (dikira automatik).

## Langkah 1: Aktifkan penerima RSVP (3 minit, sekali sahaja)

1. Buka Sheet di atas → menu **Extensions → Apps Script**.
2. Padam kod contoh, kemudian paste seluruh isi `apps-script/Code.gs`. Tekan ikon **Save**.
3. Tekan **Deploy → New deployment**. Pada ikon gear, pilih **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Tekan **Deploy**, kemudian **Authorize access**. Pilih akaun anda. Kalau keluar "Google hasn't verified this app", tekan **Advanced → Go to … (unsafe)**. Ini selamat kerana skrip ini milik anda sendiri.
5. Salin **Web app URL** (bermula `https://script.google.com/macros/s/…/exec`).
6. Tampal URL itu dalam `rsvp.js` pada baris `var SCRIPT_URL = '';`.

## Langkah 2: Terbitkan laman

**Cara paling mudah: Netlify Drop**
1. Buka https://app.netlify.com/drop (log masuk atau daftar percuma).
2. Seret fail-fail ini ke dalam kotak: `index.html`, `rsvp.js`, `majlis-kesyukuran.ics`, `og.jpg`.
   Fail `netlify-upload.zip` sudah mengandungi semuanya; unzip dan seret foldernya.
3. Anda akan dapat link seperti `https://nama-rawak.netlify.app`. Tukar nama di **Site configuration → Change site name** (cth: `kenduri-denai-alam`).

## Tetapan pilihan dalam `rsvp.js`
- `HOST_NAME`: nama tuan rumah untuk dipaparkan di bawah jemputan (cth: `'Keluarga Haris'`). Kosongkan untuk tidak paparkan.

## Ujian
```
node --test kenduri/rsvp.test.js kenduri/apps-script/Code.test.js
```
