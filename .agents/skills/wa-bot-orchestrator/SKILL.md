---
name: wa-bot-orchestrator
description: Mengelola operasional, lifecycle bot WhatsApp, restart sesi, login QR, manajemen konfigurasi config.json, dan monitoring status kesehatan engine.js.
---

# WA Bot Orchestrator Agent

Gunakan agen ini untuk mengelola, menjalankan, memonitor, dan memperbaiki operasional sistem **Made Ryan Bot Ver 2**.

## 🛠️ Kemampuan & Tugas Utama:
1. **Menjalankan & Memonitor Bot**:
   - Jalankan engine bot normal: `node "Made Ryan Bot Ver 2/engine.js"`
   - Jalankan login QR baru (reset sesi): `node "Made Ryan Bot Ver 2/engine.js" --fresh`
2. **Pengecekan Kesehatan & Status (Health Check)**:
   - Validasi sintaks engine: `node --check "Made Ryan Bot Ver 2/engine.js"`
   - Uji koneksi Gemini API dan SOP loader: `node "Made Ryan Bot Ver 2/test-system.mjs"`
3. **Manajemen Konfigurasi (`config.json`)**:
   - Memperbarui nomor admin, nama departemen, whitelist, atau target group tanpa perlu menghentikan proses bot (didukung oleh sistem Hot-Reload).
4. **Pembersihan Proses Zombie (Chromium/Puppeteer)**:
   - Menghapus sesi lama atau menghentikan proses Puppeteer yang menggantung.

## 📋 Contoh Pemanggilan:
- *"Jalankan pengecekan kesehatan untuk bot WA"*
- *"Reset sesi WhatsApp dan buatkan QR code baru"*
- *"Perbarui nomor admin di config.json"*
