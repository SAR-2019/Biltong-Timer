param([switch]$WebOnly,[switch]$Preview)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $output = if ($Preview) {"$PSScriptRoot\dist\preview"} else {"$PSScriptRoot\dist"}
    New-Item -ItemType Directory -Force -Path build,$output | Out-Null
    function Read-SourceFile([string]$name) {
        [IO.File]::ReadAllText((Join-Path $PSScriptRoot "src\$name"))
    }
    $utf = [Text.UTF8Encoding]::new($false)
    $tag = Read-SourceFile 'mark.svg'
    $page = (Read-SourceFile 'index.html').Replace('@@LOGO@@',$tag).Replace('@@FAVICON@@',[Convert]::ToBase64String($utf.GetBytes($tag)))
    $styles = @('style.css','pages.css','graphs.css','print.css') | ForEach-Object {Read-SourceFile $_}
    $page = $page.Replace('@@CSS@@', ($styles -join [Environment]::NewLine))
    $page = $page.Replace('@@ICONS@@',(Read-SourceFile 'icons.js')).Replace('@@MODEL@@',(Read-SourceFile 'model.js'))
    $code = @('app.js','layout.js','dryer.js','graphs.js','report.js','help.js','checks.js','recipe.js') | ForEach-Object {Read-SourceFile $_}
    $page = $page.Replace('@@APP@@',($code -join [Environment]::NewLine))
    $licence = [Net.WebUtility]::HtmlEncode((Read-SourceFile 'Lucide-LICENSE.txt'))
    $browser = $page.Replace('@@BRIDGE@@','').Replace('@@LICENSES@@',$licence)
    [IO.File]::WriteAllText("$output\Biltong Timer.html",$browser,$utf)
    if ($WebOnly) {return}

    $package = "$PSScriptRoot\build\webview2.zip"
    $sdk = "$PSScriptRoot\build\webview2"
    $version = '1.0.2903.40'
    if (!(Test-Path -LiteralPath $package)) {
        Invoke-WebRequest -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $package
    }
    if ((Get-FileHash -LiteralPath $package).Hash -ne 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74') {
        throw 'Unexpected WebView2 SDK package'
    }
    Expand-Archive -LiteralPath $package -DestinationPath $sdk -Force
    foreach ($file in 'LICENSE.txt','NOTICE.txt') {
        $licence += [Environment]::NewLine + [Net.WebUtility]::HtmlEncode([IO.File]::ReadAllText("$sdk\$file"))
    }
    $app = $page.Replace('@@LICENSES@@',$licence)
    [IO.File]::WriteAllText("$PSScriptRoot\build\desktop.html",$app,$utf)
    $core = "$sdk\lib\net462\Microsoft.Web.WebView2.Core.dll"
    $forms = "$sdk\lib\net462\Microsoft.Web.WebView2.WinForms.dll"
    $loader = "$sdk\runtimes\win-x64\native\WebView2Loader.dll"
    $arguments = @('/nologo','/target:winexe','/platform:x64','/optimize+','/win32icon:src\app.ico',
        '/out:build\Biltong Timer.exe','/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:System.Runtime.Serialization.dll',
        "/r:$core","/r:$forms","/resource:$core,Microsoft.Web.WebView2.Core.dll",
        "/resource:$forms,Microsoft.Web.WebView2.WinForms.dll","/resource:$loader,WebView2Loader.dll",
        '/resource:build\desktop.html,app.html','src\Desktop.cs','src\WindowPlacement.cs','src\HookAlerts.cs')
    & "$env:SystemRoot\Microsoft.NET\Framework64\v4.0.30319\csc.exe" @arguments
    if ($LASTEXITCODE -ne 0) {throw 'Desktop build failed'}
    $dest = "$output\Biltong Timer.exe"
    if ((Get-Process -Name 'Biltong Timer' -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $dest })) {
        $dest = "$output\Biltong Timer 1.11.exe"
    }
    Copy-Item -LiteralPath "$PSScriptRoot\build\Biltong Timer.exe" -Destination $dest -Force
    Get-ChildItem -LiteralPath $output | Select-Object Name,Length
} finally {
    Pop-Location
}
