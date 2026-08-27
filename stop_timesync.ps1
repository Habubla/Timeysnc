$processes = Get-WmiObject Win32_Process -Filter "Name = 'node.exe'"
foreach ($proc in $processes) {
    if ($proc.CommandLine -match "timesync") {
        Stop-Process -Id $proc.ProcessId -Force
    }
}
Write-Host "Stopped TimeSync Node processes."
cd C:\Users\nishc\.gemini\antigravity\scratch\timesync
docker-compose stop
Write-Host "Stopped TimeSync database containers."
