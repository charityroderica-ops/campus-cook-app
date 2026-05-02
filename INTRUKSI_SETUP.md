# 🍳 CAMPUS COOK - SETUP GUIDE 🚀

Halo tim! Ini cara buat nyalain proyek Campus Cook di laptop kalian masing-masing:

### 1. Persiapan Awal
Pastikan kalian sudah install:
- **Node.js** (Versi terbaru/LTS)
- **XAMPP** (Nyalakan MySQL di XAMPP Control Panel)

### 2. Install Dependencies
Buka terminal/CMD, masuk ke folder `backend`, lalu ketik:
```bash
npm install
```

### 3. Setup Database Otomatis
Masih di terminal folder `backend`, jalankan perintah ini (pastikan MySQL XAMPP sudah nyala):
```bash
node setup_db.js
```
*Skrip ini bakal otomatis bikin database `campus_cook` dan tabel-tabelnya.*

### 4. Konfigurasi API Key
Buka file `.env` di folder `backend`, lalu ganti `GEMINI_API_KEY` dengan API Key kalian sendiri.

### 5. Jalankan Server
Ketik perintah ini:
```bash
node server.js
```

### 6. Buka Website
Buka browser, lalu cari file `index.html` di dalam folder `frontend`. Klik kanan dan pilih **Open with Live Server** (atau buka manual).

---
**Happy Cooking! 👨‍🍳✨**
