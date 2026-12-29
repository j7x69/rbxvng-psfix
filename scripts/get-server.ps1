param(
    [string]$BaseUrl = ""
)

$ErrorActionPreference = "Stop"

if (-not (Get-Command adb -ErrorAction SilentlyContinue)) {
    Write-Host "Khong tim thay lenh 'adb' trong PATH. Hay cai Android Platform Tools hoac them vao PATH!" -ForegroundColor Red
    exit 1
}

$cleanBase = ""
if ($BaseUrl) {
    $trimmedBase = $BaseUrl.Trim().TrimEnd("/")
    $uri = $null
    if (-not [System.Uri]::TryCreate($trimmedBase, [System.UriKind]::Absolute, [ref]$uri) -or ($uri.Scheme -ne "https" -and $uri.Scheme -ne "http")) {
        Write-Host "BaseUrl khong hop le (chi chap nhan http:// hoac https://): $BaseUrl" -ForegroundColor Red
        exit 1
    }
    $cleanBase = $trimmedBase
}

Write-Host "Dang quet logcat ADB de lay Private Server moi nhat..." -ForegroundColor Cyan

$adbOutput = $null
try {
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    $adbOutput = & adb devices 2>$null
    $adbExit = $LASTEXITCODE
} finally {
    $ErrorActionPreference = $prevEap
}
if ($adbExit -ne 0) {
    Write-Host "Khong chay duoc 'adb devices' (exit code: $adbExit)." -ForegroundColor Red
    exit 1
}

$devices = $adbOutput |
    Select-String "`tdevice$" |
    ForEach-Object { ($_ -split "`t")[0].Trim() } |
    Where-Object { $_ -match "^[A-Za-z0-9._:-]+$" }

if (-not $devices) {
    Write-Host "Khong thay thiet bi Android nao ket noi ADB!" -ForegroundColor Red
    exit 1
}

$uuidPattern = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"
$found = $null

foreach ($dev in $devices) {
    try {
        $prevEap = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        $logcatOutput = & adb -s $dev logcat -d 2>$null
        $logcatExit = $LASTEXITCODE
    } finally {
        $ErrorActionPreference = $prevEap
    }
    if ($logcatExit -ne 0 -or -not $logcatOutput) {
        continue
    }

    $lines = @($logcatOutput | Select-String "games/start\?")
    if ($lines.Count -eq 0) {
        continue
    }

    for ($i = $lines.Count - 1; $i -ge 0; $i--) {
        $lineText = $lines[$i].Line
        $placeIdMatch = [regex]::Match($lineText, "placeId=(\d+)")
        $accessCodeMatch = [regex]::Match($lineText, "accessCode=($uuidPattern)")
        if ($placeIdMatch.Success -and $accessCodeMatch.Success) {
            $found = @{
                Device     = $dev
                PlaceId    = $placeIdMatch.Groups[1].Value
                AccessCode = $accessCodeMatch.Groups[1].Value
            }
            break
        }
    }

    if ($found) {
        break
    }
}

if (-not $found) {
    Write-Host "Chua thay log join Private Server nao. Hay bam join phong tren dien thoai roi chay lai script!" -ForegroundColor Yellow
    exit 1
}

$deepLink = "roblox://experiences/start?placeId=$($found.PlaceId)&accessCode=$($found.AccessCode)"
Write-Host "`nDa tim thay tu thiet bi: $($found.Device)" -ForegroundColor Green
Write-Host "Place ID   : $($found.PlaceId)"
Write-Host "Access Code: $($found.AccessCode)"
Write-Host "Deep Link  : $deepLink" -ForegroundColor Cyan

$valueToCopy = $deepLink
$label = "Deep Link"

if ($cleanBase) {
    $shareUrl = "$cleanBase/?placeId=$($found.PlaceId)&accessCode=$($found.AccessCode)"
    Write-Host "Share URL  : $shareUrl" -ForegroundColor Green
    $valueToCopy = $shareUrl
    $label = "Share URL"
}

try {
    Set-Clipboard -Value $valueToCopy -ErrorAction Stop
    Write-Host "`n-> Da copy $label vao Clipboard!" -ForegroundColor Green
} catch {
    Write-Host "`n-> Khong copy duoc vao Clipboard tu dong; hay copy thu cong dong $label o tren." -ForegroundColor Yellow
}
