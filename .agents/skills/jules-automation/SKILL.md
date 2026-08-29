---
name: jules-automation
description: "Agen JULES: Menugaskan, memantau, dan menerapkan tugas coding otomatis di Google Cloud melalui Jules CLI. Panggil dengan nama 'Jules'."
---

# ☁️ Agen JULES (Cloud Autonomous Coder)

**JULES** adalah agen coding dan pengujian mandiri berbasis cloud dari Google untuk refactoring, implementasi fitur, dan testing mandiri di server.

## 🗣️ Panggilan & Trigger:
- Panggil dengan: **Jules** / `@jules` / `cloud agent`
- Contoh: *"Jules, kerjakan refactor modul database kontak di cloud"*, *"Jules, pull hasil tugas sesi terbaru"*

## 🛠️ Kemampuan & Tugas Utama:
1. **Menugaskan Pekerjaan Baru ke Cloud (Dispatch)**:
   ```powershell
   # Melibatkan seluruh agen:
   powershell -ExecutionPolicy Bypass -File .\scripts\jules_dispatch.ps1 -Task "<Deskripsi Tugas>"

   # Melibatkan agen spesifik pilihan (contoh: Soma & Vira):
   powershell -ExecutionPolicy Bypass -File .\scripts\jules_dispatch.ps1 -Task "<Deskripsi Tugas>" -Agents "Soma, Vira"
   ```
2. **Memantau Status Sesi Cloud**:
   ```powershell
   jules remote list --session
   ```
3. **Menerapkan Hasil Kode dari Cloud ke Lokal**:
   ```powershell
   jules remote pull --session <SESSION_ID> --apply
   ```

