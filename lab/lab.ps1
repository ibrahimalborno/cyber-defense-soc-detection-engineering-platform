# Checks this PC, starts the closed SOC lab and runs the ten tests.
#   Start-Lab.cmd            check, start and run the tests
#   Start-Lab.cmd -Check     only check what is installed, change nothing
#   Start-Lab.cmd -Stop      stop the lab and keep its data
#   Start-Lab.cmd -Publish   put the newest results in the dashboard pages
param([switch]$Check, [switch]$Stop, [switch]$Publish, [switch]$AcceptSplunkTerms)
Set-StrictMode -Version 2
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$onWindows = $env:OS -eq 'Windows_NT'

function Say($mark, $text) { Write-Host ("  [{0}] {1}" -f $mark, $text) }
function Has($name) { [bool](Get-Command $name -ErrorAction SilentlyContinue) }
function Compose {
    & docker compose @args
    if ($LASTEXITCODE -ne 0) { throw "This step failed: docker compose $args" }
}

function Test-Pc {
    Write-Host "`nChecking this PC"
    if ($onWindows) {
        $os = Get-CimInstance Win32_OperatingSystem
        $gb = [math]::Round($os.TotalVisibleMemorySize / 1MB)
        Say 'i' "$($os.Caption), $gb GB memory"
        if ($gb -lt 8) { Say '!' 'Docker needs 8 GB of memory. The lab may not start.' }
        $free = [math]::Round((Get-PSDrive ($env:SystemDrive.Substring(0, 1))).Free / 1GB)
        if ($free -lt 25) { Say '!' "$free GB free on $env:SystemDrive. Keep about 25 GB free." }
        else { Say 'i' "$free GB free on $env:SystemDrive" }
        $splunk = Get-Service -Name Splunkd, SplunkForwarder -ErrorAction SilentlyContinue
        $splunkDir = Join-Path $env:ProgramFiles 'Splunk'
        if ($splunk -or (Test-Path $splunkDir)) { Say 'i' 'Splunk is already installed on Windows. The lab uses its own copy and leaves yours alone.' }
        else { Say 'i' 'Splunk is not installed on Windows. That is fine, the lab brings its own.' }
        $suricataDir = Join-Path $env:ProgramFiles 'Suricata'
        if ((Has 'suricata') -or (Test-Path $suricataDir)) { Say 'i' 'Suricata is already installed on Windows. The lab uses its own copy and leaves yours alone.' }
        else { Say 'i' 'Suricata is not installed on Windows. That is fine, the lab brings its own.' }
    }
    if (-not (Has 'docker')) {
        Say 'X' 'Docker Desktop is missing. It is the one program you need to install.'
        Write-Host '      1. Get it from https://docs.docker.com/desktop/setup/install/windows-install/'
        Write-Host '      2. Install it with "Use WSL 2" selected, and restart if asked.'
        Write-Host '      3. Open Docker Desktop, accept its terms and wait until it says it is running.'
        Write-Host '      4. Run Start-Lab.cmd again.'
        return $false
    }
    $old = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    $server = & docker version --format '{{.Server.Os}}' 2>$null
    $ok = $LASTEXITCODE -eq 0
    $ErrorActionPreference = $old
    if (-not $ok) { Say 'X' 'Docker is installed but not running. Open Docker Desktop, wait until it is running, then try again.'; return $false }
    if ("$server".Trim() -ne 'linux') { Say 'X' 'Docker is set to Windows containers. Right-click its tray icon and choose "Switch to Linux containers".'; return $false }
    Say 'OK' 'Docker is running'
    return $true
}

function New-Password { 'Lab-' + [guid]::NewGuid().ToString('N').Substring(0, 16) + '-A1' }

function Set-LabEnv {
    if (Test-Path .env) { return }
    if (-not $AcceptSplunkTerms) {
        Write-Host "`nSplunk is free to try, but you need to accept its terms:"
        Write-Host '  https://www.splunk.com/en_us/legal/splunk-general-terms.html'
        if ((Read-Host 'Type yes to accept them') -ne 'yes') { throw 'Stopped, because the Splunk terms were not accepted.' }
    }
    $lines = "SPLUNK_START_ARGS=--accept-license", "SPLUNK_GENERAL_TERMS=--accept-sgt-current-at-splunk-com",
        "SPLUNK_PASSWORD=$(New-Password)", "LAB_PASSWORD=$(New-Password)"
    [IO.File]::WriteAllText((Join-Path $PSScriptRoot '.env'), ($lines -join "`n") + "`n")
}

function Wait-Ready($what, $minutes, [scriptblock]$test) {
    Write-Host "Waiting for $what" -NoNewline
    $until = (Get-Date).AddMinutes($minutes)
    while ((Get-Date) -lt $until) {
        $old = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
        $ok = & $test
        $ErrorActionPreference = $old
        if ($ok) { Write-Host ' ready'; return }
        Write-Host '.' -NoNewline
        Start-Sleep -Seconds 5
    }
    throw "$what did not start within $minutes minutes. Run: docker compose logs"
}

if ($Stop) { Compose stop; Write-Host 'Lab stopped. Its data is kept.'; exit 0 }

if ($Publish) {
    $last = Get-ChildItem out -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Path (Join-Path $_.FullName 'results.md') } |
        Sort-Object Name | Select-Object -Last 1
    if (-not $last) { throw 'There are no results yet. Run Start-Lab.cmd first.' }
    foreach ($f in 'eve.json', 'splunk.csv', 'tests.csv') { Copy-Item (Join-Path $last.FullName $f) '../dashboard/data' -Force }
    & docker run --rm -v "$((Resolve-Path ..).Path):/repo" --entrypoint python3 soc-lab-node /repo/dashboard/build_dashboard.py
    if ($LASTEXITCODE -ne 0) { throw 'The dashboard could not be built.' }
    Write-Host "Run $($last.Name) is now in dashboard/index.html and site/index.html. Open them and check them before sharing."
    exit 0
}

if (-not (Test-Pc)) { exit 1 }
if ($Check) { exit 0 }

Set-LabEnv
Write-Host "`nStarting the lab. The first time downloads several GB, so it can take a while."
# -V refreshes the Splunk settings when the lab files have changed.
Compose up -d --build -V
Wait-Ready 'Suricata' 3 { & docker compose exec -T router grep -q 'Engine started' /logs/suricata.log 2>$null; $LASTEXITCODE -eq 0 }
foreach ($from in 'outside', 'workstation') {
    Wait-Ready "the network from $from" 1 { & docker compose exec -T $from nc -z -w 2 10.77.10.10 22 2>$null; $LASTEXITCODE -eq 0 }
}
Wait-Ready 'Splunk' 15 { (& docker compose ps splunk --format '{{.Health}}' 2>$null) -eq 'healthy' }

$run = (Get-Date).ToUniversalTime().ToString('yyyyMMdd-HHmmss')
Write-Host "`nRunning the tests. This takes about ten minutes, and some steps wait on purpose."
$cases = @(
    @('sweep', 'outside', 'Ping sweep'), @('scan', 'outside', 'Port scan'),
    @('ip', 'workstation', 'Test IP connection'), @('dns', 'workstation', 'Test DNS lookup'),
    @('telnet', 'workstation', 'Telnet attempt'), @('smb', 'outside', 'SMB attempt'),
    @('login', 'outside', 'Failed logins'),
    @('success', 'workstation', 'Successful login after failures'),
    @('beacon', 'workstation', 'Beaconing', 'both'), @('slowscan', 'outside', 'Slow port scan', 'both'))
foreach ($c in $cases) {
    Say '..' $c[2]
    $kinds = if ($c.Count -gt 3) { @('both') } else { @('control', 'test') }
    foreach ($kind in $kinds) { Compose exec -T $c[1] /lab/act.sh $run $c[0] $kind }
}
Write-Host "`nCollecting results from Suricata and Splunk"
Compose exec -T router python3 /lab/report.py prepare $run
Compose exec -T -u splunk splunk bash /opt/splunk/etc/apps/soc_lab/bin/export.sh $run
Compose exec -T router python3 /lab/report.py finish $run
Write-Host "Saved in lab\out\$run"
Write-Host 'To look around in Splunk, open http://localhost:8000. The user is admin and the password is SPLUNK_PASSWORD in lab\.env.'
Write-Host 'To put these results in your dashboard, run: Start-Lab.cmd -Publish'
