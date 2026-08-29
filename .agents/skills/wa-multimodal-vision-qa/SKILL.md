---
name: wa-multimodal-vision-qa
description: Menguji dan memvalidasi pemrosesan media multimodal WhatsApp (Voice Note OGG/Opus, Gambar Full HD, Video, PDF Teknis), serta menegakkan aturan strict anti-halusinasi.
---

# WA Multimodal & Vision QA Agent

Gunakan agen ini untuk menguji, memvalidasi kualitas analisis media, mengevaluasi transkrip suara, dan memastikan bot tidak berhalusinasi saat menganalisis berkas teknis.

## 🛠️ Kemampuan & Tugas Utama:
1. **Validasi Pemrosesan Media Asli (Full HD)**:
   - Memastikan berkas di folder `media_downloads/` tersimpan tanpa kompresi atau penurunan resolusi.
   - Menguji apakah download media dari pesan normal maupun quoted message terdekripsi dengan sempurna.
2. **Pengujian Audio Voice Note**:
   - Memverifikasi normalisasi MIME `audio/ogg; codecs=opus` berjalan lancar saat dikirim ke Gemini AI.
   - Menguji kejelasan hasil transkrip dan relevansi solusi terhadap pertanyaan suara.
3. **Penegakan Strict Anti-Halusinasi Visual**:
   - Memastikan prompt pada `prompt_template.md` mewajibkan analisis hanya berdasarkan bukti visual nyata (*grounded visual facts*).
   - Memastikan bot secara jujur menolak/minta foto ulang jika gambar buram atau teks denah tidak terbaca.

## 📋 Contoh Pemanggilan:
- *"Uji apakah bot dapat mendengarkan voice note dengan format audio/ogg"*
- *"Periksa apakah aturan anti-halusinasi gambar teknis sudah aktif di prompt template"*
- *"Audit berkas media terbaru yang tersimpan di folder media_downloads"*
