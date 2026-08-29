<#
.SYNOPSIS
    Automated Jules Dispatcher Script for Arch Draft AI Ecosystem.
    Menghubungkan template instruksi standar & tim agen spesialis dengan Google Jules CLI.

.EXAMPLE
    .\scripts\jules_dispatch.ps1 -Task "Perbaiki file upload low resolusi & voice note" -Agents "Soma, Vira"
    .\scripts\jules_dispatch.ps1 -Task "Tambahkan fitur monitoring" -Module "Made Ryan Bot Ver 2" -Agents "Kresna, Arga"
#>

[CmdletBinding()]
param (
    [Parameter(Mandatory = $true, Position = 0)]
    [string]$Task,

    [Parameter(Mandatory = $false)]
    [string]$Module = "Made Ryan Bot Ver 2",

    [Parameter(Mandatory = $false)]
    [string]$Files = "engine.js, prompt_template.md, config.json",

    [Parameter(Mandatory = $false)]
    [string]$Agents = "All",

    [Parameter(Mandatory = $false)]
    [string]$Criteria = "- Pastikan kode berjalan tanpa error (node --check engine.js).`n- Output rapi dan modular.`n- Bebas dari tanda bintang (*) untuk teks WhatsApp.",

    [Parameter(Mandatory = $false)]
    [string]$Repo = "",

    [Parameter(Mandatory = $false)]
    [int]$Parallel = 1,

    [Parameter(Mandatory = $false)]
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"

# 1. Resolusi Path Workspace & Template
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir
$TemplatePath = Join-Path $RootDir "templates\jules_prompt_template.md"

if (-not (Test-Path $TemplatePath)) {
    Write-Error "Template tidak ditemukan di: $TemplatePath"
    exit 1
}

# 2. Deteksi Repository GitHub
if ([string]::IsNullOrWhiteSpace($Repo)) {
    try {
        Push-Location $RootDir
        $gitRemote = git remote get-url origin 2>$null
        if ($gitRemote) {
            if ($gitRemote -match "github\.com[/:](.+?)(?:\.git)?$") {
                $Repo = $matches[1]
            }
        }
        Pop-Location
    } catch {}
}

if ([string]::IsNullOrWhiteSpace($Repo)) {
    $Repo = "123kill123/02_BOT_MANAGEMENT"
}

# 3. Resolusi Tim Agen Spesialis yang Terlibat
$agentList = @()
$agentsLower = $Agents.ToLower()
$allAgents = ($agentsLower -eq "all" -or $agentsLower -eq "semua" -or [string]::IsNullOrWhiteSpace($Agents))

if ($allAgents -or $agentsLower.Contains("kresna") -or $agentsLower.Contains("orchestrator")) {
    $agentList += "1. **KRESNA (WA Bot Orchestrator)**:`n   - Pastikan kode modular, zero memory leaks, dan mendukung hot-reload config.json.`n   - Validasi sintaks engine bebas dari unhandled promise rejections."
}

if ($allAgents -or $agentsLower.Contains("soma") -or $agentsLower.Contains("memory")) {
    $agentList += "2. **SOMA (WA Memory & Knowledge Master)**:`n   - Pastikan setiap interaksi penting tercatat di 'memory/made_ryan_profile.md' dan 'memory/learned_knowledge.md'.`n   - Sinkronisasikan database kontak di 'data_proyek/database_kontak.md'."
}

if ($allAgents -or $agentsLower.Contains("arga") -or $agentsLower.Contains("rfi") -or $agentsLower.Contains("project")) {
    $agentList += "3. **ARGA (Project & RFI Tracker)**:`n   - Pastikan janji dan komitmen pengerjaan tercatat di 'data_proyek/action_items.md'.`n   - Jaga alur approval admin (Y/N) untuk permintaan informasi penting/sensitif."
}

if ($allAgents -or $agentsLower.Contains("vira") -or $agentsLower.Contains("vision") -or $agentsLower.Contains("media")) {
    $agentList += "4. **VIRA (Multimodal Vision & Voice QA)**:`n   - Verifikasi pengunduhan media HD tanpa penurunan resolusi.`n   - Tegakkan aturan strict visual evidence (anti-halusinasi) dan normalisasi audio OGG/Opus voice note."
}

if ($allAgents -or $agentsLower.Contains("kavya") -or $agentsLower.Contains("prompt")) {
    $agentList += "5. **KAVYA (WA Prompt & Tone Engineer)**:`n   - Desain prompt_template.md yang adaptif untuk personal bot maupun bot divisi.`n   - Tegakkan aturan ketat NO-ASTERISK (*) dan format pesan WhatsApp yang bersih."
}

if ($agentList.Count -eq 0) {
    $agentList += "- **Tim Spesialis Terpilih**: $Agents (Ikuti seluruh standar arsitektur dan kualitas kode ekosistem Made Ryan)."
}

$renderedAgents = $agentList -join "`n`n"

# 4. Load & Render Template Prompt
$templateContent = Get-Content -Path $TemplatePath -Raw -Encoding UTF8
$renderedPrompt = $templateContent `
    -replace "\{\{TASK_DESCRIPTION\}\}", $Task `
    -replace "\{\{TARGET_MODULE\}\}", $Module `
    -replace "\{\{TARGET_FILES\}\}", $Files `
    -replace "\{\{INVOLVED_AGENTS\}\}", $renderedAgents `
    -replace "\{\{ACCEPTANCE_CRITERIA\}\}", $Criteria

Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host "JULES AUTOMATED DISPATCHER" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Target Repository : $Repo" -ForegroundColor Yellow
Write-Host "Modul Target      : $Module" -ForegroundColor Yellow
Write-Host "Tim Agen Pilihan  : $Agents" -ForegroundColor Yellow
Write-Host "Target Files      : $Files" -ForegroundColor Yellow
Write-Host "Parallel Runs     : $Parallel" -ForegroundColor Yellow
Write-Host "--------------------------------------------------------" -ForegroundColor DarkGray
Write-Host "Draf Prompt Lengkap:" -ForegroundColor White
Write-Host $renderedPrompt -ForegroundColor Gray
Write-Host "========================================================`n" -ForegroundColor Cyan

if ($DryRun) {
    Write-Host "[DRY RUN] Perintah tidak dieksekusi ke Jules CLI." -ForegroundColor Yellow
    exit 0
}

# 5. Resolusi Binary Jules CLI
$directBinaryPath = "$env:APPDATA\npm\node_modules\@google\jules\node_modules\.bin\jules.exe"
$julesExec = if (Test-Path $directBinaryPath) { $directBinaryPath } else { "jules" }

# 6. Eksekusi Perintah Jules CLI via Piping
Write-Host "Mengirimkan sesi tugas ke Google Jules..." -ForegroundColor Cyan

$tempPromptFile = Join-Path $env:TEMP "jules_task_$([DateTime]::UtcNow.Ticks).txt"
[System.IO.File]::WriteAllText($tempPromptFile, $renderedPrompt, [System.Text.Encoding]::UTF8)

$julesArgs = @("new")
if ($Repo) {
    $julesArgs += @("--repo", $Repo)
}
if ($Parallel -gt 1) {
    $julesArgs += @("--parallel", $Parallel)
}

try {
    Get-Content $tempPromptFile -Raw -Encoding UTF8 | & $julesExec @julesArgs
    Write-Host "`nTugas berhasil dikirim ke Jules!" -ForegroundColor Green
    Write-Host "Cek status sesi kapan saja dengan: jules remote list --session" -ForegroundColor Yellow
    Write-Host "Tarik hasil kerja Jules dengan  : jules remote pull --session [SESSION_ID] --apply`n" -ForegroundColor Yellow
} catch {
    Write-Error ("Gagal mengeksekusi jules CLI: " + $_.Exception.Message)
} finally {
    if (Test-Path $tempPromptFile) { Remove-Item $tempPromptFile -Force -ErrorAction SilentlyContinue }
}
