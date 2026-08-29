import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const apiKey = process.env.GEMINI_API_KEY;
console.log('====================================================');
console.log('🧪 ARCH DRAFT AI — COMPREHENSIVE SYSTEM TEST');
console.log('====================================================');
console.log(`🔑 API Key Terdeteksi: ${apiKey ? apiKey.substring(0, 8) + '...' : 'TIDAK ADA'}`);

// 1. Uji Load Config
const configPath = path.join(__dirname, 'config.json');
if (!fs.existsSync(configPath)) {
    console.error('❌ config.json TIDAK DITEMUKAN!');
    process.exit(1);
}
const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
console.log(`✅ Config Berhasil Dimuat: [${config.bot_name}] - Departemen: [${config.department}]`);

// 2. Uji Load Prompt Template
const promptPath = path.join(__dirname, config.prompt_file || 'prompt_template.md');
if (!fs.existsSync(promptPath)) {
    console.error('❌ File prompt TIDAK DITEMUKAN di:', promptPath);
    process.exit(1);
}
let rawPrompt = fs.readFileSync(promptPath, 'utf-8');
const promptContent = rawPrompt
    .replace(/\{\{BOT_NAME\}\}/g, config.bot_name || 'Arch Draft AI')
    .replace(/\{\{DEPARTMENT\}\}/g, config.department || 'Manajemen Proyek')
    .replace(/\{\{ADMIN_NAME\}\}/g, config.admin_name || 'Made Ryan')
    .replace(/\{\{ROLE_DESCRIPTION\}\}/g, config.role_description || 'Asisten koordinasi proyek cerdas.');
console.log(`✅ System Prompt Template Berhasil Dirender (${promptContent.length} karakter)`);

// 3. Uji Load Data Proyek / SOP
const dataDir = path.join(__dirname, 'data_proyek');
let loadedDocs = 0;
let docContent = '';
if (fs.existsSync(dataDir)) {
    const files = fs.readdirSync(dataDir);
    for (const file of files) {
        if (file.endsWith('.md') || file.endsWith('.txt')) {
            const content = fs.readFileSync(path.join(dataDir, file), 'utf-8');
            docContent += `\n--- DOKUMEN [${file}] ---\n${content}\n---\n`;
            loadedDocs++;
            console.log(`  📄 Dokumen SOP termuat: ${file} (${content.length} karakter)`);
        }
    }
}
// 4. Uji Koneksi API Gemini & Model
const ai = new GoogleGenAI({ apiKey });
const testModels = [process.env.GEMINI_MODEL || 'gemini-3.6-flash'];

console.log('\n--- ⚡ MENGUJI KONEKSI MODEL GEMINI ---');
let workingModel = null;

for (const model of testModels) {
    try {
        process.stdout.write(`Testing model [${model}]... `);
        const response = await ai.models.generateContent({
            model: model,
            contents: [{ role: 'user', parts: [{ text: 'Balas dengan satu kata: SIAP' }] }]
        });
        console.log(`✅ BERHASIL! (Respon: ${response.text?.trim()})`);
        if (!workingModel) workingModel = model;
    } catch (e) {
        console.log(`❌ Gagal: ${e.message}`);
    }
}

// 5. Uji Tanya Jawab AI dengan Context Proyek
if (workingModel) {
    console.log(`\n--- 🤖 MENGUJI RESPON AI DENGAN SOP MANAJEMEN (${workingModel}) ---`);
    const testQuestions = [
        'Kapan biasanya kickoff meeting proyek diadakan?',
        'Apa saja isi dokumen matriks RFI?'
    ];

    for (const q of testQuestions) {
        console.log(`\n❓ Pertanyaan: "${q}"`);
        const fullPrompt = `Data referensi dan SOP proyek:\n\n${docContent}\n\nPesan/Pertanyaan pengguna:\n${q}`;
        const resp = await ai.models.generateContent({
            model: workingModel,
            config: { systemInstruction: promptContent },
            contents: [{ role: 'user', parts: [{ text: fullPrompt }] }]
        });
        const cleanReply = resp.text.replace(/\*/g, '').trim();
        console.log(`💬 Jawaban Bot:\n${cleanReply}`);
    }
}

// 6. Uji Detektor Pertanyaan Sensitif
console.log('\n--- 🔒 MENGUJI DETEKTOR PERTANYAAN SENSITIF (APPROVAL SYSTEM) ---');
const sensitiveKeywords = [
    'harga', 'fee', 'biaya', 'biayanya', 'rate', 'tarif', 'budget', 'anggaran',
    'invoice', 'kontrak', 'contract', 'penawaran', 'rab', 'quotation', 'payment', 'bayar',
    'link', 'download', 'unduh', 'gdrive', 'drive', 'dropbox', 'minta file', 'kirim file',
    'akses', 'password', 'login', 'dokumen rahasia', 'data penting', 'data klien', 'minta data',
    'minta dokumen', 'share link', 'link download', 'file master', 'file dwg proyek', 'file rvt'
];

function isImportantOrSensitive(text) {
    const lower = text.toLowerCase();
    return sensitiveKeywords.some(kw => lower.includes(kw));
}

const checkPhrases = [
    { text: 'Bagaimana timeline fase schematic design?', expectedSensitive: false },
    { text: 'Bisa minta file RAB dan invoice pembayaran?', expectedSensitive: true },
    { text: 'Boleh minta link download google drive proyek?', expectedSensitive: true },
    { text: 'SOP eskalasi masalah di lapangan seperti apa?', expectedSensitive: false }
];

for (const item of checkPhrases) {
    const result = isImportantOrSensitive(item.text);
    const pass = result === item.expectedSensitive;
    console.log(`  ${pass ? '✅' : '❌'} "${item.text}" -> Sensitif: ${result ? 'YA (Minta Approval Admin)' : 'TIDAK (Auto-Reply)'}`);
}

// 7. Uji Fitur Auto-Download & Folder Media
console.log('\n--- 📁 MENGUJI PENYIMPANAN FOLDER MEDIA (AUTO-DOWNLOAD) ---');
const mediaDir = path.join(__dirname, config.media_download_dir || 'media_downloads');
if (!fs.existsSync(mediaDir)) {
    fs.mkdirSync(mediaDir, { recursive: true });
}
const sampleImageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const sampleFilename = `test_sample_image.png`;
const sampleFilePath = path.join(mediaDir, sampleFilename);
fs.writeFileSync(sampleFilePath, Buffer.from(sampleImageBase64, 'base64'));

if (fs.existsSync(sampleFilePath)) {
    console.log(`✅ Folder Media Siap: [${config.media_download_dir || 'media_downloads'}]`);
    console.log(`✅ Uji Simpan Gambar: ${sampleFilename} (${fs.statSync(sampleFilePath).size} bytes)`);
}

// 8. Uji Fallback downloadMedia() (Simulasi Error 'r')
console.log('\n--- 🛠️ MENGUJI FALLBACK DOWNLOAD MEDIA (ERROR "r") ---');
import { execSync } from 'child_process';
// Kita buat skenario pengujian unit secara dinamis dengan meng-impor sebagian engine,
// atau melakukan simulasi mock object untuk memverifikasi logika kita.
// Karena downloadMediaWithRetry tidak diekspor, kita akan mengekstrak fungsinya sementara untuk pengujian.
const enginePath = path.join(__dirname, 'engine.js');
const engineContent = fs.readFileSync(enginePath, 'utf-8');
const downloadMediaRegex = /async function downloadMediaWithRetry\(([\s\S]*?)^}/m;
const match = engineContent.match(downloadMediaRegex);

if (match) {
    try {
        const funcStr = match[0];
        // Evaluasi fungsi secara dinamis
        const dynamicFuncStr = `
        return (async function() {
            ${funcStr}
            
            const mockMsgSuccess = {
                downloadMedia: async () => ({ data: 'fake_base64_data', mimetype: 'image/png' })
            };
            
            const mockMsgError = {
                downloadMedia: async () => { throw new Error('r'); },
                _data: {
                    body: 'fallback_thumbnail_base64',
                    mimetype: 'image/jpeg',
                    filename: 'mock_thumb.jpg'
                },
                mimetype: 'image/jpeg',
                filename: 'mock.jpg'
            };
            
            console.log('  Testing sukses...');
            const res1 = await downloadMediaWithRetry(mockMsgSuccess, 1);
            if(res1 && res1.data === 'fake_base64_data') console.log('  ✅ Fungsi sukses normal.');
            
            console.log('  Testing fallback error "r"...');
            const res2 = await downloadMediaWithRetry(mockMsgError, 2);
            if(res2 && res2.data === 'fallback_thumbnail_base64') console.log('  ✅ Fallback berhasil menyelamatkan data base64!');
            else console.log('  ❌ Fallback gagal.');
            
            return true;
        })();
        `;
        const testFunc = new Function(dynamicFuncStr);
        await testFunc();
    } catch(e) {
        console.log(`  ❌ Uji fallback error dinamis gagal dieksekusi: ${e.message}`);
    }
} else {
    console.log('  ⚠️ Tidak dapat mengekstrak fungsi downloadMediaWithRetry untuk unit test dinamis.');
}


// 9. Uji Multimodal Vision AI dengan Gambar
if (workingModel) {
    console.log('\n--- 👁️ MENGUJI ANALISIS GAMBAR (GEMINI MULTIMODAL VISION) ---');
    try {
        const visionResp = await ai.models.generateContent({
            model: workingModel,
            contents: [{
                role: 'user',
                parts: [
                    { inlineData: { mimeType: 'image/png', data: sampleImageBase64 } },
                    { text: 'Jawab singkat: Apakah kamu bisa melihat dan memproses gambar ini?' }
                ]
            }]
        });
        console.log(`✅ Respon Vision AI: ${visionResp.text?.trim()}`);
    } catch (e) {
        console.log(`❌ Gagal Vision AI: ${e.message}`);
    }
}

console.log('\n====================================================');
console.log('🎉 SEMUA PENGUJIAN SISTEM SELESAI!');
console.log('====================================================\n');
