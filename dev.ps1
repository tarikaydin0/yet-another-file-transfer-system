# Start both Vite dev server and Rust backend for development
Write-Host "=== YAFTS Development Mode ===" -ForegroundColor Cyan

# 1. Start Vite dev server (background)
Write-Host "`n[1/2] Starting Vite dev server on :5173..." -ForegroundColor Yellow
$viteJob = Start-Job -ScriptBlock {
    Set-Location $using:PWD\web
    npx vite --host
}

# 2. Start Rust backend
Write-Host "[2/2] Starting Rust backend on :7878..." -ForegroundColor Yellow
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Green
Write-Host "Backend:  http://localhost:7878" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop both servers`n" -ForegroundColor DarkGray

try {
    cargo run -- --no-tls --no-mdns
} finally {
    # Cleanup Vite when Rust server stops
    Stop-Job $viteJob -ErrorAction SilentlyContinue
    Remove-Job $viteJob -ErrorAction SilentlyContinue
    Write-Host "`nServers stopped." -ForegroundColor Yellow
}
