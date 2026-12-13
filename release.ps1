# Run with PowerShell 7 from the checkout. Package only the two named player files.
$ErrorActionPreference = 'Stop'
$outDir = Join-Path $PSScriptRoot 'dist'
$null = New-Item -ItemType Directory -Force -Path $outDir
$zip = Join-Path $outDir '蘑菇大暴走-V1.0.zip'
$names = @('蘑菇大暴走.html', '游玩说明.txt')
node (Join-Path $PSScriptRoot 'bundle.cjs')
if ($LASTEXITCODE -ne 0) { throw 'HTML build failed' }
$paths = foreach ($name in $names) { Join-Path $PSScriptRoot $name }
Compress-Archive -LiteralPath $paths -DestinationPath $zip -Force
$archive = [IO.Compression.ZipFile]::OpenRead($zip)
try {
    if ($archive.Entries.Count -ne $names.Count) { throw 'Unexpected entry count' }
    foreach ($name in $names) {
        $entry = $archive.GetEntry($name)
        if ($null -eq $entry) { throw "Missing file $name" }
        $stream = $entry.Open()
        try {
            $actual = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash
            $expected = (Get-FileHash -LiteralPath (Join-Path $PSScriptRoot $name) -Algorithm SHA256).Hash
            if ($actual -ne $expected) { throw "Checksum failed for $name" }
        } finally { $stream.Dispose() }
    }
} finally { $archive.Dispose() }
$digest = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash
"$digest  $([IO.Path]::GetFileName($zip))" | Set-Content -LiteralPath "$zip.sha256" -Encoding utf8
Write-Output "$zip  $digest"
