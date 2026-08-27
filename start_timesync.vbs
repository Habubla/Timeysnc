Set WshShell = CreateObject("WScript.Shell")
WshShell.Run "cmd.exe /c cd C:\Users\nishc\.gemini\antigravity\scratch\timesync && docker-compose up -d", 0, True
WshShell.Run "cmd.exe /c cd C:\Users\nishc\.gemini\antigravity\scratch\timesync\server && npm run dev", 0, False
WshShell.Run "cmd.exe /c cd C:\Users\nishc\.gemini\antigravity\scratch\timesync\client && npm run dev", 0, False
