Write-Host "========================================" -ForegroundColor Cyan
Write-Host "      Web Vuln Scanner - Yi Jian Qi Dong" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")

Write-Host "[Prepare] Cleaning old services..." -ForegroundColor Gray
netstat -ano | Select-String ":8000.*LISTENING" | ForEach-Object {
    $parts = $_ -split '\s+'
    $pid = $parts[$parts.Length - 2].Trim()
    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue 2>$null
}
netstat -ano | Select-String ":5173.*LISTENING" | ForEach-Object {
    $parts = $_ -split '\s+'
    $pid = $parts[$parts.Length - 2].Trim()
    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue 2>$null
}
Start-Sleep -Seconds 1
Write-Host "       Done" -ForegroundColor Green
Write-Host ""

Write-Host "[1/3] Starting Backend API (Port 8000)..." -ForegroundColor Gray
$backend = Start-Process -FilePath "C:\Users\lenovo\AppData\Local\Programs\Python\Python311\python.exe" -ArgumentList "-m","uvicorn","app.main:app","--host","127.0.0.1","--port","8000" -WorkingDirectory "d:\code\diaoyu\backend" -WindowStyle Minimized -PassThru

for ($i = 0; $i -lt 15; $i++) {
    try {
        $null = Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/v1/stats/" -UseBasicParsing -TimeoutSec 3
        Write-Host "       Backend Ready (http://127.0.0.1:8000)" -ForegroundColor Green
        break
    } catch {
        if ($i -eq 14) {
            Write-Host "       Backend start failed!" -ForegroundColor Red
            Write-Host "Press Enter to exit..."
            Read-Host
            exit 1
        }
        Start-Sleep -Seconds 1
    }
}
Write-Host ""

Write-Host "[2/3] Starting Frontend (Port 5173)..." -ForegroundColor Gray
$frontend = Start-Process -FilePath "cmd" -ArgumentList "/c","npm","run","dev" -WorkingDirectory "d:\code\diaoyu\frontend" -WindowStyle Minimized -PassThru

Write-Host "       Waiting for Vite (first time ~10s)..." -ForegroundColor Gray
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    try {
        $null = Invoke-WebRequest -Uri "http://localhost:5173" -UseBasicParsing -TimeoutSec 2
        $ready = $true
        break
    } catch {
        Start-Sleep -Seconds 1
    }
}
if ($ready) {
    Write-Host "       Frontend Ready (http://localhost:5173)" -ForegroundColor Green
} else {
    Write-Host "       Frontend start timeout, please check Node.js" -ForegroundColor Yellow
}
Write-Host ""

Write-Host "[3/3] Opening browser..." -ForegroundColor Gray
Start-Process "http://localhost:5173"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   Startup Complete!" -ForegroundColor Cyan
Write-Host "   URL: http://localhost:5173" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "   Services run in background." -ForegroundColor Gray
Write-Host "   Close this window safely." -ForegroundColor Gray
Write-Host "   Use Stop-Service.bat to stop." -ForegroundColor Gray
Write-Host ""
try { Write-Host "Press Enter to close this window..."; Read-Host } catch { Start-Sleep -Seconds 3 }