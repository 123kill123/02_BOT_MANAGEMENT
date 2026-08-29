<#
.SYNOPSIS
    Automated Jules Dispatcher Script for Arch Draft AI Ecosystem.
    Menghubungkan template instruksi standar dengan Google Jules CLI.

.EXAMPLE
    .\scripts\jules_dispatch.ps1 -Task "Perbaiki file upload low resolusi & voice note"
    .\scripts\jules_dispatch.ps1 -Task "Tambahkan fitur monitoring" -Module "Made Ryan Bot Ver 2" -Files "engine.js"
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

# 3. Load & Render Template Prompt
$templateContent = Get-Content -Path $TemplatePath -Raw -Encoding UTF8
$renderedPrompt = $templateContent `
    -replace "\{\{TASK_DESCRIPTION\}\}", $Task `
    -replace "\{\{TARGET_MODULE\}\}", $Module `
    -replace "\{\{TARGET_FILES\}\}", $Files `
    -replace "\{\{ACCEPTANCE_CRITERIA\}\}", $Criteria

Write-Host "`n========================================================" -ForegroundColor Cyan
Write-Host "JULES AUTOMATED DISPATCHER" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Target Repository : $Repo" -ForegroundColor Yellow
Write-Host "Modul Target      : $Module" -ForegroundColor Yellow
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

# 4. Resolusi Binary Jules CLI
$directBinaryPath = "$env:APPDATA\npm\node_modules\@google\jules\node_modules\.bin\jules.exe"
$julesExec = if (Test-Path $directBinaryPath) { $directBinaryPath } else { "jules" }

# 5. Eksekusi Perintah Jules CLI via Piping
Write-Host "Mengirimkan sesi tugas ke Google Jules..." -ForegroundColor Cyan

$tempPromptFile = Join-Path $env:TEMP "jules_task_$(Get-Date -Format 'yyyyMMdd_HHmmss').txt"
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
