# FuwaStream

Pemutar musik bergaya Spotify dengan 8 sumber lagu, lirik, dan tanpa lagu ganda.

## Pasang di GitHub Pages
1. Buat repo baru, lalu unggah semua isi folder ini (termasuk folder `.github`).
2. Buka **Settings → Pages → Source: GitHub Actions**.
3. Push ke cabang `main`. Situs aktif di `https://USERNAME.github.io/NAMA-REPO/`.

Jalankan lokal: `python3 -m http.server 8080` lalu buka `http://localhost:8080`.

## Dua mode
**Mode langsung (bawaan).** Browser memanggil API publik sendiri (`direct.js`). Semua permintaan terlihat di tab Network, dan tidak ada cara menyembunyikannya dari situs statis. Kunci Jamendo/Napster disimpan di browser pengguna, tidak ada di kode.

**Mode proxy (menyembunyikan URL API dan kunci).**
1. Cloudflare Dashboard → Workers → Create → tempel isi `worker.js` → Deploy.
2. Settings → Variables and Secrets: `TOKEN_KEY` (teks acak panjang, secret), `ALLOW_ORIGIN` = `https://USERNAME.github.io`, opsional `JAMENDO_ID` dan `NAPSTER_KEY`.
3. Isi `config.js`: `window.FUWA={proxy:'https://nama.akun.workers.dev'};` lalu push.
4. Workflow otomatis tidak mempublikasikan `direct.js`, sehingga halaman tidak memuat satu pun URL API sumber. Tautan audio dan gambar berupa token terenkripsi yang kedaluwarsa.

Domain Worker kustom (bukan `workers.dev`): tambahkan domainnya ke `connect-src` di meta CSP `index.html`.

## Keamanan
- CSP ketat, tanpa skrip inline, tanpa event handler inline, referrer dimatikan, `noindex` dan `robots.txt`.
- Data suka/riwayat dari penyimpanan lokal divalidasi, hanya URL https yang diputar.
- Deezer di mode langsung memakai JSONP (menjalankan skrip dari api.deezer.com). Di mode proxy risiko ini hilang.
- Batasi laju lewat Cloudflare (Security → WAF → Rate limiting rules) agar Worker tidak disalahgunakan.
