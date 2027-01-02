# Biltong Timer

Track each strip of biltong from marinade to removal. Choose a hook on the dryer map, log a weight and see the target on your scale, with or without the hook. The app runs offline and stores batches on your device.

## Download for Windows

**[Download Biltong-Timer.exe (v1.11)](https://github.com/SAR-2019/Biltong-Timer/releases/download/v1.11/Biltong-Timer.exe)** · [Release notes](https://github.com/SAR-2019/Biltong-Timer/releases/tag/v1.11)

Save the EXE, verify it below and double-click it to start. No installer, extraction or extra app files are needed. The app runs on Windows 10 or 11 x64 with Microsoft Edge WebView2 Runtime and includes desktop notifications and direct PDF export.

## Verify the download in PowerShell

Open PowerShell in the folder where you saved the EXE and run

```powershell
(Get-FileHash .\Biltong-Timer.exe).Hash
```

The **expected SHA-256** for the v1.11 executable is

```text
39000171FEAB4A76BAAC6C3E8CC0CD627C40D88EB5AD73179400F335C544CDB4
```

For an automatic comparison, paste this single line. It should return `True`.

```powershell
(Get-FileHash .\Biltong-Timer.exe).Hash -eq '39000171FEAB4A76BAAC6C3E8CC0CD627C40D88EB5AD73179400F335C544CDB4'
```

If you renamed the file or moved it, substitute its actual path. For example, use `(Get-FileHash 'C:\Temp\file.exe').Hash`. Keep `.Hash` outside the closing parenthesis.

If the comparison returns `False`, do not run the file. Check the release version and download a fresh copy. The executable is unsigned. The hash above identifies the exact v1.11 release file. A local rebuild can produce a different hash.

## First batch

1. Enter the raw meat weight in **Recipe** to scale the marinade and seasonings.
2. After marinating, drain each strip and record its starting weight on the corresponding hook. Select **Meat only** or **With hook** to match the scale. Unused positions can stay empty.
3. Choose the target. At **60% remaining**, 200 g of meat has a target of 120 g, or 131 g with an 11 g hook.
4. Record weigh-ins, finish individual hooks and export the batch as PDF or CSV. Leave the Windows app open or minimised to receive alerts.

**Food safety** — The app tracks weight and time. A green tick does not establish that food is safe to eat or store at room temperature. Read the [guide and safety notes](docs/User-guide.md#food-safety-and-assumptions) before starting.

## Drying graphs and hook warnings

Choose **Batch graph** beside the drying timer to compare hooks. Select a hook label to show or hide its line, or choose **Fastest + slowest** to compare the extremes. The ranking uses each piece’s average percentage of starting weight lost per 24 active hours up to its last reading.

For one piece, select the hook and choose **Graph** beside **Weigh-ins**. Switch between **Weight**, **Loss %** and **Rate** to see when drying slows. [Read the graph guide](docs/User-guide.md#drying-graphs) for details.

An orange **!** on a green tick means that the piece has reached its weight and review checkpoint but has fewer than 72 active hours. At 72 hours the warning clears automatically. A red clock independently marks a weigh-in more than six hours behind the newest reading.

![Sample dryer map showing Batch graph beside the timer, Graph beside Weigh-ins and both warnings on hook A1](docs/Dryer-map.png)

See the [user guide](docs/User-guide.md) for recipes, hook layouts, hang times, interruptions, water activity readings, notifications and exports.

## Data and backups

Windows saves batches and recipes in `%LOCALAPPDATA%\Biltong Timer\batches.json`. Use **Batches → Backups → Export all batches and recipes** before moving to another computer. Keep personal backups and reports outside the source folder.

## Build and test

The application source is in [src](src) and automated checks are in [tests](tests). GitHub Releases distributes only the Windows EXE. The repository's `dist/Biltong Timer.exe` is identical to `Biltong-Timer.exe` on the release page.

The standalone browser edition stays in the source repository at `dist/Biltong Timer.html`. It uses separate browser storage. The Windows app runs without it. [SHA256SUMS.txt](dist/SHA256SUMS.txt) lists both files under their repository names.

Run `.\build.ps1 -Preview` from the repository root in PowerShell 7 on Windows with the .NET Framework C# compiler available. This builds into `dist/preview` and preserves the release files in `dist`. The first desktop build downloads the pinned WebView2 SDK from NuGet and verifies its SHA-256. Add `-WebOnly` for just the HTML edition. Omitting `-Preview` writes directly to `dist`.

| Check | Command |
| --- | --- |
| Distribution checksums and README download instructions | `node tests/release.test.cjs` |
| Calculations and data validation | `node tests/model.test.cjs` |
| Drying graphs | `node tests/graphs.cjs` |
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
