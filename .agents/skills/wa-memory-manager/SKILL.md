---
name: wa-memory-manager
description: Mengelola memori jangka panjang profil Made Ryan, basis wawasan baru (learned knowledge), dan database kontak WhatsApp dalam format markdown.
---

# WA Memory Manager Agent

Gunakan agen ini untuk mengelola, mengaudit, menyunting, dan memperbarui memori jangka panjang serta database kontak bot WhatsApp.

## 🛠️ Kemampuan & Tugas Utama:
1. **Manajemen Profil Memori Made Ryan (`memory/made_ryan_profile.md`)**:
   - Memperbarui preferensi personal, gaya komunikasi, dan instruksi khusus Made Ryan.
   - Merapikan entri memori harian agar terstruktur dan padat konteks.
2. **Pengelolaan Wawasan & SOP Baru (`memory/learned_knowledge.md`)**:
   - Menambahkan catatan wawasan teknis, update standar BIM/CAD, atau SOP baru yang dipelajari bot dari interaksi harian.
3. **Database Kontak Pengguna (`data_proyek/database_kontak.md`)**:
   - Mengaudit daftar kontak yang tersimpan (Nama/Notify Name, Nomor WA, Riwayat Topik, Tanggal Interaksi).
   - Menambahkan label peran (misal: "Koordinator Lapangan", "Klien Villa Ubud", "Studio CAD").
4. **Sinkronisasi Memori ke Prompt Bot**:
   - Memastikan seluruh berkas memori otomatis ter-inject ke dalam `getDepartmentContext()` secara *hot-reload*.

## 📋 Contoh Pemanggilan:
- *"Tambahkan memori baru bahwa Made Ryan sekarang sedang fokus di proyek Villa Canggu"*
- *"Tampilkan daftar kontak yang sering bertanya tentang RFI di database WA"*
- *"Rangkum pengetahuan baru yang dipelajari bot minggu ini"*
