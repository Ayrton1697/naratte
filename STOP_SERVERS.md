# How to Stop the Servers

## Quick Method (Terminal)

### Stop Backend Server
1. Find the terminal where the backend is running
2. Press `Ctrl + C` to stop it
3. The database connection will close automatically

### Stop Frontend Server
1. Find the terminal where the frontend is running
2. Press `Ctrl + C` to stop it

## Using PowerShell Commands

### Find and Stop Backend (Port 3001)
```powershell
# Find the process
Get-NetTCPConnection -LocalPort 3001 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess

# Stop it (replace PID with actual process ID)
Stop-Process -Id <PID> -Force
```

### Find and Stop Frontend (Port 3000)
```powershell
# Find the process
Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess

# Stop it (replace PID with actual process ID)
Stop-Process -Id <PID> -Force
```

### Stop All Node Processes (Nuclear Option)
```powershell
# Stop all node processes (be careful - this stops ALL node processes)
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force
```

## Graceful Shutdown

The backend server now has graceful shutdown handling:
- Press `Ctrl + C` in the backend terminal
- The server will:
  1. Close HTTP connections
  2. Close database connection
  3. Exit cleanly

## Verify Servers Are Stopped

```powershell
# Check if ports are still in use
Test-NetConnection -ComputerName localhost -Port 3001
Test-NetConnection -ComputerName localhost -Port 3000
```

If they return "Connection refused" or timeout, the servers are stopped.
