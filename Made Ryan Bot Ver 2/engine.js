/**
 * ==============================================================================
 * ARCH DRAFT AI — WHATSAPP AUTOMATION ENGINE (PRODUCTION OPTIMIZED)
 * Designed for Made Ryan Management, Studio & Construction Ecosystem
 * ==============================================================================
 */

import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from 'qrcode-terminal';
import QRCode from 'qrcode';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec, execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─── 1. Environment & AI Model Configuration ──────────────────────────────────
dotenv.config({ path: path.join(__dirname, '.env') });

const apiKey = process.env.GEMINI_API_KEY;
const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-3.6-flash';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const ADMIN_NUMBER = '6285737656770'; // Nomor WA Made Ryan

if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
    console.error('⚠️  CRITICAL: GEMINI_API_KEY belum disetel pada file .env!');
}

const ai = new GoogleGenAI({ apiKey });

// ─── 2. Resolusi Path & Konfigurasi Bot ───────────────────────────────────────
const profileDir = __dirname;
const configPath = path.join(profileDir, 'config.json');

if (!fs.existsSync(configPath)) {
    console.error(`❌ Konfigurasi tidak ditemukan di: ${configPath}`);
    process.exit(1);
}

let config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

// Fungsi Dynamic Hot-Reload Konfigurasi (Tidak perlu restart atau re-login saat config.json diedit)
function getConfig() {
    try {
        if (fs.existsSync(configPath)) {
            config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        }
    } catch (e) {
        console.warn('⚠️ Gagal reload config:', e.message);
    }
    return config;
}

console.log('\n================================================================');
console.log(`🤖 ARCH DRAFT AI — SISTEM AKTIF: [${config.bot_name}]`);
console.log(`📂 Folder Data   : ${profileDir}`);
console.log(`🏢 Departemen    : ${config.department}`);
console.log(`👤 Admin Approver: +${ADMIN_NUMBER}`);
console.log(`🏷️ Mode Grup     : Tag @ Required | Filter Cerdas (Otomatis / Approval)`);
console.log(`⚡ Model AI      : ${PRIMARY_MODEL} (Fallback: ${FALLBACK_MODEL})`);
console.log('================================================================\n');

// ─── 3. Memory & Antrean Approval ─────────────────────────────────────────────
const pendingApprovals = new Map();
let lastPendingId = null;

// ─── 4. Loader Prompt & SOP Data Proyek (Hot-Reload Otomatis) ─────────────────
function getDepartmentPrompt() {
    try {
        const currentConfig = getConfig();
        const promptFileName = currentConfig.prompt_file || 'prompt_template.md';
        const promptFilePath = path.join(profileDir, promptFileName);
        if (fs.existsSync(promptFilePath)) {
            let promptText = fs.readFileSync(promptFilePath, 'utf-8');
            // Ganti placeholder template secara dinamis dari config.json
            promptText = promptText
                .replace(/\{\{BOT_NAME\}\}/g, currentConfig.bot_name || 'Arch Draft AI')
                .replace(/\{\{DEPARTMENT\}\}/g, currentConfig.department || 'Manajemen Proyek')
                .replace(/\{\{ADMIN_NAME\}\}/g, currentConfig.admin_name || 'Made Ryan')
                .replace(/\{\{ROLE_DESCRIPTION\}\}/g, currentConfig.role_description || 'Asisten koordinasi proyek cerdas.');
            return promptText;
        }
    } catch (e) {
        console.warn('⚠️ Gagal membaca file prompt template:', e.message);
    }
    return `Anda adalah ${config.bot_name} untuk ${config.department}. Jawab dengan santai, ringkas, jelas, solutif, dan DILARANG memakai tanda bintang (*).`;
}

function getDepartmentContext() {
    let context = '';
    const scanDirs = [
        path.join(profileDir, 'data_proyek'),
        path.join(profileDir, 'memory')
    ];

    const visited = new Set();

    function scan(dir, baseDir) {
        if (!fs.existsSync(dir)) return;
        try {
            const items = fs.readdirSync(dir);
            for (const item of items) {
                const fullPath = path.join(dir, item);
                if (visited.has(fullPath)) continue;
                visited.add(fullPath);

                const stat = fs.statSync(fullPath);
                if (stat.isDirectory()) {
                    scan(fullPath, baseDir);
                } else if (stat.isFile() && (item.endsWith('.md') || item.endsWith('.txt'))) {
                    const rel = path.relative(baseDir, fullPath);
                    const content = fs.readFileSync(fullPath, 'utf-8');
                    context += `\n--- DOKUMEN [${rel}] ---\n${content}\n---\n`;
                }
            }
        } catch (e) {
            console.error(`Error membaca folder data di ${dir}:`, e.message);
        }
    }

    for (const d of scanDirs) {
        if (fs.existsSync(d)) {
            scan(d, d);
        }
    }
    return context;
}

// ─── 4.1. Manajemen & Pencatatan Otomatis Database Kontak (.md) ────────────────
function recordContactInteraction(senderName, senderNumber, originType, topicSnippet) {
    try {
        const contactDbPath = path.join(profileDir, 'data_proyek', 'database_kontak.md');
        if (!fs.existsSync(contactDbPath)) {
            const initialHeader = `# DATABASE KONTAK & RIWAYAT INTERAKSI WHATSAPP\n\nDokumen ini mencatat seluruh kontak yang pernah berinteraksi dengan Bot WhatsApp (Made Ryan Ecosystem). Bot membaca dokumen ini untuk mengenali identitas pengguna berdasarkan nama atau nomor telepon.\n\n| Nama / Notify Name | Nomor WhatsApp | Interaksi Pertama | Interaksi Terakhir | Tipe | Topik / Riwayat Interaksi |\n|---|---|---|---|---|---|\n`;
            fs.writeFileSync(contactDbPath, initialHeader, 'utf-8');
        }

        const nowStr = new Date().toISOString().replace(/T/, ' ').slice(0, 19);
        let content = fs.readFileSync(contactDbPath, 'utf-8');
        const cleanNumber = (senderNumber || '').replace(/[@.c_uslid]/g, '').trim();
        const cleanName = (senderName || cleanNumber || 'Pengguna').replace(/\|/g, '-').trim();
        const cleanTopic = (topicSnippet || 'Percakapan umum').replace(/[\r\n|]/g, ' ').slice(0, 60).trim();

        const lines = content.split('\n');
        let foundIndex = -1;

        for (let i = 0; i < lines.length; i++) {
            if (cleanNumber && (lines[i].includes(`| ${cleanNumber} `) || (cleanNumber.length > 6 && lines[i].includes(cleanNumber)))) {
                foundIndex = i;
                break;
            }
        }

        if (foundIndex !== -1) {
            const parts = lines[foundIndex].split('|').map(p => p.trim());
            if (parts.length >= 7) {
                const existingName = (cleanName && cleanName !== cleanNumber) ? cleanName : parts[1];
                const firstSeen = parts[3];
                const existingTopics = parts[6] || '';
                const updatedTopics = existingTopics.includes(cleanTopic) ? existingTopics : `${existingTopics}; ${cleanTopic}`.slice(0, 120);
                lines[foundIndex] = `| ${existingName} | ${cleanNumber} | ${firstSeen} | ${nowStr} | ${originType} | ${updatedTopics} |`;
            }
        } else {
            lines.push(`| ${cleanName} | ${cleanNumber} | ${nowStr} | ${nowStr} | ${originType} | ${cleanTopic} |`);
        }

        fs.writeFileSync(contactDbPath, lines.join('\n'), 'utf-8');
        console.log(`📇 [KONTAK TERCATAT: ${cleanName}] (${cleanNumber}) - ${originType}`);
    } catch (err) {
        console.warn('⚠️ Gagal memperbarui database kontak:', err.message);
    }
}

// ─── 4.2. Multi-Agent Background Processing: Memory, Growth & Task Tracking ───
async function runBackgroundAgents(userMessage, botReply, senderName, senderNumber, isGroup) {
    if (!userMessage || userMessage.length < 5) return;

    // Non-blocking async execution (tidak mengganggu kecepatan balasan WA)
    setImmediate(async () => {
        try {
            console.log(`🧠 [MULTI-AGENT WORKER] Menganalisis percakapan untuk Memory & Growth...`);

            const agentPrompt = `Anda adalah Multi-Agent Background Reflector untuk asisten pribadi WhatsApp Made Ryan.
Analisis percakapan berikut:
- Pengirim: ${senderName} (${senderNumber}) [${isGroup ? 'Grup' : 'DM'}]
- Pesan Pengguna: "${userMessage}"
- Balasan Bot: "${botReply}"

Tugas Anda adalah mengekstrak hal bernilai untuk disimpan ke memori jangka panjang:
1. new_memory: Catat preferensi personal, gaya kerja, atau konteks penting tentang Made Ryan atau pengguna jika ada (misal: "Made Ryan lebih suka format A", "Pengguna X adalah koordinator MEP"). Tulis string ringkas atau null jika tidak ada.
2. new_knowledge: Catat aturan SOP baru, perubahan standar teknis (CAD, Revit, BIM, Layer), atau wawasan proyek baru jika disebutkan di chat. Tulis string ringkas atau null jika tidak ada.
3. action_item: Jika ada janji, tugas, atau deadline tindak lanjut yang perlu dikerjakan. Tulis objek dengan task, assignee, deadline (atau "Secepatnya"), atau null jika tidak ada.

Output WAJIB dalam format JSON murni persis seperti ini:
{
  "new_memory": null,
  "new_knowledge": null,
  "action_item": null
}`;

            const res = await ai.models.generateContent({
                model: FALLBACK_MODEL,
                contents: [{ role: 'user', parts: [{ text: agentPrompt }] }]
            });

            const textOutput = res.text?.trim() || '';
            const cleanJsonMatch = textOutput.match(/\{[\s\S]*\}/);
            if (!cleanJsonMatch) return;

            const extracted = JSON.parse(cleanJsonMatch[0]);

            // A. Simpan Memori Personal
            if (extracted.new_memory && typeof extracted.new_memory === 'string' && extracted.new_memory.toLowerCase() !== 'null') {
                const profilePath = path.join(profileDir, 'memory', 'made_ryan_profile.md');
                if (fs.existsSync(profilePath)) {
                    const nowStr = new Date().toISOString().slice(0, 10);
                    const memoryLine = `\n- [${nowStr}] ${extracted.new_memory.replace(/\*/g, '').trim()}`;
                    fs.appendFileSync(profilePath, memoryLine, 'utf-8');
                    console.log(`✨ [MEMORI BARU TERSIMPAN]: ${extracted.new_memory}`);
                }
            }

            // B. Simpan Pengetahuan / SOP Baru (Growth Engine)
            if (extracted.new_knowledge && typeof extracted.new_knowledge === 'string' && extracted.new_knowledge.toLowerCase() !== 'null') {
                const knowledgePath = path.join(profileDir, 'memory', 'learned_knowledge.md');
                if (fs.existsSync(knowledgePath)) {
                    const nowStr = new Date().toISOString().slice(0, 10);
                    const knowledgeLine = `\n- [${nowStr}] (${senderName}): ${extracted.new_knowledge.replace(/\*/g, '').trim()}`;
                    fs.appendFileSync(knowledgePath, knowledgeLine, 'utf-8');
                    console.log(`🌱 [PENGETAHUAN BARU DIPELAJARI]: ${extracted.new_knowledge}`);
                }
            }

            // C. Simpan Action Item / Tugas & Deadline
            if (extracted.action_item && extracted.action_item.task && typeof extracted.action_item.task === 'string' && extracted.action_item.task.toLowerCase() !== 'null') {
                const actionPath = path.join(profileDir, 'data_proyek', 'action_items.md');
                if (fs.existsSync(actionPath)) {
                    const nowStr = new Date().toISOString().replace(/T/, ' ').slice(0, 16);
                    const id = 'ACT-' + Date.now().toString().slice(-3);
                    const task = extracted.action_item.task.replace(/[\r\n|]/g, ' ').replace(/\*/g, '').trim();
                    const pic = (extracted.action_item.assignee || senderName || 'Tim').replace(/[\r\n|]/g, '').trim();
                    const deadline = (extracted.action_item.deadline || 'Menunggu Konfirmasi').replace(/[\r\n|]/g, '').trim();
                    const line = `| ${id} | ${task} | ${pic} | ${deadline} | Pending | ${nowStr} |\n`;
                    fs.appendFileSync(actionPath, line, 'utf-8');
                    console.log(`📋 [ACTION ITEM DICATAT]: ${task} (PIC: ${pic}, Deadline: ${deadline})`);
                }
            }
        } catch (err) {
            console.warn('⚠️ [MULTI-AGENT BACKGROUND NOTE]:', err.message);
        }
    });
}

// ─── 5. Gemini AI Multimodal Engine (Teks + Gambar + Video + PDF + Voice Note) ──
const SUPPORTED_GEMINI_MIMES = new Set([
    'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/gif',
    'video/mp4', 'video/mpeg', 'video/mov', 'video/quicktime', 'video/avi', 'video/webm', 'video/3gpp',
    'audio/mp3', 'audio/ogg', 'audio/wav', 'audio/aac', 'audio/m4a', 'audio/mp4', 'audio/mpeg', 'audio/webm', 'audio/flac',
    'application/pdf', 'text/plain', 'text/html', 'text/csv', 'text/markdown'
]);

function normalizeMimeType(rawMime) {
    if (!rawMime) return 'application/octet-stream';
    let clean = rawMime.split(';')[0].trim().toLowerCase();
    if (clean === 'audio/ogg' || clean.includes('opus')) return 'audio/ogg';
    if (clean === 'audio/x-m4a' || clean === 'audio/m4a') return 'audio/m4a';
    if (clean === 'audio/mp4') return 'audio/mp4';
    if (clean === 'audio/mpeg' || clean === 'audio/mp3') return 'audio/mp3';
    if (clean === 'image/jpg') return 'image/jpeg';
    return clean;
}

async function callGemini(model, userMessage, contextData, systemPrompt, mediaAttachment = null) {
    const parts = [];

    // Jika ada lampiran media (Gambar / Video / PDF / Audio / Voice Note)
    let isMediaAttached = false;
    let mediaTypeCategory = 'teks';

    if (mediaAttachment && mediaAttachment.data && mediaAttachment.mimetype) {
        const cleanMime = normalizeMimeType(mediaAttachment.mimetype);
        if (SUPPORTED_GEMINI_MIMES.has(cleanMime) || cleanMime.startsWith('image/') || cleanMime.startsWith('video/') || cleanMime.startsWith('audio/')) {
            parts.push({
                inlineData: {
                    mimeType: cleanMime,
                    data: mediaAttachment.data
                }
            });
            isMediaAttached = true;
            if (cleanMime.startsWith('image/')) mediaTypeCategory = 'gambar';
            else if (cleanMime.startsWith('audio/')) mediaTypeCategory = 'voice note / audio';
            else if (cleanMime === 'application/pdf') mediaTypeCategory = 'dokumen PDF';
            else if (cleanMime.startsWith('video/')) mediaTypeCategory = 'video';
        }
    }

    let mediaInstruction = '';
    if (isMediaAttached) {
        mediaInstruction = `
--- INSTRUKSI ANALISIS MEDIA (${mediaTypeCategory.toUpperCase()}) ---
1. STRICT ANTI-HALUSINASI: Analisis HANYA fakta visual, dokumen, atau audio yang BENAR-BENAR TERLIHAT, TERTULIS, atau TERDENGAR secara jelas pada lampiran. Dilarang mengarang objek, dimensi, teks teknis, nama ruang, pasal kontrak, atau kondisi yang tidak ada pada berkas.
2. DOKUMEN PDF & GAMBAR KERJA: Ekstraksi teks, tabel, nomor gambar, elevasi, dimensi, dan catatan teknis secara presisi. Jika ada bagian dokumen yang terpotong atau tidak jelas, sampaikan secara objektif.
3. REKAMAN VIDEO & AUDIO: Amati visual lapangan, objek arsitektur/konstruksi, atau percakapan suara pada rekaman secara cermat, lalu sajikan observasi kronologis dan rekomendasi solutif.
4. PEMISAHAN DATA: Pisahkan antara apa yang terlihat/terbaca secara langsung pada berkas dengan rekomendasi langkah kerja berdasarkan SOP proyek.
-----------------------------------------------------\n`;
    }

    const textPrompt = `${mediaInstruction}Data referensi dan SOP proyek:\n\n${contextData}\n\nPesan / Permintaan Pengguna:\n${userMessage || '(Pengguna melampirkan berkas media tanpa teks tambahan. Berikan hasil observasi objektif dan rekomendasi solutif.)'}`;
    parts.push({ text: textPrompt });

    const response = await ai.models.generateContent({
        model: model,
        config: { systemInstruction: systemPrompt },
        contents: [{
            role: 'user',
            parts: parts
        }]
    });
    return response.text;
}

async function getAIResponse(userMessage, mediaAttachment = null) {
    const contextData = getDepartmentContext();
    const systemPrompt = getDepartmentPrompt();

    for (let attempt = 1; attempt <= 2; attempt++) {
        try {
            console.log(`🤖 Memproses jawaban multimodal (${PRIMARY_MODEL}) [Percobaan ${attempt}]...`);
            let text = await callGemini(PRIMARY_MODEL, userMessage, contextData, systemPrompt, mediaAttachment);
            return text.replace(/\*/g, '').trim();
        } catch (error) {
            console.warn(`⚠️ Percobaan ${attempt} (${PRIMARY_MODEL}) gagal:`, error.message);
            if (attempt < 2) await new Promise(r => setTimeout(r, 1200));
        }
    }

    try {
        console.log(`🔄 Mengalihkan ke model cadangan (${FALLBACK_MODEL})...`);
        let text = await callGemini(FALLBACK_MODEL, userMessage, contextData, systemPrompt, mediaAttachment);
        return text.replace(/\*/g, '').trim();
    } catch (fallbackError) {
        console.error('❌ Gagal menghubungi server AI:', fallbackError.message);
        return 'Maaf, sistem AI sedang mengalami lonjakan trafik sejenak. Silakan ulangi pertanyaan Anda.';
    }
}

// ─── 6. Detektor Pertanyaan Penting / Sensitif ────────────────────────────────
function isImportantOrSensitive(text) {
    const lower = text.toLowerCase();
    const sensitiveKeywords = [
        'harga', 'fee', 'biaya', 'biayanya', 'rate', 'tarif', 'budget', 'anggaran',
        'invoice', 'kontrak', 'contract', 'penawaran', 'rab', 'quotation', 'payment', 'bayar',
        'link', 'download', 'unduh', 'gdrive', 'drive', 'dropbox', 'minta file', 'kirim file',
        'akses', 'password', 'login', 'dokumen rahasia', 'data penting', 'data klien', 'minta data',
        'minta dokumen', 'share link', 'link download', 'file master', 'file dwg proyek', 'file rvt'
    ];
    return sensitiveKeywords.some(kw => lower.includes(kw));
}

// ─── 7. Konfigurasi WhatsApp Web (LocalAuth Headless & Login Ulang) ───────────
const localBaseDir = process.env.LOCALAPPDATA || process.env.USERPROFILE || process.env.TEMP;
const sessionRoot = path.join(localBaseDir, 'arch_draft_ai_sessions');
const sessionDir = path.join(sessionRoot, 'session-management_v2');
const qrHtmlPath = path.join(__dirname, 'qr_scan.html');

function killOrphanPuppeteerProcesses() {
    try {
        if (process.platform === 'win32') {
            execSync('powershell -NoProfile -Command "Get-Process chrome -ErrorAction SilentlyContinue | Where-Object { $_.Path -like \'*puppeteer*\' } | Stop-Process -Force"', { stdio: 'ignore' });
        }
    } catch {}
}

const isFreshRequested = process.argv.includes('--fresh') || 
                         process.argv.includes('--login') || 
                         process.argv.includes('--reset') || 
                         process.env.RESET_AUTH === 'true';

if (isFreshRequested) {
    console.log('🔄 Mode Login Ulang Aktif: Melepaskan proses & membersihkan sesi lama...');
    killOrphanPuppeteerProcesses();
    try {
        if (fs.existsSync(sessionDir)) fs.rmSync(sessionDir, { recursive: true, force: true });
        if (fs.existsSync(qrHtmlPath)) fs.rmSync(qrHtmlPath, { force: true });
        console.log('✨ Sesi lama dibersihkan. Mempersiapkan QR Code baru.\n');
    } catch (e) {
        console.warn('⚠️ Catatan pembersihan sesi:', e.message);
    }
}

function getChromeExecutablePath() {
    const candidates = [
        'C:\\Users\\NAMARI\\.cache\\puppeteer\\chrome\\win64-152.0.7977.54\\chrome-win64\\chrome.exe',
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
    ];
    for (const c of candidates) {
        if (fs.existsSync(c)) return c;
    }
    return undefined;
}

const chromePath = getChromeExecutablePath();

const client = new Client({
    authStrategy: new LocalAuth({
        clientId: 'management_v2',
        dataPath: sessionRoot
    }),
    puppeteer: {
        headless: true,
        ...(chromePath ? { executablePath: chromePath } : {}),
        timeout: 60000,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu',
            '--disable-extensions'
        ]
    }
});

// Helper HTML QR Code
async function showQRInBrowser(qrData) {
    try {
        const qrDataUrl = await QRCode.toDataURL(qrData, { width: 400, margin: 2 });
        const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="30">
  <title>Scan QR - ${config.bot_name}</title>
  <style>
    body { font-family: sans-serif; background: #111; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 100vh; margin: 0; }
    h2 { color: #25D366; margin-bottom: 8px; }
    p { color: #aaa; font-size: 14px; margin: 4px 0 24px; }
    img { border-radius: 16px; box-shadow: 0 0 40px #25D36655; }
    .note { margin-top: 20px; font-size: 12px; color: #555; }
  </style>
</head>
<body>
  <h2>🤖 ${config.bot_name}</h2>
  <p>Scan QR Code ini dengan WhatsApp HP Anda</p>
  <img src="${qrDataUrl}" alt="QR Code" />
  <div class="note">Halaman ini auto-refresh setiap 30 detik</div>
</body>
</html>`;

        const qrHtmlPath = path.join(__dirname, 'qr_scan.html');
        fs.writeFileSync(qrHtmlPath, htmlContent, 'utf-8');
        exec(`start "" "${qrHtmlPath}"`);
        console.log(`🌐 QR Code otomatis dibuka di browser untuk kenyamanan scan.`);
    } catch (e) {}
}

client.on('qr', async (qr) => {
    console.log(`\n📸 Scan QR Code berikut untuk akun [${config.bot_name}]:`);
    qrcode.generate(qr, { small: true });
    await showQRInBrowser(qr);
});

client.on('loading_screen', (percent, message) => {
    console.log(`⏳ Sinkronisasi WhatsApp: ${percent}% — ${message}`);
});

client.on('change_state', state => {
    console.log(`🔄 Status Sesi: ${state}`);
});

let isBotReady = false;
let heartbeatInterval = null;

function markBotReady() {
    if (isBotReady) return;
    isBotReady = true;
    if (heartbeatInterval) { clearInterval(heartbeatInterval); heartbeatInterval = null; }
    process.stdout.write('\n');
    console.log(`\n✅ ${config.bot_name} SIAP DIGUNAKAN!`);
    console.log(`💬 Menunggu pesan masuk untuk departemen [${config.department}]...\n`);
}

client.on('authenticated', () => {
    console.log(`🔐 Sesi [${config.bot_name}] terhubung. Mengaktifkan listener...`);
    let dots = 0;
    heartbeatInterval = setInterval(() => {
        if (!isBotReady) {
            process.stdout.write('.');
            dots++;
            if (dots % 20 === 0) process.stdout.write('\n');
        }
    }, 2000);

    setTimeout(() => markBotReady(), 4000);
});

client.on('ready', () => {
    markBotReady();
});

client.on('disconnected', async (reason) => {
    console.log(`🔌 Sesi terputus:`, reason);
    try { await client.destroy(); } catch {}
    process.exit(0);
});

// ─── Tracking Pesan yang Dikirim oleh Bot & Cache Deduplikasi (Cegah Looping & Boros Token) ──
const botSentMessageIds = new Set();
const processedMessageIds = new Set();
const MAX_PROCESSED_CACHE = 2000;

function markMessageProcessed(msgId) {
    if (!msgId) return;
    processedMessageIds.add(msgId);
    if (processedMessageIds.size > MAX_PROCESSED_CACHE) {
        const first = processedMessageIds.values().next().value;
        processedMessageIds.delete(first);
    }
}

// ─── 8. Penyimpanan Media Otomatis dengan Resolusi Penuh (100% Original Quality) ───

// Tier 1: HD Puppeteer Evaluator (Direct Decryption & Native RenderableURL via browser engine)
async function downloadMediaHDPuppeteer(client, msg) {
    try {
        if (!client.pupPage || msg.type === 'chat') return null;

        const rawData = msg._data || {};
        const mediaPayload = {
            id: msg.id?._serialized || msg.id?.id || (typeof msg.id === 'string' ? msg.id : ''),
            stanzaId: msg.id?.id || (typeof msg.id === 'string' ? msg.id.split('_').pop() : ''),
            directPath: rawData.directPath || msg.directPath,
            encFilehash: rawData.encFilehash || msg.encFilehash,
            filehash: rawData.filehash || msg.filehash,
            mediaKey: rawData.mediaKey || msg.mediaKey,
            mediaKeyTimestamp: rawData.mediaKeyTimestamp || msg.mediaKeyTimestamp,
            type: rawData.type || msg.type,
            size: rawData.size || msg.size,
            mimetype: rawData.mimetype || msg.mimetype || 'image/jpeg',
            filename: rawData.filename || msg.filename || 'media_hd'
        };

        return await client.pupPage.evaluate(async (meta) => {
            const getModule = (name) => {
                try { return window.require(name); } catch (e) { return null; }
            };

            const MsgCollection = window.WAWebCollections?.Msg || window.Store?.Msg || getModule('WAWebCollections')?.Msg;
            let msgModel = null;
            if (MsgCollection) {
                msgModel = MsgCollection.get(meta.id);
                if (!msgModel && MsgCollection.models) {
                    msgModel = MsgCollection.models.find(m => (m.id && (m.id._serialized === meta.id || m.id.id === meta.stanzaId || (m.id._serialized && m.id._serialized.endsWith(meta.stanzaId)))));
                }
                if (!msgModel && typeof MsgCollection.getMessagesById === 'function') {
                    try {
                        const res = await MsgCollection.getMessagesById([meta.id]);
                        msgModel = res?.messages?.[0];
                    } catch (err) {}
                }
            }

            // Strategi 1: Gunakan native WhatsApp Web Media Download & RenderableUrl (Sangat ampuh untuk Video & Dokumen)
            if (msgModel) {
                try {
                    if (msgModel.mediaData && msgModel.mediaData.mediaStage !== 'RESOLVED' && typeof msgModel.downloadMedia === 'function') {
                        await msgModel.downloadMedia({ downloadEvenIfExpensive: true, rmrReason: 1 });
                    }
                    if (msgModel.mediaData?.renderableUrl) {
                        const resp = await fetch(msgModel.mediaData.renderableUrl);
                        const ab = await resp.arrayBuffer();
                        let b64 = '';
                        if (window.WWebJS && typeof window.WWebJS.arrayBufferToBase64Async === 'function') {
                            b64 = await window.WWebJS.arrayBufferToBase64Async(ab);
                        } else {
                            const bytes = new Uint8Array(ab);
                            let bin = '';
                            for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
                            b64 = btoa(bin);
                        }
                        if (b64 && b64.length > 0) {
                            return {
                                data: b64,
                                mimetype: msgModel.mimetype || meta.mimetype || 'video/mp4',
                                filename: msgModel.filename || meta.filename || 'media_hd',
                                filesize: ab.byteLength,
                                isThumbnail: false
                            };
                        }
                    }
                } catch (renderErr) {
                    console.warn('Native renderableUrl download error:', renderErr);
                }
            }

            // Strategi 2: Direct Decryption via WAWebDownloadManager
            const DownloadManagerModule = window.WAWebDownloadManager || getModule('WAWebDownloadManager');
            const downloadManager = DownloadManagerModule?.downloadManager || window.Store?.DownloadManager || DownloadManagerModule;
            
            let targetDirectPath = meta.directPath || msgModel?.directPath;
            let targetEncFilehash = meta.encFilehash || msgModel?.encFilehash;
            let targetFilehash = meta.filehash || msgModel?.filehash;
            let targetMediaKey = meta.mediaKey || msgModel?.mediaKey;
            let targetMediaKeyTimestamp = meta.mediaKeyTimestamp || msgModel?.mediaKeyTimestamp;
            let targetType = meta.type || msgModel?.type || (meta.mimetype?.startsWith('video/') ? 'video' : (meta.mimetype === 'application/pdf' ? 'document' : 'image'));

            if (!downloadManager || !targetDirectPath || !targetMediaKey) {
                throw new Error('Kunci media/DownloadManager tidak lengkap di context browser');
            }

            const mockQpl = {
                addAnnotations: () => mockQpl,
                addPoint: () => mockQpl,
            };

            const decryptedStream = await downloadManager.downloadAndMaybeDecrypt({
                directPath: targetDirectPath,
                encFilehash: targetEncFilehash,
                filehash: targetFilehash,
                mediaKey: targetMediaKey,
                mediaKeyTimestamp: targetMediaKeyTimestamp,
                type: targetType,
                mimetype: meta.mimetype,
                signal: new AbortController().signal,
                downloadQpl: mockQpl
            });

            if (!decryptedStream) throw new Error('Decrypted stream kosong');

            let b64Data = '';
            if (window.WWebJS && typeof window.WWebJS.arrayBufferToBase64Async === 'function') {
                b64Data = await window.WWebJS.arrayBufferToBase64Async(decryptedStream);
            } else if (decryptedStream instanceof ArrayBuffer || ArrayBuffer.isView(decryptedStream)) {
                const bytes = new Uint8Array(decryptedStream.buffer || decryptedStream);
                let binary = '';
                const len = bytes.byteLength;
                for (let i = 0; i < len; i++) {
                    binary += String.fromCharCode(bytes[i]);
                }
                b64Data = btoa(binary);
            } else {
                const blob = decryptedStream instanceof Blob ? decryptedStream : new Blob([decryptedStream]);
                const reader = new FileReader();
                b64Data = await new Promise((resolve, reject) => {
                    reader.onloadend = () => {
                        if (reader.result) {
                            resolve(reader.result.toString().split(',')[1]);
                        } else {
                            reject(new Error('FileReader result kosong'));
                        }
                    };
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });
            }

            return {
                data: b64Data,
                mimetype: meta.mimetype || 'image/jpeg',
                filename: meta.filename || 'media_hd',
                filesize: meta.size || b64Data.length,
                isThumbnail: false
            };
        }, mediaPayload);
    } catch (e) {
        console.warn('⚠️ [Tier 1 HD Puppeteer] Gagal mengambil media resolusi tinggi:', e.message);
        return null;
    }
}

// 3-Tier Fallback Strategy
async function downloadMediaWithRetry(msg, maxRetries = 4) {
    // Tier 1: HD Puppeteer Evaluator (Direct Store Access)
    console.log('🔄 [Tier 1] Mencoba Puppeteer HD Evaluator...');
    const hdResult = await downloadMediaHDPuppeteer(client, msg);
    if (hdResult && hdResult.data && hdResult.data.length > 0) {
        console.log('✅ [Tier 1] Berhasil mengunduh media HD via Puppeteer!');
        return hdResult;
    }

    // Tier 2: Standard downloadMedia() via whatsapp-web.js
    console.log('🔄 [Tier 2] Mencoba standard msg.downloadMedia()...');
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const delay = Math.pow(2, attempt - 1) * 1500; 
            await new Promise(r => setTimeout(r, delay));
            
            const downloaded = await msg.downloadMedia();
            if (downloaded && downloaded.data && downloaded.data.length > 0) {
                downloaded.isThumbnail = false; // Asumsikan ini resolusi penuh, walau terkadang gagal (masalah 'r')
                console.log(`✅ [Tier 2] Berhasil mengunduh pada percobaan ke-${attempt}.`);
                return downloaded;
            }
        } catch (e) {
            console.warn(`⏳ [Tier 2] Percobaan ${attempt}/${maxRetries} gagal... (${e?.message || e})`);
        }
    }
    
    // Tier 3: Micro-thumbnail Fallback
    console.log(`🔄 [Tier 3] Gagal mengunduh media asli. Menggunakan fallback thumbnail msg._data.body...`);
    if (msg._data && msg._data.body) {
        return {
            data: msg._data.body,
            mimetype: msg._data.mimetype || msg.mimetype || 'image/jpeg',
            filename: msg._data.filename || msg.filename || 'fallback_thumbnail.jpg',
            isThumbnail: true
        };
    }
    
    return null;
}

// saveIncomingMedia dinonaktifkan untuk optimasi In-Memory (Zero Disk I/O)


// ─── 9. Handler Approval Khusus Admin (Y / N) ──────────────────────────────────
async function handleAdminApprovalCommand(msg, userMessage, from) {
    const cleanText = userMessage.trim();
    const upperText = cleanText.toUpperCase();

    // 1. APPROVAL: Ketik "Y" -> Kirim jawaban AI ke grup
    if (upperText === 'Y' || upperText === 'YA' || upperText === 'YES' || upperText.startsWith('Y ')) {
        if (pendingApprovals.size > 0) {
            const parts = cleanText.split(' ');
            const targetId = parts[1] || lastPendingId || Array.from(pendingApprovals.keys())[pendingApprovals.size - 1];

            if (targetId && pendingApprovals.has(targetId)) {
                const item = pendingApprovals.get(targetId);
                const sent = await client.sendMessage(item.groupId, item.replyText);
                if (sent?.id?._serialized) botSentMessageIds.add(sent.id._serialized);

                pendingApprovals.delete(targetId);
                if (lastPendingId === targetId) lastPendingId = null;

                await client.sendMessage(from, `✅ Jawaban [ID #${targetId}] TELAH BERHASIL DIKIRIM ke grup "${item.groupName}".`);
                console.log(`📤 [APPROVED Y] Jawaban terkirim ke grup [${item.groupName}]`);
                return true;
            }
        } else {
            await client.sendMessage(from, '⚠️ Tidak ada draf antrean grup yang sedang menunggu konfirmasi.');
            return true;
        }
    }

    // 2. REJECT: Ketik "N" -> Kirim pesan pengalihan ke Made Ryan
    if (upperText === 'N' || upperText === 'NO' || upperText === 'TIDAK' || upperText.startsWith('N ')) {
        if (pendingApprovals.size > 0) {
            const parts = cleanText.split(' ');
            const targetId = parts[1] || lastPendingId || Array.from(pendingApprovals.keys())[pendingApprovals.size - 1];

            if (targetId && pendingApprovals.has(targetId)) {
                const item = pendingApprovals.get(targetId);
                const rejectionNotice = `Mohon maaf, pertanyaan tersebut belum dapat saya jawab. Silakan langsung berkonsultasi atau bertanya kepada Made Ryan.`;
                
                const sent = await client.sendMessage(item.groupId, rejectionNotice);
                if (sent?.id?._serialized) botSentMessageIds.add(sent.id._serialized);

                pendingApprovals.delete(targetId);
                if (lastPendingId === targetId) lastPendingId = null;

                await client.sendMessage(from, `🗑️ Draf [ID #${targetId}] DITOLAK.\nPesan pengalihan ke Made Ryan telah dikirim ke grup "${item.groupName}".`);
                console.log(`🗑️ [REJECTED N] Pesan pengalihan dikirim ke grup [${item.groupName}]`);
                return true;
            }
        } else {
            await client.sendMessage(from, '⚠️ Tidak ada antrean grup yang perlu ditolak.');
            return true;
        }
    }

    return false;
}

// ─── 10. Handler Utama Pesan Masuk (Multimodal & Anti-Looping) ────────────────
async function handleIncomingMessage(msg, allowFromMe = false) {
    try {
        if (!msg) return;

        const msgId = msg.id?._serialized;
        if (msgId) {
            if (processedMessageIds.has(msgId)) return;
            if (botSentMessageIds.has(msgId)) {
                botSentMessageIds.delete(msgId);
                return;
            }
            markMessageProcessed(msgId);
        }

        // Jangan pernah memproses status broadcast
        if (msg.from === 'status@broadcast' || msg.broadcast) return;

        // Anti-Looping Ketat: Bot TIDAK boleh merespon pesannya sendiri kecuali diizinkan (self-test)
        if (msg.fromMe && !allowFromMe) return;

        const rawFrom = msg.from || '';
        const rawTo = msg.to || '';
        const remoteJid = msg.id?.remote || '';
        const isGroup = rawFrom.endsWith('@g.us') || rawTo.endsWith('@g.us') || remoteJid.endsWith('@g.us');
        const targetChatId = isGroup ? (rawFrom.endsWith('@g.us') ? rawFrom : (rawTo.endsWith('@g.us') ? rawTo : remoteJid)) : rawFrom;
        const from = targetChatId;
        let userMessage = (msg.body || '').trim();

        // ── A. Penanganan Pesan Personal / DM (Private Chat) ─────────────────
        if (!isGroup) {
            // Cek apakah pesan adalah perintah approval Y / N dari Admin
            const isApprovalHandled = await handleAdminApprovalCommand(msg, userMessage, rawFrom);
            if (isApprovalHandled) return;

            // Jika whitelist aktif, hanya nomor admin yang diizinkan
            const currentConfig = getConfig();
            if (currentConfig.whitelist_only) {
                const senderNumber = from.replace('@c.us', '').replace('@lid', '');
                const isWhitelisted = (currentConfig.admin_numbers || []).some(admin => senderNumber.includes(admin.replace(/^0/, '62')));
                if (!isWhitelisted) {
                    console.log(`⛔ [DM DIABAIKAN] Nomor ${senderNumber} bukan admin/whitelist.`);
                    return;
                }
            }

            // Unduh media jika ada (dengan resolusi penuh), atau ambil dari pesan yang di-quote
            let mediaAttachment = null;
            
            let mediaFailedToDownload = false;

            if (msg.hasMedia) {
                console.log(`📥 [DM MEDIA HD] Mengunduh lampiran ${msg.type}...`);
                const downloaded = await downloadMediaWithRetry(msg, 4);
                if (downloaded && downloaded.data) {
                    mediaAttachment = {
                        mimetype: downloaded.mimetype,
                        data: downloaded.data,
                        filename: downloaded.filename
                    };
                    
                } else {
                    console.warn(`⚠️ [DM MEDIA] Gagal mengunduh file media asli beresolusi tinggi.`);
                    mediaFailedToDownload = true;
                }
            } else if (msg.hasQuotedMsg) {
                try {
                    const quoted = await msg.getQuotedMessage();
                    if (quoted && quoted.hasMedia) {
                        console.log(`📥 [DM QUOTED MEDIA HD] Mengunduh lampiran ${quoted.type} dari pesan yang di-quote...`);
                        const downloaded = await downloadMediaWithRetry(quoted, 4);
                        if (downloaded && downloaded.data) {
                            mediaAttachment = {
                                mimetype: downloaded.mimetype,
                                data: downloaded.data,
                                filename: downloaded.filename
                            };
                            
                        } else {
                            console.warn(`⚠️ [DM QUOTED MEDIA] Gagal mengunduh file media dari pesan yang di-quote.`);
                            mediaFailedToDownload = true;
                        }
                    }
                } catch (e) {
                    console.warn('⚠️ Gagal download media quoted DM:', e.message);
                }
            }

            if (!userMessage && !mediaAttachment && !mediaFailedToDownload) return;

            if (mediaFailedToDownload) {
                const failNote = `[SISTEM BOT] Pengguna mencoba mengirimkan file media, namun sistem gagal mengunduhnya dari server WhatsApp. Mohon beritahu pengguna dengan sopan bahwa medianya gagal diunduh dan minta mereka untuk mengirim ulang.`;
                userMessage = userMessage ? `${userMessage}\n\n${failNote}` : failNote;
            } else if (!userMessage && mediaAttachment) {
                const fileName = mediaAttachment.filename || 'berkas';
                const cleanMime = normalizeMimeType(mediaAttachment.mimetype);
                if (msg.type === 'ptt' || msg.type === 'audio' || cleanMime.startsWith('audio/')) {
                    userMessage = 'Tolong dengarkan dan transkrip rekaman suara (voice note) ini dengan cermat, lalu berikan analisa dan rekomendasi solutif sesuai SOP proyek.';
                } else if (msg.type === 'video' || cleanMime.startsWith('video/')) {
                    userMessage = 'Tolong tonton dan analisa rekaman video teknis / visual proyek ini secara objektif. Rangkum temuan observasi penting, kondisi lapangan/proyek, dan rekomendasi tindak lanjutnya berdasarkan SOP proyek.';
                } else if (msg.type === 'image' || cleanMime.startsWith('image/')) {
                    userMessage = 'Tolong periksa dan analisa gambar teknis ini secara objektif dalam resolusi penuh. Berikan poin temuan analisa faktual dan rekomendasi tindak lanjutnya berdasarkan SOP proyek.';
                } else if (cleanMime === 'application/pdf' || msg.type === 'document') {
                    userMessage = `Tolong baca dan analisa dokumen PDF (${fileName}) ini secara menyeluruh. Rangkum poin-poin penting, pasal/spesifikasi teknis, dan rekomendasi tindak lanjutnya sesuai SOP proyek.`;
                } else {
                    userMessage = `Pengguna melampirkan berkas dokumen proyek (${fileName}). Berikan analisa dan instruksi tindak lanjut sesuai SOP proyek.`;
                }
            } else if (userMessage && mediaAttachment) {
                const fileName = mediaAttachment.filename || 'berkas';
                userMessage = `Pengguna melampirkan berkas (${fileName}, tipe: ${mediaAttachment.mimetype}) dengan catatan: "${userMessage}". Tolong analisa berkas tersebut bersama catatan pengguna secara faktual tanpa halusinasi dan berikan rekomendasi solutif berdasarkan SOP proyek.`;
            }

            if (mediaAttachment && mediaAttachment.isThumbnail) {
                const thumbNote = `[SISTEM BOT] PENTING: Berkas yang dilampirkan hanya berhasil diunduh sebagai micro-thumbnail (resolusi sangat rendah dan buram). JANGAN menganalisa hal-hal detail atau teks teknis karena pasti tidak terbaca. Sampaikan kepada pengguna bahwa gambar yang diterima buram/resolusi rendah, dan sarankan mereka mengirim ulang sebagai "Dokumen" (file PDF/DWG asli) atau foto close-up.`;
                userMessage = `${userMessage}\n\n${thumbNote}`;
            }

            console.log(`\n📥 [PERSONAL DM] Pesan dari [${from}]: "${userMessage.substring(0, 100)}..."`);
            
            // Catat kontak otomatis ke database_kontak.md
            const dmSenderName = msg._data?.notifyName || msg.pushname || from.replace('@c.us', '');
            recordContactInteraction(dmSenderName, from, 'DM', userMessage);

            let replyText = await getAIResponse(userMessage, mediaAttachment);



            const sent = await client.sendMessage(from, replyText);
            if (sent?.id?._serialized) {
                botSentMessageIds.add(sent.id._serialized);
                markMessageProcessed(sent.id._serialized);
            }
            console.log(`📤 [PERSONAL DM] Balasan terkirim ke [${from}]`);

            // Trigger Multi-Agent Memory & Growth Extraction di latar belakang
            runBackgroundAgents(userMessage, replyText, dmSenderName, from, false);
            return;
        }

        // ── B. Penanganan Pesan Grup (HANYA MERESPON JIKA BOT SECARA SPESIFIK DI-TAG ATAU DI-QUOTE) ──
        if (isGroup) {
            let groupName = 'Grup WhatsApp';
            try {
                const chat = await msg.getChat();
                if (chat?.name) groupName = chat.name;
            } catch {}

            let senderName = 'Anggota Grup';
            try {
                if (msg._data?.notifyName) senderName = msg._data.notifyName;
                else if (msg.author) senderName = msg.author.replace('@c.us', '').replace('@lid', '');
                else if (msg.from) senderName = msg.from.replace('@c.us', '').replace('@lid', '');
            } catch {}

            console.log(`\n👥 [PESAN GRUP MASUK: ${groupName}] dari [${senderName}]: "${userMessage || '(Media)'}"`);

            const mentions = [
                ...(msg.mentionedIds || []),
                ...(msg._data?.mentionedJidList || [])
            ];
            const lowerMsg = userMessage.toLowerCase();

            // Ambil ID bot sendiri untuk verifikasi tag yang akurat
            const botWid = client.info?.wid?._serialized || '';
            const botNumber = client.info?.wid?.user || '';

            // Cek apakah bot di-quote / reply
            let isReplyingToBot = false;
            if (msg.hasQuotedMsg) {
                try {
                    const quoted = await msg.getQuotedMessage();
                    if (quoted && (quoted.fromMe || quoted.author === botWid || (botNumber && quoted.author?.includes(botNumber)))) {
                        isReplyingToBot = true;
                    }
                } catch {}
            }

            // Trigger eksplisit HANYA untuk bot
            const isBotMentionedById = (botWid && mentions.includes(botWid)) || 
                                       (botNumber && mentions.some(m => m.includes(botNumber))) ||
                                       (botNumber && lowerMsg.includes(`@${botNumber}`));

            const currentConfig = getConfig();
            const botKeyword = (currentConfig.bot_name || 'arch draft').toLowerCase();
            const isBotMentionedByKeyword = lowerMsg.includes('@bot') ||
                                           lowerMsg.includes('@arch drafter service') ||
                                           lowerMsg.includes('@arch drafter') ||
                                           lowerMsg.includes('@arch draft') ||
                                           lowerMsg.includes('@arch') ||
                                           lowerMsg.includes('@drafter') ||
                                           lowerMsg.includes('@draft') ||
                                           lowerMsg.includes('@ai') ||
                                           lowerMsg.includes('@management') ||
                                           lowerMsg.includes('@studio') ||
                                           lowerMsg.includes('@konstruksi') ||
                                           lowerMsg.includes(`@${botKeyword}`);

            const shouldRespondInGroup = isBotMentionedById || isBotMentionedByKeyword || isReplyingToBot || (mentions.length > 0 && lowerMsg.includes('@'));

            // JIKA BOT TIDAK DITAG DI GRUP -> DIAM TOTAL (100% SILENT, Nol Konsumsi Token)
            if (!shouldRespondInGroup) {
                console.log(`🔇 [GRUP DIABAIKAN] Bot tidak di-tag / di-quote di grup [${groupName}]. (Silent)`);
                return;
            }

            console.log(`🎯 [GRUP TERPICU] Bot di-tag di grup [${groupName}]. Memproses balasan...`);

            // Unduh media jika ada lampiran, atau ambil dari pesan yang di-quote
            let mediaAttachment = null;
            
            let mediaFailedToDownload = false;

            if (msg.hasMedia) {
                console.log(`📥 [GRUP MEDIA HD] Mengunduh lampiran ${msg.type}...`);
                const downloaded = await downloadMediaWithRetry(msg, 4);
                if (downloaded && downloaded.data) {
                    mediaAttachment = {
                        mimetype: downloaded.mimetype,
                        data: downloaded.data,
                        filename: downloaded.filename
                    };
                    
                } else {
                    console.warn(`⚠️ [GRUP MEDIA] Gagal mengunduh file media asli.`);
                    mediaFailedToDownload = true;
                }
            } else if (msg.hasQuotedMsg) {
                try {
                    const quoted = await msg.getQuotedMessage();
                    if (quoted && quoted.hasMedia) {
                        console.log(`📥 [GRUP QUOTED MEDIA HD] Mengunduh lampiran ${quoted.type} dari pesan yang di-quote...`);
                        const downloaded = await downloadMediaWithRetry(quoted, 4);
                        if (downloaded && downloaded.data) {
                            mediaAttachment = {
                                mimetype: downloaded.mimetype,
                                data: downloaded.data,
                                filename: downloaded.filename
                            };
                            
                        } else {
                            console.warn(`⚠️ [GRUP QUOTED MEDIA] Gagal mengunduh file media dari pesan yang di-quote.`);
                            mediaFailedToDownload = true;
                        }
                    }
                } catch (e) {
                    console.warn('⚠️ Gagal download media quoted grup:', e.message);
                }
            }

            // Bersihkan semua tag bot agar prompt AI bersih
            let cleanQuestion = userMessage.replace(/@\d+/g, '')
                                         .replace(new RegExp(`@${botKeyword}`, 'gi'), '')
                                         .replace(/@arch drafter service/gi, '')
                                         .replace(/@arch drafter/gi, '')
                                         .replace(/@arch draft/gi, '')
                                         .replace(/@arch/gi, '')
                                         .replace(/@drafter/gi, '')
                                         .replace(/@draft/gi, '')
                                         .replace(/@bot/gi, '')
                                         .replace(/@ai/gi, '')
                                         .replace(/@management/gi, '')
                                         .replace(/@studio/gi, '')
                                         .replace(/@konstruksi/gi, '')
                                         .trim();

            if (!cleanQuestion && !mediaAttachment && !mediaFailedToDownload) {
                cleanQuestion = 'Halo bot, ada yang bisa dibantu?';
            } else if (mediaFailedToDownload) {
                const failNote = `[SISTEM BOT] Pengguna mencoba mengirimkan file media, namun sistem gagal mengunduhnya dari server WhatsApp. Mohon beritahu pengguna dengan sopan bahwa medianya gagal diunduh dan minta mereka untuk mengirim ulang.`;
                cleanQuestion = cleanQuestion ? `${cleanQuestion}\n\n${failNote}` : failNote;
            } else if (!cleanQuestion && mediaAttachment) {
                const fileName = mediaAttachment.filename || 'berkas';
                const cleanMime = normalizeMimeType(mediaAttachment.mimetype);
                if (msg.type === 'ptt' || msg.type === 'audio' || cleanMime.startsWith('audio/')) {
                    cleanQuestion = 'Tolong dengarkan dan transkrip rekaman suara (voice note) ini dengan cermat, lalu berikan analisa dan rekomendasi solutif sesuai SOP proyek.';
                } else if (msg.type === 'video' || cleanMime.startsWith('video/')) {
                    cleanQuestion = 'Tolong tonton dan analisa rekaman video teknis / visual proyek ini secara objektif. Rangkum temuan observasi penting, kondisi lapangan/proyek, dan rekomendasi tindak lanjutnya berdasarkan SOP proyek.';
                } else if (msg.type === 'image' || cleanMime.startsWith('image/')) {
                    cleanQuestion = 'Tolong periksa dan analisa gambar teknis ini secara objektif dalam resolusi penuh. Berikan poin temuan analisa faktual dan rekomendasi tindak lanjutnya berdasarkan SOP proyek.';
                } else if (cleanMime === 'application/pdf' || msg.type === 'document') {
                    cleanQuestion = `Tolong baca dan analisa dokumen PDF (${fileName}) ini secara menyeluruh. Rangkum poin-poin penting, pasal/spesifikasi teknis, dan rekomendasi tindak lanjutnya sesuai SOP proyek.`;
                } else {
                    cleanQuestion = `Pengguna melampirkan berkas dokumen proyek (${fileName}). Berikan analisa dan instruksi tindak lanjut sesuai SOP proyek.`;
                }
            } else if (cleanQuestion && mediaAttachment) {
                const fileName = mediaAttachment.filename || 'berkas';
                cleanQuestion = `Pengguna melampirkan berkas (${fileName}, tipe: ${mediaAttachment.mimetype}) dengan catatan: "${cleanQuestion}". Tolong analisa berkas tersebut bersama catatan pengguna secara faktual tanpa halusinasi dan berikan rekomendasi solutif berdasarkan SOP proyek.`;
            }

            if (mediaAttachment && mediaAttachment.isThumbnail) {
                const thumbNote = `[SISTEM BOT] PENTING: Berkas yang dilampirkan hanya berhasil diunduh sebagai micro-thumbnail (resolusi sangat rendah dan buram). JANGAN menganalisa hal-hal detail atau teks teknis karena pasti tidak terbaca. Sampaikan kepada pengguna bahwa gambar yang diterima buram/resolusi rendah, dan sarankan mereka mengirim ulang sebagai "Dokumen" (file PDF/DWG asli) atau foto close-up.`;
                cleanQuestion = `${cleanQuestion}\n\n${thumbNote}`;
            }

            console.log(`\n👥 [GRUP DITAG: ${groupName}] Pesan dari [${senderName}]: "${cleanQuestion}"`);

            // Catat kontak otomatis ke database_kontak.md
            recordContactInteraction(senderName, msg.author || msg.from, `Grup (${groupName})`, cleanQuestion);

            let draftReply = await getAIResponse(cleanQuestion, mediaAttachment);


            const isSensitive = isImportantOrSensitive(cleanQuestion);

            // B.1. Pertanyaan Teknis / Standar Proyek -> Langsung Balas Otomatis di Grup
            if (!isSensitive) {
                console.log(`💡 [PERTANYAAN TEKNIS] Langsung membalas ke grup [${groupName}].`);
                const sent = await client.sendMessage(from, draftReply);
                if (sent?.id?._serialized) {
                    botSentMessageIds.add(sent.id._serialized);
                    markMessageProcessed(sent.id._serialized);
                }
                console.log(`📤 [AUTO-REPLY GRUP] Balasan terkirim ke [${groupName}]`);

                // Trigger Multi-Agent Memory & Growth Extraction di latar belakang
                runBackgroundAgents(cleanQuestion, draftReply, senderName, msg.author || msg.from, true);
                return;
            }

            // B.2. Pertanyaan Penting / Sensitif (Fee, Kontrak, Link, Dokumen Rahasia) -> Wajib Approval Made Ryan
            console.log(`🔒 [PERMINTAAN SENSITIF] Mengirim draf approval ke Made Ryan (+${ADMIN_NUMBER})`);
            const pendingId = Date.now().toString().slice(-4);
            pendingApprovals.set(pendingId, {
                groupId: from,
                groupName: groupName,
                senderName: senderName,
                userMessage: cleanQuestion,
                replyText: draftReply,
                timestamp: Date.now()
            });
            lastPendingId = pendingId;

            const adminJid = `${ADMIN_NUMBER}@c.us`;
            const confirmationNotice = 
`🔔 [PERMINTAAN SENSITIF DI GRUP - ID #${pendingId}]
📍 Grup: ${groupName}
👤 Penanya: ${senderName}
💬 Pertanyaan:
"${cleanQuestion}"

📝 Draf Jawaban AI:
${draftReply}

👉 Pilih Aksi:
- Ketik "Y" = Setujui & kirim draf ini ke grup
- Ketik "N" = Tolak & kirim pesan "Harap bertanya kepada Made Ryan" ke grup`;

            const sentNotice = await client.sendMessage(adminJid, confirmationNotice);
            if (sentNotice?.id?._serialized) {
                botSentMessageIds.add(sentNotice.id._serialized);
                markMessageProcessed(sentNotice.id._serialized);
            }
            console.log(`📨 [APPROVAL NOTICE] Terkirim ke Admin (+${ADMIN_NUMBER})`);
            return;
        }
    } catch (err) {
        console.error('❌ Error pada handler pesan:', err?.message || err);
    }
}

// ─── 11. Event Listener WhatsApp ──────────────────────────────────────────────
// 1. Listener untuk pesan masuk dari orang lain
client.on('message', async (msg) => {
    await handleIncomingMessage(msg, false);
});

// 2. Listener untuk pesan yang dibuat dari akun bot sendiri (Self-Chat Approval & Self-Tag di Grup)
client.on('message_create', async (msg) => {
    if (!msg || !msg.fromMe) return;

    const msgId = msg.id?._serialized;
    if (msgId && botSentMessageIds.has(msgId)) return;

    const rawFrom = msg.from || '';
    const rawTo = msg.to || '';
    const remoteJid = msg.id?.remote || '';
    const isGroup = rawFrom.endsWith('@g.us') || rawTo.endsWith('@g.us') || remoteJid.endsWith('@g.us');

    // A. Jika Admin mengetikkan Y / N di DM (Self-Chat Approval)
    if (!isGroup) {
        const text = (msg.body || '').trim().toUpperCase();
        if (text === 'Y' || text === 'N' || text === 'YA' || text === 'NO' || text === 'TIDAK' || text.startsWith('Y ') || text.startsWith('N ')) {
            if (msgId && processedMessageIds.has(msgId)) return;
            if (msgId) markMessageProcessed(msgId);
            await handleAdminApprovalCommand(msg, msg.body, msg.to || msg.from);
        }
        return;
    }

    // B. Jika pesan dikirim di dalam GRUP dari akun sendiri (Self-Testing di Grup)
    if (isGroup) {
        if (msgId && processedMessageIds.has(msgId)) return;
        await handleIncomingMessage(msg, true);
    }
});

// ─── 12. Graceful Shutdown & Pembersihan Proses ────────────────────────────────
let isShuttingDown = false;
async function cleanupAndExit() {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`\n🛑 Menghentikan engine [${config.bot_name}]...`);
    try {
        await client.destroy();
    } catch {}
    console.log(`👋 Sesi ditutup dengan bersih.`);
    process.exit(0);
}

process.on('SIGINT', cleanupAndExit);
process.on('SIGTERM', cleanupAndExit);
process.on('uncaughtException', (err) => console.error('❌ Uncaught Exception:', err.message));
process.on('unhandledRejection', (reason) => console.error('❌ Unhandled Rejection:', reason?.message || reason));

console.log(`🚀 Menginisialisasi Engine untuk [${config.bot_name}]...`);
client.initialize();
