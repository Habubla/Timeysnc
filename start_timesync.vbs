Set WshShell = CreateObject("WScript.Shell")
WshShell.Run "cmd.exe /c cd C:\Users\nishc\.gemini\antigravity\scratch\timesync && docker-compose up -d", 0, True
WshShell.Run "cmd.exe /c cd C:\Users\nishc\.gemini\antigravity\scratch\timesync\server && npm run dev", 0, False
WshShell.Run "cmd.exe /c cd C:\Users\nishc\.gemini\antigravity\scratch\timesync\client && npm run dev", 0, False

' Give the servers a few seconds to boot up before opening the browser
WScript.Sleep 3000
WshShell.Run "http://localhost:5173", 1, False