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

// 2. Uji Load Prompt
const promptPath = path.join(__dirname, config.prompt_file || 'prompt_management.md');
if (!fs.existsSync(promptPath)) {
    console.error('❌ File prompt TIDAK DITEMUKAN di:', promptPath);
    process.exit(1);
}
const promptContent = fs.readFileSync(promptPath, 'utf-8');
console.log(`✅ System Prompt Berhasil Dimuat (${promptContent.length} karakter)`);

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
console.log(`✅ Total Dokumen SOP Proyek: ${loadedDocs} file`);

// 4. Uji Koneksi API Gemini & Model
const ai = new GoogleGenAI({ apiKey });
const testModels = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash', process.env.GEMINI_MODEL || 'gemini-3.6-flash'];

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

console.log('\n====================================================');
console.log('🎉 SEMUA PENGUJIAN SISTEM SELESAI!');
console.log('====================================================\n');
