param(
    [string]$Gradle,
    [switch]$Offline,
    [switch]$Release,
    [switch]$RequireTap
)

$ErrorActionPreference = 'Stop'
$repository = Split-Path -Parent $PSScriptRoot
$configured = -not [string]::IsNullOrWhiteSpace($env:SRA_ANDROID_CLIENT_ID) -and
    -not [string]::IsNullOrWhiteSpace($env:SRA_ANDROID_CLIENT_TOKEN)
if (($Release -or $RequireTap) -and -not $configured) {
    throw 'Set SRA_ANDROID_CLIENT_ID and SRA_ANDROID_CLIENT_TOKEN for this game before building with TapTap.'
}

if (-not $Gradle) {
    $Gradle = Join-Path $PSScriptRoot $(if ($IsWindows) { 'gradlew.bat' } else { 'gradlew' })
}
$launcher = Get-Command -Name $Gradle -CommandType Application -ErrorAction Stop
& node (Join-Path $repository 'tools/build.mjs') --check
if ($LASTEXITCODE) { throw 'Rebuild the Web application before packaging it.' }

$arguments = @('-p', $PSScriptRoot, '--console', 'plain')
if ($Offline) { $arguments += '--offline' }
if ($Release) {
    $arguments += @(':app:testReleaseUnitTest', ':app:assembleRelease')
    $artifact = 'app/build/outputs/apk/release/app-release-unsigned.apk'
} else {
    $arguments += @(':app:testDebugUnitTest', ':app:assembleDebug')
    $artifact = 'app/build/outputs/apk/debug/app-debug.apk'
}
& $launcher.Source @arguments
if ($LASTEXITCODE) { throw 'Android build failed.' }

$apk = Join-Path $PSScriptRoot $artifact
$package = [System.IO.Compression.ZipFile]::OpenRead($apk)
try {
    $entry = $package.GetEntry('assets/index.html')
    if (-not $entry) { throw 'Missing game asset.' }
    $stream = $entry.Open()
    try {
        $htmlHash = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash
    } finally {
        $stream.Dispose()
    }
    if ($htmlHash -ne (Get-FileHash -LiteralPath (Join-Path $repository 'index.html')).Hash) {
        throw 'Packaged game asset differs from index.html.'
    }
} finally {
    $package.Dispose()
}
if (-not $configured) { Write-Host 'Local guest build. TapTap credentials are unavailable.' }
if ($Release) { Write-Host 'Release APK is unsigned.' }
Write-Host "APK: $apk"
