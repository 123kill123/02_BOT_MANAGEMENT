---
name: jules-automation
description: Automates dispatching, managing, and pulling tasks from Google Jules coding agent via CLI.
---

# Jules Automation Skill

Gunakan skill ini untuk mendelegasikan tugas coding, bugfix, refactoring, atau pengujian otomatis ke Google Jules CLI (`jules`).

## 1. Menugaskan Pekerjaan Baru ke Jules (Dispatch)
Untuk mengirimkan tugas terstruktur ke Jules menggunakan template standar:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\jules_dispatch.ps1 -Task "<Deskripsi Tugas>" -Module "Made Ryan Bot Ver 2" -Files "engine.js"
```

Opsi tambahan:
- `-Parallel <N>`: Menjalankan N sesi pemecahan masalah paralel.
- `-Criteria "<Kriteria>"`: Menentukan kriteria penerimaan spesifik.
- `-DryRun`: Melihat preview prompt tanpa mengirim ke Jules.

## 2. Memantau Sesi Jules
```powershell
jules remote list --session
```

## 3. Menerapkan Perubahan dari Jules ke Repositori Lokal
```powershell
jules remote pull --session <SESSION_ID> --apply
```
Atau teleport:
```powershell
jules teleport <SESSION_ID>
```
