# TEMPLATE INSTRUKSI JULES — ARCH DRAFT AI ECOSYSTEM

## 🎯 TUJUAN TUGAS (OBJECTIVE)
{{TASK_DESCRIPTION}}

## 📂 TARGET FOLDER / KOMPONEN
- Modul/Departemen Terkait: {{TARGET_MODULE}}
- File Utama: {{TARGET_FILES}}

## 📐 STANDAR TEKNIS & ATURAN ARSITEKTUR (STRICT CONSTRAINTS)
1. **ECMAScript Modules (ESM)**: Gunakan sintaks `import`/`export` (Node.js ESM).
2. **Aturan Format WhatsApp**: DILARANG menggunakan tanda bintang (*) dalam pesan WhatsApp yang dihasilkan bot. Gunakan nomor biasa (1, 2, 3) atau strip (-).
3. **Multimodal & Anti-Halusinasi**:
   - Analisis media (gambar/PDF/audio) WAJIB berbasis bukti visual/audio nyata. Dilarang mengarang detail atau nama yang tidak terlihat.
   - Normalisasi MIME audio untuk voice note WhatsApp (`audio/ogg`, `audio/m4a`, `audio/mp3`, `audio/wav`).
4. **Kerahasiaan Data**: Jaga kerahasiaan data klien dan nominal biaya internal.
5. **Keamanan & Git**: Jangan pernah memasukkan API Key atau token sesi langsung ke dalam kode. Gunakan variabel lingkungan `.env`.

## ✅ KRITERIA PENYELESAIAN (ACCEPTANCE CRITERIA)
{{ACCEPTANCE_CRITERIA}}
