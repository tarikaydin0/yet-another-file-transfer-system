# Build frontend, then compile the full Rust binary (with embedded web assets)
Write-Host "=== YAFTS Build ===" -ForegroundColor Cyan

# 1. Build React frontend
Write-Host "`n[1/2] Building frontend..." -ForegroundColor Yellow
Push-Location web
npm install --silent
npx vite build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Frontend build failed!" -ForegroundColor Red
    Pop-Location
    exit 1
}
Pop-Location
Write-Host "Frontend built -> web/dist/" -ForegroundColor Green

# 2. Build Rust binary (release)
Write-Host "`n[2/2] Building Rust binary..." -ForegroundColor Yellow
cargo build --release
if ($LASTEXITCODE -ne 0) {
    Write-Host "Rust build failed!" -ForegroundColor Red
    exit 1
}
Write-Host "Binary built -> target/release/yafts-server.exe" -ForegroundColor Green

Write-Host "`n=== Build complete! ===" -ForegroundColor Cyan
Write-Host "Run with:  .\target\release\yafts-server.exe"
