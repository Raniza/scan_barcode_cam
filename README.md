# Barcode Scan Station

Aplikasi scan barcode lokal dengan penyimpanan SQLite. Scanner USB yang berperilaku seperti keyboard dapat langsung digunakan; setiap scan disimpan sebagai serial number dan waktu lokal hingga menit. SQLite berjalan melalui WebAssembly, jadi dependency tidak perlu dikompilasi untuk tiap platform.

## Development di Windows

1. Install Node.js 20 atau lebih baru.
2. Dari folder proyek, jalankan `npm install`.
3. Jalankan `npm start`.
4. Buka `http://127.0.0.1:3000` di browser.

Database otomatis dibuat di `data/scans.sqlite`. Folder `data` tidak termasuk kontrol versi agar data produksi tidak ikut terunggah.

## Instalasi di Raspberry Pi 5

1. Gunakan Raspberry Pi OS 64-bit dan install Node.js 20 atau lebih baru.
2. Salin folder proyek ke Pi. Jangan salin `node_modules` dari Windows.
3. Di terminal pada folder proyek, jalankan `npm install`, lalu `npm start`.
4. Buka Chromium pada Pi ke `http://127.0.0.1:3000`. Untuk penggunaan produksi, atur Chromium agar mulai otomatis dalam mode kiosk setelah aplikasi Node berjalan.
5. Hubungkan barcode scanner USB. Scanner perlu mengirim Enter setelah barcode; jika tidak, atur suffix Enter pada scanner.

Install dependencies di tiap perangkat dengan `npm install`. Folder database dapat dipindah dengan mengatur variabel `SCAN_DB_PATH` sebelum menjalankan aplikasi. Host dan port dapat diatur melalui `HOST` dan `PORT`; secara default server hanya menerima koneksi lokal.

## Perilaku scan

- Fokus input otomatis aktif saat halaman dibuka dan dikembalikan jika hilang.
- Enter menyimpan barcode, mengosongkan input, lalu menyiapkan scan berikutnya.
- Daftar menampilkan hingga 100 hasil terbaru; seluruh riwayat tetap tersimpan di SQLite.
- Tombol **Unduh semua data CSV** mengekspor seluruh riwayat dalam urutan scan dari yang paling lama ke terbaru.
- Pemindaian serial yang sama tetap disimpan sebagai catatan baru.
- Waktu disimpan dalam zona waktu lokal perangkat dengan format `YYYY-MM-DD HH:mm`.
