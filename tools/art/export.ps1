# From PowerShell on Windows, run ./export.ps1 after building Moss 2.4.0 Release x64.
# Requires .NET SDK 8 and ffmpeg with libwebp on PATH.
param([string] $Moss = "$PSScriptRoot\..\..\..\Moss")
$ErrorActionPreference = 'Stop'
$desktop = Join-Path $Moss 'src\Moss.Windows\bin\x64\Release\net8.0-windows10.0.19041.0'
$out = [IO.Path]::GetFullPath("$PSScriptRoot\..\..\assets")
$tempRoot = [IO.Path]::GetFullPath([IO.Path]::GetTempPath())
$work = Join-Path $tempRoot ("moss-art-" + [guid]::NewGuid().ToString('N'))
New-Item -Type Directory -Path "$work\native" | Out-Null
Push-Location $work
try {
    Copy-Item "$Moss\global.json", "$PSScriptRoot\Program.cs", "$PSScriptRoot\Export.csproj" .
    Copy-Item "$desktop\Moss.dll", "$desktop\Moss.Core.dll" .\native
    dotnet build Export.csproj -c Release -m:1 -p:UseSharedCompilation=false
    if ($LASTEXITCODE) { throw 'Exporter failed to build.' }
    dotnet .\bin\Release\net8.0-windows10.0.19041.0\Moss.Tests.dll $out
    if ($LASTEXITCODE) { throw 'Export failed.' }
} finally {
    Pop-Location
    if ((Split-Path -Parent (Resolve-Path -LiteralPath $work).Path) -eq $tempRoot.TrimEnd('\') -and
        (Split-Path -Leaf $work) -match '^moss-art-[a-f0-9]{32}$') {
        Remove-Item -LiteralPath $work -Recurse -Force
    }
}
