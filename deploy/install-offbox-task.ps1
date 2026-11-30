# Registers the daily off-box backup task for the current Windows user.
# The task runs offbox-pull.ps1 at 10:10 and 22:10 and catches up if the PC was off.
# No password is stored: the task runs only while this user is logged on.

$ErrorActionPreference = 'Stop'
$script = Join-Path $PSScriptRoot 'offbox-pull.ps1'
if (-not (Test-Path -LiteralPath $script)) { throw "Missing $script" }

$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument ('-NoProfile -ExecutionPolicy Bypass -File "{0}"' -f $script)
$triggers = @(
  New-ScheduledTaskTrigger -Daily -At '10:10'
  New-ScheduledTaskTrigger -Daily -At '22:10'
)
$settings = New-ScheduledTaskSettingsSet `
  -StartWhenAvailable `
  -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries `
  -MultipleInstances IgnoreNew `
  -ExecutionTimeLimit (New-TimeSpan -Minutes 10)

Register-ScheduledTask -TaskName 'PoojaSetu off-box backup' `
  -Action $action -Trigger $triggers -Settings $settings `
  -Description 'Pulls the newest PoojaSetu database backup to D:\Backups\PoojaSetu' `
  -Force | Out-Null

Get-ScheduledTask -TaskName 'PoojaSetu off-box backup' | Format-List TaskName, State