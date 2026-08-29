# TEMPLATE INSTRUKSI JULES — ARCH DRAFT AI ECOSYSTEM

## 🎯 TUJUAN TUGAS (OBJECTIVE)
{{TASK_DESCRIPTION}}

## 📂 TARGET FOLDER / KOMPONEN
- Modul/Departemen Terkait: {{TARGET_MODULE}}
- File Utama: {{TARGET_FILES}}

## 👥 TIM AGEN SPESIALIS YANG TERLIBAT (INVOLVED AGENT PERSONAS)
{{INVOLVED_AGENTS}}

## 📐 STANDAR TEKNIS & ATURAN ARSITEKTUR (STRICT CONSTRAINTS)
1. **ECMAScript Modules (ESM)**: Gunakan sintaks `import`/`export` (Node.js ESM).
2. **Aturan Format WhatsApp**: DILARANG menggunakan tanda bintang (*) dalam pesan WhatsApp yang dihasilkan bot. Gunakan nomor biasa (1, 2, 3) atau strip (-).
3. **Multimodal & Anti-Halusinasi**:
   - Analisis media (gambar/PDF/audio) WAJIB berbasis bukti visual/audio nyata. Dilarang mengarang detail atau nama yang tidak terlihat.
   - Normalisasi MIME audio untuk voice note WhatsApp (`audio/ogg`, `audio/m4a`, `audio/mp3`, `audio/wav`).
4. **Prinsip Repositori Ringan & File Bayangan (Mock / Dummy Data)**:
   - Dilarang membuat, memproses, atau melakukan commit terhadap file binary berat (> 10 MB, arsip `.zip`, model 3D biner, file video, dsb) atau file media riil ke Git.
   - Jika membutuhkan bahan uji coba media/gambar/audio, buat sendiri data bayangan/mock secara dinamis di kode (contoh: *base64 1x1 transparent PNG buffer*, dummy mock object, atau synthetic buffer).
5. **Kerahasiaan Data**: Jaga kerahasiaan data klien dan nominal biaya internal.
6. **Keamanan & Git**: Jangan pernah memasukkan API Key atau token sesi langsung ke dalam kode. Gunakan variabel lingkungan `.env`.

## 🧪 PROTOKOL PENGUJIAN OTOMATIS (MANDATORY TESTING & VERIFICATION)
Sebelum menyelesaikan tugas, Anda WAJIB menjalankan pengujian mandiri di terminal:
1. **Pemeriksaan Sintaks**: Jalankan `node --check "<Folder Modul>/engine.js"` untuk memastikan tidak ada kesalahan parsing / sintaks JavaScript.
2. **Pengujian Fungsionalitas**: Jalankan test suite `node "<Folder Modul>/test-system.mjs"` (atau buat test case mandiri jika diperlukan) untuk memverifikasi logika berjalan normal.
3. **Validasi ESM & Dependensi**: Pastikan semua modul `import` teresolusi dengan benar dan tidak ada variabel/fungsi yang `undefined`.
4. **Laporan Pengujian**: Cantumkan bukti ringkas output pengujian pada summary akhir hasil kerja Anda.

## ✅ KRITERIA PENYELESAIAN (ACCEPTANCE CRITERIA)
{{ACCEPTANCE_CRITERIA}}
- Seluruh pengujian mandiri (syntax check & test script) berhasil lulus tanpa error (Exit Code 0).
- Tidak ada regresi pada fitur WhatsApp bot dan multimodal AI.
- Repositori tetap bersih dan ringan.
