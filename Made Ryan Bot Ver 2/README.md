# 🤖 WhatsApp Automation System — Made Ryan Ecosystem

Sistem asisten otomatis WhatsApp terpadu berbasis **Gemini 3.6-flash** yang dirancang untuk mendukung 3 pilar operasional:
1. **01_MADERYAN_STUDIO** (Desain, Standar Layer UDS, CAD/BIM, Revit, Rhino)
2. **03_MADERYAN_MANAGEMENT** (Koordinasi Proyek, Timeline, SOP Kickoff, RFI)
3. **04_MADERYAN_CONSTRUCTION** (QC Lapangan, Checklist Inspeksi, Defect Log)

---

## ⚡ Fitur Utama & Alur Kerja

### 1. Di Grup WhatsApp (Wajib Tag `@`):
- **Pertanyaan Teknis / Standar Kerja (Otomatis):**
  - Jika ditanya tentang cara kerja, standar layer, export file, SOP workflow, bot **langsung menjawab otomatis di grup**.
- **Permintaan Penting / Sensitif (Approval Admin):**
  - Jika ada yang meminta **link download**, menanyakan **harga/fee/kontrak**, atau meminta **dokumen rahasia**, bot akan **menahan balasan** dan mengirimkan konfirmasi ke WA Made Ryan (`085737656770`):
    - Balas **`Y`** ➔ Bot mengirimkan jawaban AI ke grup.
    - Balas **`N`** ➔ Bot membalas ke grup: *"Mohon maaf, pertanyaan tersebut belum dapat saya jawab. Silakan langsung berkonsultasi atau bertanya kepada Made Ryan."*

### 2. Di Chat Pribadi / Japri (DM):
- Siapa pun yang mengirim pesan langsung (DM) ke bot akan **langsung dijawab secara instan**.

### 3. Format & Bahasa:
- **Bebas Tanda Bintang (`*`):** Teks balasan bersih dan rapi untuk dibaca di WhatsApp.
- **Bilingual:** Menjawab bahasa Indonesia jika ditanya bahasa Indonesia, dan bahasa Inggris jika ditanya bahasa Inggris.
- **Kerahasiaan:** Tidak membocorkan nama klien atau nominal internal.

---

## 🚀 Cara Menjalankan

Buka **Command Prompt (CMD)**:

```cmd
cd C:\Users\NAMARI\whatsapp-system

# Jalankan Bot Management:
npm run bot:management

# Atau Bot Desain:
npm run bot:desain

# Atau Bot Konstruksi:
npm run bot:konstruksi
```

---

## 📂 Struktur File

```text
📁 00_MADE_RYAN/
├── 📁 whatsapp-system/                  # Folder Engine Utama
│   ├── 📄 engine.js                     # Mesin WhatsApp & AI Terpadu
│   ├── 📄 .env                          # API Key Gemini
│   └── 📄 package.json
│
├── 📁 01_MADERYAN_STUDIO/whatsapp-bot/  # Konfigurasi & Data Studio
├── 📁 03_MADERYAN_MANAGEMENT/whatsapp-bot/ # Konfigurasi & Data Manajemen
└── 📁 04_MADERYAN_CONSTRUCTION/whatsapp-bot/ # Konfigurasi & Data Konstruksi
```
