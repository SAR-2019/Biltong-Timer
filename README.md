# Biltong Timer

Track each strip of biltong from marinade to removal. Choose a hook on the dryer map, log a weight and see the target on your scale, with or without the hook. The app runs offline and stores batches on your device.

## Download v1.10

| Edition | What you need |
| --- | --- |
| **[Biltong Timer.exe](dist/Biltong%20Timer.exe)** | Windows 10 or 11 x64 with Microsoft Edge WebView2 Runtime. Includes desktop notifications and direct PDF export. |
| **[Biltong Timer.html](dist/Biltong%20Timer.html)** | A modern browser. Save the file locally and open it in the browser. |

Choose one file above, then select **Download raw file** on GitHub. No installer is needed. The two editions store their data separately.

## Verify the download in PowerShell

Open PowerShell in the folder where you saved the download. For the Windows app, run

```powershell
(Get-FileHash '.\Biltong Timer.exe').Hash
```

The **expected SHA-256** for the v1.10 executable is

```text
540F371C8647A1DDDC65986D9D47829F3EBBE6C317064410EF3172BE8BF54811
```

For an automatic comparison, paste this single line. It should return `True`.

```powershell
(Get-FileHash '.\Biltong Timer.exe').Hash -eq '540F371C8647A1DDDC65986D9D47829F3EBBE6C317064410EF3172BE8BF54811'
```

If you renamed the file or moved it, substitute its actual path. For example, use `(Get-FileHash 'C:\Temp\file.exe').Hash`. Keep `.Hash` outside the closing parenthesis.

For the browser edition, run

```powershell
(Get-FileHash '.\Biltong Timer.html').Hash -eq 'D44C7223B544377A1E994E8DAC0E7373CDE1D770BAFF8E38FCC0E0C5E23EC2F0'
```

Both values are in [SHA256SUMS.txt](dist/SHA256SUMS.txt). If a comparison returns `False`, check the filename and release version and download a fresh copy before running it. The Windows executable is unsigned. These hashes identify the exact distributed files. A local rebuild can produce a different executable hash.

## First batch

1. Enter the raw meat weight in **Recipe** to scale the marinade and seasonings.
2. After marinating, drain each strip and record its starting weight on the corresponding hook. Select **Meat only** or **With hook** to match the scale. Unused positions can stay empty.
3. Choose the target. At **60% remaining**, 200 g of meat has a target of 120 g, or 131 g with an 11 g hook.
4. Record weigh-ins, finish individual hooks and export the batch as PDF or CSV. Leave the Windows app open or minimised to receive alerts.

**Food safety** — The app tracks weight and time. A green tick does not establish that food is safe to eat or store at room temperature. Read the [guide and safety notes](docs/User-guide.md#food-safety-and-assumptions) before starting.

![Dryer map showing a sample nine-piece batch and the selected hook’s weigh-in controls](docs/Dryer-map.png)

See the [user guide](docs/User-guide.md) for recipes, hook layouts, hang times, interruptions, water activity readings, notifications and exports.

## Data and backups

Windows saves batches and recipes in `%LOCALAPPDATA%\Biltong Timer\batches.json`. Browser storage depends on the browser and file location. Use **Batches → Backups → Export all batches and recipes** before moving between editions or clearing browser storage. Keep personal backups and batch reports outside the source folder.

## Build and test

The application source is in [src](src), automated checks are in [tests](tests), and the published downloads are in [dist](dist).

Run `.\build.ps1` from the repository root in PowerShell 7 on Windows with the .NET Framework C# compiler available. The first build downloads the pinned WebView2 SDK from NuGet and verifies its SHA-256. Use `.\build.ps1 -WebOnly` for just the HTML edition. Build in a separate checkout to keep the original release files.

| Check | Command |
| --- | --- |
| Published files and README hashes | `node tests/release.test.cjs` |
| Calculations and data validation | `node tests/model.test.cjs` |
| Window placement on Windows | `.\tests\window.test.ps1` |
| Interface and exports | `node tests/ui.cjs` |
| Timers and layouts | `node tests/finish.cjs` |
| Recipe and process checks | `node tests/checks.cjs` |
| Help and tare controls | `node tests/help.test.cjs` |

The interface tests require Node.js, Playwright and Microsoft Edge. Install Playwright locally with `npm install --no-save --package-lock=false playwright`. To test desktop storage, PDF export and minimised notifications with a temporary profile, run

```powershell
(Start-Process -FilePath '.\dist\Biltong Timer.exe' -ArgumentList '--self-test' -WindowStyle Hidden -PassThru -Wait).ExitCode
```

An exit code of zero means the desktop checks passed. The app includes [Lucide icons](src/Lucide-LICENSE.txt). The Windows edition also bundles WebView2 SDK components. Their notices are available under **Backups → Licences**.
