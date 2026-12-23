<#
  limpar-agentes-externos.ps1 — Saneamento Seguro do Repositório do Trilha da Informação (v5.9.6)
  Remove exclusivamente sobras conhecidas de aplicativos externos (ex.: Caderno de Estudo enviado por engano),
  preservando 100% dos arquivos oficiais do Trilha (index.html, sw.js, pix-config.js, manifest.webmanifest,
  icons/, audio/, backgrounds/ e demais arquivos do projeto).
#>

$ErrorActionPreference = "Stop"
$alvo = Get-Location

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " Saneamento de Agentes Externos — Trilha da Informacao" -ForegroundColor Cyan
Write-Host " Pasta atual: $alvo" -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Cyan

if (-not (Test-Path (Join-Path $alvo "index.html"))) {
    Write-Host "ERRO: index.html nao encontrado nesta pasta. Execute dentro da pasta do repositorio trilha-da-informacao-ufpb." -ForegroundColor Red
    exit 1
}

$htmlHead = Get-Content (Join-Path $alvo "index.html") -TotalCount 35 -Raw
if ($htmlHead -notmatch "Trilha da Informa") {
    Write-Host "ABORTADO: o index.html desta pasta nao parece ser do Trilha da Informacao." -ForegroundColor Red
    exit 1
}

$alvosArquivos = @(
    "manifest.json",
    "CHECKLIST-TESTES.md",
    "app.css",
    "crossword-engine.js",
    "storage.js"
)

$alvosPastas = @(
    "estudos",
    "prompts"
)

$encontrados = @()
foreach ($f in $alvosArquivos) {
    $p = Join-Path $alvo $f
    if (Test-Path $p -PathType Leaf) { $encontrados += $p }
}
foreach ($d in $alvosPastas) {
    $p = Join-Path $alvo $d
    if (Test-Path $p -PathType Container) { $encontrados += $p }
}

$assetsDir = Join-Path $alvo "assets"
if ((Test-Path $assetsDir -PathType Container) -and (
    (Test-Path (Join-Path $assetsDir "js\cloze-engine.js")) -or
    (Test-Path (Join-Path $assetsDir "css\tokens.css"))
)) {
    $encontrados += $assetsDir
}

if ($encontrados.Count -eq 0) {
    Write-Host "Nenhum arquivo ou pasta externa encontrada. O repositorio do Trilha esta limpo!" -ForegroundColor Green
    exit 0
}

Write-Host "`nItens externos detectados para remocao:" -ForegroundColor Yellow
$encontrados | ForEach-Object { Write-Host "  - $_" -ForegroundColor Yellow }

$resp = Read-Host "`nDigite SIM para remover esses itens agora"
if ($resp -ne "SIM") {
    Write-Host "Operacao cancelada. Nada foi alterado." -ForegroundColor Gray
    exit 0
}

foreach ($item in $encontrados) {
    Remove-Item -LiteralPath $item -Recurse -Force
    Write-Host "Removido: $item" -ForegroundColor Green
}

Write-Host "`nLimpeza concluida! Se estiver usando Git local, rode:" -ForegroundColor Cyan
Write-Host "  git add -A && git commit -m 'Remover arquivos externos do repositorio' && git push" -ForegroundColor White
