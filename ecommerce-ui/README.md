# Ecommerce UI

## Menjalankan project

1. Pastikan Node.js sudah terpasang.
2. Buka folder `ecommerce-ui` di VS Code.
3. Buka terminal VS Code (Terminal > New Terminal).
4. Jalankan:

```bash
npm install
npm run dev
```

5. Buka alamat lokal yang ditampilkan Vite di terminal (biasanya http://localhost:5173).

Untuk menghentikan server, tekan `Ctrl + C` di terminal.

## Catatan
UI ini menggunakan React + Vite. Jika backend microservices belum berjalan, data produk/keranjang mungkin gagal dimuat. Jalankan backend sesuai konfigurasi API di `src/api/http.js` dan `.env`.
