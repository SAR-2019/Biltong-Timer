$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    New-Item -ItemType Directory -Force -Path .test-output | Out-Null
    & "$env:SystemRoot\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:exe /platform:x64 /r:System.Drawing.dll /r:System.Runtime.Serialization.dll /r:System.Windows.Forms.dll /out:.test-output\window.test.exe src\WindowPlacement.cs tests\window.test.cs
    if ($LASTEXITCODE -ne 0) {throw 'Window test build failed'}
    & '.\.test-output\window.test.exe'
    if ($LASTEXITCODE -ne 0) {throw 'Window test failed'}
} finally {
    Pop-Location
}
