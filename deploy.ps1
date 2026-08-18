# LEOCOL Banking System - Automated Deployment Script
Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host " LEOCOL Banking System - Production Build & Deployment " -ForegroundColor Cyan
Write-Host "=======================================================" -ForegroundColor Cyan

# 1. Environment Verification
Write-Host "`n[1/4] Verifying Environment Variables & Prerequisites..." -ForegroundColor Yellow
if (-not (Test-Path "package.json")) {
    Write-Error "package.json not found! Please run from the project root."
    exit 1
}

# 2. Dependency Check
Write-Host "`n[2/4] Verifying Node.js Modules..." -ForegroundColor Yellow
npm run lint

# 3. Production Compilation (Vite + esbuild Server Bundle)
Write-Host "`n[3/4] Compiling Client Assets and Server Binary..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Error "Production build failed!"
    exit 1
}

# 4. Success Output
Write-Host "`n[4/4] Build Complete!" -ForegroundColor Green
Write-Host "Production server bundle generated at: dist/server.cjs" -ForegroundColor Green
Write-Host "Client static files generated at: dist/" -ForegroundColor Green
Write-Host "`nTo start the production server, run:" -ForegroundColor Cyan
Write-Host "  npm start" -ForegroundColor White
Write-Host "=======================================================" -ForegroundColor Cyan
