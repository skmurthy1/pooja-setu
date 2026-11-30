# Off-box copy of the PoojaSetu database backups.
# Runs on the shop owner's PC (Windows Task Scheduler, daily).
# Pulls the newest server backup into D:\Backups\PoojaSetu and keeps 30 days.
# Server-side snapshots and their 7-day retention live in deploy/backup.sh.

[CmdletBinding()]
param(
  [string]$Server    = 'root@189.72.183.121',
  [string]$KeyPath   = (Join-Path $env:USERPROFILE '.ssh\nexora_kvm1_ed25519'),
  [string]$RemoteDir = '/root/pooja/backups',
  [string]$Dest      = 'D:\Backups\PoojaSetu',
  [int]$KeepDays     = 30
)

$ErrorActionPreference = 'Stop'
$scp = Join-Path $env:WINDIR 'System32\OpenSSH\scp.exe'
$log = Join-Path $Dest 'pull.log'

function Write-Log([string]$msg) {
  $line = '{0} {1}' -f (Get-Date).ToString('yyyy-MM-dd HH:mm:ss'), $msg
  Add-Content -LiteralPath $log -Value $line -Encoding UTF8
  Write-Host $line
}

New-Item -ItemType Directory -Force -Path $Dest | Out-Null

# Keep the folder private to this Windows account (plus SYSTEM/Administrators).
if (-not (Test-Path (Join-Path $Dest '.acl-set'))) {
  & icacls.exe $Dest /inheritance:r /grant:r "$($env:USERNAME):(OI)(CI)F" "SYSTEM:(OI)(CI)F" "Administrators:(OI)(CI)F" | Out-Null
  New-Item -ItemType File -Path (Join-Path $Dest '.acl-set') | Out-Null
}

if (-not (Test-Path -LiteralPath $KeyPath)) { Write-Log "ERROR key not found: $KeyPath"; exit 1 }
if (-not (Test-Path -LiteralPath $scp))     { Write-Log "ERROR scp not found: $scp"; exit 1 }

$pointer = Join-Path $Dest 'latest.txt'
& $scp -q -i $KeyPath -o BatchMode=yes -o StrictHostKeyChecking=accept-new "${Server}:${RemoteDir}/latest.txt" $pointer
if ($LASTEXITCODE -ne 0) { Write-Log "ERROR could not fetch latest.txt (scp exit $LASTEXITCODE)"; exit 1 }

$remotePath = (Get-Content -LiteralPath $pointer -Raw).Trim()
$name = Split-Path -Leaf ($remotePath -replace '\\', '/')
if ($name -notmatch '^pooja-\d{8}-\d{6}\.db\.gz$') {
  Write-Log "ERROR unexpected pointer content: $remotePath"
  exit 1
}

$target = Join-Path $Dest $name
if (Test-Path -LiteralPath $target) {
  Write-Log "already have $name"
} else {
  $partial = "$target.part"
  Remove-Item -LiteralPath $partial -Force -ErrorAction SilentlyContinue
  & $scp -q -i $KeyPath -o BatchMode=yes -o StrictHostKeyChecking=accept-new "${Server}:${RemoteDir}/$name" $partial
  if ($LASTEXITCODE -ne 0) {
    Remove-Item -LiteralPath $partial -Force -ErrorAction SilentlyContinue
    Write-Log "ERROR download failed (scp exit $LASTEXITCODE)"
    exit 1
  }
  $len = (Get-Item -LiteralPath $partial).Length
  $fs = [System.IO.File]::OpenRead($partial)
  try { $b1 = $fs.ReadByte(); $b2 = $fs.ReadByte() } finally { $fs.Dispose() }
  if ($len -le 0 -or $b1 -ne 0x1F -or $b2 -ne 0x8B) {
    Remove-Item -LiteralPath $partial -Force
    Write-Log "ERROR downloaded file is not a gzip archive"
    exit 1
  }
  Move-Item -LiteralPath $partial -Destination $target
  Write-Log ('downloaded {0} ({1:N0} bytes)' -f $name, $len)
}

# Keep 30 days on this PC; the server already keeps 7 days of hourly snapshots.
$cutoff = (Get-Date).AddDays(-$KeepDays)
Get-ChildItem -LiteralPath $Dest -Filter 'pooja-*.db.gz' -File |
  Where-Object { $_.LastWriteTime -lt $cutoff } |
  ForEach-Object { Remove-Item -LiteralPath $_.FullName -Force; Write-Log "pruned $($_.Name)" }

# Keep the log small.
if ((Test-Path -LiteralPath $log) -and ((Get-Item -LiteralPath $log).Length -gt 512KB)) {
  $tail = Get-Content -LiteralPath $log -Tail 500
  Set-Content -LiteralPath $log -Value $tail -Encoding UTF8
}

exit 0