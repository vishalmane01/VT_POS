# Vaibhav Traders - 5-Minute Google Drive Auto-Sync Script
# Source POS Database File Path
$SourceDb = "d:\VT\prisma\dev.db"

if (!(Test-Path -Path $SourceDb)) {
    Write-Host "❌ Source database file not found at $SourceDb" -ForegroundColor Red
    exit
}

# ==============================================================================
# SET YOUR GOOGLE DRIVE BACKUP FOLDER PATH HERE:
# ==============================================================================
$GDriveFolder = "$env:USERPROFILE\Google Drive\Vaibhav_Traders_POS_Backups\1_Database_Backups"

# If your Google Drive is on G: drive or custom location, set it directly below:
# $GDriveFolder = "G:\My Drive\Vaibhav_Traders_POS_Backups\1_Database_Backups"
# ==============================================================================

# Automatically create backup directories if missing
if (!(Test-Path -Path $GDriveFolder)) {
    New-Item -ItemType Directory -Force -Path $GDriveFolder | Out-Null
}

$DailyFolder = Join-Path $GDriveFolder "Daily"
if (!(Test-Path -Path $DailyFolder)) {
    New-Item -ItemType Directory -Force -Path $DailyFolder | Out-Null
}

# 1. Update latest continuous sync snapshot (overwritten every 5 minutes)
$LatestFile = Join-Path $GDriveFolder "latest_vaibhav_traders_pos.db"
Copy-Item -Path $SourceDb -Destination $LatestFile -Force

# 2. Save daily dated backup snapshot (pos_db_YYYY-MM-DD.db)
$DateStr = Get-Date -Format "yyyy-MM-dd"
$DatedFile = Join-Path $DailyFolder "pos_db_$DateStr.db"
Copy-Item -Path $SourceDb -Destination $DatedFile -Force

$TimeStr = Get-Date -Format "HH:mm:ss"
Write-Host "✅ [Vaibhav Traders POS] Database successfully synced to Google Drive at $TimeStr" -ForegroundColor Green
