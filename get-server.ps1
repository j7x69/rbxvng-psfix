param(
    [string]$BaseUrl = ""
)

$ErrorActionPreference = "SilentlyContinue"

Write-Host "Dang quet logcat ADB de lay Private Server moi nhat..." -ForegroundColor Cyan

$devices = (adb devices) | Select-String "\tdevice$" | ForEach-Object { ($_ -split "\t")[0].Trim() }
if (-not $devices) {
    Write-Host "Khong thay thiet bi Android nao ket noi ADB!" -ForegroundColor Red
    exit 1
}

$found = $null
foreach ($dev in $devices) {
    $lines = adb -s $dev logcat -d | Select-String "games/start\?placeId=.*accessCode="
    if ($lines) {
        $last = ($lines | Select-Object -Last 1).Line
        if ($last -match "placeId=(\d+).*?accessCode=([0-9a-fA-F-]+)") {
            $found = @{
                Device     = $dev
                PlaceId    = $Matches[1]
                AccessCode = $Matches[2]
            }
            break
        }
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

if ($BaseUrl) {
    $cleanBase = $BaseUrl.TrimEnd("/")
    $shareUrl = "$cleanBase/?placeId=$($found.PlaceId)&accessCode=$($found.AccessCode)"
    Write-Host "Share URL  : $shareUrl" -ForegroundColor Green
    Set-Clipboard -Value $shareUrl
    Write-Host "`n-> Da copy Share URL vao Clipboard!" -ForegroundColor Green
} else {
    Set-Clipboard -Value $deepLink
    Write-Host "`n-> Da copy Deep Link vao Clipboard! (Truyen -BaseUrl 'https://ten.github.io/repo' de tu tao link share)" -ForegroundColor Yellow
}
