# Atlas Kehidupan

Dashboard visualisasi data berbasis web untuk mengeksplorasi populasi, harapan hidup, dan PDB per kapita di berbagai negara. Dibuat menggunakan **HTML, CSS, JavaScript murni, dan Chart.js 4.4.8** untuk tugas individu Visualisasi Data Berbasis Web.

- **Repository:** https://github.com/RasyidNafsyarie/atlas-kehidupan
- **Deployment Vercel:** [https://atlas-kehidupan.vercel.app](https://atlas-kehidupan.vercel.app)

## Tujuan

Memudahkan pembaca membandingkan kondisi antarwilayah, memahami perubahan harapan hidup sepanjang waktu, dan melihat distribusi populasi dalam dataset melalui satu halaman interaktif yang responsif.

## Dataset

Data berasal dari **Gapminder**, melalui [koleksi dataset publik Plotly](https://github.com/plotly/datasets/blob/master/gapminderDataFiveYear.csv). Salinan CSV asli disimpan di [`data/gapminder.csv`](data/gapminder.csv), sehingga aplikasi tidak perlu mengakses API atau CDN eksternal.

Dataset memuat **1.704 baris observasi, 142 negara, 5 benua, dan 12 tahun pengamatan**, yaitu 1952–2007 dengan interval lima tahun. Lihat juga [dokumentasi dataset Gapminder](https://github.com/jennybc/gapminder) dan [portal data Gapminder](https://www.gapminder.org/data/).

| Kolom       | Keterangan                                                                 |
| ----------- | -------------------------------------------------------------------------- |
| `country`   | Nama negara mengikuti sumber, dalam bahasa Inggris                         |
| `year`      | Tahun pengamatan                                                           |
| `pop`       | Jumlah penduduk, dalam jiwa                                                |
| `continent` | Benua: Asia, Europe, Africa, Americas, Oceania                             |
| `lifeExp`   | Harapan hidup saat lahir, dalam tahun                                      |
| `gdpPercap` | PDB per kapita, dolar internasional tersesuaikan PPP pada dataset historis |

Data ini bersifat historis dan tidak mewakili kondisi dunia terkini. Populasi yang ditampilkan merupakan jumlah negara dalam dataset, bukan seluruh populasi dunia. Rata-rata harapan hidup dan PDB dihitung **sederhana antarnegara tanpa bobot populasi**. Nilai PDB tidak boleh ditafsirkan sebagai dolar nominal atau kurs saat ini. Amerika Utara dan Selatan digabung sebagai Amerika sesuai sumber.

## Visualisasi

| Jenis          | Isi dan cara membaca                                                                                                                                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Line chart** | Tren rata-rata harapan hidup setiap benua sepanjang 1952–2007. Sumbu X adalah tahun, sumbu Y adalah harapan hidup (tahun). Garis putus-putus menandai tahun terpilih. Filter benua membatasi seri, sedangkan filter tahun mempertahankan seluruh tren.              |
| **Bar chart**  | Perbandingan rata-rata harapan hidup antar benua pada tahun terpilih. Kontrol metrik dapat beralih ke PDB per kapita. Saat satu benua dipilih, grafik menampilkan maksimal 10 negara dengan nilai tertinggi di benua tersebut. Sumbu nilai selalu dimulai dari nol. |
| **Pie chart**  | Komposisi populasi antar benua pada tahun terpilih. Saat satu benua dipilih, tampil lima negara berpopulasi terbesar dan kategori negara lainnya bila ada. Legenda memuat persentase serta jumlah penduduk.                                                         |

Warna benua konsisten di semua grafik dan tabel. Grafik memiliki tooltip; angka alternatif line dan bar chart dapat dibuka melalui “Lihat angka”. Ringkasan menampilkan jumlah negara, total populasi, rata-rata harapan hidup, dan perubahan rata-rata sejak 1952.

## Fitur

- Filter tahun dan benua memperbarui ringkasan, grafik, dan tabel secara bersamaan.
- Filter tersimpan di URL, misalnya `/?year=1997&continent=Europe`.
- Pencarian nama negara hanya memfilter **tabel**, tanpa mengubah ringkasan dan grafik.
- Klik judul kolom untuk mengurutkan tabel; tersedia delapan baris per halaman.
- Unduhan CSV mencakup seluruh negara dalam filter **tahun dan benua**, termasuk negara yang tidak terlihat akibat pencarian atau pagination tabel.
- Tombol reset mengembalikan semua benua, tahun 2007, metrik harapan hidup, serta pencarian dan pengurutan awal.
- Navigasi keyboard, tautan lewati konten, label kontrol, informasi tabel alternatif, dan dukungan reduced motion.
- Pesan kesalahan dan tombol coba lagi apabila dataset gagal dimuat.

## Menjalankan secara lokal

Memerlukan Node.js **22 atau lebih baru**. Tidak ada proses build atau framework frontend.

```sh
npm start
```

Buka **http://localhost:4173**. Jangan membuka `index.html` langsung melalui `file://` karena pemuatan CSV menggunakan `fetch` dan modul JavaScript memerlukan server HTTP. Dependensi npm hanya diperlukan untuk pengujian browser.

## Pengujian

```sh
npm install
npm test
npm run test:browser
```

Pengujian browser menggunakan Google Chrome yang terpasang. Jika Chrome tidak tersedia, instal Chrome atau sesuaikan `channel` dalam `playwright.config.js` dan instal browser Playwright.

Hasil validasi: **6 pengujian data dan 6 pengujian browser lulus**. Pemeriksaan mencakup jumlah observasi, agregasi, konservasi total populasi pie, nama negara berkoma, filter, pencarian, pengurutan, pagination, ekspor CSV, tautan filter langsung, tampilan 360px, dan pemulihan kegagalan dataset.

Pengujian browser juga dijalankan langsung pada URL produksi Vercel. Untuk mengulanginya menggunakan PowerShell:

```powershell
$env:DASHBOARD_URL = "https://atlas-kehidupan.vercel.app"
npm run test:browser
```

Jika `DASHBOARD_URL` tidak diatur, pengujian otomatis menggunakan server lokal.

Pengujian tampilan dilakukan menggunakan Chrome desktop pada **1440 × 1000**, emulasi viewport iPhone 13 pada **390 × 664**, dan viewport sempit **360 × 800**. Pengujian emulasi bukan pengujian pada perangkat smartphone fisik. Sebelum mengumpulkan, buka URL deployment melalui smartphone dan periksa grafik, filter, gulir tabel, dan unduhan CSV.

## Screenshot

Screenshot dibuat dari aplikasi yang berjalan pada **URL produksi Vercel**, untuk tampilan desktop dan emulasi smartphone.

### Desktop

![Dashboard desktop](screenshots/dashboard-desktop.png)

### Smartphone (emulasi browser)

<img src="screenshots/dashboard-mobile.png" alt="Dashboard pada ukuran layar smartphone" width="390">

Screenshot tambahan: [`screenshots/dashboard-360px.png`](screenshots/dashboard-360px.png).

## Deployment GitHub dan Vercel

Source code dan screenshot tersedia di [repository GitHub](https://github.com/RasyidNafsyarie/atlas-kehidupan). Aplikasi sudah diterbitkan menggunakan CLI resmi Vercel pada proyek **atlas-kehidupan** dan dapat diakses tanpa login di **[atlas-kehidupan.vercel.app](https://atlas-kehidupan.vercel.app)**.

Konfigurasi menggunakan **Framework Preset: Other**, root directory `./`, tanpa proses build, dan output directory `.` sesuai `vercel.json`. Dataset serta Chart.js disertakan dalam deployment. Akses publik halaman, CSV, dan JavaScript sudah diverifikasi, diikuti pengujian browser pada URL produksi.

Untuk menerbitkan perubahan berikutnya dari komputer yang sudah login ke akun Vercel pemilik proyek:

```sh
npx vercel deploy --prod --yes --project atlas-kehidupan --scope rasyidnafsyaries-projects
```

Deployment saat ini menggunakan CLI; push ke GitHub saja tidak otomatis memublikasikan perubahan. Sesudah deployment, periksa kembali URL publik melalui jendela privat dan smartphone. Dokumentasi resmi: [deployment Vercel](https://vercel.com/docs/deployments).

## Struktur proyek

```text
index.html               Halaman dashboard
styles.css               Tampilan dan breakpoint responsif
app.js                   Interaksi, render chart, dan tabel
data.js                  Parser CSV dan fungsi agregasi
data/gapminder.csv       Dataset asli
vendor/                  Chart.js dan lisensi MIT-nya
screenshots/             Screenshot desktop dan mobile
scripts/serve.mjs         Server lokal tanpa dependensi
tests/                   Pengujian data dan browser
vercel.json              Konfigurasi deployment
```

Chart.js dilisensikan MIT; lisensi disertakan pada [`vendor/Chart.js.LICENSE.md`](vendor/Chart.js.LICENSE.md). Atribusi data: Gapminder, disediakan kembali dalam koleksi dataset Plotly. Pahami fungsi agregasi dan interaksi dashboard agar dapat menjelaskan pengerjaan tugas secara mandiri.
